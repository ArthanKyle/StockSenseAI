import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Bell,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useNavigationVisibility } from "../../hooks/useNavigationVisibility";
import type { NavigationItem } from "../../config/navigation";
import { useState, useEffect } from "react";

export function SidebarHeader() {
  const { user } = useAuthStore();

  return (
    <div className="sidebar-header">
      <Link to="/dashboard" className="sidebar-logo">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="sidebar-logo-icon"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" fill="currentColor" />
          <rect x="14" y="3" width="7" height="7" rx="1" fill="currentColor" opacity="0.6" />
          <rect x="3" y="14" width="7" height="7" rx="1" fill="currentColor" opacity="0.6" />
          <rect x="14" y="14" width="7" height="7" rx="1" fill="currentColor" opacity="0.3" />
        </svg>
        <span className="sidebar-logo-text">StockSense</span>
      </Link>
      {user && (
        <div className="sidebar-env-pill">
          <span className="sidebar-env-dot"></span>
          <span className="sidebar-env-text">Production</span>
        </div>
      )}
    </div>
  );
}

export function SidebarNav({ items }: { items: NavigationItem[] }) {
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  // Get unread alert count from localStorage (would be API in production)
  useEffect(() => {
    const count = localStorage.getItem("unreadAlerts");
    if (count) {
      setUnreadCount(parseInt(count, 10));
    }
  }, []);

  const iconMap: Record<string, React.ElementType> = {
    LayoutDashboard,
    Package,
    ShoppingCart,
    Bell,
    Settings,
  };

  return (
    <nav className="sidebar-nav">
      <div className="sidebar-nav-group">
        <span className="sidebar-nav-label">Overview</span>
        {items.filter((i) => i.path === "/dashboard").map((item) => {
          const IconComponent = iconMap[item.icon] || LayoutDashboard;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${
                location.pathname === item.path ? "sidebar-nav-item-active" : ""
              }`}
            >
              <IconComponent size={18} className="sidebar-nav-icon" />
              <span className="sidebar-nav-text">{item.label}</span>
            </Link>
          );
        })}
        {items.filter((i) => i.path === "/forecasts").map((item) => {
          const IconComponent = iconMap[item.icon] || LayoutDashboard;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${
                location.pathname === item.path ? "sidebar-nav-item-active" : ""
              }`}
            >
              <IconComponent size={18} className="sidebar-nav-icon" />
              <span className="sidebar-nav-text">{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="sidebar-nav-group">
        <span className="sidebar-nav-label">Operations</span>
        {items.filter((i) => i.path === "/products").map((item) => {
          const IconComponent = iconMap[item.icon] || Package;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${
                location.pathname === item.path ? "sidebar-nav-item-active" : ""
              }`}
            >
              <IconComponent size={18} className="sidebar-nav-icon" />
              <span className="sidebar-nav-text">{item.label}</span>
            </Link>
          );
        })}
        {items.filter((i) => i.path === "/sales").map((item) => {
          const IconComponent = iconMap[item.icon] || ShoppingCart;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${
                location.pathname === item.path ? "sidebar-nav-item-active" : ""
              }`}
            >
              <IconComponent size={18} className="sidebar-nav-icon" />
              <span className="sidebar-nav-text">{item.label}</span>
            </Link>
          );
        })}
        {items.filter((i) => i.path === "/alerts").map((item) => {
          const IconComponent = iconMap[item.icon] || Bell;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${
                location.pathname === item.path ? "sidebar-nav-item-active" : ""
              }`}
            >
              <div className="sidebar-nav-icon-wrapper">
                <IconComponent size={18} className="sidebar-nav-icon" />
                {unreadCount > 0 && (
                  <span className="sidebar-badge">{unreadCount}</span>
                )}
              </div>
              <span className="sidebar-nav-text">{item.label}</span>
              <ChevronRight size={14} className="sidebar-nav-arrow" />
            </Link>
          );
        })}
      </div>

      <div className="sidebar-nav-group">
        <span className="sidebar-nav-label">System</span>
        {items.filter((i) => i.path === "/settings").map((item) => {
          const IconComponent = iconMap[item.icon] || Settings;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`sidebar-nav-item ${
                location.pathname === item.path ? "sidebar-nav-item-active" : ""
              }`}
            >
              <IconComponent size={18} className="sidebar-nav-icon" />
              <span className="sidebar-nav-text">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function SidebarFooter() {
  const { logout, user } = useAuthStore();

  return (
    <div className="sidebar-footer">
      <div className="sidebar-user-card">
        <div className="sidebar-user-avatar">
          <span className="sidebar-user-initials">
            {user?.name?.charAt(0) || "A"}
          </span>
        </div>
        <div className="sidebar-user-info">
          <span className="sidebar-user-name">{user?.name}</span>
          <span className="sidebar-user-role">{user?.role}</span>
        </div>
      </div>
      <button onClick={logout} className="sidebar-logout-btn">
        <LogOut size={16} className="sidebar-logout-icon" />
      </button>
    </div>
  );
}

export function Sidebar() {
  const { user } = useAuthStore();
  const { visibleItems } = useNavigationVisibility({ user });
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside className={`sidebar ${isCollapsed ? "sidebar-collapsed" : ""}`}>
      <SidebarHeader />
      <SidebarNav items={visibleItems} />
      <SidebarFooter />
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="sidebar-collapse-btn"
      >
        <ChevronRight size={16} className="sidebar-collapse-icon" />
      </button>
    </aside>
  );
}