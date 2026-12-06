import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "prisma/config";

// Prisma 7 ne charge plus les fichiers .env : on lit celui de Next en développement.
// Une variable déjà présente dans l'environnement (CI, hébergeur) garde la priorité.
if (existsSync(".env.local")) loadEnvFile(".env.local");

// DATABASE_URL n'est lu que par les migrations : `prisma generate` (lancé à chaque
// installation, y compris en CI) n'en a pas besoin.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL },
});
