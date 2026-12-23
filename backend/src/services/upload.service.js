import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { AppError } from "../utils/index.js";
import { StatusCodes } from "http-status-codes";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getAssetsDir() {
  return process.env.ASSETS_DIR
    ? path.resolve(process.env.ASSETS_DIR)
    : path.resolve(__dirname, "../../..", "assets");
}

function getBaseUploadUrl() {
  const port = process.env.PORT || 3000;
  const baseUrl = (process.env.APP_BASE_URL || `http://localhost:${port}`).replace(/\/+$/, "");
  return `${baseUrl}/uploads/files`;
}

class UploadService {
  /**
   * Save a buffer directly to primary local storage (root_dir/assets/)
   */
  async saveToLocalDisk(buffer, originalname) {
    try {
      const sanitizedName = (originalname || "file").replace(/[^a-zA-Z0-9._-]/g, "_");
      const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}-${sanitizedName}`;
      const uploadDir = getAssetsDir();

      await fs.promises.mkdir(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, filename);
      await fs.promises.writeFile(filePath, buffer);

      const fileUrl = `${getBaseUploadUrl()}/${filename}`;

      console.log(`[UploadService] File stored in assets/ at ${filePath}`);
      return {
        url: fileUrl,
        secure_url: fileUrl,
        public_id: `local/${filename}`,
        filename,
        original_name: originalname || null,
        storage: "local",
      };
    } catch (err) {
      console.error("[UploadService] Local assets/ storage failed:", err);
      throw err;
    }
  }

  /**
   * Upload a single file (multer file object, base64 data URI, or URL string) to root_dir/assets/
   */
  async uploadSingle(params) {
    const { file } = params;

    if (!file) {
      throw new AppError(["No file provided for upload"], StatusCodes.BAD_REQUEST);
    }

    // Multer buffer upload -> primary storage: root_dir/assets/
    if (file.buffer) {
      const localRes = await this.saveToLocalDisk(file.buffer, file.originalname);
      return {
        ...localRes,
        mimetype: file.mimetype || null,
        bytes: file.size || file.buffer.length,
      };
    }

    // String upload (base64 data URI -> save to assets/, external URL -> return as-is)
    if (typeof file === "string") {
      const dataUriMatch = file.match(/^data:([^;]+);base64,(.+)$/);
      if (dataUriMatch) {
        const mime = dataUriMatch[1];
        const ext = (mime.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "");
        const buffer = Buffer.from(dataUriMatch[2], "base64");
        const localRes = await this.saveToLocalDisk(buffer, `upload.${ext}`);
        return {
          ...localRes,
          mimetype: mime,
          bytes: buffer.length,
        };
      }
      if (/^https?:\/\//i.test(file)) {
        return {
          url: file,
          secure_url: file,
          public_id: null,
          storage: "external",
        };
      }
    }

    throw new AppError(["Unsupported file format"], StatusCodes.BAD_REQUEST);
  }

  /**
   * Upload multiple files to root_dir/assets/ in parallel
   */
  async uploadMultiple(params) {
    try {
      const { files } = params;

      if (!files || !Array.isArray(files) || files.length === 0) {
        throw new AppError(["No files provided for upload"], StatusCodes.BAD_REQUEST);
      }

      const results = await Promise.all(
        files.map((file) => this.uploadSingle({ file }))
      );

      return {
        count: results.length,
        files: results,
      };
    } catch (error) {
      console.error("Error in UploadService.uploadMultiple:", error);
      if (error instanceof AppError) throw error;
      throw new AppError(
        [error.message || "Failed to upload multiple files"],
        StatusCodes.INTERNAL_SERVER_ERROR
      );
    }
  }

  /**
   * Delete a file from root_dir/assets/ by publicId
   */
  async deleteFile(params) {
    try {
      const { publicId } = params;

      if (!publicId) {
        throw new AppError(["publicId is required"], StatusCodes.BAD_REQUEST);
      }

      const rawName = publicId.startsWith("local/") ? publicId.slice("local/".length) : publicId;
      const filename = path.basename(rawName);
      const filePath = path.join(getAssetsDir(), filename);

      try {
        await fs.promises.unlink(filePath);
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }

      return { publicId, result: "ok" };
    } catch (error) {
      console.error("Error in UploadService.deleteFile:", error);
      if (error instanceof AppError) throw error;
      throw new AppError(
        [error.message || "Failed to delete file"],
        StatusCodes.INTERNAL_SERVER_ERROR
      );
    }
  }
}

export default new UploadService();
