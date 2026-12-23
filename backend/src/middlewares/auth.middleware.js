import { StatusCodes } from "http-status-codes";
import { UserService, AdminService } from "../services/index.js";
import { ErrorResponse, Utility } from "../utils/index.js";

class AuthMiddleware {
  async authenticate(req, res, next) {
    try {
      const authHeader = req.headers["authorization"] || req.headers["x-access-token"];
      if (!authHeader) {
        ErrorResponse.message = "Authentication token missing";
        ErrorResponse.error = { explanation: "Authorization header or token is required" };
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
      }

      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

      let payload;
      try {
        payload = await Utility.verifyJWT(token);
      } catch (tokenErr) {
        ErrorResponse.message = "Invalid or expired token";
        ErrorResponse.error = tokenErr;
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
      }

      // Check if token belongs to an Admin
      if (payload.type === "ADMIN" || payload.role === "SUPER_ADMIN" || payload.role === "ADMIN") {
        const admin = await AdminService.isAuthenticated(token);
        req.admin = admin;
        req.user = admin;
        return next();
      }

      // Default to User authentication
      const user = await UserService.isAuthenticated(token);
      req.user = user;
      next();
    } catch (error) {
      ErrorResponse.message = "Authentication failed";
      ErrorResponse.error = error;
      return res.status(error.statusCode || StatusCodes.UNAUTHORIZED).json(ErrorResponse);
    }
  }

  async authenticateVendor(req, res, next) {
    try {
      const authHeader = req.headers["authorization"] || req.headers["x-access-token"];
      if (!authHeader) {
        ErrorResponse.message = "Authentication token missing";
        ErrorResponse.error = { explanation: "Authorization header or token is required" };
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
      }

      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
      let payload;
      try {
        payload = await Utility.verifyJWT(token);
      } catch (tokenErr) {
        ErrorResponse.message = "Invalid or expired token";
        ErrorResponse.error = tokenErr;
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
      }

      if (payload.type !== "VENDOR" && payload.type !== "VENDOR_STAFF") {
        ErrorResponse.message = "Vendor authentication required";
        ErrorResponse.error = { explanation: "Invalid token type for vendor panel" };
        return res.status(StatusCodes.FORBIDDEN).json(ErrorResponse);
      }

      const { default: prisma } = await import("../config/db.js");
      const vendor = await prisma.vendor.findUnique({ where: { id: payload.vendorId || payload.id } });
      if (!vendor) {
        ErrorResponse.message = "Vendor account not found";
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
      }
      if (vendor.status === "SUSPENDED" || vendor.status === "REJECTED") {
        ErrorResponse.message = `Vendor account is ${vendor.status.toLowerCase()}`;
        return res.status(StatusCodes.FORBIDDEN).json(ErrorResponse);
      }

      req.vendor = vendor;
      req.vendorActor = {
        type: payload.type,
        id: payload.id,
        staffId: payload.type === "VENDOR_STAFF" ? payload.id : null,
        name: payload.name || vendor.owner_name,
        role: payload.role || "OWNER",
      };
      next();
    } catch (error) {
      ErrorResponse.message = "Vendor authentication failed";
      ErrorResponse.error = error;
      return res.status(error.statusCode || StatusCodes.UNAUTHORIZED).json(ErrorResponse);
    }
  }

  async authenticateAdmin(req, res, next) {
    try {
      const authHeader = req.headers["authorization"] || req.headers["x-access-token"];
      if (!authHeader) {
        ErrorResponse.message = "Authentication token missing";
        ErrorResponse.error = { explanation: "Authorization header or token is required" };
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
      }

      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
      const admin = await AdminService.isAuthenticated(token);
      req.admin = admin;
      next();
    } catch (error) {
      ErrorResponse.message = "Admin authentication failed";
      ErrorResponse.error = error;
      return res.status(error.statusCode || StatusCodes.UNAUTHORIZED).json(ErrorResponse);
    }
  }

  requireRole(...allowedRoles) {
    return (req, res, next) => {
      const role = req.admin?.role;
      if (!role || !allowedRoles.includes(role)) {
        return res.status(StatusCodes.FORBIDDEN).json({
          ...ErrorResponse,
          message: `Access denied. Required role: ${allowedRoles.join(" or ")}`,
          error: { explanation: "Insufficient permissions for this action" },
        });
      }
      next();
    };
  }

  requirePermission(moduleKey) {
    return (req, res, next) => {
      const admin = req.admin;
      if (!admin) {
        return res.status(StatusCodes.UNAUTHORIZED).json({
          ...ErrorResponse,
          message: "Admin authentication required",
        });
      }
      if (admin.role === "SUPER_ADMIN") return next();
      if (admin.role === "ADMIN" && moduleKey !== "team") return next();
      const perms = Array.isArray(admin.settings?.permissions) ? admin.settings.permissions : [];
      if (perms.includes(moduleKey) || perms.includes("*")) return next();
      return res.status(StatusCodes.FORBIDDEN).json({
        ...ErrorResponse,
        message: `Access denied. Missing '${moduleKey}' permission.`,
        error: { explanation: "Contact your Super Admin to request access" },
      });
    };
  }
}

const authMiddleware = new AuthMiddleware();
export const authenticate = authMiddleware.authenticate.bind(authMiddleware);
export const authenticateUser = authMiddleware.authenticate.bind(authMiddleware);
export const requireRole = authMiddleware.requireRole.bind(authMiddleware);
export const requirePermission = authMiddleware.requirePermission.bind(authMiddleware);
export const authenticateAdmin = authMiddleware.authenticateAdmin.bind(authMiddleware);
export const authenticateVendor = authMiddleware.authenticateVendor.bind(authMiddleware);
export default authMiddleware;
