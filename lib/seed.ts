import "server-only";
import { query, queryOne } from "./db";

const fence = (lang: string, code: string) => "```" + lang + "\n" + code.trim() + "\n```";

const CONTEXTS = [
  { name: "Identity & Access", description: "Authentication, authorization, tokens and user identity." },
  { name: "Data Persistence", description: "ORMs, migrations, querying and storage of domain data." },
  { name: "Web API", description: "HTTP pipeline, routing, controllers and dependency injection." },
  { name: "Cloud Infrastructure", description: "Hosting, compute, networking and managed services." },
];

type SeedConcept = {
  kind: "language" | "cloud";
  source_ecosystem: string;
  source_term: string;
  target_ecosystem: string;
  target_term: string;
  service_category?: string;
  summary: string;
  source_code?: string;
  target_code?: string;
  context: string;
};

const CONCEPTS: SeedConcept[] = [
  {
    kind: "language",
    source_ecosystem: "Rails",
    source_term: "ActiveRecord model",
    target_ecosystem: "Entity Framework Core",
    target_term: "Entity + DbContext",
    summary: "EF Core separates the **entity** (a POCO) from the **DbContext** (unit of work). There is no implicit attribute magic — properties are declared.",
    source_code: fence("ruby", `class Post < ApplicationRecord\n  belongs_to :author\n  validates :title, presence: true\nend`),
    target_code: fence("csharp", `public class Post\n{\n    public int Id { get; set; }\n    [Required] public string Title { get; set; } = "";\n    public int AuthorId { get; set; }\n    public Author Author { get; set; } = null!;\n}\n\npublic class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)\n{\n    public DbSet<Post> Posts => Set<Post>();\n}`),
    context: "Data Persistence",
  },
  {
    kind: "language",
    source_ecosystem: "Rails",
    source_term: "rails db:migrate",
    target_ecosystem: "Entity Framework Core",
    target_term: "dotnet ef migrations add / database update",
    summary: "Migrations are generated from the model diff rather than hand-written DSL.",
    source_code: fence("bash", `bin/rails generate migration AddSlugToPosts slug:string\nbin/rails db:migrate`),
    target_code: fence("bash", `dotnet ef migrations add AddSlugToPosts\ndotnet ef database update`),
    context: "Data Persistence",
  },
  {
    kind: "language",
    source_ecosystem: "Rails",
    source_term: "ActionController",
    target_ecosystem: "ASP.NET Core",
    target_term: "ApiController / Minimal APIs",
    summary: "Controllers are discovered by attribute routing; Minimal APIs map lambdas directly to routes.",
    source_code: fence("ruby", `class PostsController < ApplicationController\n  def show\n    render json: Post.find(params[:id])\n  end\nend`),
    target_code: fence("csharp", `app.MapGet("/posts/{id:int}", async (int id, AppDbContext db) =>\n    await db.Posts.FindAsync(id) is { } post ? Results.Ok(post) : Results.NotFound());`),
    context: "Web API",
  },
  {
    kind: "language",
    source_ecosystem: "Ruby",
    source_term: "Enumerable#map / #select",
    target_ecosystem: "C#",
    target_term: "LINQ Select / Where",
    summary: "LINQ is lazily evaluated; call `ToList()` to materialize. Against EF Core it translates to SQL.",
    source_code: fence("ruby", `names = users.select(&:active?).map(&:name)`),
    target_code: fence("csharp", `var names = users.Where(u => u.IsActive).Select(u => u.Name).ToList();`),
    context: "Web API",
  },
  {
    kind: "language",
    source_ecosystem: "Rails",
    source_term: "Rack middleware",
    target_ecosystem: "ASP.NET Core",
    target_term: "Middleware pipeline (app.Use…)",
    summary: "Order matters: `UseAuthentication` must come before `UseAuthorization`.",
    context: "Web API",
  },
  {
    kind: "language",
    source_ecosystem: "Rails",
    source_term: "Devise / OmniAuth",
    target_ecosystem: "ASP.NET Core",
    target_term: "ASP.NET Core Identity / Microsoft.Identity.Web",
    summary: "Identity handles local accounts; Microsoft.Identity.Web wires up Entra ID / B2C via OIDC.",
    context: "Identity & Access",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "Amazon Cognito",
    target_ecosystem: "Azure",
    target_term: "Azure AD B2C / Entra External ID",
    service_category: "Identity",
    summary: "Customer identity with user flows (B2C) or custom policies; issues OIDC tokens.",
    context: "Identity & Access",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "IAM",
    target_ecosystem: "Azure",
    target_term: "Entra ID + Azure RBAC",
    service_category: "Identity",
    summary: "Role assignments are scoped to management group / subscription / resource group / resource.",
    context: "Identity & Access",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "Amazon RDS (PostgreSQL)",
    target_ecosystem: "Azure",
    target_term: "Azure Database for PostgreSQL – Flexible Server",
    service_category: "Data Platform",
    summary: "Managed Postgres; or Azure SQL Database for the SQL Server-native path with EF Core.",
    context: "Data Persistence",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "Amazon S3",
    target_ecosystem: "Azure",
    target_term: "Azure Blob Storage",
    service_category: "Storage",
    summary: "Buckets → containers inside a storage account. Use SAS tokens instead of presigned URLs.",
    context: "Cloud Infrastructure",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "AWS Lambda",
    target_ecosystem: "Azure",
    target_term: "Azure Functions",
    service_category: "Compute",
    summary: "Triggers and bindings replace event source mappings. Isolated worker model for .NET 8+.",
    context: "Cloud Infrastructure",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "Elastic Beanstalk / ECS",
    target_ecosystem: "Azure",
    target_term: "Azure App Service / Container Apps",
    service_category: "Compute",
    summary: "App Service for PaaS web apps, Container Apps for serverless containers.",
    context: "Cloud Infrastructure",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "SQS / SNS",
    target_ecosystem: "Azure",
    target_term: "Service Bus queues / topics",
    service_category: "Messaging & Events",
    summary: "Service Bus offers sessions, dead-lettering and topics with subscriptions.",
    context: "Cloud Infrastructure",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "Secrets Manager",
    target_ecosystem: "Azure",
    target_term: "Azure Key Vault",
    service_category: "Security & Secrets",
    summary: "Access via Managed Identity + `DefaultAzureCredential`.",
    context: "Cloud Infrastructure",
  },
  {
    kind: "cloud",
    source_ecosystem: "AWS",
    source_term: "CloudWatch",
    target_ecosystem: "Azure",
    target_term: "Azure Monitor / Application Insights",
    service_category: "Monitoring & Observability",
    summary: "App Insights gives distributed tracing out of the box with OpenTelemetry.",
    context: "Cloud Infrastructure",
  },
];

