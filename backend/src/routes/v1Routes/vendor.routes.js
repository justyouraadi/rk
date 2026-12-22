import express from "express";
import VendorController from "../../controllers/vendor.controller.js";
import { authenticateVendor } from "../../middlewares/auth.middleware.js";

const router = express.Router();

// Public Auth Routes
router.post("/auth/register", VendorController.register);
router.post("/auth/login", VendorController.login);
router.post("/auth/forgot-password", VendorController.forgotPassword);
router.post("/auth/reset-password", VendorController.resetPassword);

// Protected Vendor Routes
router.use(authenticateVendor);

router.get("/profile", VendorController.getProfile);
router.put("/profile", VendorController.updateProfile);
router.post("/auth/change-password", VendorController.changePassword);

router.get("/staff", VendorController.listStaff);
router.post("/staff", VendorController.createStaff);
router.put("/staff/:id", VendorController.updateStaff);
router.delete("/staff/:id", VendorController.deleteStaff);

router.get("/dashboard", VendorController.getDashboard);

router.get("/rates", VendorController.listRates);
router.post("/rates/calculate", VendorController.calculatePrice);

router.get("/orders", VendorController.listOrders);
router.post("/orders", VendorController.createOrder);
router.get("/orders/:id", VendorController.getOrderById);

router.get("/wallet/transactions", VendorController.listWalletTransactions);
router.post("/wallet/razorpay/order", VendorController.createWalletOrder);
router.post("/wallet/razorpay/verify", VendorController.verifyWalletPayment);
router.post("/wallet/razorpay/failed", VendorController.markWalletPaymentFailed);

router.get("/reports", VendorController.getReports);

router.get("/complaints", VendorController.listComplaints);
router.post("/complaints", VendorController.createComplaint);
router.post("/complaints/:id/feedback", VendorController.submitComplaintFeedback);

router.get("/support/resources", VendorController.getSupportResources);

router.get("/franchise/applications", VendorController.listFranchiseApps);
router.post("/franchise/apply", VendorController.applyFranchise);

// Vendor Shop Software
router.get("/shop/categories", VendorController.listShopCategories);
router.post("/shop/categories", VendorController.createShopCategory);
router.delete("/shop/categories/:id", VendorController.deleteShopCategory);

router.get("/shop/products", VendorController.listShopProducts);
router.post("/shop/products", VendorController.createShopProduct);
router.put("/shop/products/:id", VendorController.updateShopProduct);
router.delete("/shop/products/:id", VendorController.deleteShopProduct);

router.get("/shop/orders", VendorController.listShopOrders);
router.post("/shop/orders", VendorController.createShopOrder);
router.put("/shop/orders/:id/status", VendorController.updateShopOrderStatus);

router.post("/shop/renew-licence", VendorController.renewLicence);
router.post("/shop/buy-sms", VendorController.buySmsCredits);

export default router;
