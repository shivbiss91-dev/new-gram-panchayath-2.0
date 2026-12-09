-- AlterTable
ALTER TABLE "users" ADD COLUMN "department" TEXT;

-- CreateTable
CREATE TABLE "supporting_evidence" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "complaintId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "imageUrl" TEXT,
    "explanation" TEXT NOT NULL,
    "observedAt" DATETIME NOT NULL,
    "landmark" TEXT,
    "latitude" REAL,
    "longitude" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "supporting_evidence_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "complaints" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "supporting_evidence_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "field_inspections" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "complaintId" TEXT NOT NULL,
    "assignedById" TEXT NOT NULL,
    "staffId" TEXT NOT NULL,
    "assignmentNotes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ASSIGNED',
    "finding" TEXT,
    "inspectionNotes" TEXT,
    "photoUrl" TEXT,
    "latitude" REAL,
    "longitude" REAL,
    "inspectedAt" DATETIME,
    "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "field_inspections_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "complaints" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "field_inspections_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "field_inspections_staffId_fkey" FOREIGN KEY ("staffId") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "verification_decisions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "complaintId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "resultingStatus" TEXT NOT NULL,
    "remarks" TEXT NOT NULL,
    "inspectionId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "verification_decisions_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "complaints" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "verification_decisions_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_complaint_votes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "complaintId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "responseType" TEXT NOT NULL DEFAULT 'I_FACE_THIS_TOO',
    "isLegacy" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "complaint_votes_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "complaints" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "complaint_votes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_complaint_votes" ("complaintId", "createdAt", "id", "userId", "responseType", "isLegacy", "updatedAt") SELECT "complaintId", "createdAt", "id", "userId", 'I_FACE_THIS_TOO', true, "createdAt" FROM "complaint_votes";
DROP TABLE "complaint_votes";
ALTER TABLE "new_complaint_votes" RENAME TO "complaint_votes";
CREATE INDEX "complaint_votes_complaintId_idx" ON "complaint_votes"("complaintId");
CREATE INDEX "complaint_votes_userId_idx" ON "complaint_votes"("userId");
CREATE INDEX "complaint_votes_responseType_idx" ON "complaint_votes"("responseType");
CREATE UNIQUE INDEX "complaint_votes_complaintId_userId_key" ON "complaint_votes"("complaintId", "userId");
CREATE TABLE "new_complaints" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "complaintNumber" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "latitude" REAL,
    "longitude" REAL,
    "imageUrl" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "verificationStatus" TEXT NOT NULL DEFAULT 'AWAITING_COMMUNITY_INPUT',
    "officialVerificationOutcome" TEXT,
    "officialVerifiedAt" DATETIME,
    "officialVerifiedById" TEXT,
    "assignedDepartment" TEXT,
    "assignedStaff" TEXT,
    "submittedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "resolvedAt" DATETIME,
    CONSTRAINT "complaints_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_complaints" ("assignedDepartment", "assignedStaff", "category", "complaintNumber", "description", "id", "imageUrl", "latitude", "location", "longitude", "priority", "resolvedAt", "status", "submittedAt", "title", "updatedAt", "userId") SELECT "assignedDepartment", "assignedStaff", "category", "complaintNumber", "description", "id", "imageUrl", "latitude", "location", "longitude", "priority", "resolvedAt", "status", "submittedAt", "title", "updatedAt", "userId" FROM "complaints";
DROP TABLE "complaints";
ALTER TABLE "new_complaints" RENAME TO "complaints";
CREATE UNIQUE INDEX "complaints_complaintNumber_key" ON "complaints"("complaintNumber");
CREATE INDEX "complaints_userId_idx" ON "complaints"("userId");
CREATE INDEX "complaints_status_idx" ON "complaints"("status");
CREATE INDEX "complaints_priority_idx" ON "complaints"("priority");
CREATE INDEX "complaints_verificationStatus_idx" ON "complaints"("verificationStatus");
CREATE INDEX "complaints_category_idx" ON "complaints"("category");
CREATE INDEX "complaints_submittedAt_idx" ON "complaints"("submittedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "supporting_evidence_complaintId_idx" ON "supporting_evidence"("complaintId");

-- CreateIndex
CREATE INDEX "supporting_evidence_userId_idx" ON "supporting_evidence"("userId");

-- CreateIndex
CREATE INDEX "supporting_evidence_createdAt_idx" ON "supporting_evidence"("createdAt");

-- CreateIndex
CREATE INDEX "field_inspections_complaintId_idx" ON "field_inspections"("complaintId");

-- CreateIndex
CREATE INDEX "field_inspections_staffId_idx" ON "field_inspections"("staffId");

-- CreateIndex
CREATE INDEX "field_inspections_status_idx" ON "field_inspections"("status");

-- CreateIndex
CREATE INDEX "verification_decisions_complaintId_idx" ON "verification_decisions"("complaintId");

-- CreateIndex
CREATE INDEX "verification_decisions_adminId_idx" ON "verification_decisions"("adminId");

-- CreateIndex
CREATE INDEX "verification_decisions_createdAt_idx" ON "verification_decisions"("createdAt");

-- Non-destructive post-migration state sync for existing complaints with >= 3 legacy votes
UPDATE "complaints"
SET "verificationStatus" = 'COMMUNITY_CORROBORATED'
WHERE (
  SELECT COUNT(*)
  FROM "complaint_votes"
  WHERE "complaint_votes"."complaintId" = "complaints"."id"
) >= 3;
