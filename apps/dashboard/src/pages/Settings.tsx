import { Bell, Shield, Users } from "lucide-react";

export default function Settings() {
  const settingsSections = [
    {
      title: "Account Settings",
      icon: Users,
      items: [
        { label: "Personal Information", value: "alex.rivera@stocksense.ai", toggle: false },
        { label: "Timezone", value: "America/Los_Angeles", toggle: false },
        { label: "Language", value: "English (US)", toggle: false },
      ],
    },
    {
      title: "Notifications",
      icon: Bell,
      items: [
        { label: "Email Alerts", value: "Enabled", toggle: true },
        { label: "Low Stock Alerts", value: "Enabled", toggle: true },
        { label: "Weekly Reports", value: "Enabled", toggle: true },
      ],
    },
    {
      title: "Security",
      icon: Shield,
      items: [
        { label: "Two-Factor Authentication", value: "Disabled", toggle: false },
        { label: "Active Sessions", value: "3 active", toggle: false },
        { label: "Password Last Changed", value: "Nov 15, 2026", toggle: false },
      ],
    },
  ];

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1 className="page-title">Settings</h1>
        <p className="settings-subtitle">
          Manage your account preferences and system configuration
        </p>
      </div>

      <div className="settings-container">
        {settingsSections.map((section, idx) => (
          <section key={idx} className="settings-section">
            <div className="settings-section-header">
              <div className="settings-section-icon">
                <section.icon size={20} className="settings-section-icon-inner" />
              </div>
              <h2 className="settings-section-title">{section.title}</h2>
            </div>

            <div className="settings-items">
              {section.items.map((item, itemIdx) => (
                <div key={itemIdx} className="settings-item">
                  <div className="settings-item-info">
                    <span className="settings-item-label">{item.label}</span>
                    {item.toggle && (
                      <div className="settings-toggle">
                        <div className={`settings-toggle-switch ${item.value === "Enabled" ? "enabled" : ""}`}>
                          <div className="settings-toggle-knob"></div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="settings-item-value">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        <section className="settings-section settings-section-danger">
          <div className="settings-section-header">
            <div className="settings-section-icon danger">
              <Shield size={20} className="settings-section-icon-inner danger" />
            </div>
            <h2 className="settings-section-title">Danger Zone</h2>
          </div>

          <div className="settings-danger-item">
            <div className="settings-item-info">
              <span className="settings-item-label">Delete Account</span>
              <span className="settings-item-desc">
                Permanently delete your account and all associated data
              </span>
            </div>
            <button className="danger-button">Delete Account</button>
          </div>
        </section>
      </div>
    </div>
  );
}