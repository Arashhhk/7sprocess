import { AppError } from "@/lib/apiError";
import { reviewRepository } from "@/repositories/review.repository";
import { productRepository } from "@/repositories/product.repository";
import { orderRepository } from "@/repositories/order.repository";
import { Product } from "@/models/Product";
import { REVIEW_STATUS } from "@/models/Review";

export const reviewService = {
  async create(userId, { productId, rating, comment }) {
    const product = await productRepository.findById(productId);
    if (!product) throw AppError.notFound("Product not found");

    const existing = await reviewRepository.findByUserAndProduct(userId, productId);
    if (existing) throw AppError.conflict("You've already reviewed this product");

    // Verified-purchase gate: only customers who actually ordered this
    // product may review it.
    const { items: orders } = await orderRepository.listByUser({
      userId,
      skip: 0,
      limit: 200,
      sort: { createdAt: -1 },
    });
    const purchasedOrder = orders.find((o) => o.items.some((i) => i.product?.toString() === productId));
    if (!purchasedOrder) {
      throw AppError.forbidden("You can only review products you've purchased");
    }

    return reviewRepository.create({
      product: productId,
      user: userId,
      order: purchasedOrder._id,
      rating,
      comment,
      status: REVIEW_STATUS.PENDING,
    });
  },

  async listForProduct(productId, { page, limit, skip }) {
    const { items, total } = await reviewRepository.list({
      skip,
      limit,
      filter: { product: productId, status: REVIEW_STATUS.APPROVED },
    });
    return { items, total, page, limit };
  },

  async adminList({ page, limit, skip, status }) {
    const filter = {};
    if (status) filter.status = status;
    const { items, total } = await reviewRepository.list({ skip, limit, filter });
    return { items, total, page, limit };
  },

  async moderate(reviewId, status) {
    const review = await reviewRepository.updateById(reviewId, { status });
    if (!review) throw AppError.notFound("Review not found");

    if (status === REVIEW_STATUS.APPROVED) {
      const stats = await reviewRepository.productRatingStats(review.product);
      await Product.findByIdAndUpdate(review.product, {
        ratingAvg: Math.round(stats.avg * 10) / 10,
        ratingCount: stats.count,
      });
    }

    return review;
  },

  async reply(reviewId, replyText) {
    const review = await reviewRepository.updateById(reviewId, {
      adminReply: replyText,
      adminReplyAt: new Date(),
    });
    if (!review) throw AppError.notFound("Review not found");
    return review;
  },

  async remove(reviewId) {
    const review = await reviewRepository.findById(reviewId);
    if (!review) throw AppError.notFound("Review not found");
    await reviewRepository.deleteById(reviewId);

    const stats = await reviewRepository.productRatingStats(review.product._id ?? review.product);
    await Product.findByIdAndUpdate(review.product._id ?? review.product, {
      ratingAvg: Math.round(stats.avg * 10) / 10,
      ratingCount: stats.count,
    });
  },
};
