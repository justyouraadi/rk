import bcrypt from "bcryptjs";
import crypto from "crypto";
import { StatusCodes } from "http-status-codes";
import prisma from "../config/db.js";
import { razorpay, ServerConfig } from "../config/index.js";
import { AppError, Utility } from "../utils/index.js";

const SALT_ROUNDS = 10;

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

export const TIER_DISCOUNTS = {
  STANDARD: 0,
  SILVER: 5,
  GOLD: 12,
  PLATINUM: 18,
};

function applyTierDiscount(price, discountPercent) {
  const num = Number(price || 0);
  const disc = Number(discountPercent || 0);
  return Math.round(num * (1 - disc / 100) * 100) / 100;
}

export function computePrice({ rate, vendorTier = "STANDARD", quantity, sides = "SINGLE", lamination = "None", paper_gsm = "" }) {
  const qty = Math.max(1, Number(quantity) || 1);
  const moq = Number(rate?.moq || 1);
  const moq_violated = qty < moq;

  // Only apply automatic tier discount when the rate row is a shared base rate (not already vendor- or tier-specific)
  const discountPercent =
    rate && !rate.vendor_id && !rate.tier
      ? (TIER_DISCOUNTS[String(vendorTier || "STANDARD").toUpperCase()] ?? 0)
      : 0;

  let baseUnitRate = Number(rate?.base_price ?? rate?.unit_rate ?? 10);

  // Quantity slab lookup — ALWAYS sorted ascending; below first slab uses highest (first slab) rate!
  if (Array.isArray(rate?.quantity_slabs) && rate.quantity_slabs.length > 0) {
    const sorted = [...rate.quantity_slabs]
      .filter((s) => s && s.rate != null && s.minQty != null)
      .sort((a, b) => Number(a.minQty) - Number(b.minQty));
    if (sorted.length > 0) {
      const exact = sorted.find(
        (s) => qty >= Number(s.minQty) && (s.maxQty == null || s.maxQty === "" || qty <= Number(s.maxQty))
      );
      if (exact) {
        baseUnitRate = Number(exact.rate);
      } else if (qty < Number(sorted[0].minQty)) {
        // Below lowest slab -> NEVER cheaper than lowest slab!
        baseUnitRate = Math.max(baseUnitRate, Number(sorted[0].rate));
      } else {
        // Above highest slab -> use best (last) slab rate
        baseUnitRate = Number(sorted[sorted.length - 1].rate);
      }
    }
  }

  let unitRate = applyTierDiscount(baseUnitRate, discountPercent);

  // Multipliers for side/lamination/gsm — prefer explicit addon maps from rate row if present
  let addon = 0;
  if (String(sides).toUpperCase() === "DOUBLE" && String(rate?.sides || "SINGLE").toUpperCase() !== "DOUBLE") {
    unitRate = unitRate * 1.45;
  }

  const lamKey = String(lamination || "None").trim();
  const lamAddons = rate?.lamination_addons && typeof rate.lamination_addons === "object" ? rate.lamination_addons : null;
  if (lamAddons && lamAddons[lamKey] != null) {
    addon += Number(lamAddons[lamKey]) || 0;
  } else {
    const lam = lamKey.toLowerCase();
    if (lam.includes("matte") || lam.includes("gloss")) addon += 0.35;
    if (lam.includes("velvet") || lam.includes("soft touch")) addon += 0.85;
    if (lam.includes("spot uv") || lam.includes("foil")) addon += 1.25;
  }

  const gsmKey = String(paper_gsm || "").trim();
  const gsmAddons = rate?.gsm_addons && typeof rate.gsm_addons === "object" ? rate.gsm_addons : null;
  if (gsmAddons && gsmAddons[gsmKey] != null) {
    addon += Number(gsmAddons[gsmKey]) || 0;
  } else if (gsmKey.includes("350") || gsmKey.includes("400")) {
    addon += 0.3;
  }

  const finalUnitRate = Math.round((unitRate + addon) * 100) / 100;
  const subtotal = Math.round(finalUnitRate * qty * 100) / 100;
  const gstPercent = Number(rate?.gst_percent ?? 18);
  const gstAmount = Math.round((subtotal * gstPercent) / 100 * 100) / 100;
  const totalAmount = Math.round((subtotal + gstAmount) * 100) / 100;

  return {
    quantity: qty,
    moq,
    moq_violated,
    vendor_tier: vendorTier,
    tier_discount_percent: discountPercent,
    base_unit_rate: baseUnitRate,
    unit_rate: finalUnitRate,
    subtotal,
    gst_percent: gstPercent,
    gst_amount: gstAmount,
    cgst_amount: Math.round((gstAmount / 2) * 100) / 100,
    sgst_amount: Math.round((gstAmount / 2) * 100) / 100,
    total_amount: totalAmount,
  };
}

