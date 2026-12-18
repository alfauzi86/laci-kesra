-- RedefineTable
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_Item" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "minStock" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Item_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

INSERT INTO "new_Item" (
    "id",
    "code",
    "name",
    "nameKey",
    "categoryId",
    "unit",
    "stock",
    "minStock",
    "description",
    "isActive",
    "createdAt",
    "updatedAt"
)
SELECT
    "id",
    "code",
    "name",
    trim(
        replace(
            replace(
                replace(
                    replace(
                        replace(
                            replace(
                                replace(
                                    replace(
                                        replace(
                                            replace(
                                                replace(
                                                    replace(
                                                        replace(
                                                            replace(
                                                                replace(
                                                                    replace(
                                                                        replace(
                                                                            replace(
                                                                                replace(
                                                                                    lower("name"),
                                                                                    '.',
                                                                                    ' '
                                                                                ),
                                                                                ',',
                                                                                ' '
                                                                            ),
                                                                            '&',
                                                                            ' '
                                                                        ),
                                                                        '-',
                                                                        ' '
                                                                    ),
                                                                    '/',
                                                                    ' '
                                                                ),
                                                                '(',
                                                                ' '
                                                            ),
                                                            ')',
                                                            ' '
                                                        ),
                                                        '[',
                                                        ' '
                                                    ),
                                                    ']',
                                                    ' '
                                                ),
                                                ':',
                                                ' '
                                            ),
                                            ';',
                                            ' '
                                        ),
                                        '!',
                                        ' '
                                    ),
                                    '?',
                                    ' '
                                ),
                                '"',
                                ' '
                            ),
                            '''',
                            ' '
                        ),
                        '_',
                        ' '
                    ),
                    '  ',
                    ' '
                ),
                '  ',
                ' '
            ),
            '  ',
            ' '
        )
    ),
    "categoryId",
    "unit",
    "stock",
    "minStock",
    "description",
    "isActive",
    "createdAt",
    "updatedAt"
FROM "Item";

DROP TABLE "Item";
ALTER TABLE "new_Item" RENAME TO "Item";
CREATE UNIQUE INDEX "Item_code_key" ON "Item"("code");
CREATE UNIQUE INDEX "Item_categoryId_nameKey_key" ON "Item"("categoryId", "nameKey");
CREATE INDEX "Item_categoryId_idx" ON "Item"("categoryId");
CREATE INDEX "Item_isActive_idx" ON "Item"("isActive");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
