import prisma from "../config/db.js";
import { z } from "zod";

// Validate the data received from the frontend
const supplierMatchSchema = z.object({
    supplierName: z.string().trim().min(1),

    invoiceNumber: z.string().trim().optional(),
});

// 2. Invoice confirmation validation

const confirmInvoiceSchema = z.object({

    invoiceNumber: z.string().trim().min(1),

    invoiceDate: z.coerce.date(),

    supplierId: z.string().uuid(),

    purchaseOrderId: z.string().uuid().optional().nullable(),

    items: z.array(

        z.object({

            description: z.string().trim().min(1),

            quantity: z.number().positive(),

            unitPrice: z.number().nonnegative(),

            taxRate: z.number().min(0).max(100),

        })

    ).min(1),

});


// supplier matching controller
export const reviewInvoiceExtraction = async (req, res) => {
    try {
        // 1. Validate request body
        const validation = supplierMatchSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid request data",
                errors: validation.error.issues,
            });
        }


        const { supplierName, invoiceNumber } = validation.data;

        // 2. Get organization ID from authenticated user
        const organizationId = req.user.organizationId;

        // 3. Fetch suppliers belonging to this organization
        const suppliers = await prisma.supplier.findMany({
            where: {
                organizationId,
            },
            select: {
                id: true,
                name: true,
                email: true,
                taxId: true,
            },
        });

        // 4. Normalize names before comparing
        const normalizeName = (name) => {
            return name
                .trim()
                .toLowerCase()
                .replace(/\s+/g, " ");
        };

        const normalizedExtractedName = normalizeName(supplierName);

        // 5. Find exact normalized name matches
        const matchedSuppliers = suppliers.filter((supplier) => {
            return (
                normalizeName(supplier.name) === normalizedExtractedName
            );
        });

        // 6. Handle supplier not found
        if (matchedSuppliers.length === 0) {
            return res.status(200).json({
                success: true,
                supplierFound: false,
                message: "No matching supplier found. Please select a supplier manually.",
                extractedSupplierName: supplierName,
                suppliers,
            });
        }

        // 7. Handle multiple matching suppliers
        if (matchedSuppliers.length > 1) {
            return res.status(200).json({
                success: true,
                supplierFound: false,
                multipleMatches: true,
                message: "Multiple suppliers matched. Please select one manually.",
                extractedSupplierName: supplierName,
                suppliers: matchedSuppliers,
            });
        }

        // 8. One supplier matched
        const matchedSupplier = matchedSuppliers[0];

        // 9. Check duplicate invoice if invoice number is available
        let duplicateInvoice = null;

        if (invoiceNumber) {
            duplicateInvoice = await prisma.invoice.findFirst({
                where: {
                    organizationId,
                    supplierId: matchedSupplier.id,
                    invoiceNumber: invoiceNumber.trim(),
                },
                select: {
                    id: true,
                    invoiceNumber: true,
                    invoiceDate: true,
                    totalAmount: true,
                },
            });
        }

        // 10. Return review information
        return res.status(200).json({
            success: true,
            supplierFound: true,

            supplier: matchedSupplier,

            duplicateFound: Boolean(duplicateInvoice),
            duplicateInvoice,

            canProceed: !duplicateInvoice,

            message: duplicateInvoice
                ? "A duplicate invoice already exists."
                : "Supplier matched successfully. Please review invoice details before saving.",
        });

    } catch (error) {
        console.error("Invoice review error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to review extracted invoice data",
        });
    }
};
// POST /api/invoices/confirm-extraction

export const confirmExtractedInvoice = async (req, res) => {
    try {
        // 1. Validate user-reviewed invoice data
        const validation = confirmInvoiceSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid invoice data",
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

        const organizationId = req.user.organizationId;

        // 2. Verify supplier belongs to user's organization
        const supplier = await prisma.supplier.findFirst({
            where: {
                id: supplierId,
                organizationId,
            },
        });

        if (!supplier) {
            return res.status(404).json({
                success: false,
                message: "Supplier not found in your organization",
            });
        }

        // 3. Verify optional purchase order
        if (purchaseOrderId) {
            const purchaseOrder = await prisma.purchaseOrder.findFirst({
                where: {
                    id: purchaseOrderId,
                    organizationId,
                    supplierId,
                },
            });

            if (!purchaseOrder) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid purchase order for this supplier",
                });
            }
        }

        // 4. Check for duplicate invoice
        const existingInvoice = await prisma.invoice.findFirst({
            where: {
                organizationId,
                supplierId,
                invoiceNumber,
            },
        });

        if (existingInvoice) {
            return res.status(409).json({
                success: false,
                message: "This invoice already exists",
                duplicateInvoiceId: existingInvoice.id,
            });
        }

        // 5. Calculate invoice amounts
        const roundMoney = (value) =>
            Math.round((value + Number.EPSILON) * 100) / 100;

        let subtotal = 0;
        let taxAmount = 0;

        const invoiceItems = items.map((item) => {
            const itemSubtotal = roundMoney(
                item.quantity * item.unitPrice
            );

            const itemTax = roundMoney(
                itemSubtotal * item.taxRate / 100
            );

            const lineTotal = roundMoney(
                itemSubtotal + itemTax
            );

            subtotal += itemSubtotal;
            taxAmount += itemTax;

            return {
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                taxRate: item.taxRate,
                lineTotal,
            };
        });

        subtotal = roundMoney(subtotal);
        taxAmount = roundMoney(taxAmount);

        const totalAmount = roundMoney(subtotal + taxAmount);

        // 6. Create invoice and invoice items
        const invoice = await prisma.invoice.create({
            data: {
                invoiceNumber,
                invoiceDate,

                subtotal,
                taxAmount,
                totalAmount,

                supplierId,
                purchaseOrderId: purchaseOrderId || null,
                organizationId,

                items: {
                    create: invoiceItems,
                },
            },

            include: {
                supplier: true,
                purchaseOrder: true,
                items: true,
            },
        });

        // 7. Return successfully created invoice
        return res.status(201).json({
            success: true,
            message: "Invoice reviewed and created successfully",
            invoice,
        });

    } catch (error) {
        console.error("Invoice confirmation error:", error);

        // Handle database unique constraint
        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "Duplicate invoice detected",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create invoice",
        });
    }
};
