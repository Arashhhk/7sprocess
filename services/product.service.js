import { AppError } from "@/lib/apiError";
import { productRepository } from "@/repositories/product.repository";
import { categoryRepository } from "@/repositories/category.repository";
import { discountRepository } from "@/repositories/discount.repository";
import { favoriteRepository } from "@/repositories/favorite.repository";
import { slugify, withUniqueSuffix } from "@/lib/slug";

async function buildUniqueSlug(name, excludeId) {
  const base = slugify(name);
  const exists = await productRepository.slugExists(base, excludeId);
  return exists ? withUniqueSuffix(base) : base;
}

/**
 * Resolves the effective (possibly discounted) price for a product,
 * checking product-level discounts first, then falling back to a
 * category-level discount.
 */
async function attachEffectivePrice(product) {
  if (!product) return product;
  const plain = typeof product.toObject === "function" ? product.toObject() : product;

  const productDiscount = await discountRepository.findActiveForProduct(plain._id);
  let discount = productDiscount;

  if (!discount) {
    const categoryId = plain.category?._id ?? plain.category;
    if (categoryId) {
      discount = await discountRepository.findActiveForCategory(categoryId);
    }
  }

  if (discount && discount.isCurrentlyActive()) {
    plain.originalPrice = plain.price;
    plain.price = discount.applyTo(plain.price);
    plain.activeDiscount = { title: discount.title, type: discount.type, value: discount.value };
  }

  return plain;
}

export const productService = {
  async list({ page, limit, skip, sort, category, minPrice, maxPrice, isAvailable, tag }) {
    const filter = {};
    if (category) filter.category = category;
    if (tag) filter.tags = tag;
    if (isAvailable !== undefined) filter.isAvailable = isAvailable;
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }

    const { items, total } = await productRepository.list({ skip, limit, sort, filter });
    const withPrices = await Promise.all(items.map(attachEffectivePrice));
    return { items: withPrices, total, page, limit };
  },

  async search({ query, page, limit, skip }) {
    const { items, total } = await productRepository.search({
      query,
      skip,
      limit,
      filter: { isAvailable: true },
    });
    const withPrices = await Promise.all(items.map(attachEffectivePrice));
    return { items: withPrices, total, page, limit };
  },

  async getById(id, currentUserId = null) {
    const product = await productRepository.findById(id);
    if (!product) throw AppError.notFound("Product not found");
    const withPrice = await attachEffectivePrice(product);
    if (currentUserId) {
      withPrice.isFavorited = Boolean(await favoriteRepository.exists(currentUserId, id));
    }
    return withPrice;
  },

  async getBySlug(slug, currentUserId = null) {
    const product = await productRepository.findBySlug(slug);
    if (!product) throw AppError.notFound("Product not found");
    const withPrice = await attachEffectivePrice(product);
    if (currentUserId) {
      withPrice.isFavorited = Boolean(await favoriteRepository.exists(currentUserId, product._id));
    }
    return withPrice;
  },

  async create(data) {
    const category = await categoryRepository.findById(data.category);
    if (!category) throw AppError.badRequest("Category does not exist");

    const slug = await buildUniqueSlug(data.name);
    return productRepository.create({ ...data, slug });
  },

  async update(id, data) {
    const product = await productRepository.findById(id);
    if (!product) throw AppError.notFound("Product not found");

    if (data.category) {
      const category = await categoryRepository.findById(data.category);
      if (!category) throw AppError.badRequest("Category does not exist");
    }

    const update = { ...data };
    if (data.name && data.name !== product.name) {
      update.slug = await buildUniqueSlug(data.name, id);
    }

    return productRepository.updateById(id, update);
  },

  async remove(id) {
    const product = await productRepository.findById(id);
    if (!product) throw AppError.notFound("Product not found");
    await productRepository.deleteById(id);
  },
};
