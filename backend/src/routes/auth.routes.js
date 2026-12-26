import express from "express";
import {
  register,
  login,
  checkOrganization,
  previewOrganizationJoin,
  requestOrganizationJoin,
} from "../controllers/auth.controller.js";

const router = express.Router();

router.post("/check-organization", checkOrganization);
router.post("/register", register);
router.post("/login", login);
router.get("/join/:token", previewOrganizationJoin);
router.post("/join", requestOrganizationJoin);

export default router;