class VendorService {
  // ---- AUTH & ACCOUNT ----
  async register(data) {
    const { business_name, owner_name, email, phone, password, gst_number, address, city, state, pincode } = data;
    if (!business_name || !owner_name || !email || !phone || !password) {
      throw new AppError("Business name, owner name, email, phone and password are required", StatusCodes.BAD_REQUEST);
    }

    const existing = await prisma.vendor.findFirst({
      where: { OR: [{ email: email.toLowerCase().trim() }, { phone: phone.trim() }] },
    });
    if (existing) {
      throw new AppError("A vendor with this email or phone already exists", StatusCodes.CONFLICT);
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const count = await prisma.vendor.count();
    const vendor_code = `VND-${String(1001 + count).padStart(4, "0")}`;

    const vendor = await prisma.vendor.create({
      data: {
        vendor_code,
        business_name: business_name.trim(),
        owner_name: owner_name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone.trim(),
        password: hashedPassword,
        gst_number: gst_number || null,
        address: address || null,
        city: city || null,
        state: state || null,
        pincode: pincode || null,
        status: "PENDING",
        tier: "SILVER",
        shop_licence_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      },
    });

    const jwt = await Utility.generateJWT({
      id: vendor.id,
      vendorId: vendor.id,
      email: vendor.email,
      name: vendor.owner_name,
      role: "OWNER",
      type: "VENDOR",
    });

    return { vendor: sanitizeVendor(vendor), actor: { type: "VENDOR", role: "OWNER", name: vendor.owner_name }, jwt };
  }

  async login(email, password) {
    if (!email || !password) {
      throw new AppError("Email and password are required", StatusCodes.BAD_REQUEST);
    }
    const cleanEmail = email.toLowerCase().trim();

    // Try Vendor owner first
    const vendor = await prisma.vendor.findUnique({ where: { email: cleanEmail } });
    if (vendor) {
      const ok = await bcrypt.compare(password, vendor.password);
      if (!ok) throw new AppError("Invalid email or password", StatusCodes.UNAUTHORIZED);
      if (vendor.status === "SUSPENDED" || vendor.status === "REJECTED") {
        throw new AppError(`Your vendor account is ${vendor.status.toLowerCase()}. Please contact support.`, StatusCodes.FORBIDDEN);
      }
      const jwt = await Utility.generateJWT({
        id: vendor.id,
        vendorId: vendor.id,
        email: vendor.email,
        name: vendor.owner_name,
        role: "OWNER",
        type: "VENDOR",
      });
      return {
        vendor: sanitizeVendor(vendor),
        actor: { type: "VENDOR", role: "OWNER", name: vendor.owner_name, email: vendor.email },
        jwt,
      };
    }

    // Try Vendor Staff
    const staff = await prisma.vendorStaff.findUnique({
      where: { email: cleanEmail },
      include: { vendor: true },
    });
    if (staff) {
      if (!staff.is_active) throw new AppError("Staff account is disabled", StatusCodes.FORBIDDEN);
      const ok = await bcrypt.compare(password, staff.password);
      if (!ok) throw new AppError("Invalid email or password", StatusCodes.UNAUTHORIZED);
      if (staff.vendor.status === "SUSPENDED" || staff.vendor.status === "REJECTED") {
        throw new AppError("Parent vendor account is inactive", StatusCodes.FORBIDDEN);
      }
      const jwt = await Utility.generateJWT({
        id: staff.id,
        vendorId: staff.vendor_id,
        email: staff.email,
        name: staff.name,
        role: staff.role,
        type: "VENDOR_STAFF",
      });
      return {
        vendor: sanitizeVendor(staff.vendor),
        actor: { type: "VENDOR_STAFF", staffId: staff.id, role: staff.role, name: staff.name, email: staff.email },
        jwt,
      };
    }

    throw new AppError("Invalid email or password", StatusCodes.UNAUTHORIZED);
  }

  async forgotPassword(email) {
    const cleanEmail = String(email || "").toLowerCase().trim();
    const vendor = await prisma.vendor.findUnique({ where: { email: cleanEmail } });
    if (!vendor) throw new AppError("No vendor account found with this email", StatusCodes.NOT_FOUND);
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    await prisma.vendor.update({
      where: { id: vendor.id },
      data: { reset_otp: otp, reset_otp_expiry: new Date(Date.now() + 15 * 60 * 1000) },
    });
    // Return dev_otp so test flows work even if SMTP isn't configured locally
    return { message: "Password reset OTP generated", email: cleanEmail, otp };
  }

  async resetPassword(email, otp, newPassword) {
    const cleanEmail = String(email || "").toLowerCase().trim();
    const vendor = await prisma.vendor.findUnique({ where: { email: cleanEmail } });
    if (!vendor || vendor.reset_otp !== String(otp).trim()) {
      throw new AppError("Invalid OTP", StatusCodes.BAD_REQUEST);
    }
    if (vendor.reset_otp_expiry && vendor.reset_otp_expiry < new Date()) {
      throw new AppError("OTP has expired", StatusCodes.BAD_REQUEST);
    }
    const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await prisma.vendor.update({
      where: { id: vendor.id },
      data: { password: hashedPassword, reset_otp: null, reset_otp_expiry: null },
    });
    return { message: "Password reset successfully" };
  }

  async changePassword(vendorId, actor, oldPassword, newPassword) {
    if (!newPassword || newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      throw new AppError("New password must be at least 8 characters and include both letters and numbers", StatusCodes.BAD_REQUEST);
    }
    if (actor.type === "VENDOR_STAFF") {
      const staff = await prisma.vendorStaff.findUnique({ where: { id: actor.id } });
      const ok = await bcrypt.compare(oldPassword, staff.password);
      if (!ok) throw new AppError("Current password is incorrect", StatusCodes.BAD_REQUEST);
      await prisma.vendorStaff.update({
        where: { id: actor.id },
        data: { password: await bcrypt.hash(newPassword, SALT_ROUNDS) },
      });
      return { message: "Staff password updated" };
    }
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    const ok = await bcrypt.compare(oldPassword, vendor.password);
    if (!ok) throw new AppError("Current password is incorrect", StatusCodes.BAD_REQUEST);
    await prisma.vendor.update({
      where: { id: vendorId },
      data: { password: await bcrypt.hash(newPassword, SALT_ROUNDS) },
    });
    return { message: "Password updated successfully" };
  }

  async getProfile(vendorId) {
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) throw new AppError("Vendor not found", StatusCodes.NOT_FOUND);
    return sanitizeVendor(vendor);
  }

