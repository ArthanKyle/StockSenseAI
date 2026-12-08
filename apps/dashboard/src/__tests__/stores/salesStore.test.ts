import { describe, it, expect, vi, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { useSalesStore } from "../../stores/salesStore";

vi.mock("../../lib/api-client", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("salesStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
    useSalesStore.getState().clearError();
  });

  it("should have initial state", () => {
    const state = useSalesStore.getState();
    expect(state.sales).toEqual([]);
    expect(state.slowMovingItems).toEqual([]);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should fetch sales successfully", async () => {
    const mockSales = [
      {
        id: "1",
        businessId: "b1",
        userId: "u1",
        totalAmount: 199.98,
        items: [
          {
            id: "item1",
            productId: "p1",
            quantity: 2,
            unitPrice: 99.99,
          },
        ],
        createdAt: "2024-01-01T00:00:00.000Z",
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: mockSales,
    });

    await useSalesStore.getState().fetchSales();

    const state = useSalesStore.getState();
    expect(state.sales).toEqual(mockSales);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should handle fetch sales error", async () => {
    (vi.mocked((await import("../../lib/api-client")).default.get)).mockRejectedValueOnce({
      response: {
        data: { message: "Network error" },
      },
    });

    await useSalesStore.getState().fetchSales();

    const state = useSalesStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe("Network error");
  });

  it("should fetch slow moving items successfully", async () => {
    const mockSlowMovingItems = [
      {
        productId: "p1",
        productName: "Slow Product",
        avgSales: 1.5,
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: { items: mockSlowMovingItems },
    });

    await useSalesStore.getState().fetchSlowMovingItems();

    const state = useSalesStore.getState();
    expect(state.slowMovingItems).toEqual(mockSlowMovingItems);
    expect(state.isLoading).toBe(false);
  });

  it("should clear error", () => {
    useSalesStore.getState().clearError();
    expect(useSalesStore.getState().error).toBeNull();
  });
});

