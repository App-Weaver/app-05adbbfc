import { neon } from "@neondatabase/serverless";
import { runMigrations } from "../lib/migrations.mjs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("[migrate] DATABASE_URL not set; skipping (migrations also run lazily at runtime).");
  process.exit(0);
}

try {
  const applied = await runMigrations(neon(url));
  console.log(applied.length ? `[migrate] applied: ${applied.join(", ")}` : "[migrate] schema up to date");
} catch (err) {
  console.error("[migrate] failed; runtime will retry:", err instanceof Error ? err.message : err);
  if (process.env.MIGRATE_STRICT === "1") process.exit(1);
}