  async updateProfile(vendorId, data) {
    const allowed = [
      "business_name", "owner_name", "phone", "gst_number", "address",
      "city", "state", "pincode", "low_balance_threshold", "profile_image",
      "invoice_prefix", "invoice_footer", "invoice_business_name", "invoice_gst", "invoice_address",
    ];
    const updateData = {};
    for (const k of allowed) {
      if (data[k] !== undefined) updateData[k] = data[k];
    }
    const vendor = await prisma.vendor.update({ where: { id: vendorId }, data: updateData });
    return sanitizeVendor(vendor);
  }

  // ---- STAFF MANAGEMENT ----
  async listStaff(vendorId) {
    return prisma.vendorStaff.findMany({
      where: { vendor_id: vendorId },
      select: { id: true, name: true, email: true, phone: true, role: true, permissions: true, is_active: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async createStaff(vendorId, data) {
    const { name, email, phone, password, role, permissions } = data;
    if (!name || !email || !password) {
      throw new AppError("Name, email and password are required", StatusCodes.BAD_REQUEST);
    }
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const staff = await prisma.vendorStaff.create({
      data: {
        vendor_id: vendorId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        phone: phone || null,
        password: hashedPassword,
        role: role || "OPERATOR",
        permissions: permissions || null,
      },
      select: { id: true, name: true, email: true, phone: true, role: true, permissions: true, is_active: true, createdAt: true },
    });
    return staff;
  }

  async updateStaff(vendorId, staffId, data) {
    const updateData = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.role !== undefined) updateData.role = data.role;
    if (data.permissions !== undefined) updateData.permissions = data.permissions;
    if (data.is_active !== undefined) updateData.is_active = Boolean(data.is_active);
    if (data.password) updateData.password = await bcrypt.hash(data.password, SALT_ROUNDS);

    return prisma.vendorStaff.update({
      where: { id: staffId, vendor_id: vendorId },
      data: updateData,
      select: { id: true, name: true, email: true, phone: true, role: true, permissions: true, is_active: true, createdAt: true },
    });
  }

  async deleteStaff(vendorId, staffId) {
    await prisma.vendorStaff.delete({ where: { id: staffId, vendor_id: vendorId } });
    return { deleted: true };
  }

  // ---- DASHBOARD ----
  async getDashboard(vendorId) {
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalOrders,
      monthOrders,
      recentOrders,
      announcements,
      allVendorsForRank,
    ] = await Promise.all([
      prisma.vendorOrder.count({ where: { vendor_id: vendorId, stage: { not: "CANCELLED" } } }),
      prisma.vendorOrder.findMany({ where: { vendor_id: vendorId, stage: { not: "CANCELLED" }, createdAt: { gte: startOfMonth } } }),
      prisma.vendorOrder.findMany({ where: { vendor_id: vendorId }, orderBy: { createdAt: "desc" }, take: 8 }),
      prisma.vendorAnnouncement.findMany({ where: { is_active: true }, orderBy: { createdAt: "desc" }, take: 6 }),
      prisma.vendor.findMany({
        select: { id: true, city: true, state: true, total_spent: true, total_orders_count: true },
      }),
    ]);

    const monthRevenue = monthOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const activeOrdersCount = recentOrders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.stage)).length;

    // City & State ranking
    const cityPeers = allVendorsForRank
      .filter((v) => v.city && vendor.city && v.city.toLowerCase() === vendor.city.toLowerCase())
      .sort((a, b) => b.total_spent - a.total_spent);
    const statePeers = allVendorsForRank
      .filter((v) => v.state && vendor.state && v.state.toLowerCase() === vendor.state.toLowerCase())
      .sort((a, b) => b.total_spent - a.total_spent);

    const cityRank = Math.max(1, cityPeers.findIndex((v) => v.id === vendorId) + 1);
    const stateRank = Math.max(1, statePeers.findIndex((v) => v.id === vendorId) + 1);

    let activityLevel = "New";
    if (monthOrders.length >= 20) activityLevel = "Power Partner";
    else if (monthOrders.length >= 10) activityLevel = "High";
    else if (monthOrders.length >= 3) activityLevel = "Active";
    else if (monthOrders.length >= 1) activityLevel = "Growing";

    return {
      vendor: sanitizeVendor(vendor),
      wallet_balance: vendor.wallet_balance,
      low_balance: vendor.wallet_balance < vendor.low_balance_threshold,
      low_balance_threshold: vendor.low_balance_threshold,
      monthly_summary: {
        orders_count: monthOrders.length,
        total_amount: Math.round(monthRevenue * 100) / 100,
        active_orders: activeOrdersCount,
        total_orders: totalOrders,
      },
      ranking: {
        city: vendor.city || "N/A",
        city_rank: cityRank,
        city_total: Math.max(1, cityPeers.length),
        state: vendor.state || "N/A",
        state_rank: stateRank,
        state_total: Math.max(1, statePeers.length),
      },
      activity_level: activityLevel,
      recent_orders: recentOrders,
      announcements,
    };
  }

