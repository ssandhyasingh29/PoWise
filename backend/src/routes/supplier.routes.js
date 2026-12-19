import express from "express";

import {
    createSupplier,
    getSuppliers,
    getSupplier,
    updateSupplier,
    deleteSupplier,
} from "../controllers/supplier.controller.js";

import { protect, requireRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.post("/", requireRoles("ADMIN", "MANAGER"), createSupplier);
router.get("/", getSuppliers);
router.get("/:id", getSupplier);
router.put("/:id", requireRoles("ADMIN", "MANAGER"), updateSupplier);
router.delete("/:id", requireRoles("ADMIN"), deleteSupplier);

export default router;