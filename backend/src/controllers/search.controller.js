import prisma from "../config/db.js";

export const globalSearch = async (req, res) => {
    try {
        const query = String(req.query.q || "").trim();

        if (query.length < 2) {
            return res.status(200).json({
                success: true,
                results: [],
                message: "Enter at least 2 characters",
            });
        }

        if (query.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Search query is too long",
            });
        }

        const organizationId = req.user.organizationId;

        const [suppliers, purchaseOrders, grns, invoices] =
            await Promise.all([

                // SUPPLIERS
                prisma.supplier.findMany({
                    where: {
                        organizationId,
                        OR: [
                            { name: { contains: query, mode: "insensitive" } },
                            { email: { contains: query, mode: "insensitive" } },
                            { taxId: { contains: query, mode: "insensitive" } },
                        ],
                    },
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        taxId: true,
                    },
                    take: 5,
                }),

                // PURCHASE ORDERS
                prisma.purchaseOrder.findMany({
                    where: {
                        organizationId,
                        OR: [
                            { poNumber: { contains: query, mode: "insensitive" } },
                            {
                                supplier: {
                                    name: {
                                        contains: query,
                                        mode: "insensitive",
                                    },
                                },
                            },
                        ],
                    },
                    include: {
                        supplier: {
                            select: { name: true },
                        },
                    },
                    take: 5,
                }),

                // GOODS RECEIPT NOTES
                prisma.goodsReceipt.findMany({
                    where: {
                        organizationId,
                        grnNumber: {
                            contains: query,
                            mode: "insensitive",
                        },
                    },
                    include: {
                        purchaseOrder: {
                            select: {
                                poNumber: true,
                                supplier: {
                                    select: { name: true },
                                },
                            },
                        },
                    },
                    take: 5,
                }),

                // INVOICES
                prisma.invoice.findMany({
                    where: {
                        organizationId,
                        OR: [
                            {
                                invoiceNumber: {
                                    contains: query,
                                    mode: "insensitive",
                                },
                            },
                            {
                                supplier: {
                                    name: {
                                        contains: query,
                                        mode: "insensitive",
                                    },
                                },
                            },
                        ],
                    },
                    include: {
                        supplier: {
                            select: { name: true },
                        },
                        reconciliation: {
                            select: { status: true },
                        },
                    },
                    take: 5,
                }),
            ]);

        const results = [
            ...suppliers.map((item) => ({
                id: item.id,
                type: "Supplier",
                title: item.name,
                subtitle: item.email || item.taxId || "Supplier",
                path: "/suppliers",
            })),

            ...purchaseOrders.map((item) => ({
                id: item.id,
                type: "Purchase Order",
                title: item.poNumber,
                subtitle: item.supplier.name,
                status: item.status,
                path: "/purchase-orders",
            })),

            ...grns.map((item) => ({
                id: item.id,
                type: "GRN",
                title: item.grnNumber,
                subtitle: `${item.purchaseOrder.poNumber} • ${item.purchaseOrder.supplier.name}`,
                path: "/grn",
            })),

            ...invoices.map((item) => ({
                id: item.id,
                type: "Invoice",
                title: item.invoiceNumber,
                subtitle: item.supplier.name,
                status: item.status,
                reconciliationStatus: item.reconciliation?.status || "Not reconciled",
                path: "/invoices",
            })),
        ];

        return res.status(200).json({
            success: true,
            count: results.length,
            results,
        });

    } catch (error) {
        console.error("Global search error:", error);

        return res.status(500).json({
            success: false,
            message: "Search failed. Please try again.",
        });
    }
};
