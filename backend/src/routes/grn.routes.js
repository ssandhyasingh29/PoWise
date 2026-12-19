import express from "express";

import {
    createGRN,
    getGRNs,
    getGRN,
} from "../controllers/grn.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.use(protect);

router.post("/", createGRN);
router.get("/", getGRNs);
router.get("/:id", getGRN);

export default router;