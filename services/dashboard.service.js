import { userRepository } from "@/repositories/user.repository";
import { orderRepository } from "@/repositories/order.repository";
import { productRepository } from "@/repositories/product.repository";
import { categoryRepository } from "@/repositories/category.repository";
import { clubRepository } from "@/repositories/club.repository";
import { chatRoomRepository } from "@/repositories/chatRoom.repository";
import { couponRepository } from "@/repositories/coupon.repository";
import { discountRepository } from "@/repositories/discount.repository";
import { ORDER_STATUS, ROLES } from "@/config/constants";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek() {
  const d = startOfToday();
  const day = d.getDay(); // 0 = Sunday
  d.setDate(d.getDate() - day);
  return d;
}

function startOfMonth() {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

export const dashboardService = {
  async getStats() {
    const now = new Date();
    const last7Days = new Date(now.getTime() - 7 * DAY_MS);
    const last30Days = new Date(now.getTime() - 30 * DAY_MS);
    const onlineSince = new Date(now.getTime() - 5 * 60 * 1000);
    const today = startOfToday();
    const weekStart = startOfWeek();
    const monthStart = startOfMonth();

    const [
      totalUsers,
      totalAdmins,
      newUsersToday,
      newUsers7d,
      onlineUsers,
      returningCustomers,
      totalOrders,
      pendingOrders,
      preparingOrders,
      outForDeliveryOrders,
      deliveredOrders,
      cancelledOrders,
      orders7d,
      orders30d,
      totalRevenue,
      revenueToday,
      revenueWeek,
      revenueMonth,
      revenueByDay,
      totalProducts,
      totalCategories,
      lowStockProducts,
      outOfStockCount,
      topSelling,
      activeClubs,
      activeChatRooms,
      totalCoupons,
      activeCoupons,
      totalDiscounts,
      activeDiscounts,
    ] = await Promise.all([
      userRepository.countAll(),
      userRepository.countByRole(ROLES.ADMIN),
      userRepository.countCreatedSince(today),
      userRepository.countCreatedSince(last7Days),
      userRepository.countOnlineSince(onlineSince),
      userRepository.countReturning(),
      orderRepository.countAll(),
      orderRepository.countByStatus(ORDER_STATUS.PENDING),
      orderRepository.countByStatus(ORDER_STATUS.PREPARING),
      orderRepository.countByStatus(ORDER_STATUS.OUT_FOR_DELIVERY),
      orderRepository.countByStatus(ORDER_STATUS.DELIVERED),
      orderRepository.countByStatus(ORDER_STATUS.CANCELLED),
      orderRepository.countCreatedSince(last7Days),
      orderRepository.countCreatedSince(last30Days),
      orderRepository.revenueSince(new Date(0)),
      orderRepository.revenueSince(today),
      orderRepository.revenueSince(weekStart),
      orderRepository.revenueSince(monthStart),
      orderRepository.revenueByDay(14),
      productRepository.countAll(),
      categoryRepository.countAll(),
      productRepository.lowStock(5, 10),
      productRepository.countByFilter({ stock: 0 }),
      productRepository.topSelling(5),
      clubRepository.countActive(),
      chatRoomRepository.countActive(),
      couponRepository.list({ skip: 0, limit: 1, filter: {} }).then((r) => r.total),
      couponRepository.list({ skip: 0, limit: 1, filter: { isActive: true } }).then((r) => r.total),
      discountRepository.list({ skip: 0, limit: 1, filter: {} }).then((r) => r.total),
      discountRepository.list({ skip: 0, limit: 1, filter: { isActive: true } }).then((r) => r.total),
    ]);

    return {
      users: {
        total: totalUsers,
        admins: totalAdmins,
        newToday: newUsersToday,
        newLast7Days: newUsers7d,
        online: onlineUsers,
        returning: returningCustomers,
      },
      orders: {
        total: totalOrders,
        pending: pendingOrders,
        preparing: preparingOrders,
        outForDelivery: outForDeliveryOrders,
        delivered: deliveredOrders,
        cancelled: cancelledOrders,
        last7Days: orders7d,
        last30Days: orders30d,
      },
      revenue: {
        total: totalRevenue,
        today: revenueToday,
        week: revenueWeek,
        month: revenueMonth,
        byDay: revenueByDay,
      },
      catalog: {
        totalProducts,
        totalCategories,
        lowStockCount: lowStockProducts.length,
        lowStockProducts,
        outOfStockCount,
        topSelling,
      },
      club: {
        activeClubs,
        activeChatRooms,
      },
      promotions: {
        totalCoupons,
        activeCoupons,
        totalDiscounts,
        activeDiscounts,
      },
    };
  },
};
