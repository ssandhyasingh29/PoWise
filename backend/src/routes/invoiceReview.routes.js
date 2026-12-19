import express from "express";

import { protect } from "../middleware/auth.middleware.js";

import {
    reviewInvoiceExtraction,
    confirmExtractedInvoice,
} from "../controllers/invoiceReview.controller.js";

const router = express.Router();

router.use(protect);

router.post(
    "/review-extraction",
    reviewInvoiceExtraction
);

router.post(
    "/confirm-extraction",
    confirmExtractedInvoice
);

export default router;