import { StatusCodes } from "http-status-codes";
import AdminVendorService from "../services/admin-vendor.service.js";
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
  listVendors: handle((req) => AdminVendorService.listVendors(req.query)),
  getVendor: handle((req) => AdminVendorService.getVendor(req.params.id)),
  createVendor: handle((req) => AdminVendorService.createVendor(req.body), StatusCodes.CREATED, "Vendor created successfully"),
  updateVendor: handle((req) => AdminVendorService.updateVendor(req.params.id, req.body)),

  listRates: handle((req) => AdminVendorService.listRates(req.query)),
  createRate: handle((req) => AdminVendorService.createRate(req.body), StatusCodes.CREATED),
  updateRate: handle((req) => AdminVendorService.updateRate(req.params.id, req.body)),
  deleteRate: handle((req) => AdminVendorService.deleteRate(req.params.id)),
  bulkImportRates: handle((req) => AdminVendorService.bulkImportRates(req.body.rows || [])),

  listOrders: handle((req) => AdminVendorService.listOrders(req.query)),
  updateOrder: handle((req) => AdminVendorService.updateOrder(req.params.id, req.body, req.admin?.name || "Admin")),
  createReprint: handle((req) => AdminVendorService.createReprint(req.params.id, req.admin?.name || "Admin"), StatusCodes.CREATED),

  listTransactions: handle((req) => AdminVendorService.listTransactions(req.query)),
  adjustWallet: handle((req) => AdminVendorService.adjustWallet(req.params.vendorId, req.body)),
  issueNote: handle((req) => AdminVendorService.issueNote({ ...req.body, issued_by: req.admin?.name || "Admin" }), StatusCodes.CREATED),
  listNotes: handle(() => AdminVendorService.listNotes()),

  listComplaints: handle((req) => AdminVendorService.listComplaints(req.query)),
  updateComplaint: handle((req) => AdminVendorService.updateComplaint(req.params.id, req.body, req.admin?.name || "Admin")),

  getReports: handle((req) => AdminVendorService.getReports(req.query)),

  listFranchiseApps: handle(() => AdminVendorService.listFranchiseApps()),
  updateFranchiseApp: handle((req) => AdminVendorService.updateFranchiseApp(req.params.id, req.body)),

  listAnnouncements: handle(() => AdminVendorService.listAnnouncements()),
  createAnnouncement: handle((req) => AdminVendorService.createAnnouncement(req.body), StatusCodes.CREATED),
  updateAnnouncement: handle((req) => AdminVendorService.updateAnnouncement(req.params.id, req.body)),
  deleteAnnouncement: handle((req) => AdminVendorService.deleteAnnouncement(req.params.id)),

  listTrainingVideos: handle(() => AdminVendorService.listTrainingVideos()),
  createTrainingVideo: handle((req) => AdminVendorService.createTrainingVideo(req.body), StatusCodes.CREATED),
  updateTrainingVideo: handle((req) => AdminVendorService.updateTrainingVideo(req.params.id, req.body)),
  deleteTrainingVideo: handle((req) => AdminVendorService.deleteTrainingVideo(req.params.id)),

  listSupportDirectory: handle(() => AdminVendorService.listSupportDirectory()),
  createSupportDirectory: handle((req) => AdminVendorService.createSupportDirectory(req.body), StatusCodes.CREATED),
  updateSupportDirectory: handle((req) => AdminVendorService.updateSupportDirectory(req.params.id, req.body)),
  deleteSupportDirectory: handle((req) => AdminVendorService.deleteSupportDirectory(req.params.id)),

  listNearbyPrinters: handle(() => AdminVendorService.listNearbyPrinters()),
  createNearbyPrinter: handle((req) => AdminVendorService.createNearbyPrinter(req.body), StatusCodes.CREATED),
  updateNearbyPrinter: handle((req) => AdminVendorService.updateNearbyPrinter(req.params.id, req.body)),
  deleteNearbyPrinter: handle((req) => AdminVendorService.deleteNearbyPrinter(req.params.id)),

  getSettings: handle(() => AdminVendorService.getSettings()),
  updateSettings: handle((req) => AdminVendorService.updateSettings(req.body)),
};
