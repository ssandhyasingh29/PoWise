import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import JoinOrganization from "./pages/auth/JoinOrganization";
import PlaceholderPage from "./pages/PlaceholderPage";
import Suppliers from "./pages/suppliers/Suppliers";

import ProtectedRoute from "./routes/ProtectedRoute";
import MainLayout from "./layouts/MainLayout";
import Dashboard from "./pages/dashboard/Dashboard";
import PurchaseOrders from "./pages/purchase-orders/PurchaseOrders";
import GRNs from "./pages/grn/GRNs";
import Invoices from "./pages/invoices/Invoices";
import Reconciliations from "./pages/reconciliations/Reconciliations";
import AIReview from "./pages/ai-review/AIReview";
import Reports from "./pages/reports/Reports";
import Users from "./pages/users/Users";

function App() {
  return (
    <Routes>

      <Route
        path="/"
        element={<Navigate to="/login" replace />}
      />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      <Route path="/join" element={<JoinOrganization />} />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >

        <Route path="/dashboard" element={<Dashboard />} />

        <Route path="/suppliers" element={<Suppliers />} />

        <Route
          path="/purchase-orders"
          element={<PurchaseOrders />}
        />

        <Route path="/grn" element={<GRNs />} />

        <Route path="/invoices" element={<Invoices />} />

        <Route
          path="/reconciliations"
          element={<Reconciliations />}
        />

        <Route path="/ai-review" element={<ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}><AIReview /></ProtectedRoute>} />

        <Route path="/users" element={<ProtectedRoute allowedRoles={["ADMIN"]}><Users /></ProtectedRoute>} />

        <Route path="/reports" element={<Reports />} />

        <Route
          path="/settings"
          element={
            <PlaceholderPage
              title="Settings"
              description="Manage your organization and account settings."
            />
          }
        />

      </Route>

      {/* 404 Route */}

      <Route
        path="*"
        element={
          <div className="flex min-h-screen items-center justify-center">
            <div className="text-center">
              <h1 className="text-5xl font-bold text-indigo-600">
                404
              </h1>

              <p className="mt-3 text-slate-500">
                Page not found.
              </p>
            </div>
          </div>
        }
      />

    </Routes>
  );
}

export default App;