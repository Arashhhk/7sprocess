import { writeFile, unlink, mkdir } from "fs/promises";
import path from "path";
import { UploadProvider } from "@/services/upload/UploadProvider";
import { generateId } from "@/lib/crypto";
import { env } from "@/config/env";
import { logger } from "@/lib/logger";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

function safeExtension(filename) {
  const ext = path.extname(filename).toLowerCase();
  const allowed = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
  return allowed.includes(ext) ? ext : ".jpg";
}

export class LocalUploadProvider extends UploadProvider {
  async upload({ buffer, filename, folder = "misc" }) {
    const safeFolder = folder.replace(/[^a-zA-Z0-9-_]/g, "");
    const dir = path.join(UPLOAD_ROOT, safeFolder);
    await mkdir(dir, { recursive: true });

    const uniqueName = `${Date.now()}-${generateId()}${safeExtension(filename)}`;
    const filePath = path.join(dir, uniqueName);
    await writeFile(filePath, buffer);

    const publicId = `${safeFolder}/${uniqueName}`;
    const url = `${env.APP_URL}/uploads/${publicId}`;

    logger.info("File uploaded (local provider)", { publicId });
    return { url, publicId };
  }

  async remove(publicId) {
    if (!publicId) return;
    try {
      await unlink(path.join(UPLOAD_ROOT, publicId));
    } catch (error) {
      // Non-fatal — the file may already be gone.
      logger.warn("Failed to remove local upload", { publicId, error: error.message });
    }
  }
}
