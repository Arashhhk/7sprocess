import { AppError } from "@/lib/apiError";
import { makingItemRepository } from "@/repositories/makingItem.repository";

function withImagePath(item) {
  if (!item) return item;
  const obj = item.toObject ? item.toObject() : item;
  return { ...obj, image: `/img/${obj.imageName}.jpg` };
}

export const makingItemService = {
  async list({ availableOnly = false } = {}) {
    const items = await makingItemRepository.list({ availableOnly });
    return items.map(withImagePath);
  },

  async create(data) {
    const item = await makingItemRepository.create(data);
    return withImagePath(item);
  },

  async update(id, data) {
    const item = await makingItemRepository.update(id, data);
    if (!item) throw AppError.notFound("Making item not found");
    return withImagePath(item);
  },

  async remove(id) {
    const item = await makingItemRepository.delete(id);
    if (!item) throw AppError.notFound("Making item not found");
    return item;
  },
};