  // ---- RATES & CATALOGUE ----
  async listRates(vendorId, vendorTier, filters = {}) {
    const where = {
      is_active: true,
      OR: [
        { vendor_id: vendorId },
        { vendor_id: null, tier: vendorTier },
        { vendor_id: null, tier: null },
      ],
    };
    if (filters.category) where.category_name = filters.category;
    if (filters.search) {
      where.AND = [
        {
          OR: [
            { product_name: { contains: filters.search, mode: "insensitive" } },
            { category_name: { contains: filters.search, mode: "insensitive" } },
          ],
        },
      ];
    }
    const rates = await prisma.vendorProductRate.findMany({
      where,
      orderBy: [{ category_name: "asc" }, { product_name: "asc" }],
    });

    const discountPercent = TIER_DISCOUNTS[String(vendorTier || "STANDARD").toUpperCase()] ?? 0;
    return rates.map((r) => {
      const applies = !r.vendor_id && !r.tier && discountPercent > 0;
      const effective_price = applies ? applyTierDiscount(r.base_price, discountPercent) : r.base_price;
      const effective_slabs = Array.isArray(r.quantity_slabs)
        ? r.quantity_slabs.map((s) => ({
            ...s,
            base_rate: s.rate,
            rate: applies ? applyTierDiscount(s.rate, discountPercent) : s.rate,
          }))
        : r.quantity_slabs;
      return {
        ...r,
        applied_tier: vendorTier || "STANDARD",
        tier_discount_percent: applies ? discountPercent : 0,
        effective_price,
        quantity_slabs: effective_slabs,
      };
    });
  }

  async calculatePrice(vendorId, vendorTier, payload) {
    let rate = null;
    if (payload.rate_id) {
      rate = await prisma.vendorProductRate.findUnique({ where: { id: payload.rate_id } });
    }
    if (!rate && payload.product_name) {
      rate = await prisma.vendorProductRate.findFirst({
        where: {
          product_name: payload.product_name,
          is_active: true,
          OR: [
            { vendor_id: vendorId },
            { vendor_id: null, tier: vendorTier },
            { vendor_id: null, tier: null },
          ],
        },
      });
    }
    return computePrice({
      rate: rate || { base_price: payload.unit_rate || 5, gst_percent: 18 },
      vendorTier,
      quantity: payload.quantity || 100,
      sides: payload.sides || "SINGLE",
      lamination: payload.lamination || "None",
      paper_gsm: payload.paper_gsm || "",
    });
  }

  // ---- ORDERS ----
  async createOrder(vendorId, actor, data) {
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) throw new AppError("Vendor not found", StatusCodes.NOT_FOUND);
    if (vendor.status !== "ACTIVE") {
      throw new AppError("Your vendor account must be approved (ACTIVE) before placing orders", StatusCodes.FORBIDDEN);
    }

    const pricing = await this.calculatePrice(vendorId, vendor.tier, data);
    // Enforce MOQ
    if (pricing.moq_violated) {
      throw new AppError(
        `Minimum order quantity (MOQ) for ${data.product_name} is ${pricing.moq} pcs. You entered ${pricing.quantity} pcs.`,
        StatusCodes.BAD_REQUEST
      );
    }
    if (vendor.wallet_balance < pricing.total_amount) {
      throw new AppError(
        `Insufficient wallet balance (₹${vendor.wallet_balance.toFixed(2)}). Required: ₹${pricing.total_amount.toFixed(2)}. Please add money via Razorpay.`,
        StatusCodes.BAD_REQUEST
      );
    }

