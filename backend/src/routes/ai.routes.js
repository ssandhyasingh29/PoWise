import express from "express";

import {
    testAI,
    testInvoiceExtraction,
    extractInvoiceFromPDF,
    queueInvoiceExtraction
} from "../controllers/ai.controller.js";

import { protect } from "../middleware/auth.middleware.js";

import upload from "../middleware/upload.middleware.js";
import {
    getInvoiceJobStatus
} from "../controllers/invoiceJob.controller.js";

const router = express.Router();

router.use(protect);

router.post("/test", testAI);

router.post("/extract-text", testInvoiceExtraction);

router.post(
    "/extract-pdf",
    upload.single("invoice"),
    extractInvoiceFromPDF
);
router.post(
    "/queue-pdf",
    upload.single("invoice"),
    queueInvoiceExtraction
);

router.get(
    "/jobs/:jobId",
    getInvoiceJobStatus
);

export default router;