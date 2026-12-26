import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

// Gives one test file its own empty database, built from the committed migrations.
// Call it BEFORE importing the app (db.js reads DATABASE_URL when it is imported).
export function useTestDatabase(name) {
  const file = `prisma/test-${name}.db`;
  for (const f of [file, `${file}-journal`]) rmSync(f, { force: true });

  process.env.DATABASE_URL = `file:./${file}`;
  execSync("npx prisma migrate deploy", { env: process.env, stdio: "pipe" });
}