import "dotenv/config";

import app from "./app.js";
import prisma from "./config/db.js";

const PORT = process.env.PORT || 5001;

const startServer = async () => {
    try {
        await prisma.$connect();

        console.log("PostgreSQL connected successfully!");

        app.listen(PORT, () => {
            console.log(`PoWise server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Database connection failed:", error);
        process.exit(1);
    }
};

startServer();