import { orderRepository } from "@/repositories/order.repository";
import { userRepository } from "@/repositories/user.repository";
import { productRepository } from "@/repositories/product.repository";

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const analyticsService = {
  async getCustomerAnalytics() {
    const [topSpenders, mostActive, repeatStats, clvStats] = await Promise.all([
      orderRepository.topCustomersBySpend(10),
      orderRepository.mostActiveCustomers(10),
      orderRepository.repeatCustomerStats(),
      orderRepository.averageCustomerLifetimeValue(),
    ]);

    return {
      topCustomersBySpend: topSpenders,
      mostActiveCustomers: mostActive,
      repeatCustomerRate: repeatStats.repeatRate,
      totalCustomers: repeatStats.totalCustomers,
      repeatCustomers: repeatStats.repeatCustomers,
      averageCustomerLifetimeValue: clvStats.avgCLV,
    };
  },

  async getSalesAnalytics() {
    const [bestProducts, bestCategories, peakHoursRaw, dayOfWeekRaw, aov, aov30d] = await Promise.all([
      orderRepository.bestSellingProducts(10),
      orderRepository.bestSellingCategories(10),
      orderRepository.peakOrderHours(),
      orderRepository.ordersByDayOfWeek(),
      orderRepository.averageOrderValue(),
      orderRepository.averageOrderValue({ since: new Date(Date.now() - 30 * DAY_MS) }),
    ]);

    // Fill in every hour 0-23 (even ones with zero orders) for a clean chart.
    const peakHours = Array.from({ length: 24 }, (_, hour) => {
      const found = peakHoursRaw.find((r) => r._id === hour);
      return { hour, count: found?.count ?? 0 };
    });

    const byDayOfWeek = dayOfWeekRaw.map((r) => ({
      day: DAY_NAMES[r._id - 1] ?? String(r._id),
      count: r.count,
      revenue: r.revenue,
    }));
    const bestDay = byDayOfWeek.reduce(
      (best, d) => (d.revenue > (best?.revenue ?? -1) ? d : best),
      null
    );

    return {
      bestSellingProducts: bestProducts,
      bestSellingCategories: bestCategories,
      peakOrderHours: peakHours,
      salesByDayOfWeek: byDayOfWeek,
      bestSellingDay: bestDay,
      averageOrderValue: aov.avg,
      averageOrderValueLast30Days: aov30d.avg,
    };
  },

  async getRevenueAnalytics() {
    const [byDay, byMonth, statusBreakdown] = await Promise.all([
      orderRepository.revenueByDay(30),
      orderRepository.revenueByMonth(12),
      orderRepository.ordersByStatusBreakdown(),
    ]);
    return { revenueByDay: byDay, revenueByMonth: byMonth, ordersByStatus: statusBreakdown };
  },

  async getUserGrowthAnalytics() {
    const byDay = await userRepository.growthByDay(30);
    return { userGrowthByDay: byDay };
  },

  async getProductPopularity(limit = 15) {
    // "Popularity" combines actual sales velocity with rating signal —
    // both are real, existing fields on Product (soldCount, ratingAvg).
    const { items } = await productRepository.list({
      skip: 0,
      limit,
      sort: { soldCount: -1 },
      filter: {},
    });
    return items.map((p) => ({
      _id: p._id,
      name: p.name,
      image: p.images?.[0] ?? null,
      soldCount: p.soldCount,
      ratingAvg: p.ratingAvg,
      ratingCount: p.ratingCount,
      stock: p.stock,
    }));
  },
};
