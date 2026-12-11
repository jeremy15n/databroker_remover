-- AlterTable
ALTER TABLE "User" ADD COLUMN "sessionToken" TEXT;

-- CreateTable
CREATE TABLE "ExposureScan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "sfScanId" TEXT NOT NULL,
    "targetKind" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExposureScan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
