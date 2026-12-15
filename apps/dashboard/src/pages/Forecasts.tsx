import { useEffect, useState } from "react";
import axios from "axios";
import { useAuthStore } from "../store/authStore";
import {
  TrendingUp,
  Package,
  AlertCircle,
  Calendar,
  ArrowUpRight,
  BarChart3,
} from "lucide-react";

export default function Forecasts() {
  const { token } = useAuthStore();
  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  interface Forecast {
    productId: string;
    forecastDate: string;
    predictedDemand: number;
    confidence: number;
    upperBound: number;
    lowerBound: number;
  }

  interface Product {
    id: string;
    name: string;
    sku: string;
    currentStock: number;
    unitPrice: number;
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [forecastsRes, productsRes] = await Promise.all([
          axios.get("/api/forecast", {
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get("/api/products", {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        setForecasts(forecastsRes.data.forecasts || []);
        setProducts(productsRes.data);
        if (productsRes.data.length > 0) {
          setSelectedProduct(productsRes.data[0].id);
        }
      } catch (error) {
        setError("Failed to load forecasts. Please try again.");
        console.error("Forecast fetch error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token]);

  const getStats = () => {
    if (forecasts.length === 0) {
      return {
        predictedDemand: 0,
        onHandStock: 0,
        stockoutDays: 0,
        suggestedReorder: 0,
      };
    }

    const product = products.find((p) => p.id === selectedProduct);
    const productForecasts = forecasts.filter(
      (f) => f.productId === selectedProduct
    );

    const avgPredicted = productForecasts.length
      ? productForecasts.reduce((sum, f) => sum + f.predictedDemand, 0) /
        productForecasts.length
      : 0;
    const onHand = product?.currentStock || 0;
    const stockoutDays = avgPredicted > 0 ? Math.floor(onHand / avgPredicted) : 0;
    const suggestedReorder = Math.max(0, avgPredicted * 7 - onHand);

    return {
      predictedDemand: avgPredicted,
      onHandStock: onHand,
      stockoutDays,
      suggestedReorder,
    };
  };

  const stats = getStats();

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="forecasts-loading">
        <div className="spinner"></div>
        <p className="loading-text">Loading demand forecasts...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="forecasts-error">
        <AlertCircle size={48} className="error-icon" />
        <h2 className="error-title">{error}</h2>
        <button className="action-button" onClick={() => window.location.reload()}>
          Try Again
        </button>
      </div>
    );
  }

  const selectedProductData = products.find((p) => p.id === selectedProduct);
  const productForecasts = forecasts.filter(
    (f) => f.productId === selectedProduct
  );

  const ForecastChart = () => {
    if (productForecasts.length === 0) {
      return (
        <div className="empty-chart-state">
          <BarChart3 size={48} className="empty-chart-icon" />
          <p className="empty-chart-text">No forecast data available</p>
        </div>
      );
    }

    return (
      <div className="forecast-chart">
        <div className="chart-header">
          <div className="chart-title">
            <TrendingUp size={20} className="chart-title-icon" />
            <span>7-Day Demand Forecast</span>
          </div>
          <div className="chart-meta">
            <span className="chart-meta-item">
              <span className="chart-meta-label">Confidence:</span>
              <span className="chart-meta-value">
                {(
                  productForecasts.reduce((sum, f) => sum + f.confidence, 0) /
                  productForecasts.length
                ).toFixed(0)}
                %
              </span>
            </span>
            <span className="chart-meta-item">
              <span className="chart-meta-label">Product:</span>
              <span className="chart-meta-value">
                {selectedProductData?.name || "Unknown"}
              </span>
            </span>
          </div>
        </div>

        <div className="chart-content">
          <div className="chart-grid">
            {productForecasts.map((forecast, idx) => {
              const date = new Date(forecast.forecastDate);
              return (
                <div key={idx} className="chart-bar">
                  <div
                    className="chart-bar-fill"
                    style={{
                      height: `${Math.min(forecast.predictedDemand * 15, 100)}%`,
                    }}
                  ></div>
                  <div className="chart-bar-tooltip">
                    <span className="chart-bar-value tabular-nums">
                      {forecast.predictedDemand.toFixed(1)}
                    </span>
                    <span className="chart-bar-confidence">
                      {forecast.confidence.toFixed(0)}% conf
                    </span>
                    <div className="chart-bar-confidence-range">
                      <span className="range-min">
                        {forecast.lowerBound.toFixed(1)}
                      </span>
                      <span className="range-max">
                        {forecast.upperBound.toFixed(1)}
                      </span>
                    </div>
                  </div>
                  <div className="chart-bar-date">
                    {date.toLocaleDateString("en-US", {
                      weekday: "short",
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="chart-footer">
          <div className="chart-legend">
            <div className="legend-item">
              <div className="legend-dot predicted"></div>
              <span className="legend-label">Predicted Demand</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot confidence"></div>
              <span className="legend-label">95% Confidence</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="forecasts-page">
      <div className="forecasts-header">
        <h1 className="page-title">Demand Forecasts</h1>
        <div className="forecasts-actions">
          <button className="action-button action-button-secondary">
            Download Report
          </button>
        </div>
      </div>

      <div className="forecasts-summary">
        <div className="summary-grid">
          <div className="summary-card">
            <div className="summary-card-header">
              <div className="summary-card-icon">
                <TrendingUp size={18} />
              </div>
              <span className="summary-card-label">7-Day Predicted Demand</span>
            </div>
            <div className="summary-card-value tabular-nums">
              {(stats.predictedDemand * 7).toFixed(1)}
              <span className="summary-card-unit"> units</span>
            </div>
            <div className="summary-card-sub">
              ~{stats.predictedDemand.toFixed(1)} units/day average
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-header">
              <div className="summary-card-icon">
                <Package size={18} />
              </div>
              <span className="summary-card-label">Current On-Hand Stock</span>
            </div>
            <div className="summary-card-value tabular-nums">
              {stats.onHandStock}
              <span className="summary-card-unit"> units</span>
            </div>
            <div className="summary-card-sub">
              {selectedProductData?.name || "Select a product"}
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-header">
              <div className={`summary-card-icon ${stats.stockoutDays < 7 ? "critical" : ""}`}>
                <Calendar size={18} />
              </div>
              <span className="summary-card-label">Projected Stockout Window</span>
            </div>
            <div className="summary-card-value tabular-nums">
              {stats.stockoutDays < 1 ? (
                <span className="critical-value">IMMINENT</span>
              ) : (
                <>
                  {stats.stockoutDays}
                  <span className="summary-card-unit"> days</span>
                </>
              )}
            </div>
            <div className="summary-card-sub">
              {stats.stockoutDays < 1
                ? "Restock immediately"
                : `At current rate of ${stats.predictedDemand.toFixed(1)} units/day`}
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-card-header">
              <div className="summary-card-icon">
                <ArrowUpRight size={18} />
              </div>
              <span className="summary-card-label">Suggested Reorder Qty</span>
            </div>
            <div className="summary-card-value tabular-nums">
              {stats.suggestedReorder.toFixed(0)}
              <span className="summary-card-unit"> units</span>
            </div>
            <div className="summary-card-sub">
              {formatCurrency(stats.suggestedReorder * (selectedProductData?.unitPrice || 0))}
              <span className="summary-card-sub-sep">|</span>
              {stats.predictedDemand.toFixed(1)} units/day
            </div>
          </div>
        </div>
      </div>

      <div className="forecasts-content">
        <div className="forecasts-chart-section">
          <h2 className="section-title">Demand Forecast Chart</h2>
          <div className="product-selector-wrapper">
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="product-selector"
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </option>
              ))}
            </select>
          </div>
          <ForecastChart />
        </div>

        <div className="forecasts-table-section">
          <h2 className="section-title">Detailed Forecast Data</h2>
          <div className="forecasts-table-container">
            <table className="forecasts-table">
              <thead>
                <tr>
                  <th className="forecasts-table-th">Date</th>
                  <th className="forecasts-table-th tabular-nums">
                    Predicted Demand
                  </th>
                  <th className="forecasts-table-th tabular-nums">
                    Confidence
                  </th>
                  <th className="forecasts-table-th tabular-nums">
                    Confidence Range
                  </th>
                  <th className="forecasts-table-th tabular-nums">
                    Estimated Revenue
                  </th>
                </tr>
              </thead>
              <tbody>
                {productForecasts.map((forecast, idx) => {
                  const date = new Date(forecast.forecastDate);
                  const revenue =
                    forecast.predictedDemand * (selectedProductData?.unitPrice || 0);
                  return (
                    <tr key={idx} className="forecasts-table-row">
                      <td className="forecasts-table-td">
                        {date.toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className="forecasts-table-td tabular-nums">
                        {forecast.predictedDemand.toFixed(2)}
                      </td>
                      <td className="forecasts-table-td tabular-nums">
                        {(forecast.confidence * 100).toFixed(1)}%
                      </td>
                      <td className="forecasts-table-td tabular-nums">
                        [{forecast.lowerBound.toFixed(1)} -{" "}
                        {forecast.upperBound.toFixed(1)}]
                      </td>
                      <td className="forecasts-table-td tabular-nums">
                        {formatCurrency(revenue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}