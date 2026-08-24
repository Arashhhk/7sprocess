"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import StatCard from "@/components/admin/StatCard";
import { Avatar } from "@/components/club/MemberAvatarStack";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";
import EmptyState from "@/components/common/EmptyState";

function money(n) {
  return `$${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function CustomerList({ title, subtitle, customers, valueKey, valueFormat }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-md p-4 lg:p-5">
      <p className="text-white text-sm font-sans mb-0.5">{title}</p>
      <p className="text-[11px] text-zinc-500 font-sans mb-4">{subtitle}</p>
      {customers.length === 0 ? (
        <EmptyState title="No data yet" />
      ) : (
        <div className="space-y-2.5">
          {customers.map((c, i) => (
            <div key={c.userId} className="flex items-center gap-3">
              <span className="text-zinc-600 text-xs w-4">{i + 1}</span>
              <Avatar user={c} size={8} />
              <div className="min-w-0 flex-1">
                <p className="text-white text-sm truncate">{c.name}</p>
                <p className="text-zinc-500 text-xs truncate">{c.email}</p>
              </div>
              <span className="text-[#d4b38a] font-sans text-sm flex-shrink-0">
                {valueFormat === "currency" ? money(c[valueKey]) : c[valueKey]}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    setData(null);
    Promise.all([api.get("/api/admin/analytics/customers"), api.get("/api/admin/analytics/sales")])
      .then(([customers, sales]) => setData({ customers: customers.data, sales: sales.data }))
      .catch((err) => setError(err.message || "Failed to load analytics"));
  };

  useEffect(load, []);

  if (error) {
    return (
      <div>
        <PageHeader title="Analytics" />
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <PageHeader title="Analytics" />
        <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const { customers, sales } = data;

  return (
    <div className="pb-12">
      <PageHeader title="Analytics" subtitle="Customer value, loyalty, and sales performance" />

      <div className="px-4 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard label="Repeat Customer Rate" value={customers.repeatCustomerRate * 100} format="percent" icon="users" />
        <StatCard label="Avg. Customer LTV" value={customers.averageCustomerLifetimeValue} format="currency" icon="users" />
        <StatCard label="Avg. Order Value" value={sales.averageOrderValue} format="currency" icon="bag" />
        <StatCard label="Best Selling Day" value={sales.bestSellingDay?.day || "—"} format="text" icon="chart" />
      </div>

      <div className="px-4 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CustomerList
          title="Highest Spending Customers"
          subtitle="Lifetime paid revenue"
          customers={customers.topCustomersBySpend}
          valueKey="totalSpent"
          valueFormat="currency"
        />
        <CustomerList
          title="Most Active Customers"
          subtitle="By number of orders"
          customers={customers.mostActiveCustomers}
          valueKey="orderCount"
        />
      </div>
    </div>
  );
}
