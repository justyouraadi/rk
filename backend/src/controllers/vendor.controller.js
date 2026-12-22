import { StatusCodes } from "http-status-codes";
import VendorService from "../services/vendor.service.js";
import { SuccessResponse, ErrorResponse } from "../utils/index.js";

function handle(fn, successStatus = StatusCodes.OK, successMsg = "Success") {
  return async (req, res) => {
    try {
      const data = await fn(req, res);
      return res.status(successStatus).json({ ...SuccessResponse, message: successMsg, data });
    } catch (error) {
      return res.status(error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR).json({
        ...ErrorResponse,
        message: error.message || "Request failed",
        error: error.explanation || error.message,
      });
    }
  };
}

export default {
  register: handle((req) => VendorService.register(req.body), StatusCodes.CREATED, "Vendor registered successfully"),
  login: handle((req) => VendorService.login(req.body.email, req.body.password), StatusCodes.OK, "Logged in successfully"),
  forgotPassword: handle((req) => VendorService.forgotPassword(req.body.email), StatusCodes.OK, "OTP sent"),
  resetPassword: handle((req) => VendorService.resetPassword(req.body.email, req.body.otp, req.body.newPassword), StatusCodes.OK, "Password reset successfully"),
  changePassword: handle((req) => VendorService.changePassword(req.vendor.id, req.vendorActor, req.body.oldPassword, req.body.newPassword), StatusCodes.OK, "Password changed"),
  getProfile: handle((req) => VendorService.getProfile(req.vendor.id), StatusCodes.OK, "Profile loaded"),
  updateProfile: handle((req) => VendorService.updateProfile(req.vendor.id, req.body), StatusCodes.OK, "Profile updated"),

  listStaff: handle((req) => VendorService.listStaff(req.vendor.id), StatusCodes.OK, "Staff list loaded"),
  createStaff: handle((req) => VendorService.createStaff(req.vendor.id, req.body), StatusCodes.CREATED, "Staff created"),
  updateStaff: handle((req) => VendorService.updateStaff(req.vendor.id, req.params.id, req.body), StatusCodes.OK, "Staff updated"),
  deleteStaff: handle((req) => VendorService.deleteStaff(req.vendor.id, req.params.id), StatusCodes.OK, "Staff deleted"),

  getDashboard: handle((req) => VendorService.getDashboard(req.vendor.id), StatusCodes.OK, "Dashboard loaded"),

  listRates: handle((req) => VendorService.listRates(req.vendor.id, req.vendor.tier, req.query), StatusCodes.OK, "Rates loaded"),
  calculatePrice: handle((req) => VendorService.calculatePrice(req.vendor.id, req.vendor.tier, req.body), StatusCodes.OK, "Price calculated"),

  createOrder: handle((req) => VendorService.createOrder(req.vendor.id, req.vendorActor, req.body), StatusCodes.CREATED, "Order placed successfully"),
  listOrders: handle((req) => VendorService.listOrders(req.vendor.id, req.query), StatusCodes.OK, "Orders loaded"),
  getOrderById: handle((req) => VendorService.getOrderById(req.vendor.id, req.params.id), StatusCodes.OK, "Order loaded"),

  createWalletOrder: handle((req) => VendorService.createWalletRazorpayOrder(req.vendor.id, req.body.amount), StatusCodes.CREATED, "Razorpay order created"),
  verifyWalletPayment: handle((req) => VendorService.verifyWalletRazorpayPayment(req.vendor.id, req.body), StatusCodes.OK, "Wallet recharged successfully"),
  markWalletPaymentFailed: handle((req) => VendorService.markWalletPaymentFailed(req.vendor.id, req.body), StatusCodes.OK, "Payment failure recorded"),
  listWalletTransactions: handle((req) => VendorService.listWalletTransactions(req.vendor.id), StatusCodes.OK, "Transactions loaded"),

  getReports: handle((req) => VendorService.getReports(req.vendor.id), StatusCodes.OK, "Reports loaded"),

  createComplaint: handle((req) => VendorService.createComplaint(req.vendor.id, req.body), StatusCodes.CREATED, "Complaint submitted"),
  listComplaints: handle((req) => VendorService.listComplaints(req.vendor.id), StatusCodes.OK, "Complaints loaded"),
  submitComplaintFeedback: handle((req) => VendorService.submitComplaintFeedback(req.vendor.id, req.params.id, req.body), StatusCodes.OK, "Feedback submitted"),

  getSupportResources: handle(() => VendorService.getSupportResources(), StatusCodes.OK, "Support resources loaded"),

  applyFranchise: handle((req) => VendorService.applyFranchise(req.vendor.id, req.body), StatusCodes.CREATED, "Franchise application submitted"),
  listFranchiseApps: handle((req) => VendorService.listFranchiseApps(req.vendor.id), StatusCodes.OK, "Franchise applications loaded"),

  listShopCategories: handle((req) => VendorService.listShopCategories(req.vendor.id)),
  createShopCategory: handle((req) => VendorService.createShopCategory(req.vendor.id, req.body), StatusCodes.CREATED),
  deleteShopCategory: handle((req) => VendorService.deleteShopCategory(req.vendor.id, req.params.id)),

  listShopProducts: handle((req) => VendorService.listShopProducts(req.vendor.id)),
  createShopProduct: handle((req) => VendorService.createShopProduct(req.vendor.id, req.body), StatusCodes.CREATED),
  updateShopProduct: handle((req) => VendorService.updateShopProduct(req.vendor.id, req.params.id, req.body)),
  deleteShopProduct: handle((req) => VendorService.deleteShopProduct(req.vendor.id, req.params.id)),

  listShopOrders: handle((req) => VendorService.listShopOrders(req.vendor.id)),
  createShopOrder: handle((req) => VendorService.createShopOrder(req.vendor.id, req.body), StatusCodes.CREATED),
  updateShopOrderStatus: handle((req) => VendorService.updateShopOrderStatus(req.vendor.id, req.params.id, req.body.status)),

  renewLicence: handle((req) => VendorService.renewLicence(req.vendor.id, Number(req.body.months || 12)), StatusCodes.OK, "Licence renewed"),
  buySmsCredits: handle((req) => VendorService.buySmsCredits(req.vendor.id, Number(req.body.credits || 500)), StatusCodes.OK, "SMS credits added"),
};
