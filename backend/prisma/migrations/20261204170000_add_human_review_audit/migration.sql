CREATE TYPE "ReviewDecisionType" AS ENUM ('APPROVE', 'REJECT');

CREATE TABLE "ReviewDecision" (
    "id" TEXT NOT NULL,
    "decision" "ReviewDecisionType" NOT NULL,
    "remarks" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReviewDecision_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ReviewDecision_invoiceId_createdAt_idx" ON "ReviewDecision"("invoiceId", "createdAt");
CREATE INDEX "ReviewDecision_reviewerId_createdAt_idx" ON "ReviewDecision"("reviewerId", "createdAt");

ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ReviewDecision" ADD CONSTRAINT "ReviewDecision_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
