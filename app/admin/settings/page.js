"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/apiClient";
import PageHeader from "@/components/admin/PageHeader";
import Badge from "@/components/admin/Badge";
import { Field, TextInput, Checkbox, Select, SubmitButton } from "@/components/admin/FormField";
import ErrorState from "@/components/common/ErrorState";
import Skeleton from "@/components/common/Skeleton";

function SectionCard({ title, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-md p-5 mb-4">
      <p className="text-white text-sm font-sans mb-4">{title}</p>
      {children}
    </div>
  );
}

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [orderScreenMode, setOrderScreenMode] = useState("screen");
  const [newOrderScreenPassword, setNewOrderScreenPassword] = useState("");
  const [isSavingOrderScreen, setIsSavingOrderScreen] = useState(false);

  const load = () => {
    setError(null);
    Promise.all([api.get("/api/admin/settings"), api.get("/api/admin/system-info")])
      .then(([settings, info]) => {
        setForm(settings.data);
        setOrderScreenMode(settings.data.orderScreenMode || "screen");
        setSystemInfo(info.data);
      })
      .catch((err) => setError(err.message || "Failed to load settings"));
  };

  useEffect(load, []);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const setSocial = (key, value) =>
    setForm((prev) => ({ ...prev, socialLinks: { ...prev.socialLinks, [key]: value } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await api.patch("/api/admin/settings", {
        storeName: form.storeName,
        currency: form.currency,
        taxRate: Number(form.taxRate),
        deliveryFee: Number(form.deliveryFee),
        freeDeliveryThreshold: form.freeDeliveryThreshold === "" || form.freeDeliveryThreshold === null ? null : Number(form.freeDeliveryThreshold),
        chatExpiryMinutes: Number(form.chatExpiryMinutes),
        clubJoinDurationMinutes: Number(form.clubJoinDurationMinutes),
        clubDemoMode: form.clubDemoMode,
        orderDemoMode: form.orderDemoMode,
        inventoryManagementEnabled: form.inventoryManagementEnabled,
        adminDemoMode: form.adminDemoMode,
        maintenanceMode: form.maintenanceMode,
        contactEmail: form.contactEmail,
        contactPhone: form.contactPhone,
        socialLinks: form.socialLinks,
      });
      setForm(res.data);
      showToast({ title: "Settings saved", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't save settings", description: err.message, tone: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOrderScreenSubmit = async (e) => {
    e.preventDefault();
    setIsSavingOrderScreen(true);
    try {
      const payload = { mode: orderScreenMode };
      if (newOrderScreenPassword.trim()) payload.newPassword = newOrderScreenPassword.trim();
      const res = await api.patch("/api/admin/settings/order-screen", payload);
      setForm((prev) => ({ ...prev, orderScreenMode: res.data.orderScreenMode }));
      setNewOrderScreenPassword("");
      showToast({ title: "Order Screen settings saved", tone: "success" });
    } catch (err) {
      showToast({ title: "Couldn't save Order Screen settings", description: err.message, tone: "error" });
    } finally {
      setIsSavingOrderScreen(false);
    }
  };

  if (error) {
    return (
      <div>
        <PageHeader title="Settings" />
        <ErrorState message={error} onRetry={load} />
      </div>
    );
  }

  if (!form) {
    return (
      <div>
        <PageHeader title="Settings" />
        <div className="px-4 lg:px-8 space-y-3">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-40 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="pb-12">
      <PageHeader title="Settings" subtitle="Coffee shop, Club, chat, and notification configuration" />

      <form onSubmit={handleSubmit} className="px-4 lg:px-8 max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard title="Coffee Shop">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Store name">
              <TextInput value={form.storeName} onChange={(e) => set("storeName", e.target.value)} />
            </Field>
            <Field label="Currency">
              <TextInput value={form.currency} onChange={(e) => set("currency", e.target.value)} />
            </Field>
            <Field label="Tax rate (%)">
              <TextInput type="number" value={form.taxRate} onChange={(e) => set("taxRate", e.target.value)} />
            </Field>
            <Field label="Delivery fee">
              <TextInput type="number" value={form.deliveryFee} onChange={(e) => set("deliveryFee", e.target.value)} />
            </Field>
            <Field label="Free delivery above (optional)">
              <TextInput type="number" value={form.freeDeliveryThreshold ?? ""} onChange={(e) => set("freeDeliveryThreshold", e.target.value)} placeholder="No free delivery" />
            </Field>
          </div>
          <Field label=" ">
            <Checkbox label="Maintenance mode" checked={form.maintenanceMode} onChange={(v) => set("maintenanceMode", v)} />
          </Field>
        </SectionCard>

        <SectionCard title="Club & Chat">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Chat expiration (minutes)" hint="How long a private Club chat stays open after acceptance.">
              <TextInput type="number" value={form.chatExpiryMinutes} onChange={(e) => set("chatExpiryMinutes", e.target.value)} />
            </Field>
            <Field label="Club Join Duration (minutes)" hint="How long a user's Club access stays valid after a successful order.">
              <TextInput type="number" value={form.clubJoinDurationMinutes} onChange={(e) => set("clubJoinDurationMinutes", e.target.value)} />
            </Field>
          </div>
          <Field label=" " hint="Lets any logged-in user enter the Club without a real order — for demos only.">
            <Checkbox label="Club Demo Mode" checked={form.clubDemoMode} onChange={(v) => set("clubDemoMode", v)} />
          </Field>
          <Field label=" " hint="Admins can create demo orders without payment, for testing/demonstration.">
            <Checkbox label="Order Demo Mode" checked={form.orderDemoMode} onChange={(v) => set("orderDemoMode", v)} />
          </Field>
          <Field label=" " hint="When enabled, each order automatically deducts ingredients from Inventory based on the items' use arrays.">
            <Checkbox label="Inventory Auto-Decrement" checked={form.inventoryManagementEnabled} onChange={(v) => set("inventoryManagementEnabled", v)} />
          </Field>
          <Field
            label=" "
            hint="⚠️ Lets ANYONE view the whole admin panel with real data, no login required — for showing it off. Every change/save is still blocked for everyone but a real logged-in admin, no exceptions. The real admin account itself can never be edited from the panel at all, in or out of demo mode — only directly in the database."
          >
            <Checkbox label="Admin Demo Mode" checked={form.adminDemoMode} onChange={(v) => set("adminDemoMode", v)} />
          </Field>
        </SectionCard>

        <SectionCard title="Contact & Social">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Contact email">
              <TextInput type="email" value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
            </Field>
            <Field label="Contact phone">
              <TextInput value={form.contactPhone} onChange={(e) => set("contactPhone", e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Instagram">
              <TextInput value={form.socialLinks?.instagram || ""} onChange={(e) => setSocial("instagram", e.target.value)} />
            </Field>
            <Field label="Telegram">
              <TextInput value={form.socialLinks?.telegram || ""} onChange={(e) => setSocial("telegram", e.target.value)} />
            </Field>
            <Field label="WhatsApp">
              <TextInput value={form.socialLinks?.whatsapp || ""} onChange={(e) => setSocial("whatsapp", e.target.value)} />
            </Field>
          </div>
        </SectionCard>
        </div>

        <SubmitButton isSubmitting={isSubmitting}>Save settings</SubmitButton>
      </form>

      <div className="px-4 lg:px-8 max-w-5xl mt-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
      {/* Order Screen -- separate form/endpoint because changing the
          password needs hashing, not a plain field passthrough. */}
      <form onSubmit={handleOrderScreenSubmit}>
        <SectionCard title="Order Screen">
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Fulfillment mode"
              hint="How placed orders reach staff: the live queue, a receipt printer, or both."
            >
              <Select
                value={orderScreenMode}
                onChange={(e) => setOrderScreenMode(e.target.value)}
                options={[
                  { value: "screen", label: "Order Screen only" },
                  { value: "printer", label: "Receipt Printer only" },
                  { value: "both", label: "Both" },
                ]}
              />
            </Field>
            <Field
              label={form.orderScreenPasswordUpdatedAt ? "Change password" : "Set password"}
              hint={
                form.orderScreenPasswordUpdatedAt
                  ? "Leave blank to keep the current password. Changing it signs out every open Order Screen."
                  : "No password set yet -- the Order Screen stays locked until you set one."
              }
            >
              <TextInput
                type="password"
                value={newOrderScreenPassword}
                onChange={(e) => setNewOrderScreenPassword(e.target.value)}
                placeholder={form.orderScreenPasswordUpdatedAt ? "••••••••" : "Set a password"}
              />
            </Field>
          </div>
        </SectionCard>
        <SubmitButton isSubmitting={isSavingOrderScreen}>Save Order Screen settings</SubmitButton>
      </form>

      {/* Read-only system configuration */}
      <div>
        <p className="text-[10px] text-zinc-600 uppercase tracking-[0.2em] font-sans mb-2">
          System Configuration (read-only)
        </p>
        <div className="rounded-2xl border border-white/10 bg-black/30 p-5 space-y-3 text-sm">
          <p className="text-zinc-500 text-xs mb-3">
            These are controlled by environment variables, not editable here — see{" "}
            <code className="text-[#d4b38a]">WHAT_I_MUST_DO_AFTER_YOU_FINISH.md</code> for how to change them.
          </p>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Environment</span>
            <Badge tone={systemInfo.environment === "production" ? "success" : "neutral"}>{systemInfo.environment}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Image uploads (Cloudinary)</span>
            <Badge tone={systemInfo.uploadProvider === "cloudinary" && systemInfo.cloudinaryConfigured ? "success" : "neutral"}>
              {systemInfo.uploadProvider === "cloudinary" ? (systemInfo.cloudinaryConfigured ? "connected" : "not configured") : "using local storage"}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Payments (Stripe)</span>
            <Badge tone={systemInfo.paymentProvider === "stripe" && systemInfo.stripeConfigured ? "success" : "neutral"}>
              {systemInfo.paymentProvider === "stripe" ? (systemInfo.stripeConfigured ? "connected" : "not configured") : "cash on delivery"}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Cron endpoint protected</span>
            <Badge tone={systemInfo.cronProtected ? "success" : "warning"}>{systemInfo.cronProtected ? "yes" : "no secret set"}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">JWT session length</span>
            <span className="text-zinc-300 text-xs">{systemInfo.jwtAccessExpiresIn} / {systemInfo.jwtRefreshExpiresIn}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-400">Rate limit</span>
            <span className="text-zinc-300 text-xs">{systemInfo.rateLimitMax} req / {systemInfo.rateLimitWindowMs / 1000}s</span>
          </div>
        </div>
      </div>
        </div>
      </div>
    </div>
  );
}
