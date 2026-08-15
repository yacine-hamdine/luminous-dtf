-- CreateIndex
CREATE INDEX "DTFRoll_active_name_idx" ON "DTFRoll"("active", "name");

-- CreateIndex
CREATE INDEX "Garment_active_name_idx" ON "Garment"("active", "name");

-- CreateIndex
CREATE INDEX "GarmentColorVariant_garmentId_idx" ON "GarmentColorVariant"("garmentId");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");

-- CreateIndex
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- CreateIndex
CREATE INDEX "OrderItem_garmentColorVariantId_idx" ON "OrderItem"("garmentColorVariantId");

-- CreateIndex
CREATE INDEX "OrderItem_dtfRollId_idx" ON "OrderItem"("dtfRollId");
