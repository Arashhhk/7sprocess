/**
 * Abstract contract every storage backend must implement. Business logic
 * (product image uploads, avatar uploads, category images, etc.) only ever
 * calls uploadService, which delegates to whichever concrete provider is
 * configured via UPLOAD_PROVIDER — so switching from local disk storage to
 * S3/Cloudinary/etc. later requires no changes outside this folder.
 */
export class UploadProvider {
  /**
   * @param {{ buffer: Buffer, filename: string, mimeType: string, folder?: string }} params
   * @returns {Promise<{ url: string, publicId: string|null }>}
   */
  // eslint-disable-next-line no-unused-vars
  async upload({ buffer, filename, mimeType, folder }) {
    throw new Error("upload() must be implemented by a concrete UploadProvider");
  }

  /**
   * @param {string} publicId
   */
  // eslint-disable-next-line no-unused-vars
  async remove(publicId) {
    throw new Error("remove() must be implemented by a concrete UploadProvider");
  }
}
