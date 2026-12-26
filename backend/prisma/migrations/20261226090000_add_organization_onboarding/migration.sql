-- Add organization identity and onboarding support without removing existing data.
CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'ACTIVE', 'REJECTED');

ALTER TABLE "Organization"
ADD COLUMN "gstin" TEXT;

CREATE UNIQUE INDEX "Organization_gstin_key" ON "Organization"("gstin");

ALTER TABLE "User"
ADD COLUMN "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE';

CREATE TABLE "OrganizationJoinLink" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrganizationJoinLink_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "OrganizationJoinLink_tokenHash_key"
ON "OrganizationJoinLink"("tokenHash");

CREATE INDEX "OrganizationJoinLink_organizationId_revokedAt_idx"
ON "OrganizationJoinLink"("organizationId", "revokedAt");

CREATE INDEX "OrganizationJoinLink_expiresAt_idx"
ON "OrganizationJoinLink"("expiresAt");

ALTER TABLE "OrganizationJoinLink"
ADD CONSTRAINT "OrganizationJoinLink_organizationId_fkey"
FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
