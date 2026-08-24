import { AppError } from "@/lib/apiError";
import { couponRepository } from "@/repositories/coupon.repository";

export const couponService = {
  async list({ page, limit, skip, sort, filter = {} }) {
    const { items, total } = await couponRepository.list({ skip, limit, sort, filter });
    return { items, total, page, limit };
  },

  async getById(id) {
    const coupon = await couponRepository.findById(id);
    if (!coupon) throw AppError.notFound("Coupon not found");
    return coupon;
  },

  async create(data) {
    const exists = await couponRepository.codeExists(data.code);
    if (exists) throw AppError.conflict(`Coupon code "${data.code.toUpperCase()}" already exists`);
    return couponRepository.create({ ...data, code: data.code.toUpperCase() });
  },

  async update(id, data) {
    const coupon = await couponRepository.findById(id);
    if (!coupon) throw AppError.notFound("Coupon not found");

    if (data.code) {
      const exists = await couponRepository.codeExists(data.code, id);
      if (exists) throw AppError.conflict(`Coupon code "${data.code.toUpperCase()}" already exists`);
      data.code = data.code.toUpperCase();
    }

    return couponRepository.updateById(id, data);
  },

  async remove(id) {
    const coupon = await couponRepository.findById(id);
    if (!coupon) throw AppError.notFound("Coupon not found");
    await couponRepository.deleteById(id);
  },

  async validateForOrder(code, orderAmount) {
    const coupon = await couponRepository.findByCode(code);
    if (!coupon) throw AppError.notFound("Coupon not found");
    const validity = coupon.isValidForUse(orderAmount);
    if (!validity.valid) throw AppError.badRequest(validity.reason);
    return coupon;
  },
};
