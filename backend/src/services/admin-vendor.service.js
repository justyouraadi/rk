import bcrypt from "bcryptjs";
import { StatusCodes } from "http-status-codes";
import prisma from "../config/db.js";
import { AppError } from "../utils/index.js";

function sanitizeVendor(v) {
  if (!v) return null;
  const { password, reset_otp, reset_otp_expiry, ...safe } = v;
  return safe;
}

function genCode(prefix) {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const ts = Date.now().toString().slice(-4);
  return `${prefix}-${ts}${rand}`;
}

class AdminVendorService {
  // ---- VENDOR MANAGEMENT ----
  async listVendors(filters = {}) {
    const where = {};
    if (filters.status && filters.status !== "ALL") where.status = filters.status;
    if (filters.tier && filters.tier !== "ALL") where.tier = filters.tier;
    if (filters.search) {
      where.OR = [
        { business_name: { contains: filters.search, mode: "insensitive" } },
        { owner_name: { contains: filters.search, mode: "insensitive" } },
        { vendor_code: { contains: filters.search, mode: "insensitive" } },
        { email: { contains: filters.search, mode: "insensitive" } },
        { phone: { contains: filters.search, mode: "insensitive" } },
        { city: { contains: filters.search, mode: "insensitive" } },
      ];
    }
    const vendors = await prisma.vendor.findMany({
      where,
      include: {
        _count: {
          select: {
            orders: { where: { stage: { not: "CANCELLED" } } },
            staff: true,
            complaints: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return vendors.map(sanitizeVendor);
  }

  async getVendor(id) {
    const vendor = await prisma.vendor.findUnique({
      where: { id },
      include: {
        staff: { select: { id: true, name: true, email: true, phone: true, role: true, is_active: true, createdAt: true } },
        orders: { orderBy: { createdAt: "desc" }, take: 20 },
        wallet_transactions: { orderBy: { createdAt: "desc" }, take: 20 },
        notes: { orderBy: { createdAt: "desc" }, take: 20 },
        complaints: { orderBy: { createdAt: "desc" }, take: 20 },
      },
    });
    if (!vendor) throw new AppError("Vendor not found", StatusCodes.NOT_FOUND);
    return sanitizeVendor(vendor);
  }

  async createVendor(data) {
    if (!data.business_name || !data.owner_name || !data.email || !data.phone || !data.password) {
      throw new AppError("Business name, owner name, email, phone, and password are required", StatusCodes.BAD_REQUEST);
    }
    const existing = await prisma.vendor.findFirst({
      where: { OR: [{ email: data.email.trim().toLowerCase() }, { phone: data.phone.trim() }] },
    });
    if (existing) {
      throw new AppError("A vendor with this email or phone already exists", StatusCodes.CONFLICT);
    }
    const hashedPassword = await bcrypt.hash(String(data.password), 10);
    const vendor_code = genCode("VND");
    const wallet_balance = Number(data.wallet_balance || 0);
    const vendor = await prisma.vendor.create({
      data: {
        vendor_code,
        business_name: data.business_name.trim(),
        owner_name: data.owner_name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone.trim(),
        password: hashedPassword,
        gst_number: data.gst_number || null,
        pan_number: data.pan_number || null,
        aadhaar_number: data.aadhaar_number || null,
        kyc_doc_type: data.kyc_doc_type || null,
        kyc_doc_url: data.kyc_doc_url || null,
        kyc_status: data.kyc_status || "PENDING",
        kyc_notes: data.kyc_notes || null,
        address: data.address || null,
        city: data.city || null,
        state: data.state || null,
        pincode: data.pincode || null,
        status: data.status || "ACTIVE",
        tier: data.tier || "SILVER",
        wallet_balance,
        low_balance_threshold: Number(data.low_balance_threshold || 1000),
      },
    });
    if (wallet_balance > 0) {
      await prisma.walletTransaction.create({
        data: {
          tx_code: genCode("WTX"),
          vendor_id: vendor.id,
          type: "CREDIT",
          amount: wallet_balance,
          balance_before: 0,
          balance_after: wallet_balance,
          status: "SUCCESS",
          reference_type: "ADMIN_ADJUST",
          description: "Opening wallet balance credited by Admin",
        },
      });
    }
    return sanitizeVendor(vendor);
  }

  async updateVendor(id, data) {
    const allowed = [
      "business_name", "owner_name", "phone", "gst_number",
      "pan_number", "aadhaar_number", "kyc_doc_type", "kyc_doc_url", "kyc_status", "kyc_notes",
      "address", "city", "state",
      "pincode", "status", "tier", "low_balance_threshold", "rejection_reason",
      "sms_credits", "shop_licence_expires_at",
    ];
    const updateData = {};
    for (const k of allowed) {
      if (data[k] !== undefined) updateData[k] = data[k];
    }
    const vendor = await prisma.vendor.update({ where: { id }, data: updateData });
    return sanitizeVendor(vendor);
  }

  // ---- RATES & CATALOGUE ----
  async listRates(filters = {}) {
    const where = {};
    if (filters.category) where.category_name = filters.category;
    if (filters.search) {
      where.OR = [
        { product_name: { contains: filters.search, mode: "insensitive" } },
        { category_name: { contains: filters.search, mode: "insensitive" } },
      ];
    }
    return prisma.vendorProductRate.findMany({ where, orderBy: [{ category_name: "asc" }, { product_name: "asc" }] });
  }

  async createRate(data) {
    return prisma.vendorProductRate.create({
      data: {
        product_id: data.product_id || null,
        product_name: data.product_name,
        category_name: data.category_name,
        sub_category_name: data.sub_category_name || null,
        variant: data.variant || null,
        size: data.size || null,
        gsm: data.gsm || null,
        lamination: data.lamination || null,
        sides: data.sides || "SINGLE",
        moq: Number(data.moq || 100),
        turnaround_days: Number(data.turnaround_days || 2),
        tier: data.tier || null,
        vendor_id: data.vendor_id || null,
        base_price: Number(data.base_price || 0),
        gst_percent: Number(data.gst_percent ?? 18),
        quantity_slabs: data.quantity_slabs || null,
        allowed_gsm: data.allowed_gsm || null,
        allowed_laminations: data.allowed_laminations || null,
        allowed_sides: data.allowed_sides || null,
        gsm_addons: data.gsm_addons || null,
        lamination_addons: data.lamination_addons || null,
        is_active: data.is_active !== false,
      },
    });
  }

  async updateRate(id, data) {
    const updateData = { ...data };
    if (updateData.moq !== undefined) updateData.moq = Number(updateData.moq);
    if (updateData.turnaround_days !== undefined) updateData.turnaround_days = Number(updateData.turnaround_days);
    if (updateData.base_price !== undefined) updateData.base_price = Number(updateData.base_price);
    if (updateData.gst_percent !== undefined) updateData.gst_percent = Number(updateData.gst_percent);
    return prisma.vendorProductRate.update({ where: { id }, data: updateData });
  }

  async deleteRate(id) {
    await prisma.vendorProductRate.delete({ where: { id } });
    return { deleted: true };
  }

  async bulkImportRates(rows = []) {
    let created = 0;
    for (const r of rows) {
      if (!r.product_name || !r.category_name) continue;
      await this.createRate(r);
      created++;
    }
    return { created };
  }

  // ---- VENDOR ORDERS ----
  async listOrders(filters = {}) {
    const where = {};
    if (filters.stage && filters.stage !== "ALL") where.stage = filters.stage;
    if (filters.vendor_id) where.vendor_id = filters.vendor_id;
    if (filters.search) {
      where.OR = [
        { jobsheet_no: { contains: filters.search, mode: "insensitive" } },
        { party_name: { contains: filters.search, mode: "insensitive" } },
        { product_name: { contains: filters.search, mode: "insensitive" } },
      ];
    }
    return prisma.vendorOrder.findMany({
      where,
      include: { vendor: { select: { id: true, vendor_code: true, business_name: true, city: true, state: true, phone: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateOrder(id, data, adminName = "Admin") {
    const order = await prisma.vendorOrder.findUnique({ where: { id } });
    if (!order) throw new AppError("Vendor order not found", StatusCodes.NOT_FOUND);

    // Enforce strict step-by-step order stage sequence
    const ALLOWED_TRANSITIONS = {
      PLACED: ["FILE_CHECK", "CANCELLED"],
      FILE_CHECK: ["DESIGN_APPROVAL", "CANCELLED"],
      DESIGN_APPROVAL: ["PRINTING", "CANCELLED"],
      PRINTING: ["LAMINATION", "CUTTING", "CANCELLED", "REPRINT"],
      LAMINATION: ["CUTTING", "CANCELLED", "REPRINT"],
      CUTTING: ["PACKING", "CANCELLED", "REPRINT"],
      PACKING: ["READY", "CANCELLED", "REPRINT"],
      READY: ["DISPATCHED", "CANCELLED", "REPRINT"],
      DISPATCHED: ["DELIVERED", "REPRINT"],
      DELIVERED: ["REPRINT"],
      REPRINT: ["FILE_CHECK", "CANCELLED"],
      CANCELLED: [],
    };

    const timeline = Array.isArray(order.timeline) ? [...order.timeline] : [];
    const updateData = {};

    if (data.stage && data.stage !== order.stage) {
      const allowedNext = ALLOWED_TRANSITIONS[order.stage] || [];
      if (!allowedNext.includes(data.stage)) {
        throw new AppError(
          `Invalid stage transition: cannot move from ${order.stage} to ${data.stage}. Allowed next stages: ${allowedNext.join(", ") || "none"}`,
          StatusCodes.BAD_REQUEST
        );
      }
      if (data.stage === "CANCELLED" && !String(data.cancel_reason || data.timeline_note || "").trim()) {
        throw new AppError("Cancel reason is required when cancelling an order.", StatusCodes.BAD_REQUEST);
      }
      updateData.stage = data.stage;
      if (data.stage === "CANCELLED") {
        updateData.cancel_reason = String(data.cancel_reason || data.timeline_note).trim();
      }
      timeline.push({
        stage: data.stage,
        note: data.stage === "CANCELLED"
          ? `Cancelled: ${updateData.cancel_reason}`
          : (data.timeline_note || `Stage updated to ${data.stage}`),
        by: adminName,
        timestamp: new Date().toISOString(),
      });
    } else if (data.timeline_note) {
      timeline.push({
        stage: order.stage,
        note: data.timeline_note,
        by: adminName,
        timestamp: new Date().toISOString(),
      });
    }
    updateData.timeline = timeline;

    for (const k of ["press_branch", "courier_name", "tracking_number", "tracking_url", "notes"]) {
      if (data[k] !== undefined) updateData[k] = data[k];
    }
    if (data.expected_delivery) updateData.expected_delivery = new Date(data.expected_delivery);

    // Optional wallet refund on cancel
    if (data.stage === "CANCELLED" && data.refund_to_wallet && order.stage !== "CANCELLED") {
      return prisma.$transaction(async (tx) => {
        const updatedOrder = await tx.vendorOrder.update({ where: { id }, data: updateData });
        const vendor = await tx.vendor.findUnique({ where: { id: order.vendor_id } });
        const updatedVendor = await tx.vendor.update({
          where: { id: order.vendor_id },
          data: { wallet_balance: { increment: order.total_amount } },
        });
        await tx.walletTransaction.create({
          data: {
            tx_code: genCode("WTX"),
            vendor_id: order.vendor_id,
            type: "REFUND",
            amount: order.total_amount,
            balance_before: vendor.wallet_balance,
            balance_after: updatedVendor.wallet_balance,
            status: "SUCCESS",
            reference_type: "REFUND",
            reference_id: order.id,
            description: `Refund for cancelled order ${order.jobsheet_no}`,
          },
        });
        return updatedOrder;
      });
    }

    return prisma.vendorOrder.update({ where: { id }, data: updateData });
  }

  async createReprint(orderId, adminName = "Admin") {
    const original = await prisma.vendorOrder.findUnique({ where: { id: orderId } });
    if (!original) throw new AppError("Original order not found", StatusCodes.NOT_FOUND);
    const jobsheet_no = genCode("JS-RP");
    return prisma.vendorOrder.create({
      data: {
        jobsheet_no,
        vendor_id: original.vendor_id,
        party_name: original.party_name,
        category_name: original.category_name,
        sub_category_name: original.sub_category_name,
        product_id: original.product_id,
        product_name: original.product_name,
        variant: original.variant,
        size: original.size,
        paper_gsm: original.paper_gsm,
        lamination: original.lamination,
        sides: original.sides,
        quantity: original.quantity,
        unit_rate: 0,
        subtotal: 0,
        gst_percent: original.gst_percent,
        gst_amount: 0,
        total_amount: 0,
        privacy_packing: original.privacy_packing,
        design_file_url: original.design_file_url,
        design_file_name: original.design_file_name,
        stage: "REPRINT",
        is_reprint: true,
        parent_order_id: original.id,
        timeline: [{ stage: "REPRINT", note: `Reprint created from ${original.jobsheet_no}`, by: adminName, timestamp: new Date().toISOString() }],
      },
    });
  }

  // ---- WALLET, NOTES & TRANSACTIONS ----
  async listTransactions(filters = {}) {
    const where = {};
    if (filters.type && filters.type !== "ALL") where.type = filters.type;
    if (filters.reference_type && filters.reference_type !== "ALL") where.reference_type = filters.reference_type;
    if (filters.vendor_id) where.vendor_id = filters.vendor_id;
    return prisma.walletTransaction.findMany({
      where,
      include: { vendor: { select: { id: true, vendor_code: true, business_name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async adjustWallet(vendorId, { type = "CREDIT", amount, description, reference_type = "ADMIN_ADJUST" }) {
    const numAmount = Math.abs(Number(amount || 0));
    if (!numAmount) throw new AppError("Amount must be greater than 0", StatusCodes.BAD_REQUEST);

    return prisma.$transaction(async (tx) => {
      const vendor = await tx.vendor.findUnique({ where: { id: vendorId } });
      if (!vendor) throw new AppError("Vendor not found", StatusCodes.NOT_FOUND);
      const delta = type === "DEBIT" ? -numAmount : numAmount;
      const updated = await tx.vendor.update({
        where: { id: vendorId },
        data: { wallet_balance: { increment: delta } },
      });
      const wtx = await tx.walletTransaction.create({
        data: {
          tx_code: genCode("WTX"),
          vendor_id: vendorId,
          type,
          amount: numAmount,
          balance_before: vendor.wallet_balance,
          balance_after: updated.wallet_balance,
          status: "SUCCESS",
          reference_type,
          description: description || `Admin ${type.toLowerCase()} adjustment`,
        },
      });
      return { transaction: wtx, wallet_balance: updated.wallet_balance };
    });
  }

  async issueNote({ vendor_id, order_id, type, amount, gst_amount = 0, reason, issued_by = "Admin" }) {
    const numAmount = Number(amount || 0);
    const numGst = Number(gst_amount || 0);
    const total = numAmount + numGst;
    const prefix = type === "CREDIT_NOTE" ? "CN" : "DN";

    return prisma.$transaction(async (tx) => {
      const note = await tx.vendorNote.create({
        data: {
          note_number: genCode(prefix),
          vendor_id,
          order_id: order_id || null,
          type,
          amount: numAmount,
          gst_amount: numGst,
          reason,
          issued_by,
        },
      });
      const vendor = await tx.vendor.findUnique({ where: { id: vendor_id } });
      const delta = type === "CREDIT_NOTE" ? total : -total;
      const updated = await tx.vendor.update({
        where: { id: vendor_id },
        data: { wallet_balance: { increment: delta } },
      });
      await tx.walletTransaction.create({
        data: {
          tx_code: genCode("WTX"),
          vendor_id,
          type: type === "CREDIT_NOTE" ? "CREDIT" : "DEBIT",
          amount: total,
          balance_before: vendor.wallet_balance,
          balance_after: updated.wallet_balance,
          status: "SUCCESS",
          reference_type: type,
          reference_id: note.id,
          description: `${note.note_number}: ${reason}`,
        },
      });
      return note;
    });
  }

  async listNotes() {
    return prisma.vendorNote.findMany({
      include: { vendor: { select: { id: true, vendor_code: true, business_name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  // ---- COMPLAINTS ----
  async listComplaints(filters = {}) {
    const where = {};
    if (filters.status && filters.status !== "ALL") where.status = filters.status;
    return prisma.vendorComplaint.findMany({
      where,
      include: { vendor: { select: { id: true, vendor_code: true, business_name: true, phone: true } } },
      orderBy: { createdAt: "desc" },
    });
  }

  async updateComplaint(id, data, adminName = "Admin") {
    const existing = await prisma.vendorComplaint.findUnique({ where: { id } });
    if (!existing) throw new AppError("Complaint not found", StatusCodes.NOT_FOUND);
    const timeline = Array.isArray(existing.timeline) ? [...existing.timeline] : [];
    if (data.status && data.status !== existing.status) {
      timeline.push({
        status: data.status,
        note: data.admin_reply || data.resolution_note || `Updated to ${data.status}`,
        by: adminName,
        timestamp: new Date().toISOString(),
      });
    }
    return prisma.vendorComplaint.update({
      where: { id },
      data: {
        status: data.status || existing.status,
        assigned_department: data.assigned_department !== undefined ? data.assigned_department : existing.assigned_department,
        assigned_officer: data.assigned_officer !== undefined ? data.assigned_officer : existing.assigned_officer,
        admin_reply: data.admin_reply !== undefined ? data.admin_reply : existing.admin_reply,
        resolution_note: data.resolution_note !== undefined ? data.resolution_note : existing.resolution_note,
        timeline,
      },
    });
  }

  // ---- REPORTS ----
  async getReports(filters = {}) {
    const [vendors, orders, transactions, notes] = await Promise.all([
      prisma.vendor.findMany({ select: { id: true, vendor_code: true, business_name: true, city: true, state: true, tier: true, total_orders_count: true, total_spent: true, wallet_balance: true } }),
      prisma.vendorOrder.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.walletTransaction.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.vendorNote.findMany({ orderBy: { createdAt: "desc" } }),
    ]);

    const monthFilter = filters?.month && filters.month !== "ALL" ? String(filters.month) : null;
    const activeOrders = orders.filter((o) => {
      if (o.stage === "CANCELLED") return false;
      if (!monthFilter) return true;
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      return key === monthFilter;
    });

    const filteredLedger = monthFilter
      ? transactions.filter((t) => {
          const d = new Date(t.createdAt);
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` === monthFilter;
        })
      : transactions;

    const monthlyMap = {};
    for (const o of orders.filter((x) => x.stage !== "CANCELLED")) {
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!monthlyMap[key]) monthlyMap[key] = { month: key, orders: 0, sales: 0, gst: 0 };
      monthlyMap[key].orders += 1;
      monthlyMap[key].sales = Math.round((monthlyMap[key].sales + Number(o.total_amount || 0)) * 100) / 100;
      monthlyMap[key].gst = Math.round((monthlyMap[key].gst + Number(o.gst_amount || 0)) * 100) / 100;
    }

    const vendorTotals = {};
    for (const o of activeOrders) {
      vendorTotals[o.vendor_id] = vendorTotals[o.vendor_id] || { orders: 0, sales: 0 };
      vendorTotals[o.vendor_id].orders += 1;
      vendorTotals[o.vendor_id].sales = Math.round((vendorTotals[o.vendor_id].sales + Number(o.total_amount || 0)) * 100) / 100;
    }

    const vendorSales = vendors.map((v) => ({
      ...v,
      total_orders_count: monthFilter ? (vendorTotals[v.id]?.orders || 0) : (vendorTotals[v.id]?.orders || 0),
      total_spent: monthFilter ? (vendorTotals[v.id]?.sales || 0) : (vendorTotals[v.id]?.sales || 0),
    })).sort((a, b) => b.total_spent - a.total_spent);

    const cityMap = {};
    const stateMap = {};
    for (const v of vendorSales) {
      const c = v.city || "Unknown";
      const s = v.state || "Unknown";
      cityMap[c] = (cityMap[c] || 0) + Number(v.total_spent || 0);
      stateMap[s] = (stateMap[s] || 0) + Number(v.total_spent || 0);
    }

    return {
      selected_month: monthFilter || "ALL",
      available_months: Object.keys(monthlyMap).sort().reverse(),
      vendor_sales: vendorSales,
      monthly_performance: Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month)),
      city_ranking: Object.entries(cityMap).map(([city, total]) => ({ city, total })).sort((a, b) => b.total - a.total),
      state_ranking: Object.entries(stateMap).map(([state, total]) => ({ state, total })).sort((a, b) => b.total - a.total),
      ledger: filteredLedger,
      notes,
      invoices: activeOrders.map((o) => ({
        invoice_number: o.invoice_number || o.jobsheet_no,
        jobsheet_no: o.jobsheet_no,
        party_name: o.party_name,
        subtotal: o.subtotal,
        gst_amount: o.gst_amount,
        total_amount: o.total_amount,
        date: o.createdAt,
      })),
    };
  }

  // ---- CONTENT, FRANCHISE & SETTINGS ----
  async listFranchiseApps() {
    return prisma.vendorFranchiseApplication.findMany({
      include: { vendor: { select: { id: true, vendor_code: true, business_name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  async updateFranchiseApp(id, data) {
    return prisma.vendorFranchiseApplication.update({
      where: { id },
      data: { status: data.status, admin_remarks: data.admin_remarks },
    });
  }

  async listAnnouncements() { return prisma.vendorAnnouncement.findMany({ orderBy: { createdAt: "desc" } }); }
  async createAnnouncement(data) { return prisma.vendorAnnouncement.create({ data }); }
  async updateAnnouncement(id, data) { return prisma.vendorAnnouncement.update({ where: { id }, data }); }
  async deleteAnnouncement(id) { await prisma.vendorAnnouncement.delete({ where: { id } }); return { deleted: true }; }

  async listTrainingVideos() { return prisma.vendorTrainingVideo.findMany({ orderBy: { sort_order: "asc" } }); }
  async createTrainingVideo(data) { return prisma.vendorTrainingVideo.create({ data }); }
  async updateTrainingVideo(id, data) { return prisma.vendorTrainingVideo.update({ where: { id }, data }); }
  async deleteTrainingVideo(id) { await prisma.vendorTrainingVideo.delete({ where: { id } }); return { deleted: true }; }

  async listSupportDirectory() { return prisma.vendorSupportDirectory.findMany({ orderBy: { department: "asc" } }); }
  async createSupportDirectory(data) { return prisma.vendorSupportDirectory.create({ data }); }
  async updateSupportDirectory(id, data) { return prisma.vendorSupportDirectory.update({ where: { id }, data }); }
  async deleteSupportDirectory(id) { await prisma.vendorSupportDirectory.delete({ where: { id } }); return { deleted: true }; }

  async listNearbyPrinters() { return prisma.vendorNearbyPrinter.findMany({ orderBy: { city: "asc" } }); }
  async createNearbyPrinter(data) { return prisma.vendorNearbyPrinter.create({ data }); }
  async updateNearbyPrinter(id, data) { return prisma.vendorNearbyPrinter.update({ where: { id }, data }); }
  async deleteNearbyPrinter(id) { await prisma.vendorNearbyPrinter.delete({ where: { id } }); return { deleted: true }; }

  async getSettings() {
    let s = await prisma.vendorSystemSettings.findUnique({ where: { id: "default" } });
    if (!s) {
      s = await prisma.vendorSystemSettings.create({
        data: {
          id: "default",
          notification_settings: { email_on_order: true, sms_on_dispatch: true, low_balance_alert: true, whatsapp_updates: true },
          franchise_info: {
            headline: "Partner with RK Printers — Open a Production Franchise",
            investment: "₹15L – ₹35L",
            space_required: "1,000 – 2,500 sq.ft.",
            royalty: "5% monthly",
            highlights: ["Full press setup guidance", "Centralized Astryx-powered order routing", "Bulk raw material discounts", "Dedicated staff training"],
          },
        },
      });
    }
    return s;
  }
  async updateSettings(data) {
    return prisma.vendorSystemSettings.upsert({
      where: { id: "default" },
      create: { id: "default", ...data },
      update: data,
    });
  }
}

export default new AdminVendorService();
