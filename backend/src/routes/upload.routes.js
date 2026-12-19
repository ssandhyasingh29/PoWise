import express from "express";

import upload from "../middleware/upload.middleware.js";
import { uploadInvoicePDF } from "../controllers/upload.controller.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.post(
    "/invoice",
    upload.single("invoice"),
    uploadInvoicePDF
);

export default router;