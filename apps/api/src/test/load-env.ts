import dotenv from "dotenv";
import { testDatabaseName } from "./test-database";

dotenv.config({ path: [".env.test.local", ".env.test"], quiet: true });

testDatabaseName(process.env.DATABASE_URL);
