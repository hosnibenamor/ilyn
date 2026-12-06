/** Usage: npm run make:admin -- someone@example.com */
import { pool } from "../lib/db";

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("usage: npm run make:admin -- <email>");
  const r = await pool.query("UPDATE users SET role='admin' WHERE lower(email)=lower($1) RETURNING name", [email]);
  console.log(r.rowCount ? `${r.rows[0].name} is now an admin` : "no user with that email: sign up on the site first");
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
