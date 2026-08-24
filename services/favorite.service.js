import { AppError } from "@/lib/apiError";
import { favoriteRepository } from "@/repositories/favorite.repository";
import { productRepository } from "@/repositories/product.repository";

export const favoriteService = {
  async list({ userId, page, limit, skip }) {
    const { items, total } = await favoriteRepository.listByUser({ userId, skip, limit });
    return { items, total, page, limit };
  },

  async add(userId, productId) {
    const product = await productRepository.findById(productId);
    if (!product) throw AppError.notFound("Product not found");

    const alreadyExists = await favoriteRepository.exists(userId, productId);
    if (alreadyExists) {
      throw AppError.conflict("Product is already in favorites");
    }

    return favoriteRepository.create(userId, productId);
  },

  async remove(userId, productId) {
    const removed = await favoriteRepository.delete(userId, productId);
    if (!removed) throw AppError.notFound("Favorite not found");
  },
};
