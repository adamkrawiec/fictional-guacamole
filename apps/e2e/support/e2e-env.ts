import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { e2eDatabaseName } from "./e2e-database.ts";

const e2eDir = fileURLToPath(new URL("..", import.meta.url));

for (const file of [".env.e2e.local", ".env.e2e"]) {
  const path = `${e2eDir}${file}`;
  if (existsSync(path)) process.loadEnvFile(path);
}

export const databaseUrl = process.env.DATABASE_URL ?? "";
e2eDatabaseName(databaseUrl);

export const apiPort = 8100;
export const webPort = 5180;
export const apiUrl = `http://localhost:${apiPort}`;
export const webUrl = `http://localhost:${webPort}`;

export const apiDir = fileURLToPath(new URL("../../api/", import.meta.url));
export const webDir = fileURLToPath(new URL("../../web/", import.meta.url));