const TERMS = [
  { term: "DbContext", definition: "A session with the database; combines Unit of Work and Repository patterns in EF Core.", notes: "Like ActiveRecord::Base connection + transaction scope. Register as Scoped.", context: "Data Persistence" },
  { term: "DbSet<T>", definition: "Represents a table/collection of entities that can be queried and saved.", notes: "Roughly the model class's query interface (Post.where).", context: "Data Persistence" },
  { term: "Migration", definition: "A code-first schema change generated from the model snapshot.", notes: "", context: "Data Persistence" },
  { term: "Dependency Injection (IServiceCollection)", definition: "Built-in container where services are registered with Singleton, Scoped or Transient lifetimes.", notes: "Rails has no equivalent — constructor injection everywhere.", context: "Web API" },
  { term: "Middleware", definition: "Components assembled into a pipeline that handle HTTP requests and responses.", notes: "Same idea as Rack.", context: "Web API" },
  { term: "Controller", definition: "Class handling HTTP requests, typically decorated with [ApiController] and route attributes.", notes: "", context: "Web API" },
  { term: "Claims Principal", definition: "The authenticated user (HttpContext.User) composed of identities carrying claims.", notes: "current_user equivalent.", context: "Identity & Access" },
  { term: "Authentication Scheme", definition: "Named handler (e.g. Cookies, OpenIdConnect, JwtBearer) that authenticates requests.", notes: "", context: "Identity & Access" },
  { term: "Authorization Policy", definition: "Named set of requirements evaluated by the authorization middleware.", notes: "Like Pundit policies but declarative.", context: "Identity & Access" },
];

const RELATIONS: [string, string, string][] = [
  ["DbContext", "DbSet<T>", "exposes"],
  ["Migration", "DbContext", "is generated from"],
  ["DbContext", "Dependency Injection (IServiceCollection)", "is registered in"],
  ["Controller", "Dependency Injection (IServiceCollection)", "depends on"],
  ["Middleware", "Controller", "routes to"],
  ["Authentication Scheme", "Claims Principal", "produces"],
  ["Authorization Policy", "Claims Principal", "evaluates"],
  ["Authentication Scheme", "Middleware", "runs in"],
];

export async function seedStarterPack(userId: string) {
  const contextIds = new Map<string, string>();
  for (const c of CONTEXTS) {
    const existing = await queryOne<{ id: string }>(`SELECT id FROM bounded_contexts WHERE user_id=$1 AND name=$2`, [userId, c.name]);
    const row =
      existing ??
      (await queryOne<{ id: string }>(`INSERT INTO bounded_contexts (user_id, name, description) VALUES ($1,$2,$3) RETURNING id`, [
        userId,
        c.name,
        c.description,
      ]));
    contextIds.set(c.name, row!.id);
  }

  for (const c of CONCEPTS) {
    const exists = await queryOne(`SELECT id FROM concepts WHERE user_id=$1 AND source_term=$2 AND target_term=$3`, [userId, c.source_term, c.target_term]);
    if (exists) continue;
    await query(
      `INSERT INTO concepts (user_id, kind, source_ecosystem, source_term, target_ecosystem, target_term, service_category, summary, source_code, target_code, bounded_context_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [userId, c.kind, c.source_ecosystem, c.source_term, c.target_ecosystem, c.target_term, c.service_category ?? null, c.summary, c.source_code ?? "", c.target_code ?? "", contextIds.get(c.context) ?? null],
    );
  }

  const termIds = new Map<string, string>();
  for (const t of TERMS) {
    const existing = await queryOne<{ id: string }>(`SELECT id FROM glossary_terms WHERE user_id=$1 AND term=$2`, [userId, t.term]);
    const row =
      existing ??
      (await queryOne<{ id: string }>(
        `INSERT INTO glossary_terms (user_id, term, definition, notes, bounded_context_id) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [userId, t.term, t.definition, t.notes, contextIds.get(t.context) ?? null],
      ));
    termIds.set(t.term, row!.id);
  }

  for (const [from, to, relation] of RELATIONS) {
    await query(
      `INSERT INTO term_relations (user_id, from_term_id, to_term_id, relation) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
      [userId, termIds.get(from), termIds.get(to), relation],
    );
  }
}
