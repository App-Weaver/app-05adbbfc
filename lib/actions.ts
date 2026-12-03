"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isUuid, query, queryOne } from "./db";
import { requireUser } from "./session";
import { PROTOCOLS, REFLECTION_CATEGORIES, SERVICE_CATEGORIES } from "./types";
import { templateFor } from "./templates";
import { seedStarterPack } from "./seed";

function str(fd: FormData, key: string, max = 20000) {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function refresh() {
  revalidatePath("/", "layout");
}

async function ownedContextId(userId: string, value: string): Promise<string | null> {
  if (!isUuid(value)) return null;
  const row = await queryOne<{ id: string }>(`SELECT id FROM bounded_contexts WHERE id = $1 AND user_id = $2`, [value, userId]);
  return row?.id ?? null;
}

async function assertConcept(userId: string, id: string) {
  if (!isUuid(id)) throw new Error("Invalid concept");
  const row = await queryOne(`SELECT id FROM concepts WHERE id = $1 AND user_id = $2`, [id, userId]);
  if (!row) throw new Error("Concept not found");
}

function conceptFields(fd: FormData) {
  const kind = str(fd, "kind") === "cloud" ? "cloud" : "language";
  const category = str(fd, "service_category");
  return {
    kind,
    source_ecosystem: str(fd, "source_ecosystem", 60) || (kind === "cloud" ? "AWS" : "Rails"),
    source_term: str(fd, "source_term", 200),
    target_ecosystem: str(fd, "target_ecosystem", 60) || (kind === "cloud" ? "Azure" : ".NET"),
    target_term: str(fd, "target_term", 200),
    service_category: (SERVICE_CATEGORIES as readonly string[]).includes(category) ? category : null,
    summary: str(fd, "summary"),
    source_code: str(fd, "source_code"),
    target_code: str(fd, "target_code"),
  };
}

// ---------- Concepts ----------
export async function createConcept(fd: FormData) {
  const user = await requireUser();
  const f = conceptFields(fd);
  if (!f.source_term || !f.target_term) throw new Error("Both source and target terms are required");
  const ctx = await ownedContextId(user.id, str(fd, "bounded_context_id"));
  const row = await queryOne<{ id: string }>(
    `INSERT INTO concepts (user_id, kind, source_ecosystem, source_term, target_ecosystem, target_term, service_category, summary, source_code, target_code, bounded_context_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [user.id, f.kind, f.source_ecosystem, f.source_term, f.target_ecosystem, f.target_term, f.service_category, f.summary, f.source_code, f.target_code, ctx],
  );
  refresh();
  redirect(`/concepts/${row!.id}`);
}

export async function updateConcept(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  await assertConcept(user.id, id);
  const f = conceptFields(fd);
  if (!f.source_term || !f.target_term) throw new Error("Both source and target terms are required");
  const ctx = await ownedContextId(user.id, str(fd, "bounded_context_id"));
  await query(
    `UPDATE concepts SET kind=$3, source_ecosystem=$4, source_term=$5, target_ecosystem=$6, target_term=$7, service_category=$8,
       summary=$9, source_code=$10, target_code=$11, bounded_context_id=$12, updated_at=now()
     WHERE id=$1 AND user_id=$2`,
    [id, user.id, f.kind, f.source_ecosystem, f.source_term, f.target_ecosystem, f.target_term, f.service_category, f.summary, f.source_code, f.target_code, ctx],
  );
  refresh();
  redirect(`/concepts/${id}`);
}

export async function deleteConcept(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`DELETE FROM concepts WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
  redirect("/concepts");
}

export async function rateConcept(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "concept_id");
  const score = Number(str(fd, "score"));
  if (!Number.isInteger(score) || score < 1 || score > 5) throw new Error("Score must be 1-5");
  await assertConcept(user.id, id);
  await query(`INSERT INTO confidence_ratings (user_id, concept_id, score) VALUES ($1,$2,$3)`, [user.id, id, score]);
  await query(`UPDATE concepts SET confidence=$3, last_reviewed_at=now() WHERE id=$1 AND user_id=$2`, [id, user.id, score]);
  refresh();
}

// ---------- Reflections & test scripts ----------
export async function addReflection(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "concept_id");
  await assertConcept(user.id, id);
  const body = str(fd, "body");
  const cat = str(fd, "category");
  if (!body) return;
  await query(`INSERT INTO reflections (user_id, concept_id, category, body) VALUES ($1,$2,$3,$4)`, [
    user.id,
    id,
    (REFLECTION_CATEGORIES as readonly string[]).includes(cat) ? cat : "bug",
    body,
  ]);
  refresh();
}

