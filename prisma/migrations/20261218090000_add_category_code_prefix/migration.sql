-- RedefineTable
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Category" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "codePrefix" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

INSERT INTO "new_Category" (
    "id",
    "slug",
    "name",
    "codePrefix",
    "sortOrder",
    "createdAt",
    "updatedAt"
)
SELECT
    "id",
    "slug",
    "name",
    CASE "slug"
        WHEN 'atk' THEN 'ATK'
        WHEN 'kertas-arsip' THEN 'ARS'
        WHEN 'tinta-printer' THEN 'TNT'
        WHEN 'konsumsi-rapat' THEN 'KNS'
        WHEN 'kebersihan' THEN 'KBR'
        WHEN 'peralatan-kantor' THEN 'PRK'
        ELSE 'KTG' || "rowid"
    END,
    "sortOrder",
    "createdAt",
    "updatedAt"
FROM "Category";

DROP TABLE "Category";
ALTER TABLE "new_Category" RENAME TO "Category";
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");
CREATE UNIQUE INDEX "Category_codePrefix_key" ON "Category"("codePrefix");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
