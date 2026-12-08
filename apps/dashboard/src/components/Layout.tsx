import { Sidebar } from "./layout/Sidebar";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="layout-container">
      <Sidebar />
      <main className="main-content">{children}</main>
    </div>
  );
}

