import "server-only";
import { query } from "./db";
import type { BoundedContext, Concept, GlossaryTerm, TermRelation } from "./types";

const CONCEPT_COLS = `c.*, bc.name AS context_name`;

export function listContexts(userId: string) {
  return query<BoundedContext>(`SELECT id, name, description, created_at FROM bounded_contexts WHERE user_id=$1 ORDER BY name`, [userId]);
}

export type ConceptFilters = {
  q?: string;
  side?: "source" | "target" | "both";
  kind?: string;
  category?: string;
  context?: string;
};

export function searchConcepts(userId: string, f: ConceptFilters) {
  const where = ["c.user_id = $1"];
  const params: unknown[] = [userId];
  const q = f.q?.trim();
  if (q) {
    params.push(`%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`);
    const p = `$${params.length}`;
    const source = `(c.source_term ILIKE ${p} OR c.source_ecosystem ILIKE ${p} OR c.source_code ILIKE ${p})`;
    const target = `(c.target_term ILIKE ${p} OR c.target_ecosystem ILIKE ${p} OR c.target_code ILIKE ${p})`;
    if (f.side === "source") where.push(source);
    else if (f.side === "target") where.push(target);
    else where.push(`(${source} OR ${target} OR c.summary ILIKE ${p})`);
  }
  if (f.kind === "language" || f.kind === "cloud") {
    params.push(f.kind);
    where.push(`c.kind = $${params.length}`);
  }
  if (f.category) {
    params.push(f.category);
    where.push(`c.service_category = $${params.length}`);
  }
  if (f.context === "none") where.push(`c.bounded_context_id IS NULL`);
  else if (f.context) {
    params.push(f.context);
    where.push(`c.bounded_context_id::text = $${params.length}`);
  }
  return query<Concept>(
    `SELECT ${CONCEPT_COLS} FROM concepts c LEFT JOIN bounded_contexts bc ON bc.id = c.bounded_context_id
     WHERE ${where.join(" AND ")} ORDER BY c.updated_at DESC LIMIT 500`,
    params,
  );
}

export async function getConcept(userId: string, id: string) {
  const rows = await query<Concept>(
    `SELECT ${CONCEPT_COLS} FROM concepts c LEFT JOIN bounded_contexts bc ON bc.id = c.bounded_context_id WHERE c.id=$1 AND c.user_id=$2`,
    [id, userId],
  );
  return rows[0] ?? null;
}

// Spaced repetition intervals in days, indexed by confidence (1-5).
export const REVIEW_INTERVAL_DAYS = [0, 1, 2, 4, 7, 14];

export async function dailyReview(userId: string) {
  const due = await query<Concept & { is_due: boolean }>(
    `SELECT ${CONCEPT_COLS},
       (c.last_reviewed_at IS NULL OR c.confidence IS NULL OR
        c.last_reviewed_at + make_interval(days => (ARRAY[1,2,4,7,14])[c.confidence]) <= now()) AS is_due
     FROM concepts c LEFT JOIN bounded_contexts bc ON bc.id = c.bounded_context_id
     WHERE c.user_id = $1
     ORDER BY is_due DESC, c.confidence ASC NULLS FIRST, c.last_reviewed_at ASC NULLS FIRST, c.created_at ASC
     LIMIT 5`,
    [userId],
  );
  const dueOnes = due.filter((c) => c.is_due);
  if (dueOnes.length >= 3) return { items: dueOnes, dueCount: dueOnes.length };
  // Top up to at least 3 with the lowest-confidence concepts so there is always something to practice.
  return { items: due.slice(0, Math.max(3, dueOnes.length)), dueCount: dueOnes.length };
}

export function listTerms(userId: string, contextId?: string) {
  const params: unknown[] = [userId];
  let filter = "";
  if (contextId) {
    params.push(contextId);
    filter = `AND t.bounded_context_id = $2`;
  }
  return query<GlossaryTerm>(
    `SELECT t.*, bc.name AS context_name FROM glossary_terms t LEFT JOIN bounded_contexts bc ON bc.id = t.bounded_context_id
     WHERE t.user_id=$1 ${filter} ORDER BY lower(t.term)`,
    params,
  );
}

export function listRelations(userId: string, contextId?: string) {
  const params: unknown[] = [userId];
  let filter = "";
  if (contextId) {
    params.push(contextId);
    filter = `AND (f.bounded_context_id = $2 OR t.bounded_context_id = $2)`;
  }
  return query<TermRelation>(
    `SELECT r.id, r.from_term_id, r.to_term_id, r.relation, r.note, f.term AS from_term, t.term AS to_term
     FROM term_relations r JOIN glossary_terms f ON f.id = r.from_term_id JOIN glossary_terms t ON t.id = r.to_term_id
     WHERE r.user_id=$1 ${filter} ORDER BY lower(f.term), r.relation`,
    params,
  );
}
