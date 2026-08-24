import { AppError } from "@/lib/apiError";
import { discountRepository } from "@/repositories/discount.repository";
import { productRepository } from "@/repositories/product.repository";
import { categoryRepository } from "@/repositories/category.repository";

async function assertScopeTargetExists(data) {
  if (data.scope === "product" && data.product) {
    const product = await productRepository.findById(data.product);
    if (!product) throw AppError.badRequest("Referenced product does not exist");
  }
  if (data.scope === "category" && data.category) {
    const category = await categoryRepository.findById(data.category);
    if (!category) throw AppError.badRequest("Referenced category does not exist");
  }
}

export const discountService = {
  async list({ page, limit, skip, sort, filter = {} }) {
    const { items, total } = await discountRepository.list({ skip, limit, sort, filter });
    return { items, total, page, limit };
  },

  async getById(id) {
    const discount = await discountRepository.findById(id);
    if (!discount) throw AppError.notFound("Discount not found");
    return discount;
  },

  async create(data) {
    await assertScopeTargetExists(data);
    return discountRepository.create(data);
  },

  async update(id, data) {
    const discount = await discountRepository.findById(id);
    if (!discount) throw AppError.notFound("Discount not found");

    const merged = { ...discount.toObject(), ...data };
    if (merged.scope === "product" && !merged.product) {
      throw AppError.badRequest("product is required when scope is 'product'");
    }
    if (merged.scope === "category" && !merged.category) {
      throw AppError.badRequest("category is required when scope is 'category'");
    }
    if (merged.endsAt && merged.startsAt && new Date(merged.endsAt) <= new Date(merged.startsAt)) {
      throw AppError.badRequest("endsAt must be after startsAt");
    }
    await assertScopeTargetExists(merged);

    return discountRepository.updateById(id, data);
  },

  async remove(id) {
    const discount = await discountRepository.findById(id);
    if (!discount) throw AppError.notFound("Discount not found");
    await discountRepository.deleteById(id);
  },
};
