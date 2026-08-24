export const ADMIN_NAV_SECTIONS = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: "grid" }],
  },
  {
    label: "Commerce",
    items: [
      { href: "/admin/orders", label: "Orders", icon: "bag" },
      { href: "/admin/categories", label: "Categories", icon: "tag" },
      { href: "/admin/menu", label: "Menu", icon: "cup" },
      { href: "/admin/making", label: "Making", icon: "cup" },
      { href: "/admin/inventory", label: "Inventory", icon: "box" },
      { href: "/admin/coupons", label: "Coupons", icon: "ticket" },
      { href: "/admin/discounts", label: "Discounts", icon: "percent" },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/admin/customers", label: "Customers", icon: "users" },
      { href: "/admin/club", label: "Club", icon: "chat" },
      { href: "/admin/reviews", label: "Reviews", icon: "star" },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/admin/analytics", label: "Analytics", icon: "chart" },
      { href: "/admin/payments", label: "Payments", icon: "card" },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/notifications", label: "Notifications", icon: "bell" },
      { href: "/admin/security", label: "Security", icon: "shield" },
      { href: "/admin/settings", label: "Settings", icon: "gear" },
    ],
  },
];
