import { z } from "zod";

export const invoiceExtractionSchema = z.object({

    invoiceNumber: z.string().nullable(),

    invoiceDate: z.string().nullable(),

    supplierName: z.string().nullable(),

    currency: z.string().nullable(),

    items: z.array(
        z.object({

            description: z.string().min(1),

            quantity: z.number()
                .positive()
                .nullable(),

            unitPrice: z.number()
                .nonnegative()
                .nullable(),

            taxRate: z.number()
                .min(0)
                .max(100)
                .nullable(),

        })
    ).min(1),

    totalAmount: z.number()
        .nonnegative()
        .nullable(),

});