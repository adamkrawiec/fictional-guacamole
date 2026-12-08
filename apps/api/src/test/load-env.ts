import dotenv from "dotenv";

dotenv.config({ path: [".env.test.local", ".env.test"], quiet: true });

if (!process.env.DATABASE_URL?.includes("_test")) {
  throw new Error(`Refusing to run tests against a non-test database: ${process.env.DATABASE_URL}`);
}
