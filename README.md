# Rosetta: Rails/AWS → .NET/Azure

A learning app for Ruby on Rails developers with AWS experience who are learning C#/.NET and Azure.

- **Learning path** – guided courses (C# foundations, ASP.NET Core, EF Core, Azure from code); each lesson ends with a quiz and a Rails → C# coding challenge checked automatically. Content lives in `lib/learning/curriculum.json`.
- **Rosetta mappings** – concept cards with side-by-side Ruby/C# markdown snippets, search by source or target, filters by type, service category and bounded context.
- **Cloud dictionary** – AWS → Azure mappings grouped by service type.
- **DDD** – bounded contexts, ubiquitous-language glossary, term relationship graph.
- **Mastery** – 1–5 confidence ratings, daily review (3–5 items), progress chart.
- **Practice** – Azure AD B2C OIDC / OAuth 2.1 checklists, Playwright scripts and reflection notes per concept.

## Stack

Next.js App Router, Neon Postgres (`@neondatabase/serverless`), Neon Auth (`@neondatabase/auth`), Tailwind CSS.

## Environment (server-only)

See `.env.example`: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`.

## Database

App-owned migrations live in `lib/migrations.mjs`. They run before `next build` (`npm run migrate`) and lazily at runtime. The managed `neon_auth` schema is never modified.

## Development

```sh
npm install
npm run dev
```
