-- Persist detailed reconciliation issues and link invoice lines to PO lines.
ALTER TABLE "Reconciliation"
ADD COLUMN "issues" JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE "InvoiceItem"
ADD COLUMN "purchaseOrderItemId" TEXT;

CREATE INDEX "InvoiceItem_purchaseOrderItemId_idx"
ON "InvoiceItem"("purchaseOrderItemId");

ALTER TABLE "InvoiceItem"
ADD CONSTRAINT "InvoiceItem_purchaseOrderItemId_fkey"
FOREIGN KEY ("purchaseOrderItemId")
REFERENCES "PurchaseOrderItem"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;
