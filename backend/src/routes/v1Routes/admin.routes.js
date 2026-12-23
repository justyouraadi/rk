import express from "express";
import { AdminController } from "../../controllers/index.js";
import { AuthMiddleware } from "../../middlewares/index.js";

const router = express.Router();

router.post("/signup", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN"), AdminController.createAdmin);
router.post("/login", AdminController.loginAdmin);
router.get("/profile", AuthMiddleware.authenticateAdmin, AdminController.getProfile);
router.put("/profile", AuthMiddleware.authenticateAdmin, AdminController.updateProfile);
router.patch("/profile", AuthMiddleware.authenticateAdmin, AdminController.updateProfile);
router.get("/", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN", "ADMIN"), AdminController.getAllAdmins);
router.post("/", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN"), AdminController.createAdmin);
router.get("/:id", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN", "ADMIN"), AdminController.getAdminById);
router.put("/:id", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN"), AdminController.updateAdmin);
router.patch("/:id", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN"), AdminController.updateAdmin);
router.delete("/:id", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN"), AdminController.deleteAdmin);
router.post("/:id/reset-password", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN"), AdminController.resetAdminPassword);
router.post("/test-email", AuthMiddleware.authenticateAdmin, AuthMiddleware.requireRole("SUPER_ADMIN", "ADMIN"), AdminController.testEmail);

export default router;
