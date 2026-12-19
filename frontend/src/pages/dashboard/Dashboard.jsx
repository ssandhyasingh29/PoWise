import { useEffect, useMemo, useState } from "react";
import {
  Users, ShoppingCart, FileText, CheckCircle2, ArrowRight, Sparkles,
  Upload, Plus, TrendingUp, Bot, AlertCircle, Clock, RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getDashboardData } from "../../services/dashboard.service";

const quickActions = [
  { title: "Create Purchase Order", description: "Create a new purchase order", icon: ShoppingCart, color: "bg-blue-50 text-blue-600", path: "/purchase-orders" },
  { title: "Upload Invoice", description: "Upload and process an invoice", icon: Upload, color: "bg-purple-50 text-purple-600", path: "/invoices" },
  { title: "Add Supplier", description: "Register a new supplier", icon: Plus, color: "bg-emerald-50 text-emerald-600", path: "/suppliers" },
  { title: "View Reports", description: "Explore procurement reports", icon: TrendingUp, color: "bg-orange-50 text-orange-600", path: "/reports" },
];

const formatCurrency = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(Number(value || 0));

const relativeTime = (value) => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

function Dashboard() {
  const user = JSON.parse(localStorage.getItem("powise_user") || "{}");
  const firstName = user?.name?.split(" ")[0] || "there";
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async () => {
    try {
      setError("");
      const result = await getDashboardData();
      if (!result?.success) throw new Error(result?.message || "Could not load dashboard data");
      setData(result);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Could not load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDashboard(); }, []);

  const stats = useMemo(() => {
    const s = data?.statistics || {};
    return [
      { title: "Total Suppliers", value: s.totalSuppliers ?? 0, description: "Suppliers in your organization", icon: Users, iconBg: "bg-blue-50", iconColor: "text-blue-600" },
      { title: "Purchase Orders", value: s.totalPurchaseOrders ?? 0, description: "Purchase orders created", icon: ShoppingCart, iconBg: "bg-purple-50", iconColor: "text-purple-600" },
      { title: "Total Invoices", value: s.totalInvoices ?? 0, description: formatCurrency(s.totalInvoiceValue), icon: FileText, iconBg: "bg-orange-50", iconColor: "text-orange-600" },
      { title: "Reconciliation Rate", value: `${s.reconciliationRate ?? 0}%`, description: `${s.matchedInvoices ?? 0} matched · ${s.mismatchedInvoices ?? 0} mismatched`, icon: CheckCircle2, iconBg: "bg-emerald-50", iconColor: "text-emerald-600" },
    ];
  }, [data]);

  const trend = data?.monthlyTrend || [];
  const maxTrend = Math.max(1, ...trend.flatMap((item) => [item.purchaseOrders, item.invoices]));
  const activities = data?.activities || [];
  const dateLabel = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase();

  return (
    <div className="w-full min-w-0 space-y-7">
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="flex flex-col justify-center xl:col-span-2">
          <p className="mb-2 text-sm font-medium text-indigo-600">{dateLabel}</p>
          <h1 className="text-3xl font-bold tracking-tight text-[#171936]">Welcome back, {firstName}!</h1>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">Here's what's happening with your procurement operations today.</p>
          <p className="mt-3 text-xs text-slate-400">Dashboard figures are loaded from your organization's records.</p>
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#3730a3] via-indigo-700 to-purple-700 p-5 text-white shadow-lg shadow-indigo-200">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10" />
          <div className="relative flex items-start justify-between">
            <div>
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/15"><Bot size={23} /></div>
              <h3 className="text-lg font-bold">AI Invoice Assistant</h3>
              <p className="mt-1 max-w-[240px] text-xs leading-5 text-indigo-100">Extract invoice details, detect errors and simplify reconciliation.</p>
            </div>
            <Sparkles size={22} className="text-indigo-200" />
          </div>
          <Link to="/ai-review" className="relative mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50">Explore AI features <ArrowRight size={15} /></Link>
        </div>
      </section>

      {error && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><span>{error}. Check that the backend is running and you are logged in.</span><button onClick={() => { setLoading(true); loadDashboard(); }} className="inline-flex items-center gap-2 font-semibold"><RefreshCw size={15} /> Retry</button></div>}

      <section className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return <div key={stat.title} className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div className="flex items-center justify-between"><div className={`flex h-11 w-11 items-center justify-center rounded-xl ${stat.iconBg}`}><Icon size={21} className={stat.iconColor} /></div><span className="rounded-full bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-500">Live</span></div>
            <p className="mt-5 text-sm font-medium text-slate-500">{stat.title}</p>
            <h2 className="mt-1 text-3xl font-bold text-[#171936]">{loading ? "—" : stat.value}</h2>
            <p className="mt-2 truncate text-xs text-slate-400">{loading ? "Loading from database…" : stat.description}</p>
          </div>;
        })}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-lg font-bold text-[#171936]">Procurement Overview</h2><p className="mt-1 text-sm text-slate-500">Actual purchase orders and invoices created in the last 6 months</p></div><span className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">Last 6 months</span></div>
          <div className="mt-7 flex gap-6"><div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />Purchase Orders</div><div className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2.5 w-2.5 rounded-full bg-purple-400" />Invoices</div></div>
          {loading ? <div className="flex h-56 items-center justify-center text-sm text-slate-400">Loading monthly activity…</div> : trend.length === 0 || trend.every((m) => !m.purchaseOrders && !m.invoices) ? <div className="flex h-56 items-center justify-center text-sm text-slate-400">No purchase orders or invoices recorded in this period yet.</div> : <div className="mt-6 flex h-56 items-end justify-around gap-3 border-b border-slate-100 px-2">
            {trend.map((month) => <div key={month.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><div className="flex h-[185px] w-full items-end justify-center gap-1.5"> <div title={`${month.purchaseOrders} purchase orders`} className="w-5 max-w-[35%] rounded-t-md bg-indigo-600 transition-all" style={{ height: `${Math.max(month.purchaseOrders ? 5 : 0, (month.purchaseOrders / maxTrend) * 100)}%` }} /><div title={`${month.invoices} invoices`} className="w-5 max-w-[35%] rounded-t-md bg-purple-400 transition-all" style={{ height: `${Math.max(month.invoices ? 5 : 0, (month.invoices / maxTrend) * 100)}%` }} /></div><span className="pb-2 text-[11px] text-slate-400">{month.month}</span></div>)}
          </div>}
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500"><span>Invoices awaiting reconciliation: <strong className="text-slate-800">{data?.statistics?.pendingInvoices ?? 0}</strong></span><span>Invoices with discrepancies: <strong className="text-slate-800">{data?.statistics?.mismatchedInvoices ?? 0}</strong></span></div>
        </div>

        <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-[#171936]">Recent Activity</h2><Clock size={17} className="text-slate-400" /></div>
          <div className="mt-6 space-y-5">
            {loading ? <p className="text-sm text-slate-400">Loading recent activity…</p> : activities.length === 0 ? <p className="text-sm text-slate-400">No activity yet. Create a supplier, purchase order or invoice to get started.</p> : activities.map((activity) => {
              const Icon = activity.type === "supplier" ? Users : activity.type === "purchaseOrder" ? ShoppingCart : activity.type === "review" ? CheckCircle2 : activity.status === "MISMATCH" ? AlertCircle : FileText;
              const iconStyle = activity.type === "supplier" ? "bg-purple-50 text-purple-600" : activity.type === "purchaseOrder" ? "bg-blue-50 text-blue-600" : activity.status === "MISMATCH" || activity.status === "REJECT" ? "bg-orange-50 text-orange-600" : "bg-emerald-50 text-emerald-600";
              return <div key={activity.id} className="flex gap-3"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}><Icon size={18} /></div><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold text-slate-800">{activity.title}</h3><p className="mt-1 truncate text-xs text-slate-500">{activity.description}</p><p className="mt-1 text-[11px] text-slate-400">{relativeTime(activity.createdAt)}</p></div></div>;
            })}
          </div>
        </div>
      </section>

      <section><div className="mb-4"><h2 className="text-lg font-bold text-[#171936]">Quick Actions</h2><p className="mt-1 text-sm text-slate-500">Common tasks to help you work faster.</p></div><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{quickActions.map((action) => { const Icon = action.icon; return <Link key={action.title} to={action.path} className="group flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md"><div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${action.color}`}><Icon size={21} /></div><div className="min-w-0 flex-1"><h3 className="text-sm font-semibold text-slate-800">{action.title}</h3><p className="mt-1 text-xs text-slate-500">{action.description}</p></div><ArrowRight size={17} className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600" /></Link>; })}</div></section>
    </div>
  );
}

export default Dashboard;
