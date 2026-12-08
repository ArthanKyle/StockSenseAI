import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type { Sale, SaleItem } from "./schemas";
import apiClient from "../lib/api-client";

interface AxiosError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

export interface SalesState {
  sales: Sale[];
  slowMovingItems: Array<{ productId: string; productName: string; avgSales: number }>;
  isLoading: boolean;
  error: string | null;
}

export interface SalesActions {
  fetchSales: () => Promise<void>;
  fetchSlowMovingItems: () => Promise<void>;
  recordSale: (items: SaleItem[]) => Promise<void>;
  clearError: () => void;
}

const initialState: SalesState = {
  sales: [],
  slowMovingItems: [],
  isLoading: false,
  error: null,
};

export const useSalesStore = create<SalesState & SalesActions>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,

        fetchSales: async () => {
          set({ isLoading: true, error: null });
          try {
            const response = await apiClient.get<Sale[]>("/sales");
            set({ sales: response.data, isLoading: false });
          } catch (error) {
            const axiosError = error as AxiosError;
            set({
              isLoading: false,
              error: axiosError.response?.data?.message || "Failed to fetch sales",
            });
          }
        },

        fetchSlowMovingItems: async () => {
          set({ isLoading: true, error: null });
          try {
            const response = await apiClient.get<{ items: Array<{ productId: string; productName: string; avgSales: number }> }>("/sales/slow-moving");
            set({ slowMovingItems: response.data.items, isLoading: false });
          } catch (error) {
            const axiosError = error as AxiosError;
            set({
              isLoading: false,
              error: axiosError.response?.data?.message || "Failed to fetch slow-moving items",
            });
          }
        },

        recordSale: async (items) => {
          set({ isLoading: true, error: null });
          try {
            await apiClient.post<Sale>("/sales", { items });
            set((state) => ({
              sales: [{ id: "new-sale", businessId: "", userId: "", totalAmount: items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0), items, createdAt: new Date().toISOString(), user: undefined }, ...state.sales],
              isLoading: false,
            }));
          } catch (error) {
            const axiosError = error as AxiosError;
            set({
              isLoading: false,
              error: axiosError.response?.data?.message || "Failed to record sale",
            });
          }
        },

        clearError: () => set({ error: null }),
      }),
      { name: "sales-storage" }
    )
  )
);

