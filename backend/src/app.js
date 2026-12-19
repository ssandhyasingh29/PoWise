import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import supplierRoutes from "./routes/supplier.routes.js";
import purchaseOrderRoutes from "./routes/purchaseOrder.routes.js";
import grnRoutes from "./routes/grn.routes.js";
import invoiceRoutes from "./routes/invoice.routes.js";
import reconciliationRoutes from "./routes/reconciliation.routes.js";
import discrepancyExplanationRoutes from "./routes/discrepancyExplanation.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import invoiceReviewRoutes from "./routes/invoiceReview.routes.js";
import reportsRoutes from "./routes/reports.routes.js";
import userRoutes from "./routes/user.routes.js";
import searchRoutes from "./routes/search.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "PoWise API is running!",
    });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchase-orders", purchaseOrderRoutes);
app.use("/api/grns", grnRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/reconciliations", reconciliationRoutes);
app.use("/api/reconciliations", discrepancyExplanationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/invoices", invoiceReviewRoutes);
app.use("/api/search", searchRoutes);

export default app;
