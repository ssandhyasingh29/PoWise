import { GoogleGenAI } from "@google/genai";
import fs from "fs/promises";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,

    httpOptions: {
        timeout: 90000,
    },
});
// Generate general AI response
export const generateAIResponse = async (prompt) => {
    const models = [
    "gemini-3.5-flash-lite"
];

    let lastError;

    for (const model of models) {
        try {
            console.log(`Trying AI explanation with ${model}...`);

            const response = await ai.models.generateContent({
                model,
                contents: prompt,
            });

            if (!response.text) {
                throw new Error(`${model} returned an empty response.`);
            }

            console.log(`AI explanation successful using ${model}`);

            return response.text;

        } catch (error) {
            lastError = error;
            console.error(`${model} failed:`, error.message);
        }
    }

    throw new Error(
        `AI explanation failed with all models. Last error: ${lastError?.message}`
    );
};


export const extractInvoiceDataFromText = async (invoiceText) => {

    const prompt = `
        You are an invoice data extraction assistant.

        Extract the following information from this invoice:

        1. Invoice number
        2. Invoice date
        3. Supplier name
        4. Currency
        5. Items with description, quantity, unit price and tax rate
        6. Total amount

        Rules:
        - Extract only information present in the invoice.
        - Never invent missing information.
        - Return null for unavailable values.
        - Do not calculate or modify financial values.
        - Preserve the values as printed in the invoice.

        INVOICE:
        ${invoiceText}
    `;

    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",

        contents: prompt,

        config: {
            responseMimeType: "application/json",

            responseJsonSchema: {
                type: "OBJECT",

                properties: {
                    invoiceNumber: {
                        type: ["STRING", "NULL"],
                    },

                    invoiceDate: {
                        type: ["STRING", "NULL"],
                    },

                    supplierName: {
                        type: ["STRING", "NULL"],
                    },

                    currency: {
                        type: ["STRING", "NULL"],
                    },

                    items: {
                        type: "ARRAY",

                        items: {
                            type: "OBJECT",

                            properties: {
                                description: {
                                    type: "STRING",
                                },

                                quantity: {
                                    type: ["NUMBER", "NULL"],
                                },

                                unitPrice: {
                                    type: ["NUMBER", "NULL"],
                                },

                                taxRate: {
                                    type: ["NUMBER", "NULL"],
                                },
                            },

                            required: [
                                "description",
                                "quantity",
                                "unitPrice",
                                "taxRate",
                            ],
                        },
                    },

                    totalAmount: {
                        type: ["NUMBER", "NULL"],
                    },
                },

                required: [
                    "invoiceNumber",
                    "invoiceDate",
                    "supplierName",
                    "currency",
                    "items",
                    "totalAmount",
                ],
            },
        },
    });

    return JSON.parse(response.text);
};
export const extractInvoiceDataFromPDF = async (filePath) => {
    console.log("Starting PDF invoice extraction...");

    // Read PDF
    const pdfBuffer = await fs.readFile(filePath);
    const base64PDF = pdfBuffer.toString("base64");

    const prompt = `
        You are an invoice data extraction assistant.

        Analyze the attached supplier invoice PDF.

        Extract:
        - Invoice number
        - Invoice date
        - Supplier name
        - Currency
        - Items with description, quantity, unit price and tax rate
        - Total amount

        Rules:
        - Extract only information visible in the document.
        - Never invent missing information.
        - Return null for unavailable values.
        - Do not calculate or modify financial values.
        - Preserve the printed values.
    `;

    // Structured output schema
    const responseSchema = {
        type: "OBJECT",

        properties: {
            invoiceNumber: {
                type: ["STRING", "NULL"],
            },

            invoiceDate: {
                type: ["STRING", "NULL"],
            },

            supplierName: {
                type: ["STRING", "NULL"],
            },

            currency: {
                type: ["STRING", "NULL"],
            },

            items: {
                type: "ARRAY",

                items: {
                    type: "OBJECT",

                    properties: {
                        description: {
                            type: "STRING",
                        },

                        quantity: {
                            type: ["NUMBER", "NULL"],
                        },

                        unitPrice: {
                            type: ["NUMBER", "NULL"],
                        },

                        taxRate: {
                            type: ["NUMBER", "NULL"],
                        },
                    },

                    required: [
                        "description",
                        "quantity",
                        "unitPrice",
                        "taxRate",
                    ],
                },
            },

            totalAmount: {
                type: ["NUMBER", "NULL"],
            },
        },

        required: [
            "invoiceNumber",
            "invoiceDate",
            "supplierName",
            "currency",
            "items",
            "totalAmount",
        ],
    };

    // Try primary model, then fallback model
    const models = [
    "gemini-3.5-flash-lite",
];

    let lastError;

    for (const model of models) {
        try {
            console.log(`Trying invoice extraction with ${model}...`);

            const response = await ai.models.generateContent({
                model,

                contents: [
                    {
                        text: prompt,
                    },
                    {
                        inlineData: {
                            mimeType: "application/pdf",
                            data: base64PDF,
                        },
                    },
                ],

                config: {
                    responseMimeType: "application/json",
                    responseJsonSchema: responseSchema,
                },
            });

            if (!response.text) {
                throw new Error(
                    `${model} returned an empty response.`
                );
            }

            const extractedData = JSON.parse(response.text);

            console.log(
                `Invoice extraction successful using ${model}.`
            );

            return extractedData;

        } catch (error) {
            lastError = error;

            console.error(
                `${model} extraction failed:`,
                error.message
            );
        }
    }

    throw new Error(
        `Invoice extraction failed with all available models. Last error: ${lastError?.message}`
    );
};