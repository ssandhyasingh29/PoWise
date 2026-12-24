FROM node:22-bookworm-slim

# 2. Set the working directory
WORKDIR /app

# 3. Copy dependency files
COPY package*.json ./

# 4. Install dependencies
RUN npm ci

# 5. Copy backend source code
COPY . .

# 6. Set production environment
ENV NODE_ENV=production

# 7. Generate Prisma Client
RUN DATABASE_URL="postgresql://user:password@localhost:5432/powise" \
    npx prisma generate --config prisma7.config.ts

# 8. Remove development-only dependencies

# 9. Expose backend port
EXPOSE 5001

# 10. Start the backend
CMD ["sh", "-c", "node src/workers/invoice.worker.js & exec node src/server.js"]
