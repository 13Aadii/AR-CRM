import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

const envFile =
  process.env.APP_ENV === "staging"
    ? "apps/api/.env.staging"
    : "apps/api/.env";

dotenv.config({ path: envFile, override: true });

export default defineConfig({
  schema: "apps/api/prisma/schema.prisma",
  migrations: {
    path: "apps/api/prisma/migrations",
    seed: "tsx apps/api/prisma/seed.js",
  },
  datasource: {
    url: process.env.DATABASE_URL!,
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL!,
  },
});