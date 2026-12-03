export const SOURCE_ECOSYSTEMS = ["Ruby", "Rails", "AWS"] as const;
export const TARGET_ECOSYSTEMS = ["C#", ".NET", "ASP.NET Core", "Entity Framework Core", "Azure"] as const;
export const SERVICE_CATEGORIES = [
  "Identity",
  "Compute",
  "Data Platform",
  "Storage",
  "Networking",
  "Messaging & Events",
  "Monitoring & Observability",
  "DevOps & CI/CD",
  "Security & Secrets",
  "AI & Analytics",
  "Other",
] as const;
export const REFLECTION_CATEGORIES = ["bug", "config", "gotcha", "insight"] as const;
export const PROTOCOLS = ["OIDC", "OAuth 2.1 (Auth Code + PKCE)", "OAuth 2.1 (Client Credentials)", "SAML 2.0", "Other"] as const;
export const RELATION_SUGGESTIONS = [
  "depends on",
  "implements",
  "is registered in",
  "configures",
  "is part of",
  "produces",
  "consumes",
  "replaces",
  "is similar to",
];

export type Concept = {
  id: string;
  kind: "language" | "cloud";
  source_ecosystem: string;
  source_term: string;
  target_ecosystem: string;
  target_term: string;
  service_category: string | null;
  summary: string;
  source_code: string;
  target_code: string;
  bounded_context_id: string | null;
  context_name?: string | null;
  confidence: number | null;
  last_reviewed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type BoundedContext = { id: string; name: string; description: string; created_at: string };

export type GlossaryTerm = {
  id: string;
  term: string;
  definition: string;
  notes: string;
  bounded_context_id: string | null;
  context_name?: string | null;
};

export type TermRelation = {
  id: string;
  from_term_id: string;
  to_term_id: string;
  from_term: string;
  to_term: string;
  relation: string;
  note: string;
};

export type Checklist = { id: string; title: string; protocol: string; description: string; created_at: string };
export type ChecklistItem = { id: string; checklist_id: string; position: number; text: string; notes: string; done: boolean };
