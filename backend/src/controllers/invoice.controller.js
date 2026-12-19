import prisma from "../config/db.js";
import { z } from "zod";



const invoiceSchema = z.object({
    invoiceNumber: z.string().min(1),
    invoiceDate: z.coerce.date(),
    supplierId: z.string().uuid(),
    purchaseOrderId: z.string().uuid().optional(),

    items: z.array(
        z.object({
            description: z.string().min(1),
            quantity: z.number().positive(),
            unitPrice: z.number().nonnegative(),
            taxRate: z.number().min(0).max(100),
        })
    ).min(1),
});

const updateInvoiceSchema = z.object({
    invoiceNumber: z.string().min(1).optional(),
    invoiceDate: z.coerce.date().optional(),
    supplierId: z.string().uuid().optional(),
    purchaseOrderId: z.string().uuid().nullable().optional(),

    items: z.array(
        z.object({
            description: z.string().min(1),
            quantity: z.number().positive(),
            unitPrice: z.number().nonnegative(),
            taxRate: z.number().min(0).max(100),
        })
    ).min(1).optional(),
});




const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const normalizeDescription = (value = "") =>
    String(value).trim().toLowerCase().replace(/\s+/g, " ");

const calculateInvoiceTotals = (items, poItems = []) => {
    const calculatedItems = items.map((item) => {
        const matchingPOItems = poItems.filter(
            (poItem) => normalizeDescription(poItem.description) === normalizeDescription(item.description)
        );
        const linkedPOItemId = poItems.some(
            (poItem) => poItem.id === item.purchaseOrderItemId
        )
            ? item.purchaseOrderItemId
            : matchingPOItems.length === 1
                ? matchingPOItems[0].id
                : null;
        const lineTotal = round2(
            Number(item.quantity) * Number(item.unitPrice)
        );

        return {
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            taxRate: item.taxRate,
            lineTotal,
            purchaseOrderItemId: linkedPOItemId,
        };
    });

    const subtotal = round2(
        calculatedItems.reduce(
            (sum, item) => sum + item.lineTotal,
            0
        )
    );

    const taxAmount = round2(
        calculatedItems.reduce(
            (sum, item) =>
                sum + (item.lineTotal * Number(item.taxRate)) / 100,
            0
        )
    );

    const totalAmount = round2(subtotal + taxAmount);

    return {
        calculatedItems,
        subtotal,
        taxAmount,
        totalAmount,
    };
};




export const createInvoice = async (req, res) => {
    try {
        const validation = invoiceSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                errors: validation.error.issues,
            });
        }

        const {
            invoiceNumber,
            invoiceDate,
            supplierId,
            purchaseOrderId,
            items,
        } = validation.data;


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


        let purchaseOrder = null;
        if (purchaseOrderId) {
            purchaseOrder = await prisma.purchaseOrder.findFirst({
                where: {
                    id: purchaseOrderId,
                    supplierId,
                    organizationId: req.user.organizationId,
                },
                include: { items: true },
            });

            if (!purchaseOrder) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Purchase order does not belong to this supplier or organization",
                });
            }
        }

        const {
            calculatedItems,
            subtotal,
            taxAmount,
            totalAmount,
        } = calculateInvoiceTotals(items, purchaseOrder?.items || []);

        const invoice = await prisma.invoice.create({
            data: {
                invoiceNumber,
                invoiceDate,
                supplierId,
                purchaseOrderId,
                organizationId: req.user.organizationId,

                subtotal,
                taxAmount,
                totalAmount,

                items: {
                    create: calculatedItems,
                },
            },

            include: {
                supplier: true,
                purchaseOrder: true,
                items: true,
            },
        });

        return res.status(201).json({
            success: true,
            message: "Invoice created successfully",
            invoice,
        });

    } catch (error) {
        console.error("Invoice creation error:", error);

        return res.status(error.code === "P2002" ? 409 : 500).json({
            success: false,
            message:
                error.code === "P2002"
                    ? "Invoice number already exists for this supplier"
                    : "Failed to create invoice",
        });
    }
};




export const getInvoices = async (req, res) => {
    try {
        const invoices = await prisma.invoice.findMany({
            where: {
                organizationId: req.user.organizationId,
            },

            include: {
                supplier: true,
                purchaseOrder: true,
                items: true,
                reconciliation: true,
            },

            orderBy: {
                createdAt: "desc",
            },
        });

        return res.status(200).json({
            success: true,
            count: invoices.length,
            invoices,
        });

    } catch (error) {
        console.error("Get invoices error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch invoices",
        });
    }
};




export const getInvoice = async (req, res) => {
    try {
        const invoice = await prisma.invoice.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },

            include: {
                supplier: true,

                purchaseOrder: {
                    include: {
                        items: true,
                        grns: {
                            include: {
                                items: true,
                            },
                        },
                    },
                },

                items: true,
                reconciliation: true,
            },
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        return res.status(200).json({
            success: true,
            invoice,
        });

    } catch (error) {
        console.error("Get invoice error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch invoice",
        });
    }
};




