/*
  Warnings:

  - A unique constraint covering the columns `[organizationId,grnNumber]` on the table `GoodsReceipt` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "GoodsReceipt_organizationId_grnNumber_key" ON "GoodsReceipt"("organizationId", "grnNumber");