    const jobsheet_no = genCode("JS");
    const invoice_number = `${vendor.invoice_prefix || "VINV"}-${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();

    const result = await prisma.$transaction(async (tx) => {
      const updatedVendor = await tx.vendor.update({
        where: { id: vendorId },
        data: {
          wallet_balance: { decrement: pricing.total_amount },
          total_orders_count: { increment: 1 },
          total_spent: { increment: pricing.total_amount },
        },
      });

      const order = await tx.vendorOrder.create({
        data: {
          jobsheet_no,
          vendor_id: vendorId,
          created_by_staff_id: actor?.staffId || null,
          party_name: data.party_name || vendor.business_name,
          category_name: data.category_name || "Printing",
          sub_category_name: data.sub_category_name || null,
          product_id: data.product_id || null,
          product_name: data.product_name,
          variant: data.variant || null,
          size: data.size || null,
          paper_gsm: data.paper_gsm || null,
          lamination: data.lamination || null,
          sides: data.sides || "SINGLE",
          quantity: pricing.quantity,
          unit_rate: pricing.unit_rate,
          subtotal: pricing.subtotal,
          gst_percent: pricing.gst_percent,
          gst_amount: pricing.gst_amount,
          total_amount: pricing.total_amount,
          privacy_packing: Boolean(data.privacy_packing),
          design_file_url: data.design_file_url || null,
          design_file_name: data.design_file_name || null,
          delivery_address: data.delivery_address || [vendor.address, vendor.city, vendor.state, vendor.pincode].filter(Boolean).join(", ") || null,
          notes: data.notes || null,
          stage: "PLACED",
          invoice_number,
          expected_delivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
          timeline: [
            {
              stage: "PLACED",
              note: `Order placed by ${actor?.name || vendor.owner_name}. Amount ₹${pricing.total_amount.toFixed(2)} debited from wallet.`,
              by: actor?.name || vendor.owner_name,
              timestamp: nowIso,
            },
          ],
        },
      });

      await tx.walletTransaction.create({
        data: {
          tx_code: genCode("WTX"),
          vendor_id: vendorId,
          type: "DEBIT",
          amount: pricing.total_amount,
          balance_before: vendor.wallet_balance,
          balance_after: updatedVendor.wallet_balance,
          status: "SUCCESS",
          reference_type: "ORDER_DEBIT",
          reference_id: order.id,
          description: `Order debit for ${jobsheet_no} (${data.product_name} × ${pricing.quantity})`,
        },
      });

      return { order, wallet_balance: updatedVendor.wallet_balance };
    });

    return result;
  }

  async listOrders(vendorId, filters = {}) {
    const where = { vendor_id: vendorId };
    if (filters.stage && filters.stage !== "ALL") where.stage = filters.stage;
    if (filters.search) {
      where.OR = [
        { jobsheet_no: { contains: filters.search, mode: "insensitive" } },
        { party_name: { contains: filters.search, mode: "insensitive" } },
        { product_name: { contains: filters.search, mode: "insensitive" } },
      ];
    }
    if (filters.from || filters.to) {
      where.createdAt = {};
      if (filters.from) where.createdAt.gte = new Date(filters.from);
      if (filters.to) {
        const end = new Date(filters.to);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }
    return prisma.vendorOrder.findMany({ where, orderBy: { createdAt: "desc" } });
  }

  async getOrderById(vendorId, orderId) {
    const order = await prisma.vendorOrder.findFirst({ where: { id: orderId, vendor_id: vendorId } });
    if (!order) throw new AppError("Order not found", StatusCodes.NOT_FOUND);
    return order;
  }

  // ---- WALLET (Razorpay Only) ----
  async createWalletRazorpayOrder(vendorId, amount) {
    const numAmount = Number(amount);
    if (!numAmount || numAmount < 100) {
      throw new AppError("Minimum wallet top-up is ₹100", StatusCodes.BAD_REQUEST);
    }
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(numAmount * 100),
      currency: "INR",
      receipt: genCode("WLT"),
      notes: { vendor_id: vendorId, purpose: "VENDOR_WALLET_TOPUP" },
    });

    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    // Create PENDING wallet transaction so incomplete/failed payments are always visible in ledger & admin
    await prisma.walletTransaction.create({
      data: {
        tx_code: genCode("WTX"),
        vendor_id: vendorId,
        type: "CREDIT",
        amount: numAmount,
        balance_before: vendor?.wallet_balance || 0,
        balance_after: vendor?.wallet_balance || 0,
        status: "PENDING",
        reference_type: "RAZORPAY_TOPUP",
        razorpay_order_id: rzpOrder.id,
        description: `Razorpay wallet top-up initiated (${rzpOrder.id})`,
      },
    });

    return {
      razorpay_order_id: rzpOrder.id,
      amount: numAmount,
      amount_paise: rzpOrder.amount,
      currency: rzpOrder.currency,
      key_id: ServerConfig.Razorpay.KEY_ID,
    };
  }

  async markWalletPaymentFailed(vendorId, { razorpay_order_id, razorpay_payment_id, reason }) {
    const existing = razorpay_order_id
      ? await prisma.walletTransaction.findFirst({ where: { vendor_id: vendorId, razorpay_order_id } })
      : null;
    if (existing) {
      return prisma.walletTransaction.update({
        where: { id: existing.id },
        data: {
          status: "FAILED",
          razorpay_payment_id: razorpay_payment_id || existing.razorpay_payment_id,
          description: `Payment failed: ${reason || "Cancelled or declined by user"}`,
        },
      });
    }
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    return prisma.walletTransaction.create({
      data: {
        tx_code: genCode("WTX"),
        vendor_id: vendorId,
        type: "CREDIT",
        amount: 0,
        balance_before: vendor?.wallet_balance || 0,
        balance_after: vendor?.wallet_balance || 0,
        status: "FAILED",
        reference_type: "RAZORPAY_TOPUP",
        razorpay_order_id: razorpay_order_id || null,
        razorpay_payment_id: razorpay_payment_id || null,
        description: `Payment failed: ${reason || "Cancelled or declined"}`,
      },
    });
  }

  async verifyWalletRazorpayPayment(vendorId, { razorpay_order_id, razorpay_payment_id, razorpay_signature, amount }) {
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new AppError("Missing Razorpay payment verification fields", StatusCodes.BAD_REQUEST);
    }

    const expected = crypto
      .createHmac("sha256", ServerConfig.Razorpay.KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (expected !== razorpay_signature) {
      throw new AppError("Invalid payment signature", StatusCodes.BAD_REQUEST);
    }

    const existing = await prisma.walletTransaction.findFirst({
      where: { razorpay_payment_id, status: "SUCCESS" },
    });
    if (existing) {
      const v = await prisma.vendor.findUnique({ where: { id: vendorId } });
      return { transaction: existing, wallet_balance: v.wallet_balance, already_processed: true };
    }

    const creditAmount = Number(amount);
    const result = await prisma.$transaction(async (tx) => {
      const vendor = await tx.vendor.findUnique({ where: { id: vendorId } });
      const updated = await tx.vendor.update({
        where: { id: vendorId },
        data: { wallet_balance: { increment: creditAmount } },
      });
      const pendingTx = await tx.walletTransaction.findFirst({
        where: { vendor_id: vendorId, razorpay_order_id, status: "PENDING" },
      });
      const wtx = pendingTx
        ? await tx.walletTransaction.update({
            where: { id: pendingTx.id },
            data: {
              amount: creditAmount,
              balance_before: vendor.wallet_balance,
              balance_after: updated.wallet_balance,
              status: "SUCCESS",
              razorpay_payment_id,
              description: `Wallet top-up via Razorpay (${razorpay_payment_id})`,
            },
          })
        : await tx.walletTransaction.create({
            data: {
              tx_code: genCode("WTX"),
              vendor_id: vendorId,
              type: "CREDIT",
              amount: creditAmount,
              balance_before: vendor.wallet_balance,
              balance_after: updated.wallet_balance,
              status: "SUCCESS",
              reference_type: "RAZORPAY_TOPUP",
              razorpay_order_id,
              razorpay_payment_id,
              description: `Wallet top-up via Razorpay (${razorpay_payment_id})`,
            },
          });
      return { transaction: wtx, wallet_balance: updated.wallet_balance };
    });

    return result;
  }

  async listWalletTransactions(vendorId) {
    return prisma.walletTransaction.findMany({
      where: { vendor_id: vendorId },
      orderBy: { createdAt: "desc" },
    });
  }

  // ---- REPORTS ----
  async getReports(vendorId) {
    const [orders, transactions, notes] = await Promise.all([
      prisma.vendorOrder.findMany({ where: { vendor_id: vendorId }, orderBy: { createdAt: "desc" } }),
      prisma.walletTransaction.findMany({ where: { vendor_id: vendorId }, orderBy: { createdAt: "desc" } }),
      prisma.vendorNote.findMany({ where: { vendor_id: vendorId }, orderBy: { createdAt: "desc" } }),
    ]);

    const activeOrders = orders.filter((o) => o.stage !== "CANCELLED");
    const monthlyMap = {};
    for (const o of activeOrders) {
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!monthlyMap[key]) monthlyMap[key] = { month: key, orders: 0, sales: 0, gst: 0 };
      monthlyMap[key].orders += 1;
      monthlyMap[key].sales = Math.round((monthlyMap[key].sales + Number(o.total_amount || 0)) * 100) / 100;
      monthlyMap[key].gst = Math.round((monthlyMap[key].gst + Number(o.gst_amount || 0)) * 100) / 100;
    }

    const invoices = activeOrders.map((o) => ({
      invoice_number: o.invoice_number || o.jobsheet_no,
      jobsheet_no: o.jobsheet_no,
      party_name: o.party_name,
      product_name: o.product_name,
      subtotal: o.subtotal,
      gst_percent: o.gst_percent,
      gst_amount: o.gst_amount,
      total_amount: o.total_amount,
      date: o.createdAt,
      stage: o.stage,
    }));

    return {
      monthly_sales: Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month)),
      ledger: transactions,
      notes,
      invoices,
    };
  }

  // ---- COMPLAINTS & SUPPORT ----
  async createComplaint(vendorId, data) {
    const ticket_no = genCode("TKT");
    return prisma.vendorComplaint.create({
      data: {
        ticket_no,
        vendor_id: vendorId,
        order_id: data.order_id || null,
        jobsheet_no: data.jobsheet_no || null,
        type: data.type || "REPRINT",
        subject: data.subject,
        description: data.description,
        attachment_url: data.attachment_url || null,
        status: "OPEN",
        timeline: [{ status: "OPEN", note: "Complaint submitted by vendor", timestamp: new Date().toISOString() }],
      },
    });
  }

  async listComplaints(vendorId) {
    return prisma.vendorComplaint.findMany({
      where: { vendor_id: vendorId },
      orderBy: { createdAt: "desc" },
    });
  }

  async submitComplaintFeedback(vendorId, complaintId, { rating, feedback }) {
    const complaint = await prisma.vendorComplaint.findFirst({
      where: { id: complaintId, vendor_id: vendorId },
    });
    if (!complaint) throw new AppError("Complaint not found", StatusCodes.NOT_FOUND);
    if (!["RESOLVED", "CLOSED"].includes(complaint.status)) {
      throw new AppError("Feedback rating can only be submitted after the complaint is resolved or closed.", StatusCodes.BAD_REQUEST);
    }
    return prisma.vendorComplaint.update({
      where: { id: complaintId, vendor_id: vendorId },
      data: { rating: Math.min(5, Math.max(1, Number(rating))), feedback },
    });
  }

  async getSupportResources() {
    const [directory, videos, announcements, nearby_printers, settings] = await Promise.all([
      prisma.vendorSupportDirectory.findMany({ where: { is_active: true }, orderBy: { department: "asc" } }),
      prisma.vendorTrainingVideo.findMany({ where: { is_active: true }, orderBy: { sort_order: "asc" } }),
      prisma.vendorAnnouncement.findMany({ where: { is_active: true }, orderBy: { createdAt: "desc" } }),
      prisma.vendorNearbyPrinter.findMany({ where: { is_active: true }, orderBy: { city: "asc" } }),
      prisma.vendorSystemSettings.findUnique({ where: { id: "default" } }),
    ]);
    return { directory, videos, announcements, nearby_printers, franchise_info: settings?.franchise_info || null };
  }

  // ---- FRANCHISE ----
  async applyFranchise(vendorId, data) {
    const existingActive = await prisma.vendorFranchiseApplication.findFirst({
      where: { vendor_id: vendorId, status: { in: ["PENDING", "UNDER_REVIEW"] } },
    });
    if (existingActive) {
      throw new AppError(
        `You already have an active application (${existingActive.application_no}) with status ${existingActive.status}. Please wait for review before re-applying.`,
        StatusCodes.BAD_REQUEST
      );
    }
    const application_no = genCode("FRN");
    return prisma.vendorFranchiseApplication.create({
      data: {
        application_no,
        vendor_id: vendorId,
        business_name: data.business_name,
        contact_name: data.contact_name,
        phone: data.phone,
        email: data.email,
        city: data.city,
        state: data.state,
        address: data.address || null,
        space_sqft: data.space_sqft || null,
        investment_budget: data.investment_budget || null,
        existing_machines: data.existing_machines || null,
        experience_years: data.experience_years || null,
        notes: data.notes || null,
        status: "PENDING",
      },
    });
  }

  async listFranchiseApps(vendorId) {
    return prisma.vendorFranchiseApplication.findMany({
      where: { vendor_id: vendorId },
      orderBy: { createdAt: "desc" },
    });
  }

  // ---- VENDOR SHOP SOFTWARE ----
  async listShopCategories(vendorId) {
    return prisma.vendorShopCategory.findMany({ where: { vendor_id: vendorId }, orderBy: { name: "asc" } });
  }
  async createShopCategory(vendorId, data) {
    return prisma.vendorShopCategory.create({
      data: { vendor_id: vendorId, name: data.name, description: data.description || null },
    });
  }
  async deleteShopCategory(vendorId, id) {
    await prisma.vendorShopCategory.delete({ where: { id, vendor_id: vendorId } });
    return { deleted: true };
  }

  async listShopProducts(vendorId) {
    return prisma.vendorShopProduct.findMany({
      where: { vendor_id: vendorId },
      include: { category: true },
      orderBy: { name: "asc" },
    });
  }
  async createShopProduct(vendorId, data) {
    return prisma.vendorShopProduct.create({
      data: {
        vendor_id: vendorId,
        category_id: data.category_id || null,
        name: data.name,
        unit: data.unit || "pcs",
        rate: Number(data.rate || 0),
        gst_percent: Number(data.gst_percent ?? 18),
        description: data.description || null,
      },
    });
  }
  async updateShopProduct(vendorId, id, data) {
    return prisma.vendorShopProduct.update({
      where: { id, vendor_id: vendorId },
      data: {
        name: data.name,
        category_id: data.category_id || null,
        unit: data.unit,
        rate: data.rate !== undefined ? Number(data.rate) : undefined,
        gst_percent: data.gst_percent !== undefined ? Number(data.gst_percent) : undefined,
        description: data.description,
      },
    });
  }
  async deleteShopProduct(vendorId, id) {
    await prisma.vendorShopProduct.delete({ where: { id, vendor_id: vendorId } });
    return { deleted: true };
  }

  async listShopOrders(vendorId) {
    return prisma.vendorShopOrder.findMany({ where: { vendor_id: vendorId }, orderBy: { createdAt: "desc" } });
  }
  async createShopOrder(vendorId, data) {
    const items = Array.isArray(data.items) ? data.items : [];
    const subtotal = items.reduce((s, it) => s + Number(it.qty || 1) * Number(it.rate || 0), 0);
    const gst_amount = items.reduce(
      (s, it) => s + (Number(it.qty || 1) * Number(it.rate || 0) * Number(it.gst_percent ?? 18)) / 100,
      0
    );
    const total_amount = Math.round((subtotal + gst_amount) * 100) / 100;
    return prisma.vendorShopOrder.create({
      data: {
        vendor_id: vendorId,
        jobsheet_no: genCode("SJS"),
        customer_name: data.customer_name,
        customer_phone: data.customer_phone || null,
        customer_email: data.customer_email || null,
        items,
        subtotal: Math.round(subtotal * 100) / 100,
        gst_amount: Math.round(gst_amount * 100) / 100,
        total_amount,
        paid_amount: Number(data.paid_amount || 0),
        status: data.status || "PENDING",
        notes: data.notes || null,
      },
    });
  }
  async updateShopOrderStatus(vendorId, id, status) {
    return prisma.vendorShopOrder.update({
      where: { id, vendor_id: vendorId },
      data: { status },
    });
  }

  async renewLicence(vendorId, months = 12) {
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    const cost = months >= 12 ? 999 : 199 * months;
    if (vendor.wallet_balance < cost) {
      throw new AppError(`Insufficient wallet balance (₹${vendor.wallet_balance}). Renewal costs ₹${cost}.`, StatusCodes.BAD_REQUEST);
    }
    const baseDate = vendor.shop_licence_expires_at && vendor.shop_licence_expires_at > new Date()
      ? vendor.shop_licence_expires_at
      : new Date();
    const newExpiry = new Date(baseDate.getTime() + months * 30 * 24 * 60 * 60 * 1000);

    return prisma.$transaction(async (tx) => {
      const updated = await tx.vendor.update({
        where: { id: vendorId },
        data: { wallet_balance: { decrement: cost }, shop_licence_expires_at: newExpiry },
      });
      await tx.walletTransaction.create({
        data: {
          tx_code: genCode("WTX"),
          vendor_id: vendorId,
          type: "DEBIT",
          amount: cost,
          balance_before: vendor.wallet_balance,
          balance_after: updated.wallet_balance,
          status: "SUCCESS",
          reference_type: "LICENCE_RENEWAL",
          description: `Shop software licence renewed for ${months} months`,
        },
      });
      return sanitizeVendor(updated);
    });
  }

  async buySmsCredits(vendorId, credits = 500) {
    const qty = Number(credits) || 500;
    const cost = Math.round(qty * 0.25); // ₹0.25 per SMS
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (vendor.wallet_balance < cost) {
      throw new AppError(`Insufficient wallet balance. ${qty} SMS credits cost ₹${cost}.`, StatusCodes.BAD_REQUEST);
    }
    return prisma.$transaction(async (tx) => {
      const updated = await tx.vendor.update({
        where: { id: vendorId },
        data: { wallet_balance: { decrement: cost }, sms_credits: { increment: qty } },
      });
      await tx.walletTransaction.create({
        data: {
          tx_code: genCode("WTX"),
          vendor_id: vendorId,
          type: "DEBIT",
          amount: cost,
          balance_before: vendor.wallet_balance,
          balance_after: updated.wallet_balance,
          status: "SUCCESS",
          reference_type: "SMS_CREDITS",
          description: `Purchased ${qty} SMS credits`,
        },
      });
      return sanitizeVendor(updated);
    });
  }
}

export default new VendorService();
