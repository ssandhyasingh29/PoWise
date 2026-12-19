import prisma from "../config/db.js";
import { z } from "zod";

const supplierSchema = z.object({
    name: z.string().min(2),
    email: z.string().email().optional(),
    taxId: z.string().optional(),
});

// CREATE SUPPLIER
export const createSupplier = async (req, res) => {
    try {
        const validation = supplierSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                errors: validation.error.issues,
            });
        }

        const supplier = await prisma.supplier.create({
            data: {
                ...validation.data,
                organizationId: req.user.organizationId,
            },
        });

        res.status(201).json({
            success: true,
            message: "Supplier created successfully",
            supplier,
        });

    } catch (error) {
        console.error(error);

        res.status(error.code === "P2002" ? 409 : 500).json({
            success: false,
            message: error.code === "P2002"
                ? "Supplier tax ID already exists"
                : "Failed to create supplier",
        });
    }
};

// GET ALL SUPPLIERS
export const getSuppliers = async (req, res) => {
    try {
        const suppliers = await prisma.supplier.findMany({
            where: {
                organizationId: req.user.organizationId,
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        res.status(200).json({
            success: true,
            count: suppliers.length,
            suppliers,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch suppliers",
        });
    }
};

// GET SINGLE SUPPLIER
export const getSupplier = async (req, res) => {
    try {
        const supplier = await prisma.supplier.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },
        });

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found",
            });
        }

        res.status(200).json({
            success: true,
            supplier,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch supplier",
        });
    }
};

// UPDATE SUPPLIER
export const updateSupplier = async (req, res) => {
    try {
        const validation = supplierSchema.partial().safeParse(req.body);

        if (!validation.success || Object.keys(validation.data ?? {}).length === 0) {
            return res.status(400).json({
                success: false,
                message: "Provide valid supplier details",
            });
        }

        const existing = await prisma.supplier.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found",
            });
        }

        const supplier = await prisma.supplier.update({
            where: { id: existing.id },
            data: validation.data,
        });

        res.status(200).json({
            success: true,
            message: "Supplier updated successfully",
            supplier,
        });

    } catch (error) {
        res.status(error.code === "P2002" ? 409 : 500).json({
            success: false,
            message: error.code === "P2002"
                ? "Supplier tax ID already exists"
                : "Failed to update supplier",
        });
    }
};

// DELETE SUPPLIER
export const deleteSupplier = async (req, res) => {
    try {
        const existing = await prisma.supplier.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found",
            });
        }

        await prisma.supplier.delete({
            where: { id: existing.id },
        });

        res.status(200).json({
            success: true,
            message: "Supplier deleted successfully",
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to delete supplier. Check whether it is linked to an order or invoice.",
        });
    }
};