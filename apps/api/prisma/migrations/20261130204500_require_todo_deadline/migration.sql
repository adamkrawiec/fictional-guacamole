-- Todos without a deadline can't satisfy the new NOT NULL constraint, so they are removed
DELETE FROM "todos" WHERE "deadline" IS NULL;

-- AlterTable
ALTER TABLE "todos" ALTER COLUMN "deadline" SET NOT NULL;
