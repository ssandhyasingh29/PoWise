import prisma from "../config/db.js";

const allowedInvoiceStatuses = new Set(["DRAFT", "PENDING", "APPROVED", "REJECTED"]);
const allowedReconciliationStatuses = new Set(["MATCHED", "MISMATCH", "REVIEW_REQUIRED"]);

export const getProcurementReport = async (req, res) => {
  try {
    const organizationId = req.user.organizationId;
    const { from, to, supplierId, invoiceStatus, reconciliationStatus } = req.query;
    const where = { organizationId };

    if (from || to) {
      where.invoiceDate = {};
      if (from) {
        const fromDate = new Date(from);
        if (Number.isNaN(fromDate.getTime())) return res.status(400).json({ success: false, message: "Invalid from date" });
        where.invoiceDate.gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        if (Number.isNaN(toDate.getTime())) return res.status(400).json({ success: false, message: "Invalid to date" });
        toDate.setHours(23, 59, 59, 999);
        where.invoiceDate.lte = toDate;
      }
    }
    if (supplierId) where.supplierId = supplierId;
    if (invoiceStatus && invoiceStatus !== "ALL") {
      if (!allowedInvoiceStatuses.has(invoiceStatus)) return res.status(400).json({ success: false, message: "Invalid invoice status" });
      where.status = invoiceStatus;
    }
    if (reconciliationStatus && reconciliationStatus !== "ALL") {
      if (!allowedReconciliationStatuses.has(reconciliationStatus)) return res.status(400).json({ success: false, message: "Invalid reconciliation status" });
      where.reconciliation = { is: { status: reconciliationStatus } };
    }

    const [invoices, suppliers, purchaseOrderCount] = await Promise.all([
      prisma.invoice.findMany({
        where,
        include: {
          supplier: { select: { id: true, name: true } },
          reconciliation: { select: { status: true, issues: true, quantityMismatch: true, priceMismatch: true, taxMismatch: true } },
          reviewDecisions: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { reviewer: { select: { id: true, name: true, role: true } } },
          },
        },
        orderBy: { invoiceDate: "desc" },
      }),
      prisma.supplier.findMany({ where: { organizationId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
      prisma.purchaseOrder.count({ where: { organizationId } }),
    ]);

    const amount = (value) => Number(value || 0);
    const totalInvoiceValue = invoices.reduce((sum, invoice) => sum + amount(invoice.totalAmount), 0);
    const matchedInvoices = invoices.filter((invoice) => invoice.reconciliation?.status === "MATCHED").length;
    const mismatchedInvoices = invoices.filter((invoice) => invoice.reconciliation?.status === "MISMATCH").length;
    const reviewRequiredInvoices = invoices.filter((invoice) => invoice.reconciliation?.status === "REVIEW_REQUIRED").length;
    const pendingReviewInvoices = invoices.filter((invoice) => invoice.status !== "APPROVED" && invoice.status !== "REJECTED" && invoice.reconciliation && (invoice.reconciliation.status !== "MATCHED" || invoice.reconciliation.issues?.length)).length;
    const approvedInvoices = invoices.filter((invoice) => invoice.status === "APPROVED").length;
    const rejectedInvoices = invoices.filter((invoice) => invoice.status === "REJECTED").length;
    const mismatchValue = invoices.filter((invoice) => invoice.reconciliation?.status === "MISMATCH" || invoice.reconciliation?.status === "REVIEW_REQUIRED").reduce((sum, invoice) => sum + amount(invoice.totalAmount), 0);

    const supplierMap = new Map();
    for (const invoice of invoices) {
      const key = invoice.supplierId;
      const current = supplierMap.get(key) || { supplierId: key, supplierName: invoice.supplier?.name || "Unknown supplier", invoiceCount: 0, totalValue: 0, mismatchedCount: 0, discrepancyValue: 0 };
      current.invoiceCount += 1;
      current.totalValue += amount(invoice.totalAmount);
      if (["MISMATCH", "REVIEW_REQUIRED"].includes(invoice.reconciliation?.status)) {
        current.mismatchedCount += 1;
        current.discrepancyValue += amount(invoice.totalAmount);
      }
      supplierMap.set(key, current);
    }

    const monthMap = new Map();
    for (const invoice of invoices) {
      const date = new Date(invoice.invoiceDate);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const current = monthMap.get(key) || { month: key, invoiceCount: 0, invoiceValue: 0 };
      current.invoiceCount += 1;
      current.invoiceValue += amount(invoice.totalAmount);
      monthMap.set(key, current);
    }

    const rows = invoices.map((invoice) => {
      const decision = invoice.reviewDecisions[0] || null;
      return {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        invoiceDate: invoice.invoiceDate,
        supplierName: invoice.supplier?.name || "Unknown supplier",
        supplierId: invoice.supplierId,
        totalAmount: amount(invoice.totalAmount),
        invoiceStatus: invoice.status,
        reconciliationStatus: invoice.reconciliation?.status || "NOT_RECONCILED",
        issueCount: Array.isArray(invoice.reconciliation?.issues) ? invoice.reconciliation.issues.length : 0,
        latestDecision: decision ? { decision: decision.decision, remarks: decision.remarks, createdAt: decision.createdAt, reviewerName: decision.reviewer?.name || "Unknown", reviewerRole: decision.reviewer?.role || "" } : null,
      };
    });

    return res.json({
      success: true,
      filters: { from: from || null, to: to || null, supplierId: supplierId || "ALL", invoiceStatus: invoiceStatus || "ALL", reconciliationStatus: reconciliationStatus || "ALL" },
      statistics: { totalInvoices: invoices.length, matchedInvoices, mismatchedInvoices, reviewRequiredInvoices, approvedInvoices, rejectedInvoices, pendingReviewInvoices, totalInvoiceValue, discrepancyValue: mismatchValue, purchaseOrderCount },
      supplierBreakdown: [...supplierMap.values()].sort((a, b) => b.discrepancyValue - a.discrepancyValue),
      monthlyTrend: [...monthMap.values()].sort((a, b) => a.month.localeCompare(b.month)),
      suppliers,
      invoices: rows,
    });
  } catch (error) {
    console.error("Procurement report error:", error);
    return res.status(500).json({ success: false, message: "Failed to generate procurement report" });
  }
};
