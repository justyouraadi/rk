import { Router } from "express";
import { BlogController } from "../../controllers/index.js";
import { authenticateUser } from "../../middlewares/auth.middleware.js";

const router = Router();

router.get("/", BlogController.getAllBlogs);
router.post("/", authenticateUser, BlogController.createBlog);
router.get("/:id", BlogController.getBlogById);
router.put("/:id", authenticateUser, BlogController.updateBlog);
router.patch("/:id", authenticateUser, BlogController.updateBlog);
router.delete("/:id", authenticateUser, BlogController.deleteBlog);

export default router;
