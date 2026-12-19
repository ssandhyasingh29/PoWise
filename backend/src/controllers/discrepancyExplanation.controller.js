import prisma from "../config/db.js";
import { explainReconciliationDiscrepancies } from "../services/discrepancyExplanation.service.js";

const getScopedReconciliation = async (invoiceId, organizationId) => prisma.reconciliation.findFirst({
    where: {
        invoiceId,
        invoice: { organizationId },
    },
    include: {
        invoice: {
            include: {
                supplier: true,
                purchaseOrder: true,
            },
        },
    },
});

export const getDiscrepancyExplanation = async (req, res) => {
    try {
        const record = await getScopedReconciliation(req.params.invoiceId, req.user.organizationId);
        if (!record) {
            return res.status(404).json({ success: false, message: "Reconciliation not found for this organization." });
        }
        return res.status(200).json({
            success: true,
            explanation: record.aiExplanation,
            generatedAt: record.aiExplainedAt,
        });
    } catch (error) {
        console.error("Get AI explanation error:", error);
        return res.status(500).json({ success: false, message: "Could not load AI explanation." });
    }
};

export const generateDiscrepancyExplanation = async (req, res) => {
    try {
        const record = await getScopedReconciliation(req.params.invoiceId, req.user.organizationId);
        if (!record) {
            return res.status(404).json({ success: false, message: "Run reconciliation before requesting an AI explanation." });
        }

        const explanation = await explainReconciliationDiscrepancies({
            invoice: record.invoice,
            reconciliation: record,
        });

        const saved = await prisma.reconciliation.update({
            where: { id: record.id },
            data: {
                aiExplanation: explanation,
                aiExplainedAt: new Date(),
                aiSummary: explanation.overallExplanation,
            },
            select: { aiExplanation: true, aiExplainedAt: true },
        });

        return res.status(200).json({
            success: true,
            message: "AI discrepancy explanation generated and saved.",
            explanation: saved.aiExplanation,
            generatedAt: saved.aiExplainedAt,
        });
    } catch (error) {
        console.error("Generate AI explanation error:", error);
        const missingKey = error.message?.includes("GEMINI_API_KEY");
        return res.status(missingKey ? 503 : 502).json({
            success: false,
            message: missingKey
                ? error.message
                : "Gemini could not generate an explanation. Your reconciliation data is unchanged; please retry.",
        });
    }
};
