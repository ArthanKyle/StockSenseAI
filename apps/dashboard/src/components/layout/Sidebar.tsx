import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingCart, Bell, LogOut } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useNavigationVisibility } from "../../hooks/useNavigationVisibility";
import type { NavigationItem } from "../../config/navigation";

export function SidebarHeader() {
  const { user } = useAuthStore();

  return (
    <div className="sidebar-header">
      <h1 className="sidebar-logo">
        <span className="sidebar-logo-icon">🚀</span>
        StockSenseAI
      </h1>
      {user && (
        <div className="user-info">
          <p className="user-name">{user.name}</p>
          <p className="user-role">{user.role}</p>
        </div>
      )}
    </div>
  );
}

export function SidebarNav({ items }: { items: NavigationItem[] }) {
  const location = useLocation();

  const iconMap: Record<string, typeof LayoutDashboard> = {
    LayoutDashboard,
    Package,
    ShoppingCart,
    Bell,
    Settings: LayoutDashboard,
  };

  return (
    <nav className="sidebar-nav">
      {items.map((item) => {
        const IconComponent = iconMap[item.icon] || LayoutDashboard;
        return (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? "nav-item-active" : ""}`}
          >
            <IconComponent size={20} className="nav-item-icon" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarFooter() {
  const { logout } = useAuthStore();

  return (
    <div className="sidebar-footer">
      <button onClick={logout} className="logout-button">
        <LogOut size={16} className="logout-button-icon" />
        Logout
      </button>
    </div>
  );
}

export function Sidebar() {
  const { user } = useAuthStore();
  const { visibleItems } = useNavigationVisibility({ user });

  return (
    <aside className="sidebar">
      <SidebarHeader />
      <SidebarNav items={visibleItems} />
      <SidebarFooter />
    </aside>
  );
}

