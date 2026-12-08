import { describe, it, expect, vi, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { useProductsStore } from "../../stores/productsStore";

vi.mock("../../lib/api-client", () => ({
  default: {
    get: vi.fn(),
  },
}));

describe("productsStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cleanup();
    useProductsStore.getState().clearError();
    useProductsStore.getState().setFilters({
      category: "all",
      stockStatus: "all",
    });
  });

  it("should have initial state", () => {
    const state = useProductsStore.getState();
    expect(state.products).toEqual([]);
    expect(state.selectedProduct).toBeNull();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.filters).toEqual({ category: "all", stockStatus: "all" });
  });

  it("should fetch products successfully", async () => {
    const mockProducts = [
      {
        id: "1",
        name: "Test Product",
        sku: "SKU001",
        category: "Electronics",
        currentStock: 10,
        lowStockThreshold: 5,
        unitPrice: 99.99,
        costPrice: 50,
      },
    ];

    (vi.mocked((await import("../../lib/api-client")).default.get)).mockResolvedValueOnce({
      data: mockProducts,
    });

    await useProductsStore.getState().fetchProducts();

    const state = useProductsStore.getState();
    expect(state.products).toEqual(mockProducts);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
  });

  it("should handle fetch products error", async () => {
    (vi.mocked((await import("../../lib/api-client")).default.get)).mockRejectedValueOnce({
      response: {
        data: { message: "Network error" },
      },
    });

    await useProductsStore.getState().fetchProducts();

    const state = useProductsStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBe("Network error");
  });

  it("should select a product", () => {
    const product = {
      id: "1",
      name: "Test Product",
      sku: "SKU001",
      category: "Electronics",
      currentStock: 10,
      lowStockThreshold: 5,
      unitPrice: 99.99,
      costPrice: 50,
    };
    useProductsStore.getState().selectProduct(product);
    expect(useProductsStore.getState().selectedProduct).toBe(product);
  });

  it("should clear product selection", () => {
    const product = {
      id: "1",
      name: "Test Product",
      sku: "SKU001",
      category: "Electronics",
      currentStock: 10,
      lowStockThreshold: 5,
      unitPrice: 99.99,
      costPrice: 50,
    };
    useProductsStore.getState().selectProduct(product);
    useProductsStore.getState().selectProduct(null);
    expect(useProductsStore.getState().selectedProduct).toBeNull();
  });

  it("should update filters", () => {
    useProductsStore.getState().setFilters({ category: "Electronics" });
    expect(useProductsStore.getState().filters).toEqual({
      category: "Electronics",
      stockStatus: "all",
    });
  });

  it("should clear error", () => {
    useProductsStore.getState().clearError();
    expect(useProductsStore.getState().error).toBeNull();
  });
});

