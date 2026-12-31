-- CreateEnum
CREATE TYPE "TodoReminderKind" AS ENUM ('starts_today');

-- CreateTable
CREATE TABLE "todo_reminders" (
    "id" SERIAL NOT NULL,
    "todo_id" INTEGER NOT NULL,
    "kind" "TodoReminderKind" NOT NULL,
    "for_date" TIMESTAMP(3) NOT NULL,
    "fired_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "todo_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "todo_reminders_todo_id_kind_for_date_key" ON "todo_reminders"("todo_id", "kind", "for_date");

-- CreateIndex
CREATE INDEX "todos_starts_at_idx" ON "todos"("starts_at") WHERE (completed_at IS NULL);

-- AddForeignKey
ALTER TABLE "todo_reminders" ADD CONSTRAINT "todo_reminders_todo_id_fkey" FOREIGN KEY ("todo_id") REFERENCES "todos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
