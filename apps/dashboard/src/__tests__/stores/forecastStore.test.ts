import { describe, it, expect, vi, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { useForecastStore } from "../../stores/forecastStore";

vi.mock("../../lib/api-client", () => ({
  default: {
    get: vi.fn(),
  },
}));

describe("forecastStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
    useForecastStore.getState().clearError();
  });

  it("should have initial state", () => {
    const state = useForecastStore.getState();
    expect(state.forecasts).toEqual({});
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should fetch forecast successfully", async () => {
    const mockForecasts = [
      {
        productId: "p1",
        productName: "Product X",
        date: "2024-02-01",
        predictedQuantity: 100,
        confidenceLowerBound: 80,
        confidenceUpperBound: 120,
        trend: "increasing",
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: mockForecasts,
    });

    await useForecastStore.getState().fetchForecast("p1");

    const state = useForecastStore.getState();
    expect(state.forecasts["p1"]).toEqual(mockForecasts);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should fetch forecast for multiple products", async () => {
    const mockForecasts1 = [
      {
        productId: "p1",
        productName: "Product X",
        date: "2024-02-01",
        predictedQuantity: 100,
        confidenceLowerBound: 80,
        confidenceUpperBound: 120,
        trend: "increasing",
      },
    ];

    const mockForecasts2 = [
      {
        productId: "p2",
        productName: "Product Y",
        date: "2024-02-01",
        predictedQuantity: 50,
        confidenceLowerBound: 40,
        confidenceUpperBound: 60,
        trend: "decreasing",
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get))
      .mockResolvedValueOnce({ data: mockForecasts1 })
      .mockResolvedValueOnce({ data: mockForecasts2 });

    await useForecastStore.getState().fetchForecast("p1");
    await useForecastStore.getState().fetchForecast("p2");

    const state = useForecastStore.getState();
    expect(state.forecasts["p1"]).toEqual(mockForecasts1);
    expect(state.forecasts["p2"]).toEqual(mockForecasts2);
  });

  it("should handle fetch forecast error", async () => {
    (vi.mocked((await import("../../lib/api-client")).default.get)).mockRejectedValueOnce({
      response: {
        data: { message: "Network error" },
      },
    });

    await useForecastStore.getState().fetchForecast("p1");

    const state = useForecastStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe("Network error");
  });

  it("should clear error", () => {
    useForecastStore.getState().clearError();
    expect(useForecastStore.getState().error).toBeNull();
  });
});

