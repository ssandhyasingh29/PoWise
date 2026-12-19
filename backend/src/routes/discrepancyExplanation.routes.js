import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import {
    generateDiscrepancyExplanation,
    getDiscrepancyExplanation,
} from "../controllers/discrepancyExplanation.controller.js";

const router = express.Router();
router.use(protect);
router.get("/:invoiceId/explanation", getDiscrepancyExplanation);
router.post("/:invoiceId/explain", generateDiscrepancyExplanation);
export default router;
