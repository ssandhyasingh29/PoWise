import prisma from "../config/db.js";
import { z } from "zod";

const decisionSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
  remarks: z.string().trim().min(5, "Please enter at least 5 characters of review remarks.").max(2000),
  acknowledgeDiscrepancies: z.boolean().optional().default(false),
});

const reviewerRoles = ["ADMIN", "MANAGER"];

export const recordHumanDecision = async (req, res) => {
  if (!reviewerRoles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: "Only an ADMIN or MANAGER can make the final invoice decision." });
  }

  const parsed = decisionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Invalid review decision.", errors: parsed.error.issues });
  }

  const { decision, remarks, acknowledgeDiscrepancies } = parsed.data;
  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id: req.params.id, organizationId: req.user.organizationId },
      include: { reconciliation: true },
    });

    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found." });
    if (invoice.status !== "PENDING") {
      return res.status(409).json({ success: false, message: `This invoice is already ${invoice.status.toLowerCase()}. Refresh to see the recorded decision.` });
    }
    if (!invoice.reconciliation) {
      return res.status(400).json({ success: false, message: "Run reconciliation before making a final decision." });
    }

    const issues = Array.isArray(invoice.reconciliation.issues) ? invoice.reconciliation.issues : [];
    const hasDiscrepancies = invoice.reconciliation.status !== "MATCHED" || issues.length > 0;
    if (decision === "APPROVE" && hasDiscrepancies && !acknowledgeDiscrepancies) {
      return res.status(400).json({ success: false, message: "This invoice has reconciliation discrepancies. Review them and tick the acknowledgement before overriding them with an approval." });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.invoice.updateMany({
        where: { id: invoice.id, organizationId: req.user.organizationId, status: "PENDING" },
        data: { status: decision === "APPROVE" ? "APPROVED" : "REJECTED" },
      });
      if (updated.count !== 1) {
        const conflict = new Error("Invoice status changed while you were reviewing. Refresh and try again.");
        conflict.code = "REVIEW_CONFLICT";
        throw conflict;
      }
      return tx.reviewDecision.create({
        data: {
          decision, remarks, invoiceId: invoice.id, reviewerId: req.user.userId,
        },
        include: { reviewer: { select: { id: true, name: true, email: true, role: true } } },
      });
    });

    return res.status(200).json({
      success: true,
      message: `Invoice ${decision === "APPROVE" ? "approved" : "rejected"}. The decision has been recorded in the audit history.`,
      decision: result,
      invoiceStatus: decision === "APPROVE" ? "APPROVED" : "REJECTED",
    });
  } catch (error) {
    if (error.code === "REVIEW_CONFLICT") return res.status(409).json({ success: false, message: error.message });
    console.error("Human invoice decision error:", error);
    return res.status(500).json({ success: false, message: "Could not save the human review decision." });
  }
};

export const getHumanDecisionHistory = async (req, res) => {
  try {
    const invoice = await prisma.invoice.findFirst({
      where: { id: req.params.id, organizationId: req.user.organizationId },
      select: { id: true },
    });
    if (!invoice) return res.status(404).json({ success: false, message: "Invoice not found." });

    const decisions = await prisma.reviewDecision.findMany({
      where: { invoiceId: invoice.id },
      include: { reviewer: { select: { id: true, name: true, email: true, role: true } } },
      orderBy: { createdAt: "desc" },
    });
    return res.status(200).json({ success: true, decisions });
  } catch (error) {
    console.error("Human decision history error:", error);
    return res.status(500).json({ success: false, message: "Could not load the review audit history." });
  }
};

// Backward-compatible handlers for the legacy Invoices page buttons.
// They deliberately funnel through the same audited decision transaction.
export const approveInvoiceWithAudit = async (req, res) => {
  req.body = {
    ...(req.body || {}),
    decision: "APPROVE",
    remarks: req.body?.remarks || "Approved from the Invoices page.",
    acknowledgeDiscrepancies: false,
  };
  return recordHumanDecision(req, res);
};

export const rejectInvoiceWithAudit = async (req, res) => {
  req.body = {
    ...(req.body || {}),
    decision: "REJECT",
    remarks: req.body?.remarks || "Rejected from the Invoices page.",
    acknowledgeDiscrepancies: false,
  };
  return recordHumanDecision(req, res);
};
