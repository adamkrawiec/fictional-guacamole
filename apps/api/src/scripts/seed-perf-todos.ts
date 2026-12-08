import "../env";
import { prisma } from "../db/prisma";

const USERS = Number(process.env.SEED_USERS ?? 1000);
const TODOS = Number(process.env.SEED_TODOS ?? 10000);
const CHUNK = 1000;
const DAY = 24 * 60 * 60 * 1000;

const verbs = ["Buy", "Walk", "File", "Plan", "Call", "Fix", "Write", "Clean", "Book", "Review"];
const nouns = [
  "milk",
  "dog",
  "taxes",
  "trip",
  "mom",
  "bike",
  "report",
  "kitchen",
  "flights",
  "code",
];

function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32;
    return state / 2 ** 32;
  };
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to seed performance data in production");
    process.exitCode = 1;
    return;
  }

  const next = random(42);
  const pick = <T>(items: T[]) => items[Math.floor(next() * items.length)];
  const run = Date.now();
  const now = Date.now();

  const users = Array.from({ length: USERS }, (_, i) => ({
    id: `perf-${run}-${i}`,
    name: `Perf user ${i}`,
    email: `perf-${run}-${i}@example.com`,
  }));
  await prisma.user.createMany({ data: users });

  for (let start = 0; start < TODOS; start += CHUNK) {
    const data = Array.from({ length: Math.min(CHUNK, TODOS - start) }, (_, offset) => {
      const i = start + offset;
      const createdAt = new Date(now - next() * 365 * DAY);
      const deadline = new Date(createdAt.getTime() + next() * 90 * DAY);
      const completed = next() < 0.4;
      const completedAt = completed
        ? new Date(Math.min(now, createdAt.getTime() + next() * 60 * DAY))
        : null;
      return {
        title: `${pick(verbs)} ${pick(nouns)} ${i}`,
        userId: users[i % USERS].id,
        createdAt,
        deadline,
        completedAt,
      };
    });
    await prisma.todo.createMany({ data });
  }

  console.log(`Seeded ${USERS} users and ${TODOS} todos (run ${run})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
