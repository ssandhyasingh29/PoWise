import { generateAIResponse } from "../services/ai.service.js";
import { extractInvoiceDataFromText } from "../services/ai.service.js";
import fs from "fs/promises";

import { extractInvoiceDataFromPDF} from "../services/ai.service.js";
import { invoiceExtractionSchema} from "../utils/invoiceExtraction.schema.js";
import { matchSupplier } from "../services/supplierMatching.service.js";
import {createInvoiceProcessingJob} from "../services/invoiceJob.service.js";

export const testAI = async (req, res) => {
    try {
        const { prompt } = req.body;

        if (!prompt) {
            return res.status(400).json({
                success: false,
                message: "Prompt is required",
            });
        }

        const answer = await generateAIResponse(prompt);

        return res.status(200).json({
            success: true,
            answer,
        });

    } catch (error) {
        console.error("AI Error:", error);

        return res.status(500).json({
            success: false,
            message: "AI request failed",
        });
    }
};
export const testInvoiceExtraction = async (req, res) => {
    try {
        const { invoiceText } = req.body;

        if (!invoiceText) {
            return res.status(400).json({
                success: false,
                message: "Invoice text is required",
            });
        }

        const extractedData = await extractInvoiceDataFromText(invoiceText);

        return res.status(200).json({
            success: true,
            message: "Invoice data extracted successfully",
            data: extractedData,
        });

    } catch (error) {
        console.error("Invoice extraction error:", error);

        return res.status(500).json({
            success: false,
            message: "Invoice extraction failed",
        });
    }
};
export const extractInvoiceFromPDF = async (req, res) => {
    try {

        // Check uploaded PDF
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload an invoice PDF"
            });
        }

        // Verify PDF signature
        const fileHandle = await fs.open(req.file.path, "r");

        const buffer = Buffer.alloc(5);

        await fileHandle.read(buffer, 0, 5, 0);
        await fileHandle.close();

        if (buffer.toString() !== "%PDF-") {

            await fs.unlink(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Invalid PDF file"
            });
        }

        // Extract invoice information using Gemini
        const extractedData = await extractInvoiceDataFromPDF(
            req.file.path
        );

        // Validate extracted information
        const validationResult = invoiceExtractionSchema.safeParse(
            extractedData
        );

        if (!validationResult.success) {
            return res.status(422).json({
                success: false,
                message: "AI returned invalid invoice data",
                errors: validationResult.error.issues
            });
        }

        const validatedData = validationResult.data;

        // Match extracted supplier with database
        const supplierMatch = await matchSupplier(
            validatedData.supplierName,
            req.user.organizationId
        );

        // Return extraction and matching results
        return res.status(200).json({

            success: true,

            message: "Invoice extracted successfully",

            file: {
                originalName: req.file.originalname,
                fileName: req.file.filename
            },

            data: validatedData,

            supplierMatch

        });

    } catch (error) {

        console.error("PDF extraction error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to extract invoice data"
        });
    }
};
export const queueInvoiceExtraction = async (req, res) => {

    try {

        // 1. Check uploaded file
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload an invoice PDF",
            });
        }

        // 2. Verify actual PDF signature
        const fileHandle = await fs.open(req.file.path, "r");

        const buffer = Buffer.alloc(5);

        try {
            await fileHandle.read(buffer, 0, 5, 0);
        } finally {
            await fileHandle.close();
        }

        if (buffer.toString() !== "%PDF-") {

            await fs.unlink(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Invalid PDF file",
            });
        }

        // 3. Create background processing job
        const job = await createInvoiceProcessingJob({

            filePath: req.file.path,

            originalName: req.file.originalname,

            fileName: req.file.filename,

            organizationId: req.user.organizationId,

            userId: req.user.userId,

        });

        // 4. Return immediately
        return res.status(202).json({

            success: true,

            message: "Invoice uploaded and queued for processing",

            jobId: job.jobId,

            status: "QUEUED",

        });

    } catch (error) {

        console.error("Invoice job creation error:", error);

        // Remove uploaded file if job creation failed
        if (req.file?.path) {
            try {
                await fs.unlink(req.file.path);
            } catch (cleanupError) {
                console.error(
                    "Uploaded file cleanup failed:",
                    cleanupError.message
                );
            }
        }

        return res.status(500).json({

            success: false,

            message: "Failed to queue invoice for processing",

        });
    }
};