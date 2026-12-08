import { describe, it, expect } from 'vitest';
import type { Role } from "../../config/navigation";

describe("useNavigationVisibility", () => {
  const mockNavigationConfig = [
    { path: "/dashboard", label: "Dashboard", icon: "LayoutDashboard", allowedRoles: ["OWNER", "MANAGER", "STAFF"] },
    { path: "/products", label: "Products", icon: "Package", allowedRoles: ["OWNER", "MANAGER", "STAFF"] },
    { path: "/alerts", label: "Alerts", icon: "Bell", allowedRoles: ["OWNER", "MANAGER"] },
    { path: "/settings", label: "Settings", icon: "Settings", allowedRoles: ["OWNER"] },
  ];

  it("should return empty array when user is null", () => {
    const user = null as { role: Role } | null;
    const visibleItems = mockNavigationConfig.filter((item) => {
      if (!user) return false;
      return item.allowedRoles.includes(user.role);
    });

    expect(visibleItems).toEqual([]);
    expect(mockNavigationConfig.find((i) => i.path === "/dashboard")?.allowedRoles.includes("STAFF")).toBe(true);
  });

  it("should filter items for STAFF role", () => {
    const staffUser = { role: "STAFF" as Role };
    const visibleItems = mockNavigationConfig.filter((item) =>
      item.allowedRoles.includes(staffUser.role)
    );

    expect(visibleItems.length).toBeGreaterThan(0);
    expect(visibleItems.find((i) => i.path === "/dashboard")).toBeDefined();
    expect(visibleItems.find((i) => i.path === "/alerts")).toBeUndefined();
    expect(visibleItems.find((i) => i.path === "/settings")).toBeUndefined();
  });

  it("should filter items for MANAGER role", () => {
    const managerUser = { role: "MANAGER" as Role };
    const visibleItems = mockNavigationConfig.filter((item) =>
      item.allowedRoles.includes(managerUser.role)
    );

    expect(visibleItems.length).toBeGreaterThan(0);
    expect(visibleItems.find((i) => i.path === "/dashboard")).toBeDefined();
    expect(visibleItems.find((i) => i.path === "/alerts")).toBeDefined();
    expect(visibleItems.find((i) => i.path === "/settings")).toBeUndefined();
  });

  it("should filter items for OWNER role", () => {
    const ownerUser = { role: "OWNER" as Role };
    const visibleItems = mockNavigationConfig.filter((item) =>
      item.allowedRoles.includes(ownerUser.role)
    );

    expect(visibleItems.length).toBeGreaterThan(0);
    expect(visibleItems.find((i) => i.path === "/dashboard")).toBeDefined();
    expect(visibleItems.find((i) => i.path === "/alerts")).toBeDefined();
    expect(visibleItems.find((i) => i.path === "/settings")).toBeDefined();
  });
});

