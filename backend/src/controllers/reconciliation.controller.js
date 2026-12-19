import prisma from "../config/db.js";

const normalize = (value = "") =>
    String(value).trim().toLowerCase().replace(/\s+/g, " ");

const roundMoney = (value) =>
    Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const toQuantityCents = (value) => Math.round(Number(value) * 100);

const moneyEquals = (first, second) =>
    roundMoney(first) === roundMoney(second);

export const runReconciliation = async (req, res) => {
    try {
        const { invoiceId } = req.params;
        const organizationId = req.user.organizationId;

        const invoice = await prisma.invoice.findFirst({
            where: { id: invoiceId, organizationId },
            include: {
                items: true,
                supplier: true,
                purchaseOrder: {
                    include: {
                        items: true,
                        grns: { include: { items: true } },
                    },
                },
            },
        });

        if (!invoice) {
            return res.status(404).json({
                success: false,
                message: "Invoice not found",
            });
        }

        let quantityMismatch = false;
        let priceMismatch = false;
        let taxMismatch = false;
        const issues = [];
        const purchaseOrder = invoice.purchaseOrder;

        // Duplicate check is scoped to the current organization and supplier.
        const duplicateInvoice = await prisma.invoice.findFirst({
            where: {
                id: { not: invoice.id },
                organizationId,
                supplierId: invoice.supplierId,
                invoiceNumber: invoice.invoiceNumber,
                status: { not: "REJECTED" },
            },
            select: { id: true },
        });

        if (duplicateInvoice) {
            issues.push({
                type: "DUPLICATE_INVOICE",
                severity: "HIGH",
                message: "Another non-rejected invoice with this number exists for this supplier.",
            });
        }

        if (!purchaseOrder) {
            issues.push({
                type: "MISSING_PURCHASE_ORDER",
                severity: "HIGH",
                message: "This invoice is not linked to a Purchase Order.",
            });
        }

        if (purchaseOrder && purchaseOrder.grns.length === 0) {
            issues.push({
                type: "MISSING_GRN",
                severity: "HIGH",
                message: "No Goods Receipt Note has been recorded for this Purchase Order.",
            });
        }

        // Recalculate invoice totals from line items; never trust extracted totals.
        let calculatedSubtotal = 0;
        let calculatedTaxAmount = 0;

        for (const item of invoice.items) {
            const lineSubtotal = roundMoney(
                Number(item.quantity) * Number(item.unitPrice)
            );
            const lineTax = roundMoney(
                (lineSubtotal * Number(item.taxRate)) / 100
            );
            calculatedSubtotal += lineSubtotal;
            calculatedTaxAmount += lineTax;
        }

        calculatedSubtotal = roundMoney(calculatedSubtotal);
        calculatedTaxAmount = roundMoney(calculatedTaxAmount);
        const calculatedTotal = roundMoney(
            calculatedSubtotal + calculatedTaxAmount
        );

        if (!moneyEquals(invoice.subtotal, calculatedSubtotal)) {
            priceMismatch = true;
            issues.push({
                type: "SUBTOTAL_MISMATCH",
                severity: "HIGH",
                expected: calculatedSubtotal,
                actual: Number(invoice.subtotal),
                message: "Invoice subtotal does not match the calculated item subtotal.",
            });
        }

        if (!moneyEquals(invoice.taxAmount, calculatedTaxAmount)) {
            taxMismatch = true;
            issues.push({
                type: "TAX_AMOUNT_MISMATCH",
                severity: "HIGH",
                expected: calculatedTaxAmount,
                actual: Number(invoice.taxAmount),
                message: "Invoice tax amount does not match the calculated tax.",
            });
        }

        if (!moneyEquals(invoice.totalAmount, calculatedTotal)) {
            priceMismatch = true;
            issues.push({
                type: "TOTAL_AMOUNT_MISMATCH",
                severity: "HIGH",
                expected: calculatedTotal,
                actual: Number(invoice.totalAmount),
                message: "Invoice total does not match the calculated subtotal plus tax.",
            });
        }

        if (purchaseOrder) {
            const poItems = purchaseOrder.items;
            const poItemsById = new Map(poItems.map((item) => [item.id, item]));
            const poItemsByDescription = new Map();

            for (const poItem of poItems) {
                const key = normalize(poItem.description);
                const list = poItemsByDescription.get(key) || [];
                list.push(poItem);
                poItemsByDescription.set(key, list);
            }

            // Backward compatibility: link old invoice lines only when the
            // normalized description identifies exactly one PO line.
            const resolvedInvoiceItems = [];
            for (const invoiceItem of invoice.items) {
                let poItem = invoiceItem.purchaseOrderItemId
                    ? poItemsById.get(invoiceItem.purchaseOrderItemId)
                    : null;

                if (invoiceItem.purchaseOrderItemId && !poItem) {
                    issues.push({
                        type: "INVALID_PO_ITEM_LINK",
                        severity: "HIGH",
                        item: invoiceItem.description,
                        message: "This invoice line is linked to a PO item outside the selected Purchase Order.",
                    });
                    quantityMismatch = true;
                    continue;
                }

                if (!poItem) {
                    const matches = poItemsByDescription.get(
                        normalize(invoiceItem.description)
                    ) || [];

                    if (matches.length === 1) {
                        poItem = matches[0];
                        await prisma.invoiceItem.updateMany({
                            where: {
                                id: invoiceItem.id,
                                invoiceId: invoice.id,
                                purchaseOrderItemId: null,
                            },
                            data: { purchaseOrderItemId: poItem.id },
                        });
                    } else if (matches.length > 1) {
                        issues.push({
                            type: "AMBIGUOUS_PO_ITEM",
                            severity: "MEDIUM",
                            item: invoiceItem.description,
                            message: "Multiple PO lines have this description. Manually map this invoice line to the correct PO item.",
                        });
                        resolvedInvoiceItems.push({ invoiceItem, poItem: null });
                        continue;
                    }
                }

                if (!poItem) {
                    quantityMismatch = true;
                    issues.push({
                        type: "ITEM_NOT_IN_PURCHASE_ORDER",
                        severity: "HIGH",
                        item: invoiceItem.description,
                        message: "This invoice item could not be matched to a Purchase Order line.",
                    });
                    resolvedInvoiceItems.push({ invoiceItem, poItem: null });
                    continue;
                }

                resolvedInvoiceItems.push({ invoiceItem, poItem });

                if (!moneyEquals(invoiceItem.unitPrice, poItem.unitPrice)) {
                    priceMismatch = true;
                    issues.push({
                        type: "PRICE_MISMATCH",
                        severity: "HIGH",
                        item: invoiceItem.description,
                        expected: Number(poItem.unitPrice),
                        actual: Number(invoiceItem.unitPrice),
                        message: "Invoice unit price differs from the Purchase Order price.",
                    });
                }

                if (!moneyEquals(invoiceItem.taxRate, poItem.taxRate)) {
                    taxMismatch = true;
                    issues.push({
                        type: "TAX_RATE_MISMATCH",
                        severity: "HIGH",
                        item: invoiceItem.description,
                        expected: Number(poItem.taxRate),
                        actual: Number(invoiceItem.taxRate),
                        message: "Invoice tax rate differs from the Purchase Order tax rate.",
                    });
                }
            }

            // Aggregate invoice lines by PO item so split lines cannot bypass
            // ordered/received quantity validation.
            const currentBilledByPOItem = new Map();
            for (const { invoiceItem, poItem } of resolvedInvoiceItems) {
                if (!poItem) continue;
                const current = currentBilledByPOItem.get(poItem.id) || 0;
                currentBilledByPOItem.set(
                    poItem.id,
                    current + toQuantityCents(invoiceItem.quantity)
                );
            }

            const poItemIds = [...currentBilledByPOItem.keys()];
            if (poItemIds.length > 0) {
                const previouslyBilledItems = await prisma.invoiceItem.findMany({
                    where: {
                        purchaseOrderItemId: { in: poItemIds },
                        invoice: {
                            id: { not: invoice.id },
                            organizationId,
                            purchaseOrderId: purchaseOrder.id,
                            status: { in: ["PENDING", "APPROVED"] },
                        },
                    },
                    select: {
                        purchaseOrderItemId: true,
                        quantity: true,
                    },
                });

                const previouslyBilledByPOItem = new Map();
                for (const item of previouslyBilledItems) {
                    if (!item.purchaseOrderItemId) continue;
                    const current = previouslyBilledByPOItem.get(
                        item.purchaseOrderItemId
                    ) || 0;
                    previouslyBilledByPOItem.set(
                        item.purchaseOrderItemId,
                        current + toQuantityCents(item.quantity)
                    );
                }

                const receivedByPOItem = new Map();
                for (const grn of purchaseOrder.grns) {
                    for (const grnItem of grn.items) {
                        let poItemId = grnItem.purchaseOrderItemId;

                        // Older GRNs may not have an explicit PO-item relation.
                        if (!poItemId) {
                            const matches = poItemsByDescription.get(
                                normalize(grnItem.description)
                            ) || [];
                            if (matches.length === 1) poItemId = matches[0].id;
                        }

                        if (!poItemId) continue;
                        const current = receivedByPOItem.get(poItemId) || 0;
                        receivedByPOItem.set(
                            poItemId,
                            current + toQuantityCents(grnItem.receivedQuantity)
                        );
                    }
                }

                for (const [poItemId, currentBilledCents] of currentBilledByPOItem) {
                    const poItem = poItemsById.get(poItemId);
                    const previouslyBilledCents =
                        previouslyBilledByPOItem.get(poItemId) || 0;
                    const cumulativeBilledCents =
                        previouslyBilledCents + currentBilledCents;
                    const receivedCents = receivedByPOItem.get(poItemId) || 0;
                    const orderedCents = toQuantityCents(poItem.quantity);

                    if (cumulativeBilledCents > orderedCents) {
                        quantityMismatch = true;
                        issues.push({
                            type: "CUMULATIVE_ORDERED_QUANTITY_EXCEEDED",
                            severity: "HIGH",
                            item: poItem.description,
                            orderedQuantity: orderedCents / 100,
                            previouslyBilledQuantity: previouslyBilledCents / 100,
                            currentInvoiceQuantity: currentBilledCents / 100,
                            cumulativeBilledQuantity: cumulativeBilledCents / 100,
                            message: "Cumulative invoiced quantity across non-rejected invoices exceeds the ordered quantity.",
                        });
                    }

                    if (cumulativeBilledCents > receivedCents) {
                        quantityMismatch = true;
                        issues.push({
                            type: "CUMULATIVE_RECEIVED_QUANTITY_EXCEEDED",
                            severity: "HIGH",
                            item: poItem.description,
                            receivedQuantity: receivedCents / 100,
                            previouslyBilledQuantity: previouslyBilledCents / 100,
                            currentInvoiceQuantity: currentBilledCents / 100,
                            cumulativeBilledQuantity: cumulativeBilledCents / 100,
                            message: "Cumulative invoiced quantity across non-rejected invoices exceeds the quantity received in GRNs.",
                        });
                    }
                }
            }
        }

        const requiresReview = issues.some((issue) =>
            [
                "DUPLICATE_INVOICE",
                "MISSING_PURCHASE_ORDER",
                "MISSING_GRN",
                "AMBIGUOUS_PO_ITEM",
            ].includes(issue.type)
        );

        const hasMismatch =
            quantityMismatch || priceMismatch || taxMismatch;

        const status = requiresReview
            ? "REVIEW_REQUIRED"
            : hasMismatch
                ? "MISMATCH"
                : "MATCHED";

        const reconciliation = await prisma.reconciliation.upsert({
            where: { invoiceId: invoice.id },
            update: {
                status,
                quantityMismatch,
                priceMismatch,
                taxMismatch,
                issues,
            },
            create: {
                invoiceId: invoice.id,
                status,
                quantityMismatch,
                priceMismatch,
                taxMismatch,
                issues,
            },
        });

        return res.status(200).json({
            success: true,
            message: "Reconciliation completed successfully.",
            reconciliation,
            invoice: {
                id: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                supplier: invoice.supplier.name,
                purchaseOrder: purchaseOrder?.poNumber || null,
            },
            financialSummary: {
                invoiceSubtotal: Number(invoice.subtotal),
                calculatedSubtotal,
                invoiceTaxAmount: Number(invoice.taxAmount),
                calculatedTaxAmount,
                invoiceTotal: Number(invoice.totalAmount),
                calculatedTotal,
            },
            summary: {
                status,
                quantityMismatch,
                priceMismatch,
                taxMismatch,
                totalIssues: issues.length,
            },
            issues,
        });
    } catch (error) {
        console.error("Reconciliation error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to reconcile invoice.",
        });
    }
};
