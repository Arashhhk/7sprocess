import { env } from "@/config/env";
import { AppError } from "@/lib/apiError";
import { LocalUploadProvider } from "@/services/upload/providers/local.provider";
import { CloudinaryUploadProvider } from "@/services/upload/providers/cloudinary.provider";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const providers = {
  local: new LocalUploadProvider(),
  cloudinary: new CloudinaryUploadProvider(),
};

function getProvider() {
  return providers[env.UPLOAD_PROVIDER] ?? providers.local;
}

export const uploadService = {
  /**
   * @param {{ file: File, folder?: string }} params — `file` is a Web API
   * File/Blob instance, as received from a multipart/form-data request.
   */
  async uploadImage({ file, folder = "misc" }) {
    if (!file) {
      throw AppError.badRequest("No file provided");
    }
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      throw AppError.badRequest(
        `Unsupported file type "${file.type}". Allowed: ${ALLOWED_MIME_TYPES.join(", ")}`
      );
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw AppError.badRequest("File exceeds the 5MB size limit");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const provider = getProvider();

    return provider.upload({
      buffer,
      filename: file.name || "upload.jpg",
      mimeType: file.type,
      folder,
    });
  },

  async removeImage(publicId) {
    const provider = getProvider();
    return provider.remove(publicId);
  },
};
