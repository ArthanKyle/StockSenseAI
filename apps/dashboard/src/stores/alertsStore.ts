import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";
import type { Alert } from "./schemas";
import apiClient from "../lib/api-client";

interface AxiosError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

export interface AlertsState {
  alerts: Alert[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
}

export interface AlertsActions {
  fetchAlerts: () => Promise<void>;
  markAsRead: (alertId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismissAlert: (alertId: string) => Promise<void>;
  clearError: () => void;
}

const initialState: AlertsState = {
  alerts: [],
  unreadCount: 0,
  isLoading: false,
  error: null,
};

export const useAlertsStore = create<AlertsState & AlertsActions>()(
  devtools(
    persist(
      (set) => ({
        ...initialState,

        fetchAlerts: async () => {
          set({ isLoading: true, error: null });
          try {
            const response = await apiClient.get<Alert[]>("/alerts");
            const unreadCount = response.data.filter((a) => !a.read).length;
            set({ alerts: response.data, unreadCount, isLoading: false });
          } catch (error) {
            const axiosError = error as AxiosError;
            set({
              isLoading: false,
              error: axiosError.response?.data?.message || "Failed to fetch alerts",
            });
          }
        },

        markAsRead: async (alertId) => {
          set((state) => ({
            alerts: state.alerts.map((alert) =>
              alert.id === alertId ? { ...alert, read: true } : alert
            ),
            unreadCount: state.unreadCount - 1,
          }));
          try {
            await apiClient.patch(`/alerts/${alertId}/read`);
          } catch (error) {
            const axiosError = error as AxiosError;
            console.error("Failed to mark alert as read:", axiosError);
          }
        },

        markAllAsRead: async () => {
          set((state) => ({
            alerts: state.alerts.map((alert) => ({ ...alert, read: true })),
            unreadCount: 0,
          }));
          try {
            await apiClient.patch("/alerts/read-all");
          } catch (error) {
            const axiosError = error as AxiosError;
            console.error("Failed to mark all alerts as read:", axiosError);
          }
        },

        dismissAlert: async (alertId) => {
          set((state) => ({
            alerts: state.alerts.filter((alert) => alert.id !== alertId),
            unreadCount: state.unreadCount - (state.alerts.find((a) => a.id === alertId && !a.read) ? 1 : 0),
          }));
          try {
            await apiClient.delete(`/alerts/${alertId}`);
          } catch (error) {
            const axiosError = error as AxiosError;
            console.error("Failed to dismiss alert:", axiosError);
          }
        },

        clearError: () => set({ error: null }),
      }),
      { name: "alerts-storage" }
    )
  )
);

