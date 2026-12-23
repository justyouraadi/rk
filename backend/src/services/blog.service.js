import { prisma } from "../config/index.js";
import AppError from "../utils/app.error.js";
import { handlePrismaError } from "../utils/prisma-error.handler.js";
import { StatusCodes } from "http-status-codes";

function normalizeBlogOutput(item) {
  if (!item || typeof item !== "object") return item;
  return {
    ...item,
    created_date: item.createdAt instanceof Date ? item.createdAt.toISOString() : new Date(item.createdAt).toISOString(),
    updated_date: item.updatedAt instanceof Date ? item.updatedAt.toISOString() : new Date(item.updatedAt).toISOString(),
  };
}

function slugify(str = "") {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || `post-${Date.now()}`;
}

class BlogService {
  async createBlog(params) {
    try {
      if (!params.title) {
        throw new AppError(["Title is required"], StatusCodes.BAD_REQUEST);
      }
      const data = { ...params };
      if (!data.id || String(data.id).startsWith("local-")) delete data.id;
      delete data.createdAt;
      delete data.updatedAt;
      delete data.created_date;
      delete data.updated_date;

      data.slug = data.slug ? slugify(data.slug) : slugify(data.title);
      data.content = data.content || "";
      if (data.is_published !== undefined) {
        data.is_published = data.is_published === true || data.is_published === "true";
      }
      if (!data.publish_date) {
        data.publish_date = new Date().toISOString().split("T")[0];
      }

      const post = await prisma.blogPost.create({ data });
      return normalizeBlogOutput(post);
    } catch (error) {
      console.error("Error creating blog post:", error);
      handlePrismaError(error);
    }
  }

  async getAllBlogs(query = {}) {
    try {
      const { page, limit, sort, sortBy, sortOrder, is_published, category, slug, search } = query;
      const where = {};

      if (is_published !== undefined && is_published !== "") {
        where.is_published = is_published === "true" || is_published === true;
      }
      if (category && category !== "ALL") {
        where.category = category;
      }
      if (slug) {
        where.slug = slug;
      }
      if (search) {
        where.OR = [
          { title: { contains: search, mode: "insensitive" } },
          { category: { contains: search, mode: "insensitive" } },
          { author: { contains: search, mode: "insensitive" } },
          { content: { contains: search, mode: "insensitive" } },
        ];
      }

      const rawSort = sort || "";
      const mappedField = (f) => (f === "created_date" ? "createdAt" : f === "updated_date" ? "updatedAt" : f);
      const actualSortBy = mappedField(sortBy || (rawSort ? rawSort.replace(/^-/, "") : "createdAt"));
      const actualSortOrder = sortOrder || (rawSort.startsWith("-") ? "desc" : rawSort ? "asc" : "desc");
      const orderBy = { [actualSortBy]: actualSortOrder };

      const take = limit ? parseInt(limit, 10) : undefined;
      const skip = page && limit ? (parseInt(page, 10) - 1) * take : undefined;

      const [items, total] = await Promise.all([
        prisma.blogPost.findMany({ where, orderBy, take, skip }),
        prisma.blogPost.count({ where }),
      ]);

      return {
        items: items.map(normalizeBlogOutput),
        total,
        page: page ? parseInt(page, 10) : 1,
        limit: take || total,
      };
    } catch (error) {
      console.error("Error retrieving blog posts:", error);
      handlePrismaError(error);
    }
  }

  async getBlogByIdOrSlug(idOrSlug) {
    try {
      const post = await prisma.blogPost.findFirst({
        where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      });
      if (!post) {
        throw new AppError(["Blog post not found"], StatusCodes.NOT_FOUND);
      }
      return normalizeBlogOutput(post);
    } catch (error) {
      console.error("Error retrieving blog post:", error);
      handlePrismaError(error);
    }
  }

  async updateBlog(id, params) {
    try {
      const existing = await prisma.blogPost.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(["Blog post not found"], StatusCodes.NOT_FOUND);
      }
      const data = { ...params };
      delete data.id;
      delete data.createdAt;
      delete data.updatedAt;
      delete data.created_date;
      delete data.updated_date;

      if (data.slug !== undefined && data.slug) data.slug = slugify(data.slug);
      if (data.is_published !== undefined) {
        data.is_published = data.is_published === true || data.is_published === "true";
      }

      const updated = await prisma.blogPost.update({ where: { id }, data });
      return normalizeBlogOutput(updated);
    } catch (error) {
      console.error("Error updating blog post:", error);
      handlePrismaError(error);
    }
  }

  async deleteBlog(id) {
    try {
      const existing = await prisma.blogPost.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(["Blog post not found"], StatusCodes.NOT_FOUND);
      }
      await prisma.blogPost.delete({ where: { id } });
      return { deleted: true, id };
    } catch (error) {
      console.error("Error deleting blog post:", error);
      handlePrismaError(error);
    }
  }
}

export default new BlogService();
