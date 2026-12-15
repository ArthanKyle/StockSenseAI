import { useEffect, useState } from "react";
import axios from "axios";
import { useAuthStore } from "../store/authStore";
import { useNavigate } from "react-router-dom";
import {
  Package,
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
} from "lucide-react";

export default function Products() {
  const { token } = useAuthStore();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  interface Product {
    id: string;
    name: string;
    sku: string;
    category: string;
    currentStock: number;
    lowStockThreshold: number;
    unitPrice: number;
    costPrice: number;
    createdAt: string;
  }

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get("/api/products", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProducts(response.data);
      } catch (error) {
        console.error("Failed to fetch products:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [token]);

  const handleAddProduct = () => {
    navigate("/products");
  };

  const handleEditProduct = (product: Product) => {
    // Placeholder - would open edit modal in production
    console.log("Edit product:", product);
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;

    try {
      await axios.delete(`/api/products/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch (error) {
      console.error("Failed to delete product:", error);
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.category.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterStatus === "low_stock") {
      return matchesSearch && product.currentStock <= product.lowStockThreshold;
    }

    return matchesSearch;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const stockStatus = (product: Product) => {
    if (product.currentStock === 0) return "out_of_stock";
    if (product.currentStock <= product.lowStockThreshold) return "low_stock";
    return "healthy";
  };

  if (loading) {
    return (
      <div className="products-loading">
        <div className="spinner"></div>
        <p className="loading-text">Loading products...</p>
      </div>
    );
  }

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="page-subtitle">
            {products.length} products in inventory
          </p>
        </div>
        <div className="products-actions">
          <button 
            className="action-button action-button-secondary"
            onClick={handleAddProduct}
          >
            <Plus size={16} />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <div className="products-controls">
        <div className="search-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="status-select"
        >
          <option value="all">All Status</option>
          <option value="healthy">In Stock</option>
          <option value="low_stock">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      <div className="products-table-container">
        <table className="products-table">
          <thead>
            <tr>
              <th className="products-table-th">Product</th>
              <th className="products-table-th tabular-nums">SKU</th>
              <th className="products-table-th">Category</th>
              <th className="products-table-th tabular-nums text-center">Stock</th>
              <th className="products-table-th tabular-nums text-right">Price</th>
              <th className="products-table-th tabular-nums text-right">Value</th>
              <th className="products-table-th text-center">Status</th>
              <th className="products-table-th text-right"></th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={8} className="products-table-empty">
                  <div className="empty-state">
                    <div className="empty-state-icon">
                      <Package size={32} className="empty-state-icon-inner" />
                    </div>
                    <p className="empty-state-text">No products found</p>
                    <button
                      className="action-button action-button-secondary"
                      onClick={() => {
                        setSearchQuery("");
                        setFilterStatus("all");
                      }}
                    >
                      Clear Filters
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredProducts.map((product) => {
                const status = stockStatus(product);
                const stockValue = product.currentStock * product.unitPrice;

                return (
                  <tr key={product.id} className="products-table-row">
                    <td className="products-table-td">
                      <div className="product-cell-info">
                        <div className="product-cell-name">{product.name}</div>
                        <div className="product-cell-meta">{product.category}</div>
                      </div>
                    </td>
                    <td className="products-table-td tabular-nums">
                      {product.sku}
                    </td>
                    <td className="products-table-td">{product.category}</td>
                    <td className="products-table-td tabular-nums text-center">
                      {product.currentStock}
                    </td>
                    <td className="products-table-td tabular-nums text-right">
                      {formatCurrency(product.unitPrice)}
                    </td>
                    <td className="products-table-td tabular-nums text-right">
                      {formatCurrency(stockValue)}
                    </td>
                    <td className="products-table-td text-center">
                      <span
                        className={`stock-badge stock-badge-${status}`}
                        title={
                          status === "low_stock"
                            ? `${product.currentStock} units remaining`
                            : status === "out_of_stock"
                            ? "Out of stock"
                            : "In stock"
                        }
                      >
                        {status === "healthy" && "In Stock"}
                        {status === "low_stock" && "Low Stock"}
                        {status === "out_of_stock" && "Out of Stock"}
                      </span>
                    </td>
                    <td className="products-table-td text-right">
                      <button className="more-actions-btn">
                        <MoreHorizontal size={16} />
                      </button>
                      <div className="product-actions-menu">
                        <button 
                          className="menu-item"
                          onClick={() => handleEditProduct(product)}
                        >
                          <Edit size={14} />
                          <span>Edit</span>
                        </button>
                        <button 
                          className="menu-item menu-item-danger"
                          onClick={() => handleDeleteProduct(product.id)}
                        >
                          <Trash2 size={14} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}