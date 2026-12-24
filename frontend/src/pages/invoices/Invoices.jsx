import { useEffect, useRef, useState } from "react";
import {
  FileText,
  Upload,
  Search,
  RefreshCw,
  LoaderCircle,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Building2,
  CalendarDays,
  Hash,
  IndianRupee,
  Eye,
  FileUp,
  RotateCcw,
  ShieldCheck,
  Ban,
  Link2,
} from "lucide-react";

import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  approveInvoice,
  rejectInvoice,
} from "../../services/invoice.service";

import {
  queueInvoiceExtraction,
  getInvoiceJobStatus,
} from "../../services/ai.service";

import {
  getPurchaseOrders,
} from "../../services/purchaseOrder.service";
import { getSuppliers } from "../../services/supplier.service";

import "./Invoices.css";
import { useSearchParams } from "react-router-dom";

function Invoices() {
  const [searchParams] = useSearchParams();
const openedInvoiceFromUrl = useRef("");
  const [invoices, setInvoices] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState("");

  const [savingInvoice, setSavingInvoice] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [jobId, setJobId] = useState("");
  const [jobStatus, setJobStatus] = useState("");
  const [jobProgress, setJobProgress] = useState(0);

  const [extractedResult, setExtractedResult] = useState(null);
  const [selectedPurchaseOrderId, setSelectedPurchaseOrderId] =
    useState("");

  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Existing invoice PO linking
  const [detailPurchaseOrderId, setDetailPurchaseOrderId] =
    useState("");

  const [linkingPurchaseOrder, setLinkingPurchaseOrder] =
    useState(false);

  const [reviewingInvoice, setReviewingInvoice] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fileInputRef = useRef(null);
  const uploadLockRef = useRef(false);

  // Fetch existing invoices
  const fetchInvoices = async () => {
    try {
      setLoading(true);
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
    }
  };

  // Fetch registered suppliers for manual matching of AI-extracted invoices
  const fetchSuppliers = async () => {
    try {
      const data = await getSuppliers();
      setSuppliers(data.suppliers || []);
    } catch (err) {
      console.error("Unable to load suppliers:", err);
    }
  };

  // Fetch existing purchase orders
  const fetchPurchaseOrders = async () => {
    try {
      const data = await getPurchaseOrders();

      setPurchaseOrders(data.purchaseOrders || []);
    } catch (err) {
      console.error("Unable to load purchase orders:", err);
    }
  };

  // Fetch complete invoice details
  const handleViewInvoice = async (invoiceId) => {
    try {
      setDetailLoading(true);
      setError("");

      setSelectedInvoice({ id: invoiceId });
      setDetailPurchaseOrderId("");

      const data = await getInvoiceById(invoiceId);

      const invoice = data.invoice || data;

      setSelectedInvoice(invoice);
      setDetailPurchaseOrderId(
        invoice.purchaseOrderId ||
          invoice.purchaseOrder?.id ||
          ""
      );
    } catch (err) {
      setSelectedInvoice(null);

      setError(
        err.response?.data?.message ||
          "Unable to load invoice details. Please try again."
      );
    } finally {
      setDetailLoading(false);
    }
  };
  // Open invoice directly when navigated from global search
useEffect(() => {
  const invoiceId = searchParams.get("open");

  if (!invoiceId || openedInvoiceFromUrl.current === invoiceId) {
    return;
  }

  openedInvoiceFromUrl.current = invoiceId;
  handleViewInvoice(invoiceId);
}, [searchParams]);

  // Initial loading
  useEffect(() => {
    fetchInvoices();
    fetchPurchaseOrders();
    fetchSuppliers();
  }, []);

  // Poll background AI extraction job
  useEffect(() => {
    if (!jobId) return;

    let intervalId;
    let isActive = true;

    const checkJobStatus = async () => {
      try {
        const result = await getInvoiceJobStatus(jobId);

        if (!isActive) return;

        setJobStatus(result.status || "");
        setJobProgress(result.progress || 0);

        if (result.status === "COMPLETED") {
          setExtractedResult(result.result);
          setSelectedSupplierId(result.result?.supplierMatch?.status === "MATCHED" ? result.result.supplierMatch.supplier?.id || "" : "");
          setSelectedPurchaseOrderId("");
          setMessage("Invoice extracted successfully.");
          setJobId("");
          clearInterval(intervalId);
        }

        if (result.status === "FAILED") {
          setError(
            result.error || "Invoice extraction failed. Please try again."
          );

          setJobId("");
          clearInterval(intervalId);
        }
      } catch (err) {
        if (!isActive) return;

        setError(
          err.response?.data?.message ||
            "Unable to check invoice processing status."
        );

        setJobId("");
        clearInterval(intervalId);
      }
    };

    checkJobStatus();

    intervalId = setInterval(checkJobStatus, 2000);

    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }, [jobId]);

  // Select PDF
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    setError("");
    setMessage("");

    if (!file) return;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please select a valid PDF file.");
      e.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("PDF size must be less than 10 MB.");
      e.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  // Upload PDF and queue extraction
  const handleUpload = async () => {
    if (uploadLockRef.current) return;

    if (!selectedFile) {
      setError("Please select an invoice PDF first.");
      return;
    }

    uploadLockRef.current = true;

    try {
      setUploading(true);
      setError("");
      setMessage("");
      setExtractedResult(null);
      setSelectedSupplierId("");
      setSelectedPurchaseOrderId("");
      setJobStatus("QUEUED");
      setJobProgress(0);

      const result = await queueInvoiceExtraction(selectedFile);

      setJobId(result.jobId);

      setMessage(
        "Invoice uploaded successfully. AI processing has started."
      );

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (err) {
      setJobStatus("FAILED");

      setError(
        err.response?.data?.message ||
          "Unable to upload invoice. Please try again."
      );
    } finally {
      uploadLockRef.current = false;
      setUploading(false);
    }
  };

  // Reset extraction preview
  const resetExtraction = () => {
    setExtractedResult(null);
    setSelectedFile(null);
    setSelectedSupplierId("");
    setSelectedPurchaseOrderId("");
    setJobStatus("");
    setJobProgress(0);
    setError("");
    setMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Save AI-extracted invoice as a draft
  const handleSaveInvoice = async () => {
    if (!extractedData) {
      setError("No extracted invoice data available.");
      return;
    }

    const resolvedSupplierId = supplierMatch?.status === "MATCHED"
      ? supplierMatch.supplier?.id
      : selectedSupplierId;

    if (!resolvedSupplierId) {
      setError("Please select the correct registered supplier before saving.");
      return;
    }

    if (
      !extractedData.invoiceNumber ||
      !extractedData.invoiceDate ||
      !extractedData.items?.length
    ) {
      setError("Invoice number, date and line items are required.");
      return;
    }

    const incompleteItem = extractedData.items.some(
      (item) =>
        !item.description ||
        item.quantity == null ||
        item.unitPrice == null ||
        item.taxRate == null
    );

    if (incompleteItem) {
      setError(
        "Some invoice items have missing information. Please verify them."
      );
      return;
    }

    if (selectedPurchaseOrderId) {
      const selectedPO = matchingPurchaseOrders.find(
        (po) => po.id === selectedPurchaseOrderId
      );

      if (!selectedPO) {
        setError(
          "The selected purchase order does not belong to the matched supplier."
        );
        return;
      }
    }

    try {
      setSavingInvoice(true);
      setError("");
      setMessage("");

      const invoiceData = {
        invoiceNumber: extractedData.invoiceNumber,
        invoiceDate: (() => {
          const rawDate = String(extractedData.invoiceDate).trim();
          const match = rawDate.match(/^(\d{2})-(\d{2})-(\d{4})$/);
          return match ? `${match[3]}-${match[2]}-${match[1]}` : rawDate;
        })(),
        supplierId: resolvedSupplierId,

        ...(selectedPurchaseOrderId && {
          purchaseOrderId: selectedPurchaseOrderId,
        }),

        items: extractedData.items.map((item) => ({
          description: item.description,
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          taxRate: Number(item.taxRate),
        })),
      };

      await createInvoice(invoiceData);

      setMessage("Invoice saved successfully as pending review.");

      setExtractedResult(null);
      setSelectedSupplierId("");
      setSelectedPurchaseOrderId("");
      setJobStatus("");
      setJobProgress(0);

      await fetchInvoices();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save invoice. Please try again."
      );
    } finally {
      setSavingInvoice(false);
    }
  };

  // Existing invoice PO options
  const detailMatchingPurchaseOrders = purchaseOrders.filter(
    (po) =>
      po.supplierId === selectedInvoice?.supplierId ||
      po.supplier?.id === selectedInvoice?.supplierId
  );

  // Link an existing invoice to a purchase order
  const handleLinkPurchaseOrder = async () => {
    if (!selectedInvoice?.id) return;

    if (!detailPurchaseOrderId) {
      setError("Please select a purchase order first.");
      return;
    }

    if (selectedInvoice.status !== "PENDING") {
      setError(
        "Only pending invoices can be linked to a purchase order."
      );
      return;
    }

    const selectedPO = detailMatchingPurchaseOrders.find(
      (po) => po.id === detailPurchaseOrderId
    );

    if (!selectedPO) {
      setError(
        "The selected purchase order does not belong to this invoice's supplier."
      );
      return;
    }

    try {
      setLinkingPurchaseOrder(true);
      setError("");
      setMessage("");

      await updateInvoice(selectedInvoice.id, {
        purchaseOrderId: detailPurchaseOrderId,
      });

      const data = await getInvoiceById(selectedInvoice.id);
      const updatedInvoice = data.invoice || data;

      setSelectedInvoice(updatedInvoice);

      setDetailPurchaseOrderId(
        updatedInvoice.purchaseOrderId ||
          updatedInvoice.purchaseOrder?.id ||
          ""
      );

      await fetchInvoices();

      setMessage(
        "Purchase order linked successfully. You can now run reconciliation."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to link purchase order. Please try again."
      );
    } finally {
      setLinkingPurchaseOrder(false);
    }
  };

  // Approve invoice
  const handleApproveInvoice = async () => {
    if (!selectedInvoice?.id) return;

    if (selectedInvoice.status !== "PENDING") {
      setError("Only pending invoices can be approved.");
      return;
    }

    if (selectedInvoice.reconciliation?.status !== "MATCHED") {
      setError(
        "This invoice cannot be approved until reconciliation is MATCHED."
      );
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to approve this invoice?"
    );

    if (!confirmed) return;

    try {
      setReviewingInvoice(true);
      setError("");
      setMessage("");

      await approveInvoice(selectedInvoice.id);

      const data = await getInvoiceById(selectedInvoice.id);

      setSelectedInvoice(data.invoice || data);

      await fetchInvoices();

      setMessage("Invoice approved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to approve invoice. Please try again."
      );
    } finally {
      setReviewingInvoice(false);
    }
  };

  // Reject invoice
  const handleRejectInvoice = async () => {
    if (!selectedInvoice?.id) return;

    if (selectedInvoice.status !== "PENDING") {
      setError("Only pending invoices can be rejected.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to reject this invoice?"
    );

    if (!confirmed) return;

    try {
      setReviewingInvoice(true);
      setError("");
      setMessage("");

      await rejectInvoice(selectedInvoice.id);

      const data = await getInvoiceById(selectedInvoice.id);

      setSelectedInvoice(data.invoice || data);

      await fetchInvoices();

      setMessage("Invoice rejected successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reject invoice. Please try again."
      );
    } finally {
      setReviewingInvoice(false);
    }
  };

  // Search invoices
  const filteredInvoices = invoices.filter((invoice) => {
    const value = search.toLowerCase();

    return (
      invoice.invoiceNumber?.toLowerCase().includes(value) ||
      invoice.supplier?.name?.toLowerCase().includes(value) ||
      invoice.status?.toLowerCase().includes(value)
    );
  });

  // Format currency
  const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
};

  // Format date
  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString("en-IN");
  };

  // Status badge
  const getStatusClass = (status) => {
    const value = status?.toLowerCase();

    if (value === "approved" || value === "matched") return "success";
    if (value === "rejected" || value === "mismatch") return "danger";
    if (value === "pending" || value === "review_required") return "warning";

    return "neutral";
  };

  const extractedData = extractedResult?.data;
  const supplierMatch = extractedResult?.supplierMatch;

  const resolvedSupplierId = supplierMatch?.status === "MATCHED"
    ? supplierMatch.supplier?.id
    : selectedSupplierId;

  // Show only POs belonging to the selected or automatically matched supplier
  const matchingPurchaseOrders = purchaseOrders.filter(
    (po) =>
      po.supplierId === resolvedSupplierId ||
      po.supplier?.id === resolvedSupplierId
  );

  return (
    <div className="invoices-page">
      {/* PAGE HEADING */}
      <div className="invoices-heading">
        <div>
          <span className="invoices-eyebrow">
            PROCUREMENT MANAGEMENT
          </span>

          <h1>Invoices</h1>

          <p>
            Upload, extract and manage supplier invoices with AI assistance.
          </p>
        </div>

        <button
          className="invoice-refresh-button"
          onClick={() => {
            fetchInvoices();
            fetchPurchaseOrders();
          }}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* NOTIFICATIONS */}
      {message && (
        <div className="invoice-message">
          <CheckCircle2 size={18} />
          <span>{message}</span>

          <button onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="invoice-error">
          <AlertCircle size={18} />
          <span>{error}</span>

          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="invoice-summary">
        <div className="invoice-summary-card">
          <div className="invoice-summary-icon purple">
            <FileText size={22} />
          </div>

          <div>
            <p>Total Invoices</p>
            <h2>{invoices.length}</h2>
          </div>
        </div>

        <div className="invoice-summary-card">
          <div className="invoice-summary-icon orange">
            <Clock size={22} />
          </div>

          <div>
            <p>Pending Review</p>
            <h2>
              {
                invoices.filter(
                  (invoice) => invoice.status === "PENDING"
                ).length
              }
            </h2>
          </div>
        </div>

        <div className="invoice-summary-card">
          <div className="invoice-summary-icon green">
            <CheckCircle2 size={22} />
          </div>

          <div>
            <p>Approved Invoices</p>
            <h2>
              {
                invoices.filter(
                  (invoice) => invoice.status === "APPROVED"
                ).length
              }
            </h2>
          </div>
        </div>
      </div>

      {/* AI UPLOAD SECTION */}
      <div className="invoice-upload-card">
        <div className="invoice-section-heading">
          <div className="invoice-upload-heading-icon">
            <Sparkles size={22} />
          </div>

          <div>
            <h2>AI Invoice Extraction</h2>
            <p>
              Upload a PDF and let AI automatically extract invoice details.
            </p>
          </div>
        </div>

        <div
          className="invoice-dropzone"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            hidden
          />

          <div className="invoice-dropzone-icon">
            <FileUp size={29} />
          </div>

          <h3>
            {selectedFile
              ? selectedFile.name
              : "Upload your invoice PDF"}
          </h3>

          <p>
            {selectedFile
              ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
              : "Click to browse or select a PDF file"}
          </p>

          <span>PDF only · Maximum file size 10 MB</span>
        </div>

        <div className="invoice-upload-actions">
          <button
            className="invoice-select-button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading || Boolean(jobId)}
          >
            <Upload size={17} />
            Choose PDF
          </button>

          <button
            className="invoice-upload-button"
            onClick={handleUpload}
            disabled={!selectedFile || uploading || Boolean(jobId)}
          >
            {uploading ? (
              <>
                <LoaderCircle size={17} className="invoice-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Sparkles size={17} />
                Extract with AI
              </>
            )}
          </button>
        </div>

        {/* PROCESSING STATUS */}
        {(jobId || jobStatus === "COMPLETED") && (
          <div className="invoice-processing-card">
            <div className="processing-top">
              <div className="processing-title">
                <LoaderCircle
                  size={19}
                  className={jobId ? "invoice-spin" : ""}
                />

                <div>
                  <strong>
                    {jobStatus === "COMPLETED"
                      ? "Extraction completed"
                      : "AI is processing your invoice"}
                  </strong>

                  <span>
                    {jobId
                      ? "Please wait while we analyze your PDF."
                      : "Your invoice data is ready for review."}
                  </span>
                </div>
              </div>

              <strong>{jobProgress}%</strong>
            </div>

            <div className="invoice-progress-track">
              <div
                className="invoice-progress-fill"
                style={{ width: `${jobProgress}%` }}
              />
            </div>

            {jobId && (
              <span className="invoice-job-id">
                Job ID: {jobId}
              </span>
            )}
          </div>
        )}
      </div>

      {/* AI EXTRACTION RESULT */}
      {extractedData && (
        <div className="invoice-extraction-result">
          <div className="invoice-result-header">
            <div>
              <span className="invoices-eyebrow">
                AI EXTRACTION RESULT
              </span>

              <h2>Extracted Invoice Details</h2>

              <p>
                Review the information extracted from your uploaded PDF.
              </p>
            </div>

            <button
              className="invoice-reset-button"
              onClick={resetExtraction}
            >
              <RotateCcw size={16} />
              Upload Another
            </button>
          </div>

          {/* EXTRACTED INFORMATION */}
          <div className="extracted-info-grid">
            <div className="extracted-info-item">
              <Hash size={18} />

              <div>
                <span>Invoice Number</span>
                <strong>
                  {extractedData.invoiceNumber || "Not detected"}
                </strong>
              </div>
            </div>

            <div className="extracted-info-item">
              <CalendarDays size={18} />

              <div>
                <span>Invoice Date</span>
                <strong>
                  {formatDate(extractedData.invoiceDate)}
                </strong>
              </div>
            </div>

            <div className="extracted-info-item">
              <Building2 size={18} />

              <div>
                <span>Supplier Name</span>
                <strong>
                  {extractedData.supplierName || "Not detected"}
                </strong>
              </div>
            </div>

            <div className="extracted-info-item">
              <IndianRupee size={18} />

              <div>
                <span>Total Amount</span>
                <strong>
                  {formatCurrency(
                    extractedData.totalAmount,
                    extractedData.currency
                  )}
                </strong>
              </div>
            </div>
          </div>

          {/* SUPPLIER MATCHING */}
          <div className="supplier-match-card">
            <div>
              <h3>Supplier Matching</h3>

              <p>
                AI-extracted supplier compared with your registered suppliers.
              </p>
            </div>

            <span
              className={`invoice-status-badge ${getStatusClass(
                supplierMatch?.status
              )}`}
            >
              {supplierMatch?.status || "NOT_AVAILABLE"}
            </span>
          </div>

          {supplierMatch?.status !== "MATCHED" && (
            <div className="invoice-manual-supplier">
              <label htmlFor="manual-invoice-supplier">Select registered supplier</label>
              <p>The extracted supplier name did not match automatically. Choose the correct supplier to continue.</p>
              <select
                id="manual-invoice-supplier"
                value={selectedSupplierId}
                onChange={(event) => {
                  setSelectedSupplierId(event.target.value);
                  setSelectedPurchaseOrderId("");
                  setError("");
                }}
              >
                <option value="">Choose a supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}{supplier.taxId ? ` — ${supplier.taxId}` : ""}
                  </option>
                ))}
              </select>
              {suppliers.length === 0 && (
                <span className="invoice-po-empty">No registered suppliers found. Add a supplier before saving.</span>
              )}
            </div>
          )}

          {/* EXTRACTED ITEMS */}
          <div className="extracted-items-section">
            <h3>Extracted Line Items</h3>

            <div className="invoice-table-container">
              <table className="invoice-table">
                <thead>
                  <tr>
                    <th>DESCRIPTION</th>
                    <th>QUANTITY</th>
                    <th>UNIT PRICE</th>
                    <th>TAX RATE</th>
                  </tr>
                </thead>

                <tbody>
                  {extractedData.items?.map((item, index) => (
                    <tr key={index}>
                      <td>{item.description}</td>

                      <td>{item.quantity ?? "Not detected"}</td>

                      <td>
                        {formatCurrency(
                          item.unitPrice,
                          extractedData.currency
                        )}
                      </td>

                      <td>
                        {item.taxRate !== null &&
                        item.taxRate !== undefined
                          ? `${item.taxRate}%`
                          : "Not detected"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* PURCHASE ORDER LINKING FOR NEW INVOICE */}
          <div className="invoice-po-selection">
            <div>
              <h3>Link Purchase Order</h3>

              <p>
                Select the purchase order associated with this invoice.
                Only orders from the matched supplier are displayed.
              </p>
            </div>

            <select
              value={selectedPurchaseOrderId}
              onChange={(e) =>
                setSelectedPurchaseOrderId(e.target.value)
              }
              disabled={
                !resolvedSupplierId ||
                matchingPurchaseOrders.length === 0
              }
            >
              <option value="">No Purchase Order</option>

              {matchingPurchaseOrders.map((po) => (
                <option key={po.id} value={po.id}>
                  {po.poNumber || po.id}
                </option>
              ))}
            </select>

            {resolvedSupplierId && matchingPurchaseOrders.length === 0 && (
                <span className="invoice-po-empty">
                  No purchase orders found for this supplier.
                </span>
              )}

            {!resolvedSupplierId && (
              <span className="invoice-po-empty">
                Select a supplier first to view its purchase orders.
              </span>
            )}
          </div>

          {/* REVIEW NOTICE */}
          <div className="invoice-review-notice">
            <AlertCircle size={18} />

            <span>
              AI extraction is not a financial approval. Verify the extracted
              information before saving or approving this invoice.
            </span>
          </div>

          {/* SAVE INVOICE */}
          <div className="invoice-save-actions">
            <button
              className="invoice-save-button"
              onClick={handleSaveInvoice}
              disabled={
                savingInvoice ||
                !resolvedSupplierId
              }
            >
              {savingInvoice ? (
                <>
                  <LoaderCircle size={17} className="invoice-spin" />
                  Saving Invoice...
                </>
              ) : (
                <>
                  <CheckCircle2 size={17} />
                  Save as Draft
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* EXISTING INVOICE LIST */}
      <div className="invoice-table-card">
        <div className="invoice-table-header">
          <div>
            <h2>All Invoices</h2>

            <p>
              View and manage invoices registered in your organization.
            </p>
          </div>

          <button
            className="invoice-refresh-icon"
            onClick={fetchInvoices}
            disabled={loading}
            title="Refresh invoices"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {/* SEARCH */}
        <div className="invoice-search-wrapper">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by invoice number, supplier or status..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* INVOICE TABLE */}
        <div className="invoice-table-container">
          <table className="invoice-table">
            <thead>
              <tr>
                <th>INVOICE NUMBER</th>
                <th>SUPPLIER</th>
                <th>INVOICE DATE</th>
                <th>AMOUNT</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="invoice-state">
                    <LoaderCircle
                      size={25}
                      className="invoice-spin"
                    />

                    <span>Loading invoices...</span>
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan="6" className="invoice-state">
                    <FileText size={32} />

                    <strong>
                      {search
                        ? "No matching invoices found"
                        : "No invoices registered yet"}
                    </strong>

                    <span>
                      {search
                        ? "Try searching with another keyword."
                        : "Upload an invoice PDF to begin AI extraction."}
                    </span>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td>
                      <div className="invoice-number-cell">
                        <div className="invoice-file-icon">
                          <FileText size={18} />
                        </div>

                        <strong>{invoice.invoiceNumber}</strong>
                      </div>
                    </td>

                    <td>{invoice.supplier?.name || "—"}</td>

                    <td>{formatDate(invoice.invoiceDate)}</td>

                    <td>
                      <strong>
                        {formatCurrency(invoice.totalAmount)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`invoice-status-badge ${getStatusClass(
                          invoice.status
                        )}`}
                      >
                        {invoice.status || "UNKNOWN"}
                      </span>
                    </td>

                    <td>
                      <button
                        className="invoice-view-button"
                        title="View invoice"
                        onClick={() => handleViewInvoice(invoice.id)}
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="invoice-table-footer">
          Showing {filteredInvoices.length} of {invoices.length} invoices
        </div>
      </div>

      {/* INVOICE DETAIL MODAL */}
      {selectedInvoice && (
        <div
          className="invoice-modal-overlay"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !detailLoading &&
              !reviewingInvoice &&
              !linkingPurchaseOrder
            ) {
              setSelectedInvoice(null);
            }
          }}
        >
          <div className="invoice-detail-modal">
            {/* MODAL HEADER */}
            <div className="invoice-modal-header">
              <div>
                <h2>Invoice Details</h2>

                <p>
                  Invoice #
                  {selectedInvoice.invoiceNumber || "Loading..."}
                </p>
              </div>

              <button
                onClick={() => setSelectedInvoice(null)}
                disabled={
                  detailLoading ||
                  reviewingInvoice ||
                  linkingPurchaseOrder
                }
              >
                <X size={21} />
              </button>
            </div>

            {detailLoading ? (
              <div className="invoice-state">
                <LoaderCircle
                  size={25}
                  className="invoice-spin"
                />

                <span>Loading complete invoice details...</span>
              </div>
            ) : (
              <>
                {/* BASIC INVOICE DETAILS */}
                <div className="invoice-detail-content">
                  <div>
                    <span>Supplier</span>

                    <strong>
                      {selectedInvoice.supplier?.name || "—"}
                    </strong>
                  </div>

                  <div>
                    <span>Invoice Date</span>

                    <strong>
                      {formatDate(selectedInvoice.invoiceDate)}
                    </strong>
                  </div>

                  <div>
                    <span>Subtotal</span>

                    <strong>
                      {formatCurrency(selectedInvoice.subtotal)}
                    </strong>
                  </div>

                  <div>
                    <span>Tax Amount</span>

                    <strong>
                      {formatCurrency(selectedInvoice.taxAmount)}
                    </strong>
                  </div>

                  <div>
                    <span>Total Amount</span>

                    <strong>
                      {formatCurrency(selectedInvoice.totalAmount)}
                    </strong>
                  </div>

                  <div>
                    <span>Status</span>

                    <span
                      className={`invoice-status-badge ${getStatusClass(
                        selectedInvoice.status
                      )}`}
                    >
                      {selectedInvoice.status || "—"}
                    </span>
                  </div>
                </div>

                {/* INVOICE ITEMS */}
                <div className="invoice-detail-items">
                  <h3>Invoice Items</h3>

                  {selectedInvoice.items?.length > 0 ? (
                    selectedInvoice.items.map((item, index) => (
                      <div key={item.id || index}>
                        <span>{item.description}</span>

                        <strong>
                          {item.quantity} ×{" "}
                          {formatCurrency(item.unitPrice)}
                        </strong>
                      </div>
                    ))
                  ) : (
                    <p>No invoice items available.</p>
                  )}
                </div>

                {/* PURCHASE ORDER DETAILS */}
                <div className="invoice-detail-section">
                  <h3>Purchase Order Details</h3>

                  {selectedInvoice.purchaseOrder ? (
                    <>
                      <div className="invoice-detail-grid">
                        <div>
                          <span>PO Number</span>

                          <strong>
                            {selectedInvoice.purchaseOrder.poNumber || "—"}
                          </strong>
                        </div>

                        <div>
                          <span>PO Status</span>

                          <strong>
                            {selectedInvoice.purchaseOrder.status || "—"}
                          </strong>
                        </div>
                      </div>

                      <h4>Ordered Items</h4>

                      <div className="invoice-table-container">
                        <table className="invoice-table">
                          <thead>
                            <tr>
                              <th>Description</th>
                              <th>Quantity</th>
                              <th>Unit Price</th>
                            </tr>
                          </thead>

                          <tbody>
                            {selectedInvoice.purchaseOrder.items?.map(
                              (item) => (
                                <tr key={item.id}>
                                  <td>{item.description}</td>
                                  <td>{item.quantity}</td>

                                  <td>
                                    {formatCurrency(item.unitPrice)}
                                  </td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <>
                      <p>No purchase order linked to this invoice.</p>

                      {/* LINK EXISTING INVOICE TO PO */}
                      {selectedInvoice.status === "PENDING" && (
                        <div className="invoice-existing-po-link">
                          <div className="invoice-existing-po-heading">
                            <Link2 size={19} />

                            <div>
                              <h4>Link an Existing Purchase Order</h4>

                              <p>
                                Choose a purchase order created for{" "}
                                <strong>
                                  {selectedInvoice.supplier?.name || "this supplier"}
                                </strong>.
                              </p>
                            </div>
                          </div>

                          <select
                            value={detailPurchaseOrderId}
                            onChange={(e) =>
                              setDetailPurchaseOrderId(e.target.value)
                            }
                            disabled={
                              linkingPurchaseOrder ||
                              detailMatchingPurchaseOrders.length === 0
                            }
                          >
                            <option value="">
                              Select Purchase Order
                            </option>

                            {detailMatchingPurchaseOrders.map((po) => (
                              <option key={po.id} value={po.id}>
                                {po.poNumber || po.id}
                                {po.status ? ` — ${po.status}` : ""}
                              </option>
                            ))}
                          </select>

                          {detailMatchingPurchaseOrders.length === 0 ? (
                            <span className="invoice-po-empty">
                              No purchase orders are available for this supplier.
                            </span>
                          ) : (
                            <button
                              className="invoice-link-po-button"
                              onClick={handleLinkPurchaseOrder}
                              disabled={
                                linkingPurchaseOrder ||
                                !detailPurchaseOrderId
                              }
                            >
                              {linkingPurchaseOrder ? (
                                <>
                                  <LoaderCircle
                                    size={17}
                                    className="invoice-spin"
                                  />
                                  Linking Purchase Order...
                                </>
                              ) : (
                                <>
                                  <Link2 size={17} />
                                  Link Purchase Order
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* GOODS RECEIPT DETAILS */}
                <div className="invoice-detail-section">
                  <h3>Goods Receipts (GRNs)</h3>

                  {selectedInvoice.purchaseOrder?.grns?.length > 0 ? (
                    selectedInvoice.purchaseOrder.grns.map((grn) => (
                      <div className="grn-detail-card" key={grn.id}>
                        <h4>
                          GRN: {grn.grnNumber || grn.id}
                        </h4>

                        <div className="invoice-table-container">
                          <table className="invoice-table">
                            <thead>
                              <tr>
                                <th>Description</th>
                                <th>Received Quantity</th>
                              </tr>
                            </thead>

                            <tbody>
                              {grn.items?.map((item) => (
                                <tr key={item.id}>
                                  <td>
                                    {item.description ||
                                      item.purchaseOrderItem?.description ||
                                      "—"}
                                  </td>

                                  <td>
                                    {item.receivedQuantity ?? "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p>
                      No goods receipts linked to this purchase order.
                    </p>
                  )}
                </div>

                {/* RECONCILIATION DETAILS */}
                <div className="invoice-detail-section">
                  <h3>Reconciliation</h3>

                  {selectedInvoice.reconciliation ? (
                    <div className="invoice-detail-grid">
                      <div>
                        <span>Reconciliation Status</span>

                        <strong>
                          {selectedInvoice.reconciliation.status || "—"}
                        </strong>
                      </div>
                    </div>
                  ) : (
                    <p>
                      Reconciliation has not been performed yet.
                    </p>
                  )}
                </div>

                {/* APPROVAL WORKFLOW */}
                {selectedInvoice.status === "PENDING" && (
                  <div className="invoice-review-actions">
                    <div className="invoice-review-heading">
                      <div>
                        <h3>Invoice Review</h3>

                        <p>
                          Review the invoice and reconciliation before making
                          an approval decision.
                        </p>
                      </div>
                    </div>

                    {selectedInvoice.reconciliation?.status !== "MATCHED" && (
                      <div className="invoice-approval-hint">
                        <AlertCircle size={17} />

                        <span>
                          Approval is disabled because this invoice has not
                          passed reconciliation with MATCHED status.
                        </span>
                      </div>
                    )}

                    <div className="invoice-review-buttons">
                      <button
                        className="invoice-reject-button"
                        onClick={handleRejectInvoice}
                        disabled={reviewingInvoice || linkingPurchaseOrder}
                      >
                        {reviewingInvoice ? (
                          <LoaderCircle
                            size={17}
                            className="invoice-spin"
                          />
                        ) : (
                          <Ban size={17} />
                        )}

                        Reject Invoice
                      </button>

                      <button
                        className="invoice-approve-button"
                        onClick={handleApproveInvoice}
                        disabled={
                          reviewingInvoice ||
                          linkingPurchaseOrder ||
                          selectedInvoice.reconciliation?.status !== "MATCHED"
                        }
                      >
                        {reviewingInvoice ? (
                          <LoaderCircle
                            size={17}
                            className="invoice-spin"
                          />
                        ) : (
                          <ShieldCheck size={17} />
                        )}

                        Approve Invoice
                      </button>
                    </div>
                  </div>
                )}

                {/* FINAL STATUS MESSAGE */}
                {selectedInvoice.status === "APPROVED" && (
                  <div className="invoice-approved-notice">
                    <CheckCircle2 size={19} />

                    <span>
                      This invoice has been approved successfully.
                    </span>
                  </div>
                )}

                {selectedInvoice.status === "REJECTED" && (
                  <div className="invoice-rejected-notice">
                    <AlertCircle size={19} />

                    <span>
                      This invoice has been rejected.
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Invoices;