import { invoiceQueue } from "../queues/invoice.queue.js";

export const createInvoiceProcessingJob = async ({
    filePath,
    originalName,
    fileName,
    organizationId,
    userId,
}) => {

    const job = await invoiceQueue.add(
        "extract-invoice-pdf",
        {
            filePath,
            originalName,
            fileName,
            organizationId,
            userId,
        }
    );

    return {
        jobId: job.id,
        queueName: "invoice-processing",
    };
};