export const updateInvoice = async (req, res) => {
    try {
        const validation = updateInvoiceSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                errors: validation.error.issues,
            });
        }

        const {
            invoiceNumber,
            invoiceDate,
            supplierId,
            purchaseOrderId,
            items,
        } = validation.data;

        const existingInvoice = await prisma.invoice.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },

            include: {
                items: true,
            },
        });

        if (!existingInvoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }


        if (existingInvoice.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending invoices can be edited",
            });
        }

        const effectiveSupplierId =
            supplierId ?? existingInvoice.supplierId;

        const effectivePurchaseOrderId =
            purchaseOrderId !== undefined
                ? purchaseOrderId
                : existingInvoice.purchaseOrderId;


        const supplier = await prisma.supplier.findFirst({
            where: {
                id: effectiveSupplierId,
                organizationId: req.user.organizationId,
            },
        });

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found",
            });
        }


        let effectivePurchaseOrder = null;
        if (effectivePurchaseOrderId) {
            effectivePurchaseOrder = await prisma.purchaseOrder.findFirst({
                where: {
                    id: effectivePurchaseOrderId,
                    supplierId: effectiveSupplierId,
                    organizationId: req.user.organizationId,
                },
                include: { items: true },
            });

            if (!effectivePurchaseOrder) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Purchase order does not belong to this supplier or organization",
                });
            }
        }


        const updatedItems = items ?? existingInvoice.items;

        const {
            calculatedItems,
            subtotal,
            taxAmount,
            totalAmount,
        } = calculateInvoiceTotals(
            updatedItems,
            effectivePurchaseOrder?.items || []
        );

        const shouldRebuildItems =
            items !== undefined ||
            effectivePurchaseOrderId !== existingInvoice.purchaseOrderId;

        const updatedInvoice = await prisma.$transaction(async (tx) => {


            await tx.reconciliation.deleteMany({
                where: {
                    invoiceId: existingInvoice.id,
                },
            });

            const updateData = {
                invoiceNumber,
                invoiceDate,
                supplierId: effectiveSupplierId,
                purchaseOrderId: effectivePurchaseOrderId,
            };

            if (shouldRebuildItems) {
                updateData.subtotal = subtotal;
                updateData.taxAmount = taxAmount;
                updateData.totalAmount = totalAmount;

                updateData.items = {
                    deleteMany: {},
                    create: calculatedItems,
                };
            }

            return await tx.invoice.update({
                where: {
                    id: existingInvoice.id,
                },

                data: updateData,

                include: {
                    supplier: true,
                    purchaseOrder: true,
                    items: true,
                },
            });
        });

        return res.status(200).json({
            success: true,
            message: "Invoice updated successfully",
            invoice: updatedInvoice,
        });

    } catch (error) {
        console.error("Invoice update error:", error);

        return res.status(error.code === "P2002" ? 409 : 500).json({
            success: false,
            message:
                error.code === "P2002"
                    ? "Invoice number already exists for this supplier"
                    : "Failed to update invoice",
        });
    }
};



export const approveInvoice = async (req, res) => {
    try {

        if (!["ADMIN", "MANAGER"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to approve invoices",
            });
        }

        const invoice = await prisma.invoice.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },

            include: {
                reconciliation: true,
            },
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        if (invoice.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending invoices can be approved",
            });
        }

        if (!invoice.reconciliation) {
            return res.status(400).json({
                success: false,
                message: "Please run reconciliation before approval",
            });
        }

        if (invoice.reconciliation.status !== "MATCHED") {
            return res.status(400).json({
                success: false,
                message:
                    "Invoice has discrepancies and cannot be approved",
            });
        }

        const result = await prisma.invoice.updateMany({
            where: {
                id: invoice.id,
                organizationId: req.user.organizationId,
                status: "PENDING",
            },

            data: {
                status: "APPROVED",
            },
        });

        if (result.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Invoice status has changed. Please refresh.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Invoice approved successfully",
        });

    } catch (error) {
        console.error("Invoice approval error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to approve invoice",
        });
    }
};




export const rejectInvoice = async (req, res) => {
    try {
        // Only ADMIN and MANAGER can reject invoices
        if (!["ADMIN", "MANAGER"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to reject invoices",
            });
        }

        const invoice = await prisma.invoice.findFirst({
            where: {
                id: req.params.id,
                organizationId: req.user.organizationId,
            },
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        if (invoice.status !== "PENDING") {
            return res.status(400).json({
                success: false,
                message: "Only pending invoices can be rejected",
            });
        }

        const result = await prisma.invoice.updateMany({
            where: {
                id: invoice.id,
                organizationId: req.user.organizationId,
                status: "PENDING",
            },

            data: {
                status: "REJECTED",
            },
        });

        if (result.count === 0) {
            return res.status(409).json({
                success: false,
                message: "Invoice status has changed. Please refresh.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Invoice rejected successfully",
        });

    } catch (error) {
        console.error("Invoice rejection error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to reject invoice",
        });
    }
};