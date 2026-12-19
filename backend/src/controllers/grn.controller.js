import prisma from "../config/db.js";
import { z } from "zod";

// ==========================================
// GRN VALIDATION
// ==========================================

const grnSchema = z.object({
    grnNumber: z.string().trim().min(1).max(100),

    purchaseOrderId: z.string().uuid(),

    items: z.array(
        z.object({
            purchaseOrderItemId: z.string().uuid(),

            description: z.string().trim().min(1),

            receivedQuantity: z.number()
                .positive()
                .refine(
                    (value) => Number.isInteger(value * 100),
                    "Quantity can have at most 2 decimal places"
                ),
        })
    ).min(1),
});


// ==========================================
// CREATE GRN
// ==========================================

export const createGRN = async (req, res) => {

    try {

        const validation = grnSchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid GRN data",
                errors: validation.error.issues,
            });
        }

        const {
            grnNumber,
            purchaseOrderId,
            items
        } = validation.data;

        const organizationId = req.user.organizationId;

        let result;

        // Retry serialization conflicts caused by concurrent requests.
        for (let attempt = 1; attempt <= 3; attempt++) {

            try {

                result = await prisma.$transaction(
                    async (tx) => {

                        // 1. Check duplicate GRN number

                        const existingGRN =
                            await tx.goodsReceipt.findFirst({
                                where: {
                                    grnNumber,
                                    organizationId,
                                },
                            });

                        if (existingGRN) {
                            return {
                                error: true,
                                status: 409,
                                message: "GRN number already exists.",
                            };
                        }


                        // 2. Verify Purchase Order

                        const purchaseOrder =
                            await tx.purchaseOrder.findFirst({
                                where: {
                                    id: purchaseOrderId,
                                    organizationId,
                                },
                                include: {
                                    items: true,
                                },
                            });

                        if (!purchaseOrder) {
                            return {
                                error: true,
                                status: 404,
                                message: "Purchase order not found.",
                            };
                        }


                        // 3. Validate PO item associations

                        const quantityMap = new Map();

                        for (const item of items) {

                            const poItem =
                                purchaseOrder.items.find(
                                    (po) =>
                                        po.id === item.purchaseOrderItemId
                                );

                            if (!poItem) {
                                return {
                                    error: true,
                                    status: 400,
                                    message:
                                        `Item "${item.description}" does not belong to this purchase order.`,
                                };
                            }

                            const itemId = poItem.id;

                            const current =
                                quantityMap.get(itemId) || {
                                    poItem,
                                    quantityCents: 0,
                                };

                            current.quantityCents += Math.round(
                                item.receivedQuantity * 100
                            );

                            quantityMap.set(itemId, current);
                        }


                        // 4. Validate cumulative received quantities

                        const itemsToCreate = [];

                        for (const [itemId, data] of quantityMap) {

                            const orderedQuantityCents = Math.round(
                                Number(data.poItem.quantity) * 100
                            );


                            // Find previous receipts using PO item ID

                            const previousGRNs =
                                await tx.goodsReceiptItem.findMany({

                                    where: {
                                        purchaseOrderItemId: itemId,

                                        goodsReceipt: {
                                            purchaseOrderId,
                                            organizationId,
                                        },
                                    },

                                    select: {
                                        receivedQuantity: true,
                                    },
                                });


                            const previouslyReceivedCents =
                                previousGRNs.reduce(
                                    (total, receipt) => {

                                        return total + Math.round(
                                            Number(receipt.receivedQuantity) * 100
                                        );

                                    },
                                    0
                                );


                            const remainingQuantityCents =
                                orderedQuantityCents -
                                previouslyReceivedCents;


                            // Check already fully received

                            if (remainingQuantityCents <= 0) {

                                return {
                                    error: true,
                                    status: 400,
                                    message:
                                        `${data.poItem.description} has already been fully received.`,
                                };
                            }


                            // Prevent over-receipt

                            if (
                                data.quantityCents >
                                remainingQuantityCents
                            ) {

                                return {
                                    error: true,
                                    status: 400,

                                    message:
                                        `Over-receipt detected for ${data.poItem.description}. ` +
                                        `Ordered: ${(orderedQuantityCents / 100).toFixed(2)}, ` +
                                        `Previously received: ${(previouslyReceivedCents / 100).toFixed(2)}, ` +
                                        `Remaining: ${(remainingQuantityCents / 100).toFixed(2)}, ` +
                                        `Requested: ${(data.quantityCents / 100).toFixed(2)}.`,
                                };
                            }


                            itemsToCreate.push({
    poItem: data.poItem,
    receivedQuantityCents: data.quantityCents,
});
                        }


                        // 5. Create GRN

                        const grn = await tx.goodsReceipt.create({

                            data: {

                                grnNumber,

                                purchaseOrderId,

                                organizationId,

                                items: {

                                    create: items.map((item) => {

                                        const poItem =
                                            purchaseOrder.items.find(
                                                (po) =>
                                                    po.id === item.purchaseOrderItemId
                                            );

                                        return {
                                            description: poItem.description,

                                            receivedQuantity:
                                                item.receivedQuantity,

                                            purchaseOrderItemId:
                                                poItem.id,
                                        };

                                    }),

                                },

                            },

                            include: {

                                items: {
                                    include: {
                                        purchaseOrderItem: true,
                                    },
                                },

                                purchaseOrder: {
                                    include: {
                                        supplier: true,
                                        items: true,
                                    },
                                },

                            },

                        });


                        return {
                            error: false,
                            grn,
                        };

                    },

                    {
                        isolationLevel: "Serializable",
                    }

                );

                break;

            } catch (error) {

                // Retry serialization conflicts

                if (
                    error.code === "P2034" &&
                    attempt < 3
                ) {
                    continue;
                }

                throw error;

            }

        }


        // 6. Handle validation errors

        if (result.error) {

            return res.status(result.status).json({
                success: false,
                message: result.message,
            });

        }


        // 7. Successful response

        return res.status(201).json({

            success: true,

            message: "Goods Receipt Note created successfully.",

            grn: result.grn,

        });


    } catch (error) {

        console.error("GRN creation error:", error);


        // Duplicate database constraint

        if (error.code === "P2002") {

            return res.status(409).json({
                success: false,
                message: "GRN number already exists.",
            });

        }


        // Transaction conflict

        if (error.code === "P2034") {

            return res.status(409).json({
                success: false,
                message:
                    "Another GRN operation modified this purchase order. Please retry.",
            });

        }


        return res.status(500).json({

            success: false,

            message: "Failed to create GRN.",

        });

    }

};


