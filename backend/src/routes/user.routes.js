import express from "express";
import { protect, requireRoles } from "../middleware/auth.middleware.js";
import { listOrganizationUsers, createOrganizationUser, updateOrganizationUserRole } from "../controllers/user.controller.js";

const router = express.Router();
router.use(protect, requireRoles("ADMIN"));
router.get("/", listOrganizationUsers);
router.post("/", createOrganizationUser);
router.patch("/:id/role", updateOrganizationUserRole);
export default router;
