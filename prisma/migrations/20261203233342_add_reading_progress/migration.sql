-- CreateTable
CREATE TABLE "ReadingProgress" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "pagesRead" INTEGER NOT NULL DEFAULT 0,
    "totalPages" INTEGER NOT NULL DEFAULT 682,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Scenario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "domainId" TEXT NOT NULL,
    "situation" TEXT NOT NULL,
    "constraints" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "referenceSolution" TEXT NOT NULL,
    "rubricNotes" TEXT NOT NULL,
    "pageRequired" INTEGER NOT NULL DEFAULT 1,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Scenario_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "Domain" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Scenario" ("constraints", "createdAt", "difficulty", "domainId", "id", "question", "referenceSolution", "rubricNotes", "situation", "slug", "title", "type") SELECT "constraints", "createdAt", "difficulty", "domainId", "id", "question", "referenceSolution", "rubricNotes", "situation", "slug", "title", "type" FROM "Scenario";
DROP TABLE "Scenario";
ALTER TABLE "new_Scenario" RENAME TO "Scenario";
CREATE UNIQUE INDEX "Scenario_slug_key" ON "Scenario"("slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
