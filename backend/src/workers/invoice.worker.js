import "dotenv/config";
import { Worker } from "bullmq";
import IORedis from "ioredis";
import fs from "fs/promises";

import prisma from "../config/db.js";
import { extractInvoiceDataFromPDF } from "../services/ai.service.js";
import { matchSupplier } from "../services/supplierMatching.service.js";
import { invoiceExtractionSchema } from "../utils/invoiceExtraction.schema.js";

// Redis connection
const redisConnection = new IORedis(
    process.env.REDIS_URL || "redis://127.0.0.1:6379",
    {
        maxRetriesPerRequest: null,
    }
);

// Delete temporary PDF
const cleanupFile = async (filePath) => {
    if (!filePath) return;

    try {
        await fs.unlink(filePath);
        console.log("Temporary invoice PDF deleted.");
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error("PDF cleanup failed:", error.message);
        }
    }
};

// Process invoice job
const processInvoiceJob = async (job) => {
    const {
        filePath,
        originalName,
        fileName,
        organizationId,
        userId,
    } = job.data;

    let processingSucceeded = false;

    try {
        console.log(
    `Processing invoice: ${originalName} | Job ID: ${job.id} | Attempt: ${job.attemptsMade + 1}/${job.opts.attempts ?? 1}`
);
        await job.updateProgress(10);

        // Validate required information
        if (!filePath || !organizationId || !userId) {
            throw new Error(
                "Required invoice processing information is missing."
            );
        }

        await job.updateProgress(30);

        // Extract invoice data using Gemini
        const extractedData = await extractInvoiceDataFromPDF(filePath);

        await job.updateProgress(60);

        // Validate extracted data
        const validationResult =
            invoiceExtractionSchema.safeParse(extractedData);

        if (!validationResult.success) {
            console.error(
                "Invoice extraction validation failed:",
                validationResult.error.flatten()
            );

            throw new Error(
                "AI extracted invoice data in an invalid format."
            );
        }

        const validatedData = validationResult.data;

        await job.updateProgress(80);

        // Match supplier with organization database
        const supplierMatch = await matchSupplier(
            validatedData.supplierName,
            organizationId
        );

        await job.updateProgress(100);

        console.log(`Invoice extraction completed: ${originalName}`);

        processingSucceeded = true;

        return {
            success: true,

            file: {
                originalName,
                fileName,
            },

            data: validatedData,

            supplierMatch,

            uploadedBy: userId,
        };

    } catch (error) {
        console.error("Invoice processing failed:", error.message);

        throw error;

    } finally {
        // Preserve PDF if another retry is available
        const maxAttempts = job.opts.attempts ?? 1;

        const isLastAttempt =
            job.attemptsMade + 1 >= maxAttempts;

        // Delete PDF after success or final failure
        if (processingSucceeded || isLastAttempt) {
            await cleanupFile(filePath);
        }
    }
};

// Worker instance
let invoiceWorker;

// Start worker
const startWorker = async () => {
    try {
        await prisma.$connect();

        console.log("Database connected for invoice worker.");

        invoiceWorker = new Worker(
            "invoice-processing",
            processInvoiceJob,
            {
                connection: redisConnection,
                concurrency: 1,
            }
        );

        console.log("Invoice background worker is running...");

        invoiceWorker.on("completed", (job) => {
            console.log(`Job ${job.id} completed successfully.`);
        });

        invoiceWorker.on("failed", (job, error) => {
            console.error(
                `Job ${job?.id} failed:`,
                error.message
            );
        });

        invoiceWorker.on("error", (error) => {
            console.error("Invoice worker error:", error.message);
        });

    } catch (error) {
        console.error("Worker startup failed:", error);

        await redisConnection.quit();
        await prisma.$disconnect();

        process.exit(1);
    }
};

// Graceful shutdown
let isShuttingDown = false;

const shutdown = async () => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log("Shutting down invoice worker...");

    try {
        if (invoiceWorker) {
            await invoiceWorker.close();
        }

        await redisConnection.quit();
        await prisma.$disconnect();

        console.log("Invoice worker shut down successfully.");

        process.exit(0);

    } catch (error) {
        console.error("Worker shutdown error:", error.message);

        process.exit(1);
    }
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// Initialize worker
startWorker();