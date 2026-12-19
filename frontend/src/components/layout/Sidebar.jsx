
import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  PackageCheck,
  FileText,
  GitCompareArrows,
  Sparkles,
  ChartNoAxesCombined,
  Settings,
  ChevronRight,
  Boxes,
  PanelLeftClose,
  PanelLeftOpen,
  UserCog,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const navigationItems = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Suppliers",
    path: "/suppliers",
    icon: Users,
  },
  {
    name: "Purchase Orders",
    path: "/purchase-orders",
    icon: ShoppingCart,
  },
  {
    name: "GRNs",
    path: "/grn",
    icon: PackageCheck,
  },
  {
    name: "Invoices",
    path: "/invoices",
    icon: FileText,
  },
  {
    name: "Reconciliations",
    path: "/reconciliations",
    icon: GitCompareArrows,
  },
  {
    name: "AI Review",
    path: "/ai-review",
    icon: Sparkles,
  },
  {
    name: "Reports",
    path: "/reports",
    icon: ChartNoAxesCombined,
  },
];

function Sidebar({
  collapsed,
  toggleSidebar,
  mobileOpen,
  closeMobile,
}) {
  const { user } = useAuth();
  const visibleNavigationItems = navigationItems.filter((item) => {
    if (item.path === "/ai-review") return ["ADMIN", "MANAGER"].includes(user?.role);
    if (item.path === "/users") return user?.role === "ADMIN";
    return true;
  });

  return (
    <aside
      className={`app-sidebar
        ${collapsed ? "collapsed" : ""}
        ${mobileOpen ? "mobile-open" : ""}
      `}
    >
      {/* Logo */}
      <div className="sidebar-logo">

        <div className="sidebar-logo-icon">
          <Boxes size={25} />
        </div>

        {!collapsed && (
          <div className="sidebar-logo-text">
            <h1>PoWise</h1>
            <p>SMART PROCUREMENT</p>
          </div>
        )}

      </div>

      {/* Workspace Label */}
      {!collapsed && (
        <div className="sidebar-section-label">
          WORKSPACE
        </div>
      )}

      {/* Navigation */}
      <nav className="sidebar-navigation">

        {visibleNavigationItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.name}
              to={item.path}
              title={collapsed ? item.name : ""}
              onClick={closeMobile}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={20} className="sidebar-link-icon" />

              {!collapsed && (
                <>
                  <span>{item.name}</span>

                  <ChevronRight
                    size={17}
                    className="sidebar-chevron"
                  />
                </>
              )}

            </NavLink>
          );
        })}

      </nav>

      {/* Bottom Section */}
      <div className="sidebar-bottom">

        {user?.role === "ADMIN" && (
          <NavLink to="/users" title={collapsed ? "User Management" : ""} onClick={closeMobile} className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}>
            <UserCog size={20} />
            {!collapsed && <span>User Management</span>}
          </NavLink>
        )}

        <NavLink
          to="/settings"
          title={collapsed ? "Settings" : ""}
          onClick={closeMobile}
          className={({ isActive }) =>
            `sidebar-link settings-link ${isActive ? "active" : ""}`
          }
        >
          <Settings size={20} />
          {!collapsed && <span>Settings</span>}
        </NavLink>

        {/* Collapse Button */}
        <button
          type="button"
          onClick={toggleSidebar}
          className="sidebar-collapse-button"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <PanelLeftOpen size={19} />
          ) : (
            <PanelLeftClose size={19} />
          )}

          {!collapsed && <span>Collapse sidebar</span>}
        </button>

      </div>

    </aside>
  );
}

export default Sidebar;