import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";

import "./MainLayout.css";

function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const location = useLocation();

  const toggleSidebar = () => {
    if (window.innerWidth <= 768) {
      setMobileOpen((prev) => !prev);
    } else {
      setCollapsed((prev) => !prev);
    }
  };

  const closeMobile = () => {
    setMobileOpen(false);
  };

  return (
    <div className={`app-layout ${collapsed ? "sidebar-collapsed" : ""}`}>

      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeMobile}
        />
      )}

      <Sidebar
        collapsed={collapsed}
        toggleSidebar={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        closeMobile={closeMobile}
      />

      <div className="main-wrapper">

        <Topbar
          toggleSidebar={toggleSidebar}
          collapsed={collapsed}
        />

        <main className="page-content" key={location.pathname}>
          <Outlet />
        </main>

      </div>

    </div>
  );
}

export default MainLayout;