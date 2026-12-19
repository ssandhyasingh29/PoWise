import { Queue } from "bullmq";

import redisConnection from "../config/redis.js";

export const invoiceQueue = new Queue(
    "invoice-processing",
    {
        connection: redisConnection,

        defaultJobOptions: {
            attempts: 3,

            backoff: {
                type: "exponential",
                delay: 5000,
            },

            removeOnComplete: {
                count: 100,
            },

            removeOnFail: {
                count: 500,
            },
        },
    }
);

invoiceQueue.on("error", (error) => {
    console.error("Invoice queue error:", error.message);
});

console.log("Invoice processing queue initialized!");