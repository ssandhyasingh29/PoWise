import prisma from "../config/db.js";
import bcrypt from "bcryptjs";
import { z } from "zod";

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
      select: { id: true, name: true, email: true, role: true, createdAt: true },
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
      data: { name, email: email.toLowerCase(), passwordHash, role, organizationId: req.user.organizationId },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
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
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    return res.json({ success: true, message: "User role updated. The change applies immediately.", user });
  } catch (error) {
    console.error("Update user role error:", error);
    return res.status(500).json({ success: false, message: "Could not update user role" });
  }
};
