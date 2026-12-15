import { useEffect, useState } from "react";
import axios from "axios";
import { useAuthStore } from "../store/authStore";
import { useNavigate } from "react-router-dom";
import {
  Package,
  AlertTriangle,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  AlertCircle,
  Plus,
} from "lucide-react";
import { Toaster, toast } from "sonner";

export default function Dashboard() {
  const { token } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [recentSales, setRecentSales] = useState<Sale[]>([]);

  interface Stats {
    totalProducts: number;
    lowStockCount: number;
    totalRevenue: number;
    recentSales7d: number;
    revenueChange: number;
    stockChange: number;
  }

  interface Forecast {
    productId: string;
    productName?: string;
    forecastDate: string;
    predictedDemand: number;
    confidence: number;
  }

  interface Product {
    id: string;
    name: string;
    sku: string;
    currentStock: number;
    lowStockThreshold: number;
    unitPrice: number;
    daysOfStock: number;
  }

  interface Sale {
    id: string;
    totalAmount: number;
    quantity: number;
    product: {
      name: string;
      sku: string;
    };
    createdAt: string;
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, forecastsRes, lowStockRes, salesRes] = await Promise.all([
          axios.get("/api/dashboard/stats", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get("/api/forecast/preview", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get("/api/products", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get("/api/sales", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        setStats(statsRes.data);
        setForecasts(forecastsRes.data.forecasts || []);
        setLowStockProducts(lowStockRes.data);
        setRecentSales(salesRes.data);
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p className="loading-text">Loading your inventory overview...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="dashboard-error">
        <AlertCircle size={48} className="error-icon" />
        <h2 className="error-title">Failed to load dashboard</h2>
        <p className="error-message">Please try refreshing the page.</p>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const KpiCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
    trend,
    trendValue,
  }: {
    title: string;
    value: string | number;
    subtitle?: string;
    icon: React.ElementType;
    trend?: "up" | "down" | "neutral";
    trendValue?: string;
  }) => {
    return (
      <div className="kpi-card">
        <div className="kpi-header">
          <div className="kpi-icon">
            <Icon size={20} className="kpi-icon-inner" />
          </div>
          <h3 className="kpi-title">{title}</h3>
        </div>
        <div className="kpi-value tabular-nums">{value}</div>
        {subtitle && <p className="kpi-subtitle">{subtitle}</p>}
        {trend && trendValue && (
          <div className={`kpi-trend kpi-trend-${trend}`}>
            {trend === "up" ? (
              <ArrowUpRight size={14} />
            ) : trend === "down" ? (
              <ArrowDownRight size={14} />
            ) : (
              <span className="kpi-trend-neutral">-</span>
            )}
            <span>{trendValue}</span>
          </div>
        )}
      </div>
    );
  };

  const ForecastChart = () => {
    const topProducts = forecasts.slice(0, 3);
    const [selectedForecastProduct, setSelectedForecastProduct] = useState<string>("all");

    const handleViewFullForecasts = () => {
      navigate("/forecasts");
    };

    return (
      <div className="forecast-section">
        <div className="section-header">
          <h3 className="section-title">Demand Forecast Preview</h3>
          <div className="product-selector">
            <select 
              className="product-selector-select"
              value={selectedForecastProduct}
              onChange={(e) => setSelectedForecastProduct(e.target.value)}
            >
              <option value="all">All Products</option>
              {topProducts.map((p) => (
                <option key={p.productId} value={p.productId}>
                  {p.productName || `Product ${p.productId.slice(0, 8)}...`}
                </option>
              ))}
            </select>
            <button 
              className="action-button action-button-secondary"
              onClick={handleViewFullForecasts}
            >
              View Full Forecasts
            </button>
          </div>
        </div>

        <div className="forecast-chart-container">
          <div className="forecast-visual">
            <div className="forecast-dots">
              {topProducts.map((product, idx) => (
                <div key={product.productId} className="forecast-product">
                  <div className="forecast-product-name">
                    {product.productName || `Product ${idx + 1}`}
                  </div>
                  <div className="forecast-product-bar">
                    <div
                      className="forecast-bar-fill"
                      style={{
                        width: `${Math.min(product.predictedDemand * 20, 100)}%`,
                      }}
                    ></div>
                  </div>
                  <div className="forecast-product-value">
                    {product.predictedDemand.toFixed(1)} units/day
                  </div>
                </div>
              ))}
            </div>
            <div className="forecast-details">
              <div className="forecast-detail-item">
                <span className="forecast-detail-label">Avg Predicted</span>
                <span className="forecast-detail-value">
                  {(
                    topProducts.reduce((sum, p) => sum + p.predictedDemand, 0) /
                    topProducts.length
                  ).toFixed(1)}
                  units/day
                </span>
              </div>
              <div className="forecast-detail-item">
                <span className="forecast-detail-label">Avg Confidence</span>
                <span className="forecast-detail-value">
                  {(
                    topProducts.reduce((sum, p) => sum + p.confidence, 0) /
                    topProducts.length
                  ).toFixed(0)}
                  %
                </span>
              </div>
              <div className="forecast-detail-item">
                <span className="forecast-detail-label">7-Day Window</span>
                <span className="forecast-detail-value">
                  {new Date().toLocaleDateString()} -{" "}
                  {new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="forecast-actions">
          <button className="action-button action-button-secondary" onClick={handleViewFullForecasts}>
            View Full Forecasts
          </button>
          <button className="action-button action-button-secondary" onClick={() => toast.success("Report download initiated")}>
            Download Report
          </button>
        </div>
      </div>
    );
  };

  const UrgentReorderList = () => (
    <div className="urgent-reorder-section">
      <div className="section-header">
        <h3 className="section-title">Urgent Reorder Queue</h3>
        <span className="section-count">{lowStockProducts.length} items</span>
      </div>

      <div className="reorder-list">
        {lowStockProducts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Package size={24} className="empty-state-icon-inner" />
            </div>
            <p className="empty-state-text">No urgent reorder items</p>
          </div>
        ) : (
          lowStockProducts.slice(0, 5).map((product) => {
            const daysOfStock = Math.floor(
              product.currentStock / (product.lowStockThreshold / 7) || 0
            );
            const percentage = Math.min(
              (product.currentStock / product.lowStockThreshold) * 100,
              100
            );

            return (
              <div key={product.id} className="reorder-item">
                <div className="reorder-item-info">
                  <div className="reorder-item-header">
                    <span className="reorder-item-sku tabular-nums">SKU: {product.sku}</span>
                    <span className={`reorder-item-stock-badge ${product.currentStock < 5 ? "critical" : "low"}`}>
                      {product.currentStock} units
                    </span>
                  </div>
                  <p className="reorder-item-name">{product.name}</p>
                  <div className="reorder-item-progress">
                    <div
                      className={`reorder-progress-bar ${percentage < 25 ? "progress-critical" : "progress-low"}`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                  <div className="reorder-item-meta">
                    <span className="reorder-item-days">
                      <Clock size={12} />
                      <span>~{daysOfStock} days left</span>
                    </span>
                  </div>
                </div>
                <div className="reorder-item-actions">
                  <button className="reorder-action-btn">View</button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="reorder-footer">
        <button className="reorder-footer-btn">View All Low Stock Items</button>
      </div>
    </div>
  );

  const RecentSalesTable = () => (
    <div className="recent-sales-section">
      <div className="section-header">
        <h3 className="section-title">Recent Sales Ledger</h3>
        <button className="action-button action-button-secondary" onClick={handleViewAllSales}>
          View All Sales
        </button>
      </div>

      <div className="sales-table-container">
        <table className="sales-table">
          <thead>
            <tr>
              <th className="sales-table-th">Product</th>
              <th className="sales-table-th tabular-nums">SKU</th>
              <th className="sales-table-th tabular-nums text-right">Quantity</th>
              <th className="sales-table-th tabular-nums text-right">Total</th>
              <th className="sales-table-th">Date</th>
            </tr>
          </thead>
          <tbody>
            {recentSales.length === 0 ? (
              <tr>
                <td colSpan={5} className="sales-table-empty">
                  No recent sales
                </td>
              </tr>
            ) : (
              recentSales.slice(0, 10).map((sale) => (
                <tr key={sale.id} className="sales-table-row">
                  <td className="sales-table-td">
                    <div className="sale-item-name">{sale.product?.name || "Unknown Product"}</div>
                  </td>
                  <td className="sales-table-td tabular-nums">
                    {sale.product?.sku || "-"}
                  </td>
                  <td className="sales-table-td tabular-nums text-right">
                    {sale.quantity || 1}
                  </td>
                  <td className="sales-table-td tabular-nums text-right">
                    {formatCurrency(sale.totalAmount || 0)}
                  </td>
                  <td className="sales-table-td">
                    <time className="sale-date">
                      {new Date(sale.createdAt).toLocaleDateString()}
                    </time>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const handleAddProduct = () => {
    // For now, navigate to products page
    navigate("/products");
  };

  const handleRecordSale = () => {
    navigate("/sales");
  };

  const handleViewAllSales = () => {
    navigate("/sales");
  };

  return (
    <div className="dashboard-page">
      <Toaster position="top-right" />
      <div className="dashboard-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="dashboard-actions">
          <button className="action-button action-button-secondary" onClick={handleRecordSale}>
            <Plus size={16} />
            <span>+ Record Sale</span>
          </button>
          <button className="action-button" onClick={handleAddProduct}>
            <Plus size={16} />
            <span>+ Add Product</span>
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <KpiCard
          title="Total Revenue"
          value={formatCurrency(stats.totalRevenue || 0)}
          subtitle="All-time sales"
          icon={DollarSign}
          trend={stats.revenueChange >= 0 ? "up" : "down"}
          trendValue={`${Math.abs(stats.revenueChange || 0)}%`}
        />
        <KpiCard
          title="Active SKUs"
          value={stats.totalProducts}
          subtitle="Products in inventory"
          icon={Package}
          trend="neutral"
        />
        <KpiCard
          title="Low Stock Alerts"
          value={stats.lowStockCount}
          subtitle="Products below threshold"
          icon={AlertTriangle}
          trend={stats.lowStockCount > 0 ? "down" : "up"}
          trendValue={stats.lowStockCount > 0 ? "Review items" : "All clear"}
        />
        <KpiCard
          title="Recent Sales (7d)"
          value={stats.recentSales7d}
          subtitle="Last 7 days"
          icon={TrendingUp}
          trend="up"
          trendValue="This week"
        />
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-grid-col-8">
          <ForecastChart />
        </div>
        <div className="dashboard-grid-col-4">
          <UrgentReorderList />
        </div>
      </div>

      <RecentSalesTable />
    </div>
  );
}