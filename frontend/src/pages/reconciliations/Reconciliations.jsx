import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  RefreshCw,
  Search,
  ShieldAlert,
  XCircle,
  Play,
  Eye,
  X,
} from "lucide-react";

import { getInvoices } from "../../services/invoice.service";
import { runReconciliation } from "../../services/reconciliation.service";

import "./Reconciliations.css";

const formatCurrency = (value) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusClass = (status) => {
  switch (status) {
    case "MATCHED":
      return "recon-success";

    case "MISMATCH":
      return "recon-danger";

    case "REVIEW_REQUIRED":
      return "recon-warning";

    default:
      return "recon-neutral";
  }
};

const getStatusIcon = (status) => {
  switch (status) {
    case "MATCHED":
      return <CheckCircle2 size={15} />;

    case "MISMATCH":
      return <XCircle size={15} />;

    case "REVIEW_REQUIRED":
      return <AlertCircle size={15} />;

    default:
      return <ClipboardCheck size={15} />;
  }
};

function Reconciliations() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [runningId, setRunningId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedResult, setSelectedResult] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchInvoices = async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const data = await getInvoices();

      setInvoices(data.invoices || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load invoices. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const invoiceNumber = invoice.invoiceNumber || "";
      const supplierName = invoice.supplier?.name || "";

      const searchMatch = `${invoiceNumber} ${supplierName}`
        .toLowerCase()
        .includes(search.toLowerCase());

      const status = invoice.reconciliation?.status || "NOT_RUN";

      const statusMatch =
        statusFilter === "ALL" || status === statusFilter;

      return searchMatch && statusMatch;
    });
  }, [invoices, search, statusFilter]);

  const summary = useMemo(() => {
    return {
      total: invoices.length,

      matched: invoices.filter(
        (invoice) =>
          invoice.reconciliation?.status === "MATCHED"
      ).length,

      issues: invoices.filter((invoice) =>
        ["MISMATCH", "REVIEW_REQUIRED"].includes(
          invoice.reconciliation?.status
        )
      ).length,
    };
  }, [invoices]);

  const handleRunReconciliation = async (invoiceId) => {
    try {
      setRunningId(invoiceId);
      setError("");
      setMessage("");

      const result = await runReconciliation(invoiceId);

      setSelectedResult(result);

      setMessage("Reconciliation completed successfully.");

      await fetchInvoices(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Reconciliation failed. Please try again."
      );
    } finally {
      setRunningId(null);
    }
  };

  const handleCloseResult = () => {
    setSelectedResult(null);
  };

  const resultStatus = selectedResult?.reconciliation?.status;

  return (
    <div className="reconciliations-page">

      {/* Heading */}

      <div className="recon-heading">
        <div>
          <span className="recon-eyebrow">
            FINANCIAL CONTROL
          </span>

          <h1>Reconciliations</h1>

          <p>
            Compare invoices against purchase orders and goods receipts.
          </p>
        </div>

        <button
          className="recon-refresh-button"
          onClick={() => fetchInvoices(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "recon-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Notifications */}

      {message && (
        <div className="recon-message">
          <CheckCircle2 size={17} />
          <span>{message}</span>

          <button onClick={() => setMessage("")}>
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="recon-error">
          <AlertCircle size={17} />
          <span>{error}</span>

          <button onClick={() => setError("")}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Summary Cards */}

      <div className="recon-summary">

        <div className="recon-summary-card">
          <div className="recon-summary-icon purple">
            <FileText size={21} />
          </div>

          <div>
            <p>Total Invoices</p>
            <h2>{summary.total}</h2>
          </div>
        </div>

        <div className="recon-summary-card">
          <div className="recon-summary-icon green">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <p>Matched</p>
            <h2>{summary.matched}</h2>
          </div>
        </div>

        <div className="recon-summary-card">
          <div className="recon-summary-icon orange">
            <ShieldAlert size={21} />
          </div>

          <div>
            <p>Needs Attention</p>
            <h2>{summary.issues}</h2>
          </div>
        </div>

      </div>

      {/* Invoice Table */}

      <div className="recon-table-card">

        <div className="recon-table-header">
          <div>
            <h2>Invoice Reconciliation</h2>
            <p>
              Select an invoice to verify its financial details.
            </p>
          </div>
        </div>

        <div className="recon-filters">

          <div className="recon-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search invoice or supplier..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All statuses</option>
            <option value="MATCHED">Matched</option>
            <option value="MISMATCH">Mismatch</option>
            <option value="REVIEW_REQUIRED">
              Review required
            </option>
            <option value="NOT_RUN">Not run</option>
          </select>

        </div>

        <div className="recon-table-wrapper">

          <table className="recon-table">

            <thead>
              <tr>
                <th>INVOICE</th>
                <th>SUPPLIER</th>
                <th>DATE</th>
                <th>AMOUNT</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="6" className="recon-state">
                    <RefreshCw
                      size={22}
                      className="recon-spin"
                    />
                    <strong>Loading invoices...</strong>
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="6" className="recon-state">
                    <ClipboardCheck size={25} />
                    <strong>No invoices found</strong>
                    <span>
                      Upload an invoice or change your search filters.
                    </span>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((invoice) => {
                  const status =
                    invoice.reconciliation?.status || "NOT_RUN";

                  const isRunning = runningId === invoice.id;

                  return (
                    <tr key={invoice.id}>

                      <td>
                        <div className="recon-invoice-cell">
                          <div className="recon-file-icon">
                            <FileText size={17} />
                          </div>

                          <strong>
                            {invoice.invoiceNumber}
                          </strong>
                        </div>
                      </td>

                      <td>
                        {invoice.supplier?.name || "—"}
                      </td>

                      <td>
                        {formatDate(invoice.invoiceDate)}
                      </td>

                      <td className="recon-amount">
                        {formatCurrency(invoice.totalAmount)}
                      </td>

                      <td>
                        <span
                          className={`recon-status ${getStatusClass(status)}`}
                        >
                          {getStatusIcon(status)}
                          {status === "NOT_RUN"
                            ? "Not Run"
                            : status.replace("_", " ")}
                        </span>
                      </td>

                      <td>
                        <button
                          className="recon-run-button"
                          onClick={() =>
                            handleRunReconciliation(invoice.id)
                          }
                          disabled={Boolean(runningId)}
                        >
                          {isRunning ? (
                            <>
                              <RefreshCw
                                size={14}
                                className="recon-spin"
                              />
                              Running
                            </>
                          ) : (
                            <>
                              <Play size={14} />
                              {status === "NOT_RUN"
                                ? "Run"
                                : "Re-run"}
                            </>
                          )}
                        </button>
                      </td>

                    </tr>
                  );
                })
              )}

            </tbody>

          </table>

        </div>

        <div className="recon-table-footer">
          Showing {filteredInvoices.length} of {invoices.length} invoices
        </div>

      </div>

      {/* Reconciliation Result Modal */}

      {selectedResult && (
        <div
          className="recon-modal-overlay"
          onClick={handleCloseResult}
        >
          <div
            className="recon-result-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="recon-modal-header">
              <div>
                <span className="recon-eyebrow">
                  RECONCILIATION REPORT
                </span>

                <h2>
                  {selectedResult.invoice?.invoiceNumber ||
                    "Reconciliation Result"}
                </h2>
              </div>

              <button onClick={handleCloseResult}>
                <X size={20} />
              </button>
            </div>

            <div className="recon-result-status">
  <span
    className={`recon-status ${getStatusClass(resultStatus)}`}
  >
    {getStatusIcon(resultStatus)}
    {resultStatus?.replace("_", " ") || "Unknown"}
  </span>

  <p>
    {typeof selectedResult.summary === "string"
      ? selectedResult.summary
      : selectedResult.summary?.message ||
        selectedResult.summary?.description ||
        "Reconciliation process completed."}
  </p>
</div>

            {/* Financial Summary */}

            {selectedResult.financialSummary && (
              <div className="recon-result-section">
                <h3>Financial Summary</h3>

                <div className="recon-financial-grid">
                  {Object.entries(
                    selectedResult.financialSummary
                  ).map(([key, value]) => (
                    <div key={key}>
                      <span>
                        {key
                          .replace(/([A-Z])/g, " $1")
                          .replace(/^./, (char) => char.toUpperCase())}
                      </span>

                      <strong>
                        {typeof value === "number"
                          ? formatCurrency(value)
                          : String(value ?? "—")}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Discrepancy Flags */}

            {selectedResult.reconciliation && (
              <div className="recon-result-section">
                <h3>Verification Flags</h3>

                <div className="recon-flags">

                  {[
                    ["Quantity mismatch", "quantityMismatch"],
                    ["Price mismatch", "priceMismatch"],
                    ["Tax mismatch", "taxMismatch"],
                  ].map(([label, key]) => {
                    const hasMismatch =
                      selectedResult.reconciliation[key];

                    return (
                      <div
                        key={key}
                        className={
                          hasMismatch
                            ? "recon-flag-item flag-error"
                            : "recon-flag-item flag-success"
                        }
                      >
                        {hasMismatch ? (
                          <XCircle size={17} />
                        ) : (
                          <CheckCircle2 size={17} />
                        )}

                        <span>{label}</span>

                        <strong>
                          {hasMismatch ? "Mismatch" : "Clear"}
                        </strong>
                      </div>
                    );
                  })}

                </div>
              </div>
            )}

            {/* Issues */}

            <div className="recon-result-section">
              <h3>Discrepancies & Findings</h3>

              {selectedResult.issues?.length > 0 ? (
                <div className="recon-issues">

                  {selectedResult.issues.map((issue, index) => (
                    <div
                      className="recon-issue"
                      key={index}
                    >
                      <AlertCircle size={17} />

                      <div>
                        <strong>
                          {issue.type ||
                            issue.code ||
                            `Issue ${index + 1}`}
                        </strong>

                        <p>
                          {issue.message ||
                            issue.description ||
                            JSON.stringify(issue)}
                        </p>
                      </div>
                    </div>
                  ))}

                </div>
              ) : (
                <div className="recon-no-issues">
                  <CheckCircle2 size={19} />
                  No discrepancies were reported.
                </div>
              )}
            </div>

            <div className="recon-modal-footer">
              <button
                className="recon-close-button"
                onClick={handleCloseResult}
              >
                Close Report
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default Reconciliations;