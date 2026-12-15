export type Role = "OWNER" | "MANAGER" | "STAFF";

export interface NavigationItem {
  path: string;
  label: string;
  icon: string;
  allowedRoles: Role[];
}

export const navigationConfig: NavigationItem[] = [
  {
    path: "/dashboard",
    label: "Dashboard",
    icon: "LayoutDashboard",
    allowedRoles: ["OWNER", "MANAGER", "STAFF"],
  },
  {
    path: "/forecasts",
    label: "Forecasts",
    icon: "LayoutDashboard",
    allowedRoles: ["OWNER", "MANAGER", "STAFF"],
  },
  {
    path: "/products",
    label: "Products",
    icon: "Package",
    allowedRoles: ["OWNER", "MANAGER", "STAFF"],
  },
  {
    path: "/sales",
    label: "Sales",
    icon: "ShoppingCart",
    allowedRoles: ["OWNER", "MANAGER", "STAFF"],
  },
  {
    path: "/alerts",
    label: "Alerts",
    icon: "Bell",
    allowedRoles: ["OWNER", "MANAGER"],
  },
  {
    path: "/settings",
    label: "Settings",
    icon: "Settings",
    allowedRoles: ["OWNER"],
  },
];

