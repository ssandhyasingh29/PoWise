import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { getProcurementReport } from "../controllers/reports.controller.js";

const router = express.Router();
router.use(protect);
router.get("/procurement", getProcurementReport);
export default router;
