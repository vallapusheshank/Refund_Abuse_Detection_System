import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/predict", label: "New Prediction" },
  { to: "/history", label: "History" },
  { to: "/batch-upload", label: "Batch Upload" },
  { to: "/metrics", label: "Metrics" },
  { to: "/profile", label: "Profile" },
  { to: "/settings", label: "Settings" },
];

export default function Sidebar() {
  const [theme, setTheme] = useState(localStorage.getItem("rg-theme") || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("rg-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  return (
    <aside className="sidebar">
      <div className="sidebarBrand">
        <div className="sidebarLogo">RG</div>
        <div>
          <div className="sidebarTitle">RefundGuard</div>
          <div className="sidebarSub">Refund Abuse Detection • Admin</div>
        </div>
      </div>

      <div className="sidebarLabel">MENU</div>

      <nav className="sidebarNav">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sideLink ${isActive ? "sideLinkActive" : ""}`}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebarCard">
        <div className="sidebarCardTitle">Analyst Mode</div>
        <div className="sidebarCardSub">Explainable AI + Risk scoring</div>
        <button className="themeToggle" type="button" onClick={toggleTheme}>
          {theme === "light" ? "Switch to Dark" : "Switch to Light"}
        </button>
      </div>
    </aside>
  );
}