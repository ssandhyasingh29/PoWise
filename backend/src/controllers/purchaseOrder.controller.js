import prisma from "../config/db.js";
import { z } from "zod";

const purchaseOrderSchema = z.object({
    poNumber: z.string().min(1),
    supplierId: z.string().uuid(),

    items: z.array(
        z.object({
            description: z.string().min(1),
            quantity: z.number().positive(),
            unitPrice: z.number().nonnegative(),
            taxRate: z.number().min(0).max(100),
        })
    ).min(1),
});

// CREATE PURCHASE ORDER
export const createPurchaseOrder = async (req, res) => {
    try {
        const validation = purchaseOrderSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                errors: validation.error.issues,
            });
        }

        const { poNumber, supplierId, items } = validation.data;

        // Check whether supplier belongs to this organization
        const supplier = await prisma.supplier.findFirst({
            where: {
                id: supplierId,
                organizationId: req.user.organizationId,
            },
        });

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found",
            });
        }

        const purchaseOrder = await prisma.purchaseOrder.create({
            data: {
                poNumber,
                supplierId,
                organizationId: req.user.organizationId,

                items: {
                    create: items,
                },
            },

            include: {
                supplier: true,
                items: true,
            },
        });

        return res.status(201).json({
            success: true,
            message: "Purchase order created successfully",
            purchaseOrder,
        });

    } catch (error) {
        console.error("PO creation error:", error);

        return res.status(error.code === "P2002" ? 409 : 500).json({
            success: false,
            message: error.code === "P2002"
                ? "Purchase order number already exists"
                : "Failed to create purchase order",
        });
    }
};


// GET ALL PURCHASE ORDERS
export const getPurchaseOrders = async (req, res) => {
    try {
        const purchaseOrders = await prisma.purchaseOrder.findMany({
            where: {
                organizationId: req.user.organizationId,
            },

            include: {
                supplier: true,
                items: true,
            },

            orderBy: {
                createdAt: "desc",
            },
        });

        res.status(200).json({
            success: true,
            count: purchaseOrders.length,
            purchaseOrders,
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch purchase orders",
        });
    }
};


// GET SINGLE PURCHASE ORDER
export const getPurchaseOrder = async (req, res) => {
    try {
        const purchaseOrder = await prisma.purchaseOrder.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },

            include: {
                supplier: true,
                items: true,
            },
        });

        if (!purchaseOrder) {
            return res.status(404).json({
                success: false,
                message: "Purchase order not found",
            });
        }

        res.status(200).json({
            success: true,
            purchaseOrder,
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch purchase order",
        });
    }
};
// UPDATE PURCHASE ORDER
export const updatePurchaseOrder = async (req, res) => {
    try {
        const validation = purchaseOrderSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                errors: validation.error.issues,
            });
        }

        const { poNumber, supplierId, items } = validation.data;

        const existingOrder = await prisma.purchaseOrder.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },
            include: {
                grns: true,
                invoices: true,
            },
        });

        if (!existingOrder) {
            return res.status(404).json({
                success: false,
                message: "Purchase order not found",
            });
        }

        if (
            existingOrder.grns.length > 0 ||
            existingOrder.invoices.length > 0
        ) {
            return res.status(409).json({
                success: false,
                message: "Cannot edit a purchase order linked to GRNs or invoices",
            });
        }

        const supplier = await prisma.supplier.findFirst({
            where: {
                id: supplierId,
                organizationId: req.user.organizationId,
            },
        });

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found",
            });
        }

        const purchaseOrder = await prisma.$transaction(async (tx) => {
            await tx.purchaseOrderItem.deleteMany({
                where: {
                    purchaseOrderId: existingOrder.id,
                },
            });

            return tx.purchaseOrder.update({
                where: {
                    id: existingOrder.id,
                },
                data: {
                    poNumber,
                    supplierId,
                    items: {
                        create: items,
                    },
                },
                include: {
                    supplier: true,
                    items: true,
                },
            });
        });

        return res.status(200).json({
            success: true,
            message: "Purchase order updated successfully",
            purchaseOrder,
        });

    } catch (error) {
        console.error("PO update error:", error);

        return res.status(error.code === "P2002" ? 409 : 500).json({
            success: false,
            message: error.code === "P2002"
                ? "Purchase order number already exists"
                : "Failed to update purchase order",
        });
    }
};


// DELETE PURCHASE ORDER
export const deletePurchaseOrder = async (req, res) => {
    try {
        const existingOrder = await prisma.purchaseOrder.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },
            include: {
                grns: true,
                invoices: true,
            },
        });

        if (!existingOrder) {
            return res.status(404).json({
                success: false,
                message: "Purchase order not found",
            });
        }

        if (
            existingOrder.grns.length > 0 ||
            existingOrder.invoices.length > 0
        ) {
            return res.status(409).json({
                success: false,
                message: "Cannot delete a purchase order linked to GRNs or invoices",
            });
        }

        await prisma.$transaction(async (tx) => {
            await tx.purchaseOrderItem.deleteMany({
                where: {
                    purchaseOrderId: existingOrder.id,
                },
            });

            await tx.purchaseOrder.delete({
                where: {
                    id: existingOrder.id,
                },
            });
        });

        return res.status(200).json({
            success: true,
            message: "Purchase order deleted successfully",
        });

    } catch (error) {
        console.error("PO deletion error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete purchase order",
        });
    }
};