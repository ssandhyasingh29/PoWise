import fs from "fs/promises";

export const uploadInvoicePDF = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload an invoice PDF",
            });
        }

        // Verify that the file actually starts with a PDF signature
        const fileHandle = await fs.open(req.file.path, "r");

        const buffer = Buffer.alloc(5);
        await fileHandle.read(buffer, 0, 5, 0);
        await fileHandle.close();

        if (buffer.toString() !== "%PDF-") {
            await fs.unlink(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Invalid PDF file",
            });
        }

        return res.status(201).json({
            success: true,
            message: "Invoice PDF uploaded successfully",

            file: {
                originalName: req.file.originalname,
                fileName: req.file.filename,
                storagePath: `uploads/invoices/${req.file.filename}`,
                size: req.file.size,
            },
        });

    } catch (error) {
        console.error("PDF upload error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to upload invoice PDF",
        });
    }
};