ALTER TABLE "Reconciliation"
ADD COLUMN "aiExplanation" JSONB,
ADD COLUMN "aiExplainedAt" TIMESTAMP(3);
