import { v2 as cloudinary } from "cloudinary";
import { UploadProvider } from "@/services/upload/UploadProvider";
import { env } from "@/config/env";
import { AppError } from "@/lib/apiError";
import { logger } from "@/lib/logger";

let configured = false;
function ensureConfigured() {
  if (configured) return;
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw AppError.internal("Cloudinary is not fully configured");
  }
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
  configured = true;
}

export class CloudinaryUploadProvider extends UploadProvider {
  async upload({ buffer, folder = "misc" }) {
    ensureConfigured();

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `moon-coffee/${folder}` },
        (error, uploadResult) => {
          if (error) return reject(error);
          resolve(uploadResult);
        }
      );
      stream.end(buffer);
    });

    logger.info("File uploaded (cloudinary provider)", { publicId: result.public_id });
    return { url: result.secure_url, publicId: result.public_id };
  }

  async remove(publicId) {
    if (!publicId) return;
    ensureConfigured();
    await cloudinary.uploader.destroy(publicId);
  }
}
