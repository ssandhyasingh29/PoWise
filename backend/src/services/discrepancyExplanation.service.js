import { generateAIResponse } from "./ai.service.js";

const safeNumber = (value) => {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : value;
};

const cleanIssue = (issue) => ({
    type: String(issue?.type || "UNKNOWN_ISSUE"),
    severity: String(issue?.severity || "MEDIUM"),
    item: issue?.item ? String(issue.item) : null,
    message: String(issue?.message || "No additional details were recorded."),
    expected: safeNumber(issue?.expected),
    actual: safeNumber(issue?.actual),
    orderedQuantity: safeNumber(issue?.orderedQuantity),
    receivedQuantity: safeNumber(issue?.receivedQuantity),
    previouslyBilledQuantity: safeNumber(issue?.previouslyBilledQuantity),
    currentInvoiceQuantity: safeNumber(issue?.currentInvoiceQuantity),
    cumulativeBilledQuantity: safeNumber(issue?.cumulativeBilledQuantity),
});

const parseJson = (text) => {
    const cleaned = String(text || "")
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("Gemini returned an invalid JSON explanation.");
    return JSON.parse(cleaned.slice(start, end + 1));
};

export const explainReconciliationDiscrepancies = async ({ invoice, reconciliation }) => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is not configured on the backend.");
    }

    const issues = Array.isArray(reconciliation.issues)
        ? reconciliation.issues.map(cleanIssue)
        : [];

    const context = {
        invoice: {
            number: invoice.invoiceNumber,
            date: invoice.invoiceDate,
            currency: "INR",
            subtotal: Number(invoice.subtotal),
            taxAmount: Number(invoice.taxAmount),
            totalAmount: Number(invoice.totalAmount),
        },
        supplier: invoice.supplier?.name || "Unknown supplier",
        purchaseOrder: invoice.purchaseOrder?.poNumber || null,
        reconciliationStatus: reconciliation.status,
        issueCount: issues.length,
        issues,
    };

    const prompt = `You are an accounts-payable reconciliation analyst. Explain the supplied, already-detected reconciliation results to a human reviewer.

STRICT RULES:
- Treat the reconciliation issue data as the source of truth.
- Do not invent facts, causes, dates, amounts, policies, or document contents.
- Do not claim fraud or wrongdoing. Use cautious language such as "may indicate" when discussing possibilities.
- Do not change the reconciliation result and do not approve or reject the invoice.
- If information is missing, explicitly say it is not available and tell the reviewer what to verify.
- Keep the language clear, concise, and useful to a procurement/accounts-payable reviewer.
- Return ONLY valid JSON matching this shape:
{
  "headline": "short plain-language headline",
  "overallExplanation": "2-4 sentence explanation grounded in the supplied facts",
  "riskLevel": "LOW | MEDIUM | HIGH",
  "financialImpact": "state a quantified impact only when the supplied facts support calculation; otherwise say it cannot be determined from the available data",
  "findings": [{
    "issueType": "exact issue type from input",
    "severity": "LOW | MEDIUM | HIGH",
    "whatHappened": "plain-language explanation",
    "whyItMatters": "business impact without inventing facts",
    "recommendedChecks": ["specific verification step"]
  }],
  "recommendedNextStep": "one clear next step for the human reviewer",
  "humanDecisionRequired": true
}

RECONCILIATION DATA:
${JSON.stringify(context, null, 2)}`;

    const raw = await generateAIResponse(prompt);
    const parsed = parseJson(raw);

    const validRisk = ["LOW", "MEDIUM", "HIGH"].includes(parsed.riskLevel)
        ? parsed.riskLevel
        : "MEDIUM";

    return {
        headline: String(parsed.headline || "Reconciliation review required"),
        overallExplanation: String(parsed.overallExplanation || "Review the recorded discrepancies before deciding."),
        riskLevel: validRisk,
        financialImpact: String(parsed.financialImpact || "Financial impact could not be determined from the available data."),
        findings: Array.isArray(parsed.findings) ? parsed.findings.map((finding, index) => ({
            issueType: String(finding.issueType || issues[index]?.type || "UNKNOWN_ISSUE"),
            severity: ["LOW", "MEDIUM", "HIGH"].includes(finding.severity) ? finding.severity : "MEDIUM",
            whatHappened: String(finding.whatHappened || "See the source discrepancy details."),
            whyItMatters: String(finding.whyItMatters || "This difference should be verified."),
            recommendedChecks: Array.isArray(finding.recommendedChecks)
                ? finding.recommendedChecks.map(String)
                : [],
        })) : [],
        recommendedNextStep: String(parsed.recommendedNextStep || "Review the source PO, GRN and invoice documents."),
        humanDecisionRequired: true,
        generatedBy: "Gemini",
        sourceIssueCount: issues.length,
    };
};
