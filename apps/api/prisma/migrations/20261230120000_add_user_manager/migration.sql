-- AlterTable
ALTER TABLE "users" ADD COLUMN     "manager" BOOLEAN NOT NULL DEFAULT false;

UPDATE "users" SET "manager" = true
WHERE EXISTS (SELECT 1 FROM "teams" WHERE "teams"."manager_id" = "users"."id");
