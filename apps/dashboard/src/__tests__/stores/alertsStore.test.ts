import { describe, it, expect, vi, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { useAlertsStore } from "../../stores/alertsStore";
import type { Alert } from "../../stores/schemas";

vi.mock("../../lib/api-client", () => ({
  default: {
    get: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("alertsStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
    useAlertsStore.getState().clearError();
  });

  it("should have initial state", () => {
    const state = useAlertsStore.getState();
    expect(state.alerts).toEqual([]);
    expect(state.unreadCount).toBe(0);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should fetch alerts successfully", async () => {
    const mockAlerts = [
      {
        id: "1",
        type: "low_stock",
        severity: "high",
        message: "Product X is low on stock",
        productId: "p1",
        productName: "Product X",
        createdAt: "2024-01-01T00:00:00.000Z",
        read: false,
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: mockAlerts,
    });

    await useAlertsStore.getState().fetchAlerts();

    const state = useAlertsStore.getState();
    expect(state.alerts).toEqual(mockAlerts);
    expect(state.unreadCount).toBe(1);
    expect(state.isLoading).toBe(false);
  });

  it("should count only unread alerts", async () => {
    const mockAlerts = [
      {
        id: "1",
        type: "low_stock",
        severity: "high",
        message: "Product X is low on stock",
        productId: "p1",
        productName: "Product X",
        createdAt: "2024-01-01T00:00:00.000Z",
        read: false,
      },
      {
        id: "2",
        type: "expired",
        severity: "medium",
        message: "Product Y expired",
        productId: "p2",
        productName: "Product Y",
        createdAt: "2024-01-01T00:00:00.000Z",
        read: true,
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: mockAlerts,
    });

    await useAlertsStore.getState().fetchAlerts();

    const state = useAlertsStore.getState();
    expect(state.alerts.length).toBe(2);
    expect(state.unreadCount).toBe(1);
  });

  it("should mark alert as read", async () => {
    const mockAlerts: Alert[] = [
      {
        id: "1",
        type: "low_stock",
        severity: "high",
        message: "Product X is low on stock",
        productId: "p1",
        productName: "Product X",
        createdAt: "2024-01-01T00:00:00.000Z",
        read: false,
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: mockAlerts,
    });

    await useAlertsStore.getState().fetchAlerts();
    expect(useAlertsStore.getState().unreadCount).toBe(1);

    vi.mocked((await import("../../lib/api-client")).default.patch).mockResolvedValueOnce({});

    await useAlertsStore.getState().markAsRead("1");

    expect(useAlertsStore.getState().unreadCount).toBe(0);
    expect(
      useAlertsStore.getState().alerts.find((a) => a.id === "1")?.read
    ).toBe(true);
  });

  it("should mark all alerts as read", async () => {
    const mockAlerts = [
      {
        id: "1",
        type: "low_stock",
        severity: "high",
        message: "Product X is low on stock",
        productId: "p1",
        productName: "Product X",
        createdAt: "2024-01-01T00:00:00.000Z",
        read: false,
      },
      {
        id: "2",
        type: "expired",
        severity: "medium",
        message: "Product Y expired",
        productId: "p2",
        productName: "Product Y",
        createdAt: "2024-01-01T00:00:00.000Z",
        read: false,
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: mockAlerts,
    });

    await useAlertsStore.getState().fetchAlerts();
    expect(useAlertsStore.getState().unreadCount).toBe(2);

    vi.mocked((await import("../../lib/api-client")).default.patch).mockResolvedValueOnce({});

    await useAlertsStore.getState().markAllAsRead();

    expect(useAlertsStore.getState().unreadCount).toBe(0);
    expect(useAlertsStore.getState().alerts.every((a) => a.read)).toBe(true);
  });

  it("should dismiss alert", async () => {
    const mockAlerts = [
      {
        id: "1",
        type: "low_stock",
        severity: "high",
        message: "Product X is low on stock",
        productId: "p1",
        productName: "Product X",
        createdAt: "2024-01-01T00:00:00.000Z",
        read: false,
      },
      {
        id: "2",
        type: "expired",
        severity: "medium",
        message: "Product Y expired",
        productId: "p2",
        productName: "Product Y",
        createdAt: "2024-01-01T00:00:00.000Z",
        read: true,
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: mockAlerts,
    });

    await useAlertsStore.getState().fetchAlerts();
    expect(useAlertsStore.getState().alerts.length).toBe(2);

    vi.mocked((await import("../../lib/api-client")).default.delete).mockResolvedValueOnce({});

    await useAlertsStore.getState().dismissAlert("1");

    expect(useAlertsStore.getState().alerts.length).toBe(1);
    expect(useAlertsStore.getState().alerts.find((a) => a.id === "1")).toBeUndefined();
  });

  it("should clear error", () => {
    useAlertsStore.getState().clearError();
    expect(useAlertsStore.getState().error).toBeNull();
  });
});

