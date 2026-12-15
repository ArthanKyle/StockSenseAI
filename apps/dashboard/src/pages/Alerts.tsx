import { useEffect, useState } from "react";
import axios from "axios";
import { useAuthStore } from "../store/authStore";
import { CheckCircle, AlertCircle, Bell } from "lucide-react";

export default function Alerts() {
  const { token } = useAuthStore();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("all");
  const [filterSeverity, setFilterSeverity] = useState("all");

  interface Alert {
    id: string;
    type: "LOW_STOCK" | "SLOW_MOVING" | "RESTOCK_RECOMMENDATION" | "PRICE_CHANGE";
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    message: string;
    productId?: string;
    product?: {
      name: string;
      sku: string;
    };
    isRead: boolean;
    createdAt: string;
  }

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const response = await axios.get("/api/alerts", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAlerts(response.data);
        const unreadCount = response.data.filter((a: Alert) => !a.isRead).length;
        localStorage.setItem("unreadAlerts", unreadCount.toString());
      } catch (error) {
        console.error("Failed to fetch alerts:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
  }, [token]);

  const filteredAlerts = alerts.filter((alert) => {
    const matchesType = filterType === "all" || alert.type === filterType;
    const matchesSeverity = filterSeverity === "all" || alert.severity === filterSeverity;
    return matchesType && matchesSeverity;
  });

  const unreadCount = alerts.filter((a) => !a.isRead).length;

  const formatSeverityColor = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "critical";
      case "HIGH":
        return "high";
      case "MEDIUM":
        return "medium";
      default:
        return "low";
    }
  };

  const formatSeverityLabel = (severity: string) => {
    return severity.charAt(0) + severity.slice(1).toLowerCase();
  };

  if (loading) {
    return (
      <div className="alerts-loading">
        <div className="spinner"></div>
        <p className="loading-text">Loading alerts...</p>
      </div>
    );
  }

  return (
    <div className="alerts-page">
      <div className="alerts-header">
        <div>
          <h1 className="page-title">Alerts</h1>
          <div className="alerts-summary">
            <div className="alerts-summary-item">
              <span className="alerts-summary-label">Total Alerts</span>
              <span className="alerts-summary-value">{alerts.length}</span>
            </div>
            <div className="alerts-summary-item">
              <span className="alerts-summary-label">Unread</span>
              <span className={`alerts-summary-value unread ${unreadCount > 0 ? "unread-active" : ""}`}>
                {unreadCount}
              </span>
            </div>
          </div>
        </div>
        <div className="alerts-actions">
          <button className="action-button action-button-secondary">
            <Bell size={16} />
            <span>Configure</span>
          </button>
        </div>
      </div>

      <div className="alerts-filters">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Types</option>
          <option value="LOW_STOCK">Low Stock</option>
          <option value="SLOW_MOVING">Slow Moving</option>
          <option value="RESTOCK_RECOMMENDATION">Restock Recommendation</option>
        </select>
        <select
          value={filterSeverity}
          onChange={(e) => setFilterSeverity(e.target.value)}
          className="filter-select"
        >
          <option value="all">All Severity</option>
          <option value="CRITICAL">Critical</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      <div className="alerts-list">
        {filteredAlerts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <CheckCircle size={32} className="empty-state-icon-inner" />
            </div>
            <p className="empty-state-text">No alerts match your filters</p>
          </div>
        ) : (
          filteredAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`alert-card ${alert.isRead ? "read" : "unread"}`}
            >
              <div className="alert-icon">
                {alert.isRead ? (
                  <CheckCircle size={20} className="alert-icon-read" />
                ) : (
                  <AlertCircle size={20} className={`alert-icon-unread ${formatSeverityColor(alert.severity)}`} />
                )}
              </div>
              <div className="alert-content">
                <div className="alert-header">
                  <span className="alert-type">{alert.type.replace("_", " ")}</span>
                  <span className={`alert-severity alert-severity-${formatSeverityColor(alert.severity)}`}>
                    {formatSeverityLabel(alert.severity)}
                  </span>
                </div>
                <p className="alert-message">{alert.message}</p>
                {alert.product && (
                  <div className="alert-product">
                    <span className="alert-product-sku tabular-nums">SKU: {alert.product.sku}</span>
                    <span className="alert-product-name">{alert.product.name}</span>
                  </div>
                )}
                <div className="alert-meta">
                  <time className="alert-time">
                    {new Date(alert.createdAt).toLocaleString()}
                  </time>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}