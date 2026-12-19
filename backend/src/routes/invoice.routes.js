import express from "express";
import {
    createInvoice, getInvoices, getInvoice, updateInvoice,
} from "../controllers/invoice.controller.js";
import {
  recordHumanDecision,
  getHumanDecisionHistory,
  approveInvoiceWithAudit,
  rejectInvoiceWithAudit,
} from "../controllers/humanReview.controller.js";
import { protect, requireRoles } from "../middleware/auth.middleware.js";

const router = express.Router();
router.use(protect);
router.post("/", createInvoice);
router.get("/", getInvoices);
router.get("/:id", getInvoice);
router.patch("/:id/review", requireRoles("ADMIN", "MANAGER"), updateInvoice);
router.post("/:id/decision", recordHumanDecision);
router.get("/:id/decisions", getHumanDecisionHistory);
// Legacy endpoints now use the same audited transaction as the AI Review page.
router.post("/:id/approve", approveInvoiceWithAudit);
router.post("/:id/reject", rejectInvoiceWithAudit);
export default router;
