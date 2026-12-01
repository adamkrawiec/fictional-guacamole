-- AlterTable
ALTER TABLE "todos" ADD COLUMN     "assigner_id" TEXT;

-- CreateIndex
CREATE INDEX "todos_assigner_id_idx" ON "todos"("assigner_id");

-- AddForeignKey
ALTER TABLE "todos" ADD CONSTRAINT "todos_assigner_id_fkey" FOREIGN KEY ("assigner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
