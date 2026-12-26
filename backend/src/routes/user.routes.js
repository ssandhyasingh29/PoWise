import express from "express";
import { protect, requireRoles } from "../middleware/auth.middleware.js";
import {
  listOrganizationUsers,
  createOrganizationUser,
  updateOrganizationUserRole,
  createOrganizationJoinLink,
  revokeOrganizationJoinLinks,
  listPendingJoinRequests,
  reviewJoinRequests,
} from "../controllers/user.controller.js";

const router = express.Router();
router.use(protect, requireRoles("ADMIN"));
router.get("/", listOrganizationUsers);
router.get("/pending", listPendingJoinRequests);
router.post("/pending/review", reviewJoinRequests);
router.post("/", createOrganizationUser);
router.patch("/:id/role", updateOrganizationUserRole);
router.post("/join-link", createOrganizationJoinLink);
router.delete("/join-link", revokeOrganizationJoinLinks);

export default router;
