CREATE TABLE "PriceSyncState" (
  "laptopId" TEXT NOT NULL,
  "attemptedAt" TIMESTAMP(3) NOT NULL,
  "succeededAt" TIMESTAMP(3),
  CONSTRAINT "PriceSyncState_pkey" PRIMARY KEY ("laptopId")
);
CREATE INDEX "PriceSyncState_attemptedAt_idx" ON "PriceSyncState"("attemptedAt");
