// App-owned schema migrations. Never touches the managed neon_auth schema.
// Each migration runs in a single transaction and is recorded in app_migrations.
export const migrations = [
  {
    id: "001_initial_schema",
    statements: [
      `CREATE TABLE IF NOT EXISTS bounded_contexts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        name text NOT NULL,
        description text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS bounded_contexts_user_idx ON bounded_contexts (user_id)`,
      `CREATE TABLE IF NOT EXISTS concepts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        kind text NOT NULL DEFAULT 'language' CHECK (kind IN ('language', 'cloud')),
        source_ecosystem text NOT NULL DEFAULT 'Ruby/Rails',
        source_term text NOT NULL,
        target_ecosystem text NOT NULL DEFAULT 'C#/.NET',
        target_term text NOT NULL,
        service_category text,
        summary text NOT NULL DEFAULT '',
        source_code text NOT NULL DEFAULT '',
        target_code text NOT NULL DEFAULT '',
        bounded_context_id uuid REFERENCES bounded_contexts (id) ON DELETE SET NULL,
        confidence smallint CHECK (confidence BETWEEN 1 AND 5),
        last_reviewed_at timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS concepts_user_idx ON concepts (user_id)`,
      `CREATE TABLE IF NOT EXISTS confidence_ratings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        concept_id uuid NOT NULL REFERENCES concepts (id) ON DELETE CASCADE,
        score smallint NOT NULL CHECK (score BETWEEN 1 AND 5),
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS confidence_ratings_user_idx ON confidence_ratings (user_id, created_at)`,
      `CREATE TABLE IF NOT EXISTS reflections (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        concept_id uuid NOT NULL REFERENCES concepts (id) ON DELETE CASCADE,
        category text NOT NULL DEFAULT 'bug' CHECK (category IN ('bug', 'config', 'gotcha', 'insight')),
        body text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS reflections_concept_idx ON reflections (concept_id)`,
      `CREATE TABLE IF NOT EXISTS test_scripts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        concept_id uuid NOT NULL REFERENCES concepts (id) ON DELETE CASCADE,
        title text NOT NULL,
        description text NOT NULL DEFAULT '',
        code text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS test_scripts_concept_idx ON test_scripts (concept_id)`,
      `CREATE TABLE IF NOT EXISTS glossary_terms (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        term text NOT NULL,
        definition text NOT NULL DEFAULT '',
        notes text NOT NULL DEFAULT '',
        bounded_context_id uuid REFERENCES bounded_contexts (id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS glossary_terms_user_idx ON glossary_terms (user_id)`,
      `CREATE TABLE IF NOT EXISTS term_relations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        from_term_id uuid NOT NULL REFERENCES glossary_terms (id) ON DELETE CASCADE,
        to_term_id uuid NOT NULL REFERENCES glossary_terms (id) ON DELETE CASCADE,
        relation text NOT NULL,
        note text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (from_term_id, to_term_id, relation)
      )`,
      `CREATE INDEX IF NOT EXISTS term_relations_user_idx ON term_relations (user_id)`,
      `CREATE TABLE IF NOT EXISTS checklists (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        title text NOT NULL,
        protocol text NOT NULL DEFAULT 'OIDC',
        description text NOT NULL DEFAULT '',
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS checklists_user_idx ON checklists (user_id)`,
      `CREATE TABLE IF NOT EXISTS checklist_items (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        checklist_id uuid NOT NULL REFERENCES checklists (id) ON DELETE CASCADE,
        position integer NOT NULL DEFAULT 0,
        text text NOT NULL,
        notes text NOT NULL DEFAULT '',
        done boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS checklist_items_checklist_idx ON checklist_items (checklist_id, position)`,
    ],
  },
  {
    id: "002_learning_path",
    statements: [
      `CREATE TABLE IF NOT EXISTS lesson_progress (
        user_id text NOT NULL,
        lesson_id text NOT NULL,
        quiz_score int,
        quiz_total int,
        quiz_passed boolean NOT NULL DEFAULT false,
        exercise_passed boolean NOT NULL DEFAULT false,
        completed_at timestamptz,
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (user_id, lesson_id)
      )`,
      `CREATE TABLE IF NOT EXISTS quiz_attempts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        lesson_id text NOT NULL,
        score int NOT NULL,
        total int NOT NULL,
        answers jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS quiz_attempts_user_lesson_idx ON quiz_attempts (user_id, lesson_id, created_at)`,
      `CREATE TABLE IF NOT EXISTS exercise_submissions (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text NOT NULL,
        lesson_id text NOT NULL,
        code text NOT NULL,
        passed boolean NOT NULL,
        results jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`,
      `CREATE INDEX IF NOT EXISTS exercise_submissions_user_lesson_idx ON exercise_submissions (user_id, lesson_id, created_at)`,
    ],
  },
];

/**
 * Applies pending migrations using a Neon serverless `sql` function.
 * @param {import("@neondatabase/serverless").NeonQueryFunction<false, false>} sql
 */
export async function runMigrations(sql) {
  await sql.query(
    `CREATE TABLE IF NOT EXISTS app_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`,
  );
  const rows = await sql.query(`SELECT id FROM app_migrations`);
  const applied = new Set(rows.map((r) => r.id));
  const pending = migrations.filter((m) => !applied.has(m.id));
  for (const m of pending) {
    await sql.transaction([
      sql.query(`SELECT pg_advisory_xact_lock(7426001)`),
      ...m.statements.map((s) => sql.query(s)),
      sql.query(`INSERT INTO app_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING`, [m.id]),
    ]);
  }
  return pending.map((m) => m.id);
}
