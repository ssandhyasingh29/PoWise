import prisma from "../config/db.js";

// Normalize supplier names
const normalizeSupplierName = (name) => {
    if (!name) return "";

    return name
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .replace(/\s+/g, " ");
};


// Find matching supplier
export const matchSupplier = async (
    supplierName,
    organizationId
) => {

    if (!organizationId) {
        throw new Error("Organization ID is required");
    }

    // Handle missing supplier name
    if (!supplierName || !supplierName.trim()) {
        return {
            status: "NOT_PROVIDED",
            supplier: null,
            message: "Supplier name was not extracted from invoice"
        };
    }

    // Fetch suppliers belonging to this organization
    const suppliers = await prisma.supplier.findMany({
        where: {
            organizationId
        },
        select: {
            id: true,
            name: true,
            email: true,
            taxId: true
        }
    });

    const extractedName = normalizeSupplierName(
        supplierName
    );

    // Find exact normalized matches
    const matches = suppliers.filter((supplier) => {
        return (
            normalizeSupplierName(supplier.name) ===
            extractedName
        );
    });

    if (matches.length === 0) {
        return {
            status: "NOT_FOUND",
            supplier: null,
            message: "No matching supplier found"
        };
    }

    if (matches.length > 1) {
        return {
            status: "AMBIGUOUS",
            supplier: null,
            candidates: matches,
            message: "Multiple matching suppliers found"
        };
    }

    return {
        status: "MATCHED",
        supplier: matches[0],
        message: "Supplier matched successfully"
    };
};