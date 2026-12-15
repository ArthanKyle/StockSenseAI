import { Sidebar } from "./layout/Sidebar";
import { TopBar } from "./layout/TopBar";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="layout-container">
      <Sidebar />
      <div className="layout-content">
        <TopBar />
        <main className="main-content">{children}</main>
      </div>
    </div>
  );
}