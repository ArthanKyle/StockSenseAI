import { useLocation } from "react-router-dom";
import { Plus, Search, Menu, User, Settings } from "lucide-react";
import { useState } from "react";
import { AIChatPanel } from "../AIChatPanel";

export function TopBar() {
  const location = useLocation();
  const [showChatPanel, setShowChatPanel] = useState(false);

  const getPageTitle = () => {
    const paths: Record<string, string> = {
      "/dashboard": "Dashboard",
      "/forecasts": "Demand Forecasts",
      "/products": "Products",
      "/sales": "Sales",
      "/alerts": "Alerts",
      "/settings": "Settings",
    };
    return paths[location.pathname] || "Dashboard";
  };

  return (
    <>
      <header className="top-bar">
        <div className="top-bar-left">
          <button className="top-bar-menu-btn">
            <Menu size={20} />
          </button>
          <h1 className="top-bar-title">{getPageTitle()}</h1>
        </div>

        <div className="top-bar-center">
          <div className="top-bar-status-pill">
            <span className="top-bar-status-dot"></span>
            <span className="top-bar-status-text">System Operational</span>
          </div>
        </div>

        <div className="top-bar-right">
          <div className="top-bar-search">
            <Search size={16} className="top-bar-search-icon" />
            <input
              type="text"
              placeholder="Search products, sales..."
              className="top-bar-search-input"
            />
          </div>

          <button className="top-bar-btn" onClick={() => setShowChatPanel(true)}>
            <div className="top-bar-chat-badge"></div>
            <div className="top-bar-chat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                  fill="currentColor"
                  fillOpacity="0.2"
                />
                <path
                  d="M8 10h8M8 14h5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </button>

          <div className="top-bar-actions">
            <button className="top-bar-btn top-bar-action-btn">
              <Plus size={18} />
              <span className="top-bar-action-label">Action</span>
            </button>
            <button className="top-bar-btn top-bar-user-btn">
              <User size={18} />
            </button>
            <button className="top-bar-btn top-bar-settings-btn">
              <Settings size={18} />
            </button>
          </div>
        </div>
      </header>

      <AIChatPanel
        isOpen={showChatPanel}
        onClose={() => setShowChatPanel(false)}
      />
    </>
  );
}