import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Bot, CheckCircle2, ChevronDown, ChevronUp, LoaderCircle, RefreshCw, Sparkles, ShieldCheck, XCircle, History } from "lucide-react";
import { getInvoices } from "../../services/invoice.service";
import { generateDiscrepancyExplanation } from "../../services/discrepancyExplanation.service";
import { submitHumanDecision, getHumanDecisionHistory } from "../../services/humanReview.service";
import "./AIReview.css";

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2,
}).format(Number(value || 0));

const severityClass = (severity = "MEDIUM") => `ai-severity ai-severity-${String(severity).toLowerCase()}`;

function AIReview() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remarks, setRemarks] = useState({});
  const [acknowledge, setAcknowledge] = useState({});
  const [decisionBusyId, setDecisionBusyId] = useState(null);
  const [history, setHistory] = useState({});
  const [historyOpenId, setHistoryOpenId] = useState(null);

  const loadInvoices = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getInvoices();
      setInvoices(result.invoices || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load invoices. Check that the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInvoices(); }, []);

  const reviewItems = useMemo(() => invoices
    .filter((invoice) => invoice.reconciliation && Array.isArray(invoice.reconciliation.issues) && invoice.reconciliation.issues.length > 0)
    .map((invoice) => ({ ...invoice, explanation: invoice.reconciliation.aiExplanation })), [invoices]);

  const submitDecision = async (invoice, decision) => {
    const note = (remarks[invoice.id] || "").trim();
    if (note.length < 5) { setError("Please enter review remarks (at least 5 characters) before submitting your decision."); return; }
    setDecisionBusyId(invoice.id); setError(""); setNotice("");
    try {
      const result = await submitHumanDecision(invoice.id, {
        decision, remarks: note, acknowledgeDiscrepancies: Boolean(acknowledge[invoice.id]),
      });
      setNotice(result.message || "Human decision saved.");
      await loadInvoices();
      const audit = await getHumanDecisionHistory(invoice.id);
      setHistory((current) => ({ ...current, [invoice.id]: audit.decisions || [] }));
      setHistoryOpenId(invoice.id);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save the human decision.");
    } finally { setDecisionBusyId(null); }
  };

  const toggleHistory = async (invoiceId) => {
    if (historyOpenId === invoiceId) { setHistoryOpenId(null); return; }
    setHistoryOpenId(invoiceId);
    if (history[invoiceId]) return;
    try {
      const result = await getHumanDecisionHistory(invoiceId);
      setHistory((current) => ({ ...current, [invoiceId]: result.decisions || [] }));
    } catch (err) { setError(err.response?.data?.message || "Could not load decision history."); }
  };

  const generate = async (invoiceId) => {
    setBusyId(invoiceId);
    setError("");
    setNotice("");
    try {
      const result = await generateDiscrepancyExplanation(invoiceId);
      setInvoices((current) => current.map((invoice) => invoice.id === invoiceId
        ? { ...invoice, reconciliation: { ...invoice.reconciliation, aiExplanation: result.explanation, aiExplainedAt: result.generatedAt, aiSummary: result.explanation?.overallExplanation } }
        : invoice));
      setExpandedId(invoiceId);
      setNotice("AI explanation generated and saved. A human reviewer must make the final decision.");
    } catch (err) {
      setError(err.response?.data?.message || "AI explanation could not be generated.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="ai-review-page">
      <header className="ai-review-header">
        <div>
          <span className="ai-review-eyebrow"><Sparkles size={14} /> GEMINI-POWERED REVIEW</span>
          <h1>AI Discrepancy Review</h1>
          <p>Understand detected PO, GRN and invoice differences. AI explains the evidence; your team makes the decision.</p>
        </div>
        <button className="ai-refresh-button" onClick={loadInvoices} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      </header>

      {notice && <div className="ai-notice"><CheckCircle2 size={17} />{notice}</div>}
      {error && <div className="ai-error"><AlertTriangle size={17} />{error}</div>}

      <section className="ai-review-stats">
        <div><span>Invoices needing attention</span><strong>{reviewItems.length}</strong></div>
        <div><span>AI explanations saved</span><strong>{reviewItems.filter((item) => item.reconciliation.aiExplanation).length}</strong></div>
        <div><span>Awaiting human review</span><strong>{reviewItems.length}</strong></div>
      </section>

      {loading ? <div className="ai-empty"><LoaderCircle className="ai-spin" /> Loading reconciliation results…</div>
        : reviewItems.length === 0 ? <div className="ai-empty"><CheckCircle2 size={30} /><h3>No discrepancies to review</h3><p>Run reconciliation for an invoice first. Any detected issues will appear here.</p></div>
        : <section className="ai-review-list">
          {reviewItems.map((invoice) => {
            const recon = invoice.reconciliation;
            const explanation = recon.aiExplanation;
            const expanded = expandedId === invoice.id;
            return <article className="ai-review-card" key={invoice.id}>
              <div className="ai-card-top">
                <div className="ai-invoice-ident">
                  <span className="ai-invoice-label">INVOICE</span>
                  <h2>{invoice.invoiceNumber}</h2>
                  <p>{invoice.supplier?.name || "Unknown supplier"} · PO {invoice.purchaseOrder?.poNumber || "Not linked"}</p>
                </div>
                <div className="ai-card-badges">
                  <span className={`ai-status ai-status-${String(recon.status).toLowerCase()}`}>{recon.status.replaceAll("_", " ")}</span>
                  <span className="ai-issue-count">{recon.issues.length} {recon.issues.length === 1 ? "issue" : "issues"}</span>
                  <span className={`ai-decision-status ai-decision-${String(invoice.status || "PENDING").toLowerCase()}`}>{String(invoice.status || "PENDING").replaceAll("_", " ")}</span>
                </div>
              </div>

              <div className="ai-issue-preview">
                {recon.issues.slice(0, 3).map((issue, index) => <div className="ai-issue-row" key={`${issue.type}-${index}`}>
                  <span className={severityClass(issue.severity)}>{issue.severity || "MEDIUM"}</span>
                  <div><strong>{String(issue.type || "DISCREPANCY").replaceAll("_", " ")}</strong><p>{issue.message}</p></div>
                </div>)}
                {recon.issues.length > 3 && <small>+{recon.issues.length - 3} more discrepancies</small>}
              </div>

              <div className="ai-card-actions">
                <div className="ai-total">Invoice total <strong>{money(invoice.totalAmount)}</strong></div>
                <button className="ai-explain-button" onClick={() => generate(invoice.id)} disabled={busyId === invoice.id}>
                  {busyId === invoice.id ? <LoaderCircle className="ai-spin" size={16} /> : <Bot size={17} />}
                  {busyId === invoice.id ? "Generating…" : explanation ? "Regenerate explanation" : "Explain with AI"}
                </button>
                {explanation && <button className="ai-expand-button" onClick={() => setExpandedId(expanded ? null : invoice.id)}>
                  {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}{expanded ? "Hide" : "View explanation"}
                </button>}
              </div>

              {expanded && explanation && <div className="ai-explanation-panel">
                <div className="ai-explanation-title"><Bot size={19} /><div><span>GEMINI EXPLANATION</span><h3>{explanation.headline}</h3></div><span className={severityClass(explanation.riskLevel)}>{explanation.riskLevel} RISK</span></div>
                <p className="ai-overall-explanation">{explanation.overallExplanation}</p>
                <div className="ai-impact"><strong>Financial impact</strong><p>{explanation.financialImpact}</p></div>
                {(explanation.findings || []).map((finding, index) => <div className="ai-finding" key={`${finding.issueType}-${index}`}>
                  <span className={severityClass(finding.severity)}>{finding.severity}</span>
                  <h4>{String(finding.issueType).replaceAll("_", " ")}</h4>
                  <p>{finding.whatHappened}</p>
                  <p><strong>Why it matters:</strong> {finding.whyItMatters}</p>
                  {finding.recommendedChecks?.length > 0 && <><strong>Reviewer checks</strong><ul>{finding.recommendedChecks.map((check, i) => <li key={i}>{check}</li>)}</ul></>}
                </div>)}
                <div className="ai-next-step"><strong>Recommended next step</strong><p>{explanation.recommendedNextStep}</p></div>
                <div className="ai-human-note"><AlertTriangle size={16} /> AI provides an explanation only. It has not approved or rejected this invoice. A human reviewer must verify the source documents and decide.</div>
              </div>}

              <section className="human-decision-panel">
                <div className="human-decision-heading"><ShieldCheck size={18} /><div><strong>Human reviewer decision</strong><p>Only an ADMIN or MANAGER can submit the final decision.</p></div></div>
                {invoice.status === "PENDING" ? (
                  <>
                    <label className="human-review-label" htmlFor={`remarks-${invoice.id}`}>Review remarks <span>(required)</span></label>
                    <textarea id={`remarks-${invoice.id}`} value={remarks[invoice.id] || ""} onChange={(event) => setRemarks((current) => ({ ...current, [invoice.id]: event.target.value }))} placeholder="Explain why you are approving or rejecting this invoice…" rows={3} maxLength={2000} />
                    {recon.status !== "MATCHED" || recon.issues.length > 0 ? (
                      <label className="human-acknowledge"><input type="checkbox" checked={Boolean(acknowledge[invoice.id])} onChange={(event) => setAcknowledge((current) => ({ ...current, [invoice.id]: event.target.checked }))} /> I have reviewed the discrepancies and supporting documents. I understand that approval overrides the detected discrepancies.</label>
                    ) : null}
                    <div className="human-decision-actions">
                      <button type="button" className="human-approve-button" onClick={() => submitDecision(invoice, "APPROVE")} disabled={decisionBusyId === invoice.id || ((recon.status !== "MATCHED" || recon.issues.length > 0) && !acknowledge[invoice.id])}><ShieldCheck size={16} />{decisionBusyId === invoice.id ? "Saving…" : "Approve invoice"}</button>
                      <button type="button" className="human-reject-button" onClick={() => submitDecision(invoice, "REJECT")} disabled={decisionBusyId === invoice.id}><XCircle size={16} />Reject invoice</button>
                    </div>
                  </>
                ) : (
                  <p className="human-final-status">This invoice has been {String(invoice.status).toLowerCase()}. The decision is locked; see audit history below.</p>
                )}
                <button type="button" className="human-history-toggle" onClick={() => toggleHistory(invoice.id)}><History size={15} />{historyOpenId === invoice.id ? "Hide audit history" : "View audit history"}</button>
                {historyOpenId === invoice.id && <div className="human-history-list">
                  {(history[invoice.id] || []).length === 0 ? <p>No human decision has been recorded yet.</p> : (history[invoice.id] || []).map((entry) => <div className="human-history-entry" key={entry.id}>
                    <strong>{entry.decision === "APPROVE" ? "Approved" : "Rejected"} by {entry.reviewer?.name || "Reviewer"}</strong>
                    <time>{new Date(entry.createdAt).toLocaleString()}</time><p>{entry.remarks}</p>
                  </div>)}
                </div>}
              </section>
            </article>;
          })}
        </section>}
    </main>
  );
}

export default AIReview;
