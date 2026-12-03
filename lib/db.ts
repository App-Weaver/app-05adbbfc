import "server-only";
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { runMigrations } from "./migrations.mjs";

let client: NeonQueryFunction<false, false> | null = null;
let ready: Promise<unknown> | null = null;

function getClient() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not configured");
    client = neon(url);
  }
  return client;
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const sql = getClient();
  if (!ready) {
    ready = runMigrations(sql).catch((err) => {
      ready = null;
      throw err;
    });
  }
  await ready;
  return (await sql.query(text, params)) as T[];
}

export async function queryOne<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}
