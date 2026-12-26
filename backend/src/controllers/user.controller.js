import prisma from "../config/db.js";
import bcrypt from "bcryptjs";
import { z } from "zod";
import crypto from "crypto";

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(100),
  role: z.enum(["MANAGER", "EMPLOYEE"]),
});

const updateRoleSchema = z.object({
  role: z.enum(["MANAGER", "EMPLOYEE"]),
});

export const listOrganizationUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { organizationId: req.user.organizationId },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });
    return res.json({ success: true, users });
  } catch (error) {
    console.error("List users error:", error);
    return res.status(500).json({ success: false, message: "Could not load organization users" });
  }
};

export const createOrganizationUser = async (req, res) => {
  const parsed = createUserSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Please check the user details", errors: parsed.error.issues });
  }
  try {
    const { name, email, password, role } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase(), passwordHash, role, organizationId: req.user.organizationId, status: "ACTIVE" },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    });
    return res.status(201).json({ success: true, message: `${role} account created successfully`, user });
  } catch (error) {
    if (error.code === "P2002") return res.status(409).json({ success: false, message: "This email address is already registered" });
    console.error("Create user error:", error);
    return res.status(500).json({ success: false, message: "Could not create user" });
  }
};

export const updateOrganizationUserRole = async (req, res) => {
  const parsed = updateRoleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Role must be MANAGER or EMPLOYEE" });
  if (req.params.id === req.user.userId) {
    return res.status(400).json({ success: false, message: "You cannot change your own role" });
  }
  try {
    const target = await prisma.user.findFirst({
      where: { id: req.params.id, organizationId: req.user.organizationId },
      select: { id: true, role: true },
    });
    if (!target) return res.status(404).json({ success: false, message: "User not found in your organization" });
    if (target.role === "ADMIN") {
      return res.status(400).json({ success: false, message: "An Admin account cannot be changed from this screen" });
    }
    const user = await prisma.user.update({
      where: { id: target.id },
      data: { role: parsed.data.role },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    });
    return res.json({ success: true, message: "User role updated. The change applies immediately.", user });
  } catch (error) {
    console.error("Update user role error:", error);
    return res.status(500).json({ success: false, message: "Could not update user role" });
  }
};

// Creates one active, organization-wide join link. Only its SHA-256 hash is stored.
export const createOrganizationJoinLink = async (req, res) => {
  try {
    const frontendBase = (process.env.FRONTEND_URL || req.get("origin") || "").replace(/\/$/, "");
    if (!frontendBase) {
      return res.status(500).json({ success: false, message: "Set FRONTEND_URL on the backend before generating join links." });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.$transaction([
      prisma.organizationJoinLink.updateMany({
        where: { organizationId: req.user.organizationId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      prisma.organizationJoinLink.create({
        data: { tokenHash, organizationId: req.user.organizationId, expiresAt },
      }),
    ]);

    return res.status(201).json({
      success: true,
      message: "Company join link created. Previous active links have been revoked.",
      joinUrl: `${frontendBase}/join?token=${rawToken}`,
      expiresAt,
    });
  } catch (error) {
    console.error("Create join link error:", error);
    return res.status(500).json({ success: false, message: "Could not create company join link" });
  }
};

export const revokeOrganizationJoinLinks = async (req, res) => {
  try {
    await prisma.organizationJoinLink.updateMany({
      where: { organizationId: req.user.organizationId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return res.json({ success: true, message: "Company join link disabled." });
  } catch (error) {
    console.error("Revoke join link error:", error);
    return res.status(500).json({ success: false, message: "Could not disable company join link" });
  }
};


const reviewJoinRequestsSchema = z.object({
  userIds: z.array(z.string().min(1)).min(1).max(100),
  decision: z.enum(["APPROVE", "REJECT"]),
  role: z.enum(["MANAGER", "EMPLOYEE"]).optional(),
}).refine((value) => new Set(value.userIds).size === value.userIds.length, {
  message: "Duplicate user IDs are not allowed",
  path: ["userIds"],
});

export const listPendingJoinRequests = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { organizationId: req.user.organizationId, status: "PENDING" },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
    return res.json({ success: true, users });
  } catch (error) {
    console.error("List pending join requests error:", error);
    return res.status(500).json({ success: false, message: "Could not load pending join requests." });
  }
};

export const reviewJoinRequests = async (req, res) => {
  const parsed = reviewJoinRequestsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ success: false, message: "Select valid pending requests to review.", errors: parsed.error.issues });
  }

  const { userIds, decision } = parsed.data;
  const nextStatus = decision === "APPROVE" ? "ACTIVE" : "REJECTED";
  const nextRole = decision === "APPROVE" ? (parsed.data.role || "EMPLOYEE") : undefined;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const pendingUsers = await tx.user.findMany({
        where: {
          id: { in: userIds },
          organizationId: req.user.organizationId,
          status: "PENDING",
          role: { not: "ADMIN" },
        },
        select: { id: true },
      });

      if (pendingUsers.length !== userIds.length) {
        throw new Error("PENDING_REQUESTS_CHANGED");
      }

      const updated = await tx.user.updateMany({
        where: {
          id: { in: userIds },
          organizationId: req.user.organizationId,
          status: "PENDING",
          role: { not: "ADMIN" },
        },
        data: {
          status: nextStatus,
          ...(nextRole ? { role: nextRole } : {}),
        },
      });

      if (updated.count !== userIds.length) {
        throw new Error("PENDING_REQUESTS_CHANGED");
      }
      return updated.count;
    });

    return res.json({
      success: true,
      count: result,
      message: decision === "APPROVE"
        ? `${result} join request${result === 1 ? "" : "s"} approved successfully.`
        : `${result} join request${result === 1 ? "" : "s"} rejected.`,
    });
  } catch (error) {
    if (error.message === "PENDING_REQUESTS_CHANGED") {
      return res.status(409).json({ success: false, message: "One or more selected requests are no longer pending. Refresh the list and try again." });
    }
    console.error("Review join requests error:", error);
    return res.status(500).json({ success: false, message: "Could not review join requests." });
  }
};
