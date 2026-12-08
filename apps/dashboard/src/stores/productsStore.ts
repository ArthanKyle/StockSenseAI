import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type { Product } from "./schemas";
import apiClient from "../lib/api-client";

interface AxiosError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

export interface ProductsState {
  products: Product[];
  selectedProduct: Product | null;
  isLoading: boolean;
  error: string | null;
  filters: {
    category: string;
    stockStatus: "all" | "in_stock" | "low_stock" | "out_of_stock";
  };
}

export interface ProductsActions {
  fetchProducts: () => Promise<void>;
  selectProduct: (product: Product | null) => void;
  setFilters: (filters: Partial<ProductsState["filters"]>) => void;
  clearError: () => void;
}

const initialState: ProductsState = {
  products: [],
  selectedProduct: null,
  isLoading: false,
  error: null,
  filters: {
    category: "all",
    stockStatus: "all",
  },
};

export const useProductsStore = create<ProductsState & ProductsActions>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,

        fetchProducts: async () => {
          set({ isLoading: true, error: null });
          try {
            const response = await apiClient.get<Product[]>("/products");
            set({ products: response.data, isLoading: false });
          } catch (error) {
            const axiosError = error as AxiosError;
            set({
              isLoading: false,
              error: axiosError.response?.data?.message || "Failed to fetch products",
            });
          }
        },

        selectProduct: (product) => set({ selectedProduct: product }),

        setFilters: (filters) =>
          set((state) => ({
            filters: { ...state.filters, ...filters },
          })),

        clearError: () => set({ error: null }),
      }),
      { name: "products-storage" }
    )
  )
);

