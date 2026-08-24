"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useDashboardData } from "@/hooks/useDashboardData";
import PageHeader from "@/components/admin/PageHeader";
import StatCard from "@/components/admin/StatCard";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";
import {
  RevenueAreaChart,
  SimpleBarChart,
  MultiBarChart,
  DonutChart,
} from "@/components/admin/charts";

function SectionLabel({ children }) {
  return (
    <p className="px-4 lg:px-8 mt-6 mb-2 text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans">
      {children}
    </p>
  );
}

function StatGrid({ children }) {
  return (
    <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">{children}</div>
  );
}

function ChartGrid({ children }) {
  return <div className="px-4 lg:px-8 mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">{children}</div>;
}

export default function AdminDashboardPage() {
  const { data, isLoading, error, refresh } = useDashboardData();
  const rootRef = useRef(null);

  useEffect(() => {
    if (!isLoading && data && rootRef.current) {
      gsap.fromTo(
        rootRef.current.querySelectorAll(".animate-item"),
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, stagger: 0.04, ease: "power3.out" }
      );
    }
  }, [isLoading, data]);

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Real-time overview of Moon Coffee" />
        <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <ErrorState message={error} onRetry={refresh} />
      </div>
    );
  }

  const { stats, sales, revenue, userGrowth, productPopularity } = data;

  const clubActivityData = [
    { label: "Active Clubs", count: stats.club.activeClubs },
    { label: "Active Chats", count: stats.club.activeChatRooms },
  ];

  const statusDonutData = Object.entries(revenue.ordersByStatus).map(([status, count]) => ({
    status: status.replace(/_/g, " "),
    count,
  }));

  return (
    <div ref={rootRef}>
      <PageHeader
        title="Dashboard"
        subtitle={`Average order value: $${sales.averageOrderValue.toFixed(2)} · Best day: ${sales.bestSellingDay?.day ?? "—"}`}
      />

      <SectionLabel>Revenue</SectionLabel>
      <StatGrid>
        <StatCard label="Total Revenue" value={stats.revenue.total} format="currency" icon="card" />
        <StatCard label="Today's Revenue" value={stats.revenue.today} format="currency" icon="card" />
        <StatCard label="Weekly Revenue" value={stats.revenue.week} format="currency" icon="card" />
        <StatCard label="Monthly Revenue" value={stats.revenue.month} format="currency" icon="card" />
      </StatGrid>

      <SectionLabel>Orders</SectionLabel>
      <StatGrid>
        <StatCard label="Total Orders" value={stats.orders.total} icon="bag" />
        <StatCard label="Pending" value={stats.orders.pending} icon="bag" tone="warning" />
        <StatCard label="Preparing" value={stats.orders.preparing} icon="bag" tone="warning" />
        <StatCard label="Delivered" value={stats.orders.delivered} icon="bag" tone="success" />
        <StatCard label="Cancelled" value={stats.orders.cancelled} icon="bag" tone="danger" />
      </StatGrid>

      <SectionLabel>Customers</SectionLabel>
      <StatGrid>
        <StatCard label="Registered Users" value={stats.users.total} icon="users" />
        <StatCard label="Online Now" value={stats.users.online} icon="users" tone="success" />
        <StatCard label="New Today" value={stats.users.newToday} icon="users" />
        <StatCard label="Returning Customers" value={stats.users.returning} icon="users" />
      </StatGrid>

      <SectionLabel>Catalog & Promotions</SectionLabel>
      <StatGrid>
        <StatCard label="Total Products" value={stats.catalog.totalProducts} icon="cup" />
        <StatCard label="Low Stock" value={stats.catalog.lowStockCount} icon="box" tone="warning" />
        <StatCard label="Out of Stock" value={stats.catalog.outOfStockCount} icon="box" tone="danger" />
        <StatCard label="Categories" value={stats.catalog.totalCategories} icon="tag" />
        <StatCard label="Active Coupons" value={stats.promotions.activeCoupons} icon="ticket" />
        <StatCard label="Active Discounts" value={stats.promotions.activeDiscounts} icon="percent" />
      </StatGrid>

      <SectionLabel>Club</SectionLabel>
      <StatGrid>
        <StatCard label="Active Clubs" value={stats.club.activeClubs} icon="chat" />
        <StatCard label="Active Chat Rooms" value={stats.club.activeChatRooms} icon="chat" />
      </StatGrid>

      <SectionLabel>Analytics</SectionLabel>
      <ChartGrid>
        <RevenueAreaChart
          title="Revenue"
          subtitle="Last 14 days"
          data={stats.revenue.byDay}
          xKey="_id"
          yKey="total"
          yLabel="Revenue"
        />
        <DonutChart
          title="Orders by Status"
          subtitle="All-time breakdown"
          data={statusDonutData}
          nameKey="status"
          valueKey="count"
        />
        <RevenueAreaChart
          title="User Growth"
          subtitle="Signups, last 30 days"
          data={userGrowth}
          xKey="_id"
          yKey="count"
          yLabel="Signups"
        />
        <MultiBarChart
          title="Club Activity"
          subtitle="Right now"
          data={clubActivityData}
          xKey="label"
          bars={[{ key: "count", label: "Count" }]}
        />
        <SimpleBarChart
          title="Product Popularity"
          subtitle="By units sold, all-time"
          data={productPopularity.map((p) => ({ name: p.name, soldCount: p.soldCount }))}
          xKey="name"
          yKey="soldCount"
          yLabel="Sold"
        />
        <SimpleBarChart
          title="Best Selling Products"
          subtitle="By units sold"
          data={sales.bestSellingProducts.map((p) => ({ name: p.name, unitsSold: p.unitsSold }))}
          xKey="name"
          yKey="unitsSold"
          yLabel="Units"
        />
        <DonutChart
          title="Best Selling Categories"
          subtitle="By units sold"
          data={sales.bestSellingCategories}
          nameKey="title"
          valueKey="unitsSold"
        />
        <SimpleBarChart
          title="Sales by Day of Week"
          subtitle="Revenue, all-time"
          data={sales.salesByDayOfWeek}
          xKey="day"
          yKey="revenue"
          yLabel="Revenue"
        />
        <RevenueAreaChart
          title="Sales by Month"
          subtitle="Last 12 months"
          data={revenue.revenueByMonth}
          xKey="_id"
          yKey="total"
          yLabel="Revenue"
        />
        <SimpleBarChart
          title="Peak Order Hours"
          subtitle="Orders by hour of day"
          data={sales.peakOrderHours}
          xKey="hour"
          yKey="count"
          yLabel="Orders"
        />
      </ChartGrid>

      <div className="h-8" />
    </div>
  );
}
