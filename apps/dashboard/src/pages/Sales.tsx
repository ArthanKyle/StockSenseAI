import { useEffect, useState } from "react";
import axios from "axios";
import { useAuthStore } from "../store/authStore";
import {
  ShoppingCart,
  Search,
  Download,
  Calendar,
  ChevronRight,
  Plus,
} from "lucide-react";

export default function Sales() {
  const { token } = useAuthStore();
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  interface Sale {
    id: string;
    totalAmount: number;
    quantity: number;
    items: {
      product: {
        name: string;
        sku: string;
      };
      quantity: number;
    }[];
    createdAt: string;
  }

  useEffect(() => {
    const fetchSales = async () => {
      try {
        const response = await axios.get("/api/sales", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setSales(response.data);
      } catch (error) {
        console.error("Failed to fetch sales:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSales();
  }, [token]);

  const filteredSales = sales.filter((sale) => {
    const matchesSearch =
      sale.items.some((item) =>
        item.product.name.toLowerCase().includes(searchQuery.toLowerCase())
      ) ||
      sale.items.some((item) =>
        item.product.sku.toLowerCase().includes(searchQuery.toLowerCase())
      );

    return matchesSearch;
  });

  const handleRecordSale = () => {
    // Placeholder - would open record sale modal
    console.log("Record Sale clicked");
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
  const totalUnits = sales.reduce((sum, sale) => sum + sale.quantity, 0);

  if (loading) {
    return (
      <div className="sales-loading">
        <div className="spinner"></div>
        <p className="loading-text">Loading sales data...</p>
      </div>
    );
  }

  return (
    <div className="sales-page">
      <div className="sales-header">
        <div>
          <h1 className="page-title">Sales</h1>
          <div className="sales-metrics">
            <div className="sales-metric">
              <span className="sales-metric-label">Total Revenue</span>
              <span className="sales-metric-value tabular-nums">
                {formatCurrency(totalRevenue)}
              </span>
            </div>
            <div className="sales-metric">
              <span className="sales-metric-label">Total Units</span>
              <span className="sales-metric-value tabular-nums">
                {totalUnits}
              </span>
            </div>
            <div className="sales-metric">
              <span className="sales-metric-label">Avg Order Value</span>
              <span className="sales-metric-value tabular-nums">
                {sales.length > 0
                  ? formatCurrency(totalRevenue / sales.length)
                  : "$0.00"}
              </span>
            </div>
          </div>
        </div>
        <div className="sales-actions">
          <button 
            className="action-button action-button-secondary"
            onClick={handleRecordSale}
          >
            <Plus size={16} />
            <span>Record Sale</span>
          </button>
          <button className="action-button action-button-secondary">
            <Calendar size={16} />
            <span>Last 30 Days</span>
          </button>
          <button className="action-button action-button-secondary">
            <Download size={16} />
            <span>Export</span>
          </button>
        </div>
      </div>

      <div className="sales-controls">
        <div className="search-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search sales by product..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="sales-table-container">
        <table className="sales-table">
          <thead>
            <tr>
              <th className="sales-table-th">Order</th>
              <th className="sales-table-th">Product</th>
              <th className="sales-table-th tabular-nums text-center">Qty</th>
              <th className="sales-table-th tabular-nums text-right">Amount</th>
              <th className="sales-table-th">Date</th>
              <th className="sales-table-th text-center">Status</th>
              <th className="sales-table-th text-right"></th>
            </tr>
          </thead>
          <tbody>
            {filteredSales.length === 0 ? (
              <tr>
                <td colSpan={7} className="sales-table-empty">
                  <div className="empty-state">
                    <div className="empty-state-icon">
                      <ShoppingCart size={32} className="empty-state-icon-inner" />
                    </div>
                    <p className="empty-state-text">No sales found</p>
                    <button
                      className="action-button action-button-secondary"
                      onClick={() => setSearchQuery("")}
                    >
                      Clear Search
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredSales.map((sale) => (
                <tr key={sale.id} className="sales-table-row">
                  <td className="sales-table-td">
                    <div className="sale-id">{sale.id.slice(0, 8)}...</div>
                  </td>
                  <td className="sales-table-td">
                    <div className="sale-items">
                      {sale.items.map((item, idx) => (
                        <div key={idx} className="sale-item">
                          <span className="sale-item-name">{item.product.name}</span>
                          <span className="sale-item-qty">x{item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="sales-table-td tabular-nums text-center">
                    {sale.quantity}
                  </td>
                  <td className="sales-table-td tabular-nums text-right">
                    {formatCurrency(sale.totalAmount)}
                  </td>
                  <td className="sales-table-td">
                    <time className="sale-date">
                      {new Date(sale.createdAt).toLocaleDateString()}
                    </time>
                  </td>
                  <td className="sales-table-td text-center">
                    <span className="status-badge status-badge-completed">
                      Completed
                    </span>
                  </td>
                  <td className="sales-table-td text-right">
                    <button className="more-actions-btn">
                      <ChevronRight size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}