// src/components/layout/AppLayout.jsx
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import Footer from "./Footer.jsx";

export default function AppLayout() {
  return (
    <div className="shell">
      <Sidebar />
      <div className="mainCol">
        <Topbar />
        <main className="content">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}