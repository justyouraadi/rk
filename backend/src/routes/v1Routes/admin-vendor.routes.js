import express from "express";
import AdminVendorController from "../../controllers/admin-vendor.controller.js";
import { authenticateAdmin } from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.use(authenticateAdmin);

// Vendors
router.get("/vendors", AdminVendorController.listVendors);
router.post("/vendors", AdminVendorController.createVendor);
router.get("/vendors/:id", AdminVendorController.getVendor);
router.put("/vendors/:id", AdminVendorController.updateVendor);

// Rates
router.get("/rates", AdminVendorController.listRates);
router.post("/rates", AdminVendorController.createRate);
router.put("/rates/:id", AdminVendorController.updateRate);
router.delete("/rates/:id", AdminVendorController.deleteRate);
router.post("/rates/bulk-import", AdminVendorController.bulkImportRates);

// Orders
router.get("/orders", AdminVendorController.listOrders);
router.put("/orders/:id", AdminVendorController.updateOrder);
router.post("/orders/:id/reprint", AdminVendorController.createReprint);

// Wallet & Notes
router.get("/transactions", AdminVendorController.listTransactions);
router.post("/wallet/:vendorId/adjust", AdminVendorController.adjustWallet);
router.get("/notes", AdminVendorController.listNotes);
router.post("/notes", AdminVendorController.issueNote);

// Complaints
router.get("/complaints", AdminVendorController.listComplaints);
router.put("/complaints/:id", AdminVendorController.updateComplaint);

// Reports
router.get("/reports", AdminVendorController.getReports);

// Franchise
router.get("/franchise", AdminVendorController.listFranchiseApps);
router.put("/franchise/:id", AdminVendorController.updateFranchiseApp);

// Content & Settings
router.get("/announcements", AdminVendorController.listAnnouncements);
router.post("/announcements", AdminVendorController.createAnnouncement);
router.put("/announcements/:id", AdminVendorController.updateAnnouncement);
router.delete("/announcements/:id", AdminVendorController.deleteAnnouncement);

router.get("/videos", AdminVendorController.listTrainingVideos);
router.post("/videos", AdminVendorController.createTrainingVideo);
router.put("/videos/:id", AdminVendorController.updateTrainingVideo);
router.delete("/videos/:id", AdminVendorController.deleteTrainingVideo);

router.get("/support-directory", AdminVendorController.listSupportDirectory);
router.post("/support-directory", AdminVendorController.createSupportDirectory);
router.put("/support-directory/:id", AdminVendorController.updateSupportDirectory);
router.delete("/support-directory/:id", AdminVendorController.deleteSupportDirectory);

router.get("/nearby-printers", AdminVendorController.listNearbyPrinters);
router.post("/nearby-printers", AdminVendorController.createNearbyPrinter);
router.put("/nearby-printers/:id", AdminVendorController.updateNearbyPrinter);
router.delete("/nearby-printers/:id", AdminVendorController.deleteNearbyPrinter);

router.get("/settings", AdminVendorController.getSettings);
router.put("/settings", AdminVendorController.updateSettings);

export default router;
