import express from "express";

import {
    runReconciliation,
} from "../controllers/reconciliation.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.post("/:invoiceId/run", runReconciliation);

export default router;