export async function deleteReflection(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`DELETE FROM reflections WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
}

export async function addTestScript(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "concept_id");
  await assertConcept(user.id, id);
  const title = str(fd, "title", 200);
  if (!title) return;
  await query(`INSERT INTO test_scripts (user_id, concept_id, title, description, code) VALUES ($1,$2,$3,$4,$5)`, [
    user.id,
    id,
    title,
    str(fd, "description"),
    str(fd, "code", 100000),
  ]);
  refresh();
}

export async function deleteTestScript(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`DELETE FROM test_scripts WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
}

// ---------- Bounded contexts ----------
export async function createContext(fd: FormData) {
  const user = await requireUser();
  const name = str(fd, "name", 120);
  if (!name) return;
  await query(`INSERT INTO bounded_contexts (user_id, name, description) VALUES ($1,$2,$3)`, [user.id, name, str(fd, "description")]);
  refresh();
}

export async function updateContext(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const name = str(fd, "name", 120);
  if (!isUuid(id) || !name) return;
  await query(`UPDATE bounded_contexts SET name=$3, description=$4 WHERE id=$1 AND user_id=$2`, [id, user.id, name, str(fd, "description")]);
  refresh();
}

export async function deleteContext(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`DELETE FROM bounded_contexts WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
  redirect("/contexts");
}

// ---------- Glossary ----------
export async function createTerm(fd: FormData) {
  const user = await requireUser();
  const term = str(fd, "term", 200);
  if (!term) return;
  const ctx = await ownedContextId(user.id, str(fd, "bounded_context_id"));
  await query(`INSERT INTO glossary_terms (user_id, term, definition, notes, bounded_context_id) VALUES ($1,$2,$3,$4,$5)`, [
    user.id,
    term,
    str(fd, "definition"),
    str(fd, "notes"),
    ctx,
  ]);
  refresh();
}

export async function updateTerm(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const term = str(fd, "term", 200);
  if (!isUuid(id) || !term) return;
  const ctx = await ownedContextId(user.id, str(fd, "bounded_context_id"));
  await query(
    `UPDATE glossary_terms SET term=$3, definition=$4, notes=$5, bounded_context_id=$6, updated_at=now() WHERE id=$1 AND user_id=$2`,
    [id, user.id, term, str(fd, "definition"), str(fd, "notes"), ctx],
  );
  refresh();
  redirect("/glossary");
}

export async function deleteTerm(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`DELETE FROM glossary_terms WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
}

export async function addRelation(fd: FormData) {
  const user = await requireUser();
  const from = str(fd, "from_term_id");
  const to = str(fd, "to_term_id");
  const relation = str(fd, "relation", 80) || "relates to";
  if (!isUuid(from) || !isUuid(to) || from === to) return;
  const owned = await query(`SELECT id FROM glossary_terms WHERE user_id=$1 AND id = ANY($2::uuid[])`, [user.id, [from, to]]);
  if (owned.length !== 2) throw new Error("Terms not found");
  await query(
    `INSERT INTO term_relations (user_id, from_term_id, to_term_id, relation, note) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (from_term_id, to_term_id, relation) DO UPDATE SET note = EXCLUDED.note`,
    [user.id, from, to, relation, str(fd, "note", 500)],
  );
  refresh();
}

