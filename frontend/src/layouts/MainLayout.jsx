import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import "./MainLayout.css";

function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleSidebar = () => {
    if (window.innerWidth <= 768) {
      setMobileOpen((previous) => !previous);
    } else {
      setCollapsed((previous) => !previous);
    }
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <div
      className={`app-layout ${
        collapsed ? "sidebar-collapsed" : ""
      }`}
    >
      <Sidebar
        collapsed={collapsed}
        toggleSidebar={() => setCollapsed((previous) => !previous)}
        mobileOpen={mobileOpen}
        closeMobile={closeMobile}
      />

      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeMobile}
        />
      )}

      <div className="main-wrapper">
        <Topbar toggleSidebar={toggleSidebar} />

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
