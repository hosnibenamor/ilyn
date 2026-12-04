import { execSync } from "node:child_process";

export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? "postgres://ilyn:ilyn@localhost:5432/ilyn_test";
  execSync(`psql "${url}" -q -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"`, { stdio: "inherit" });
  execSync("npx tsx scripts/migrate.ts", { env: { ...process.env, DATABASE_URL: url }, stdio: "inherit" });
}