export async function deleteRelation(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`DELETE FROM term_relations WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
}

// ---------- Checklists ----------
export async function createChecklist(fd: FormData) {
  const user = await requireUser();
  const protocolInput = str(fd, "protocol");
  const protocol = (PROTOCOLS as readonly string[]).includes(protocolInput) ? protocolInput : "Other";
  const tpl = str(fd, "use_template") === "on" ? templateFor(protocol) : null;
  const title = str(fd, "title", 200) || tpl?.title;
  if (!title) return;
  const row = await queryOne<{ id: string }>(
    `INSERT INTO checklists (user_id, title, protocol, description) VALUES ($1,$2,$3,$4) RETURNING id`,
    [user.id, title, protocol, str(fd, "description") || tpl?.description || ""],
  );
  if (tpl) {
    await query(
      `INSERT INTO checklist_items (user_id, checklist_id, position, text)
       SELECT $1, $2, ord, step FROM unnest($3::text[]) WITH ORDINALITY AS t(step, ord)`,
      [user.id, row!.id, tpl.steps],
    );
  }
  refresh();
  redirect(`/checklists/${row!.id}`);
}

export async function deleteChecklist(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`DELETE FROM checklists WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
  redirect("/checklists");
}

export async function addChecklistItem(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "checklist_id");
  const text = str(fd, "text", 1000);
  if (!isUuid(id) || !text) return;
  const owned = await queryOne(`SELECT id FROM checklists WHERE id=$1 AND user_id=$2`, [id, user.id]);
  if (!owned) throw new Error("Checklist not found");
  await query(
    `INSERT INTO checklist_items (user_id, checklist_id, position, text, notes)
     VALUES ($1, $2, COALESCE((SELECT MAX(position) FROM checklist_items WHERE checklist_id=$2), 0) + 1, $3, $4)`,
    [user.id, id, text, str(fd, "notes")],
  );
  await query(`UPDATE checklists SET updated_at=now() WHERE id=$1`, [id]);
  refresh();
}

export async function toggleChecklistItem(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`UPDATE checklist_items SET done = NOT done WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
}

export async function updateChecklistItem(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const text = str(fd, "text", 1000);
  if (!isUuid(id) || !text) return;
  await query(`UPDATE checklist_items SET text=$3, notes=$4 WHERE id=$1 AND user_id=$2`, [id, user.id, text, str(fd, "notes")]);
  refresh();
}

export async function moveChecklistItem(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  const dir = str(fd, "dir") === "up" ? "up" : "down";
  if (!isUuid(id)) return;
  const item = await queryOne<{ checklist_id: string; position: number }>(
    `SELECT checklist_id, position FROM checklist_items WHERE id=$1 AND user_id=$2`,
    [id, user.id],
  );
  if (!item) return;
  const neighbor = await queryOne<{ id: string; position: number }>(
    dir === "up"
      ? `SELECT id, position FROM checklist_items WHERE checklist_id=$1 AND position < $2 ORDER BY position DESC LIMIT 1`
      : `SELECT id, position FROM checklist_items WHERE checklist_id=$1 AND position > $2 ORDER BY position ASC LIMIT 1`,
    [item.checklist_id, item.position],
  );
  if (!neighbor) return;
  await query(
    `UPDATE checklist_items SET position = CASE WHEN id=$1 THEN $2::int ELSE $3::int END WHERE id IN ($1, $4) AND user_id=$5`,
    [id, neighbor.position, item.position, neighbor.id, user.id],
  );
  refresh();
}

export async function deleteChecklistItem(fd: FormData) {
  const user = await requireUser();
  const id = str(fd, "id");
  if (isUuid(id)) await query(`DELETE FROM checklist_items WHERE id=$1 AND user_id=$2`, [id, user.id]);
  refresh();
}

// ---------- Starter pack ----------
export async function loadStarterPack() {
  const user = await requireUser();
  await seedStarterPack(user.id);
  refresh();
  redirect("/dashboard");
}
