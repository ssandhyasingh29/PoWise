import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, BarChart3, Download, FileSpreadsheet, FileText, RefreshCw, Wallet } from "lucide-react";
import { getProcurementReport } from "../../services/reports.service";
import "./Reports.css";

const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
const dateText = (value) => value ? new Date(value).toLocaleDateString("en-IN") : "—";
const csvCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

function Reports() {
  const [filters, setFilters] = useState({ from: "", to: "", supplierId: "ALL", invoiceStatus: "ALL", reconciliationStatus: "ALL" });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getProcurementReport(filters);
      setReport(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load reports. Please check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadReport(); }, [loadReport]);

  const stats = report?.statistics;
  const maxSupplierValue = useMemo(() => Math.max(1, ...(report?.supplierBreakdown || []).map((item) => item.totalValue)), [report]);

  const exportCsv = () => {
    if (!report?.invoices?.length) return;
    const headings = ["Invoice number", "Invoice date", "Supplier", "Invoice amount (INR)", "Invoice status", "Reconciliation status", "Issue count", "Latest decision", "Reviewer", "Review remarks"];
    const lines = report.invoices.map((row) => [row.invoiceNumber, dateText(row.invoiceDate), row.supplierName, row.totalAmount, row.invoiceStatus, row.reconciliationStatus, row.issueCount, row.latestDecision?.decision || "", row.latestDecision?.reviewerName || "", row.latestDecision?.remarks || ""]);
    const csv = [headings, ...lines].map((line) => line.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `powise-procurement-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="reports-page">
      <header className="reports-header">
        <div>
          <p className="reports-eyebrow"><BarChart3 size={15} /> PROCUREMENT INTELLIGENCE</p>
          <h1>Reports & Analytics</h1>
          <p>Track invoice performance, reconciliation outcomes and supplier discrepancies.</p>
        </div>
        <div className="reports-actions">
          <button className="report-button secondary" onClick={loadReport} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          <button className="report-button primary" onClick={exportCsv} disabled={!report?.invoices?.length}><FileSpreadsheet size={16} /> Export Excel-compatible CSV</button>
          <button className="report-button secondary" onClick={() => window.print()} disabled={!report}><FileText size={16} /> Save PDF</button>
        </div>
      </header>

      <section className="report-filters">
        <label>From date<input type="date" value={filters.from} onChange={(e) => setFilters((old) => ({ ...old, from: e.target.value }))} /></label>
        <label>To date<input type="date" value={filters.to} onChange={(e) => setFilters((old) => ({ ...old, to: e.target.value }))} /></label>
        <label>Supplier<select value={filters.supplierId} onChange={(e) => setFilters((old) => ({ ...old, supplierId: e.target.value }))}><option value="ALL">All suppliers</option>{(report?.suppliers || []).map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
        <label>Invoice status<select value={filters.invoiceStatus} onChange={(e) => setFilters((old) => ({ ...old, invoiceStatus: e.target.value }))}><option value="ALL">All statuses</option><option value="DRAFT">Draft</option><option value="PENDING">Pending</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select></label>
        <label>Reconciliation<select value={filters.reconciliationStatus} onChange={(e) => setFilters((old) => ({ ...old, reconciliationStatus: e.target.value }))}><option value="ALL">All results</option><option value="MATCHED">Matched</option><option value="MISMATCH">Mismatch</option><option value="REVIEW_REQUIRED">Review required</option></select></label>
        <button className="report-button filter-reset" onClick={() => setFilters({ from: "", to: "", supplierId: "ALL", invoiceStatus: "ALL", reconciliationStatus: "ALL" })}>Clear filters</button>
      </section>

      {error && <div className="report-error"><AlertCircle size={18} /> {error}</div>}
      {loading && <div className="report-loading">Loading procurement analytics…</div>}

      {!loading && report && <>
        <section className="report-stat-grid">
          <article className="report-stat"><span>Total invoices</span><strong>{stats.totalInvoices}</strong><small>{stats.purchaseOrderCount} purchase orders in organization</small></article>
          <article className="report-stat"><span>Matched invoices</span><strong className="green">{stats.matchedInvoices}</strong><small>Successfully reconciled</small></article>
          <article className="report-stat"><span>Mismatched invoices</span><strong className="red">{stats.mismatchedInvoices}</strong><small>Reconciliation mismatch</small></article>
          <article className="report-stat"><span>Pending review</span><strong className="amber">{stats.pendingReviewInvoices}</strong><small>Awaiting a human decision</small></article>
          <article className="report-stat"><span>Approved</span><strong className="green">{stats.approvedInvoices}</strong><small>Final reviewer approval</small></article>
          <article className="report-stat"><span>Rejected</span><strong className="red">{stats.rejectedInvoices}</strong><small>Final reviewer rejection</small></article>
        </section>

        <section className="report-financial-grid">
          <article className="report-panel financial-panel"><div className="panel-icon"><Wallet size={19} /></div><div><span>Total invoice value</span><strong>{money(stats.totalInvoiceValue)}</strong><small>Based on the selected filters</small></div></article>
          <article className="report-panel financial-panel"><div className="panel-icon warning"><AlertCircle size={19} /></div><div><span>Invoice value with discrepancies</span><strong>{money(stats.discrepancyValue)}</strong><small>Value of mismatched or review-required invoices; not a confirmed loss</small></div></article>
        </section>

        <section className="report-two-column">
          <article className="report-panel">
            <div className="report-panel-heading"><div><h2>Supplier-wise performance</h2><p>Invoice volume and discrepancy exposure by supplier</p></div></div>
            {report.supplierBreakdown.length ? <div className="supplier-bars">{report.supplierBreakdown.map((supplier) => <div className="supplier-bar-row" key={supplier.supplierId}><div className="supplier-bar-label"><strong>{supplier.supplierName}</strong><span>{supplier.invoiceCount} invoices · {supplier.mismatchedCount} with discrepancies</span></div><div className="bar-track"><div className="bar-fill" style={{ width: `${Math.max(2, supplier.totalValue / maxSupplierValue * 100)}%` }} /></div><b>{money(supplier.totalValue)}</b></div>)}</div> : <p className="report-empty">No supplier invoice data for these filters.</p>}
          </article>
          <article className="report-panel">
            <div className="report-panel-heading"><div><h2>Monthly invoice trend</h2><p>Invoice count and total value by invoice month</p></div></div>
            {report.monthlyTrend.length ? <div className="monthly-list">{report.monthlyTrend.map((month) => <div key={month.month}><span>{new Date(`${month.month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</span><strong>{month.invoiceCount} invoices</strong><b>{money(month.invoiceValue)}</b></div>)}</div> : <p className="report-empty">No monthly activity for these filters.</p>}
          </article>
        </section>

        <section className="report-panel invoice-report-panel">
          <div className="report-panel-heading"><div><h2>Invoice detail report</h2><p>{report.invoices.length} records match the selected filters</p></div><button className="report-text-button" onClick={exportCsv} disabled={!report.invoices.length}><Download size={15} /> Export rows</button></div>
          <div className="report-table-wrap"><table className="report-table"><thead><tr><th>Invoice</th><th>Supplier</th><th>Date</th><th>Amount</th><th>Reconciliation</th><th>Invoice status</th><th>Issues</th><th>Reviewer decision</th></tr></thead><tbody>{report.invoices.map((row) => <tr key={row.id}><td><strong>{row.invoiceNumber}</strong></td><td>{row.supplierName}</td><td>{dateText(row.invoiceDate)}</td><td>{money(row.totalAmount)}</td><td><span className={`status-pill ${row.reconciliationStatus.toLowerCase()}`}>{row.reconciliationStatus.replaceAll("_", " ")}</span></td><td>{row.invoiceStatus}</td><td>{row.issueCount}</td><td>{row.latestDecision ? `${row.latestDecision.decision} · ${row.latestDecision.reviewerName}` : "Pending"}</td></tr>)}</tbody></table></div>
          {!report.invoices.length && <p className="report-empty">No invoices match the selected filters.</p>}
        </section>
      </>}
    </main>
  );
}

export default Reports;