// ==========================================
// GET ALL GRNs
// ==========================================

export const getGRNs = async (req, res) => {

    try {

        const grns = await prisma.goodsReceipt.findMany({

            where: {
                organizationId: req.user.organizationId,
            },

            include: {

                items: {
                    include: {
                        purchaseOrderItem: true,
                    },
                },

                purchaseOrder: {
                    include: {
                        supplier: true,
                    },
                },

            },

            orderBy: {
                receivedAt: "desc",
            },

        });


        return res.status(200).json({

            success: true,

            count: grns.length,

            grns,

        });


    } catch (error) {

        console.error("Fetch GRNs error:", error);

        return res.status(500).json({

            success: false,

            message: "Failed to fetch GRNs.",

        });

    }

};


// ==========================================
// GET SINGLE GRN
// ==========================================

export const getGRN = async (req, res) => {

    try {

        const grn = await prisma.goodsReceipt.findFirst({

            where: {

                id: req.params.id,

                organizationId: req.user.organizationId,

            },

            include: {

                items: {
                    include: {
                        purchaseOrderItem: true,
                    },
                },

                purchaseOrder: {

                    include: {

                        supplier: true,

                        items: true,

                    },

                },

            },

        });


        if (!grn) {

            return res.status(404).json({

                success: false,

                message: "GRN not found.",

            });

        }


        return res.status(200).json({

            success: true,

            grn,

        });


    } catch (error) {

        console.error("Fetch single GRN error:", error);

        return res.status(500).json({

            success: false,

            message: "Failed to fetch GRN.",

        });

    }

};