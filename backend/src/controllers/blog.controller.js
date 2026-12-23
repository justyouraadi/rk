import { StatusCodes } from "http-status-codes";
import { BlogService } from "../services/index.js";
import { ErrorResponse, SuccessResponse } from "../utils/index.js";

class BlogController {
  async createBlog(req, res) {
    try {
      const response = await BlogService.createBlog(req.body);
      SuccessResponse.message = "Blog post created successfully";
      SuccessResponse.data = response;
      return res.status(StatusCodes.CREATED).json(SuccessResponse);
    } catch (error) {
      ErrorResponse.message = "Failed to create blog post";
      ErrorResponse.error = error;
      return res
        .status(error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR)
        .json(ErrorResponse);
    }
  }

  async getAllBlogs(req, res) {
    try {
      const response = await BlogService.getAllBlogs(req.query);
      SuccessResponse.message = "Blog posts retrieved successfully";
      SuccessResponse.data = response.items;
      SuccessResponse.meta = {
        total: response.total,
        page: response.page,
        limit: response.limit,
      };
      return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
      ErrorResponse.message = "Failed to retrieve blog posts";
      ErrorResponse.error = error;
      return res
        .status(error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR)
        .json(ErrorResponse);
    }
  }

  async getBlogById(req, res) {
    try {
      const response = await BlogService.getBlogByIdOrSlug(req.params.id);
      SuccessResponse.message = "Blog post retrieved successfully";
      SuccessResponse.data = response;
      return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
      ErrorResponse.message = "Failed to retrieve blog post";
      ErrorResponse.error = error;
      return res
        .status(error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR)
        .json(ErrorResponse);
    }
  }

  async updateBlog(req, res) {
    try {
      const response = await BlogService.updateBlog(req.params.id, req.body);
      SuccessResponse.message = "Blog post updated successfully";
      SuccessResponse.data = response;
      return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
      ErrorResponse.message = "Failed to update blog post";
      ErrorResponse.error = error;
      return res
        .status(error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR)
        .json(ErrorResponse);
    }
  }

  async deleteBlog(req, res) {
    try {
      const response = await BlogService.deleteBlog(req.params.id);
      SuccessResponse.message = "Blog post deleted successfully";
      SuccessResponse.data = response;
      return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
      ErrorResponse.message = "Failed to delete blog post";
      ErrorResponse.error = error;
      return res
        .status(error.statusCode || StatusCodes.INTERNAL_SERVER_ERROR)
        .json(ErrorResponse);
    }
  }
}

export default new BlogController();
