import { AppError } from "@/lib/apiError";
import { categoryRepository } from "@/repositories/category.repository";
import { productRepository } from "@/repositories/product.repository";
import { slugify, withUniqueSuffix } from "@/lib/slug";

async function buildUniqueSlug(title, excludeId) {
  const base = slugify(title);
  const exists = await categoryRepository.slugExists(base, excludeId);
  return exists ? withUniqueSuffix(base) : base;
}

export const categoryService = {
  async list({ activeOnly = false } = {}) {
    const filter = activeOnly ? { isActive: true } : {};
    const { items } = await categoryRepository.list({ filter, sort: { order: 1 } });
    return items;
  },

  async listPaginated({ page, limit, skip, sort, filter = {} }) {
    const { items, total } = await categoryRepository.list({ skip, limit, sort, filter });
    return { items, total, page, limit };
  },

  async getById(id) {
    const category = await categoryRepository.findById(id);
    if (!category) throw AppError.notFound("Category not found");
    return category;
  },

  async getBySlug(slug) {
    const category = await categoryRepository.findBySlug(slug);
    if (!category) throw AppError.notFound("Category not found");
    return category;
  },

  async create(data) {
    const slug = await buildUniqueSlug(data.title);
    return categoryRepository.create({ ...data, slug });
  },

  async update(id, data) {
    const category = await categoryRepository.findById(id);
    if (!category) throw AppError.notFound("Category not found");

    const update = { ...data };
    if (data.title && data.title !== category.title) {
      update.slug = await buildUniqueSlug(data.title, id);
    }

    return categoryRepository.updateById(id, update);
  },

  async remove(id) {
    const category = await categoryRepository.findById(id);
    if (!category) throw AppError.notFound("Category not found");

    const productCount = await productRepository.countByFilter({ category: id });
    if (productCount > 0) {
      throw AppError.conflict(
        `Cannot delete category — ${productCount} product(s) still reference it. Reassign or delete them first.`
      );
    }

    await categoryRepository.deleteById(id);
  },
};
