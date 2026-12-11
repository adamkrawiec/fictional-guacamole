-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- DropIndex
DROP INDEX "todos_user_id_idx";

-- CreateIndex
CREATE INDEX "todos_title_idx" ON "todos" USING GIN ("title" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "todos_user_id_created_at_id_idx" ON "todos"("user_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "todos_created_at_id_idx" ON "todos"("created_at", "id");

-- CreateIndex
CREATE INDEX "todos_deadline_idx" ON "todos"("deadline") WHERE (completed_at IS NULL);
