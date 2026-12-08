import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type { Forecast } from "./schemas";
import apiClient from "../lib/api-client";

interface AxiosError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

export interface ForecastState {
  forecasts: Record<string, Forecast[]>;
  isLoading: boolean;
  error: string | null;
}

export interface ForecastActions {
  fetchForecast: (productId: string) => Promise<void>;
  clearError: () => void;
}

const initialState: ForecastState = {
  forecasts: {},
  isLoading: false,
  error: null,
};

export const useForecastStore = create<ForecastState & ForecastActions>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,

        fetchForecast: async (productId) => {
          set((state) => ({
            isLoading: state.forecasts[productId] ? false : true,
            error: null,
          }));
          try {
            const response = await apiClient.get<Forecast[]>(`/forecast/${productId}`);
            set((state) => ({
              forecasts: {
                ...state.forecasts,
                [productId]: response.data,
              },
              isLoading: false,
            }));
          } catch (error) {
            const axiosError = error as AxiosError;
            set({
              isLoading: false,
              error: axiosError.response?.data?.message || `Failed to fetch forecast for product ${productId}`,
            });
          }
        },

        clearError: () => set({ error: null }),
      }),
      { name: "forecast-storage" }
    )
  )
);

