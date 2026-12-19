import express from "express";

import {
    createPurchaseOrder,
    getPurchaseOrders,
    getPurchaseOrder,
    updatePurchaseOrder,
    deletePurchaseOrder,
} from "../controllers/purchaseOrder.controller.js";

import { protect, requireRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.post("/", requireRoles("ADMIN", "MANAGER"), createPurchaseOrder);
router.get("/", getPurchaseOrders);
router.get("/:id", getPurchaseOrder);
router.put("/:id", requireRoles("ADMIN", "MANAGER"), updatePurchaseOrder);
router.delete("/:id", requireRoles("ADMIN"), deletePurchaseOrder);

export default router;