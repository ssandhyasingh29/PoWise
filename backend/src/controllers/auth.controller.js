import prisma from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import crypto from "crypto";

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const registerSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email(),
    password: z.string().min(8).max(100),
    organizationName: z.string().trim().min(2).max(180),
    gstin: z.string().trim().toUpperCase().regex(GSTIN_PATTERN, "Enter a GSTIN in the expected 15-character format"),
});

const checkOrganizationSchema = z.object({
    gstin: z.string().trim().toUpperCase().regex(GSTIN_PATTERN, "Enter a GSTIN in the expected 15-character format"),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});

// This endpoint checks GSTIN syntax and whether the GSTIN is already registered in PoWise.
// It does NOT query the official GST portal or verify legal ownership.
export const checkOrganization = async (req, res) => {
    const validation = checkOrganizationSchema.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({ success: false, message: "Please enter a validly formatted 15-character GSTIN." });
    }

    try {
        const organization = await prisma.organization.findUnique({
            where: { gstin: validation.data.gstin },
            select: { id: true, name: true, gstin: true },
        });

        if (organization) {
            return res.status(200).json({
                success: true,
                exists: true,
                organization: { name: organization.name, gstin: organization.gstin },
                message: "This company is already registered on PoWise. Ask your administrator for the company joining link.",
            });
        }

        return res.status(200).json({
            success: true,
            exists: false,
            gstin: validation.data.gstin,
            message: "This GSTIN is not registered on PoWise. You can continue creating a new organization.",
            verificationLevel: "FORMAT_ONLY",
        });
    } catch (error) {
        console.error("Organization check error:", error);
        return res.status(500).json({ success: false, message: "Could not check organization right now." });
    }
};

// REGISTER: the first user creating a new organization becomes its ADMIN.
export const register = async (req, res) => {
    try {
        const validation = registerSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Please check the registration details.",
                errors: validation.error.issues,
            });
        }

        const { name, password, organizationName } = validation.data;
        const gstin = validation.data.gstin.toUpperCase();
        const normalizedEmail = validation.data.email.trim().toLowerCase();

        const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
        if (existingUser) {
            return res.status(409).json({ success: false, message: "Email already registered" });
        }

        const existingOrganization = await prisma.organization.findUnique({ where: { gstin } });
        if (existingOrganization) {
            return res.status(409).json({
                success: false,
                code: "ORGANIZATION_EXISTS",
                message: "This company is already registered on PoWise. Please ask your company administrator for the joining link.",
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const organization = await prisma.organization.create({
            data: {
                name: organizationName.trim(),
                gstin,
                users: {
                    create: {
                        name: name.trim(),
                        email: normalizedEmail,
                        passwordHash,
                        role: "ADMIN",
                        status: "ACTIVE",
                    },
                },
            },
            include: { users: true },
        });

        const user = organization.users[0];
        const token = jwt.sign(
            { userId: user.id, organizationId: organization.id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.status(201).json({
            success: true,
            message: "Organization and Admin account created successfully.",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                organizationId: organization.id,
            },
        });
    } catch (error) {
        // A unique constraint also protects against two simultaneous signup attempts.
        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                code: "ORGANIZATION_EXISTS",
                message: "This GSTIN or email is already registered on PoWise.",
            });
        }
        console.error("Registration error:", error);
        return res.status(500).json({ success: false, message: "Registration failed" });
    }
};

// LOGIN
export const login = async (req, res) => {
    try {
        const validation = loginSchema.safeParse(req.body);
        if (!validation.success) {
            return res.status(400).json({ success: false, errors: validation.error.issues });
        }

        const { password } = validation.data;
        const normalizedEmail = validation.data.email.trim().toLowerCase();
        const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

        if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
            return res.status(401).json({ success: false, message: "Invalid email or password" });
        }

        if (user.status === "PENDING") {
            return res.status(403).json({ success: false, code: "ACCOUNT_PENDING", message: "Your account is waiting for administrator approval." });
        }
        if (user.status === "REJECTED") {
            return res.status(403).json({ success: false, code: "ACCOUNT_REJECTED", message: "Your request to join this organization was declined." });
        }

        const token = jwt.sign(
            { userId: user.id, organizationId: user.organizationId, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                organizationId: user.organizationId,
            },
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ success: false, message: "Login failed" });
    }
};


const joinRequestSchema = z.object({
    token: z.string().regex(/^[a-f0-9]{64}$/i, "Invalid company joining link"),
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(255),
    password: z.string().min(8).max(100),
});

const hashJoinToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const findActiveJoinLink = async (token) => {
    if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token)) return null;
    return prisma.organizationJoinLink.findFirst({
        where: {
            tokenHash: hashJoinToken(token),
            revokedAt: null,
            expiresAt: { gt: new Date() },
        },
        include: { organization: { select: { id: true, name: true } } },
    });
};

// Public: show the company name for a valid, active join link.
export const previewOrganizationJoin = async (req, res) => {
    try {
        const link = await findActiveJoinLink(req.params.token);
        if (!link) {
            return res.status(404).json({ success: false, code: "JOIN_LINK_INVALID", message: "This company joining link is invalid, expired, or disabled. Ask your administrator for a new link." });
        }
        return res.json({
            success: true,
            organization: { name: link.organization.name },
            expiresAt: link.expiresAt,
        });
    } catch (error) {
        console.error("Join link preview error:", error);
        return res.status(500).json({ success: false, message: "Could not verify this joining link right now." });
    }
};

// Public: create a PENDING employee account; the shared link remains usable until expiry/revocation.
export const requestOrganizationJoin = async (req, res) => {
    const validation = joinRequestSchema.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({ success: false, message: "Please check your name, email, password, and joining link.", errors: validation.error.issues });
    }

    try {
        const { token, name, password } = validation.data;
        const email = validation.data.email.trim().toLowerCase();
        const link = await findActiveJoinLink(token);
        if (!link) {
            return res.status(404).json({ success: false, code: "JOIN_LINK_INVALID", message: "This company joining link is invalid, expired, or disabled. Ask your administrator for a new link." });
        }

        const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
        if (existingUser) {
            return res.status(409).json({ success: false, code: "EMAIL_REGISTERED", message: "This email address is already registered on PoWise. Try signing in or contact your administrator." });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        await prisma.user.create({
            data: {
                name: name.trim(),
                email,
                passwordHash,
                role: "EMPLOYEE",
                status: "PENDING",
                organizationId: link.organizationId,
            },
        });

        return res.status(201).json({
            success: true,
            message: `Your request to join ${link.organization.name} has been submitted. You can sign in after an administrator approves your account.`,
        });
    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({ success: false, code: "EMAIL_REGISTERED", message: "This email address is already registered on PoWise." });
        }
        console.error("Organization join request error:", error);
        return res.status(500).json({ success: false, message: "Could not submit your join request." });
    }
};
