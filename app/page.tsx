import Link from "next/link";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const FEATURES = [
  { title: "Rosetta Stone mapping", body: "Link Ruby/Rails and AWS concepts to their C#/.NET and Azure equivalents with side-by-side code." },
  { title: "Cloud service dictionary", body: "AWS → Azure mappings grouped by Identity, Compute, Data Platform and more." },
  { title: "Domain-Driven Design", body: "Organize knowledge into bounded contexts with a ubiquitous-language glossary and term relationships." },
  { title: "Spaced repetition", body: "Rate confidence 1–5 and get a daily review of 3–5 concepts that need attention." },
  { title: "Progress over time", body: "Chart your readiness and spot lingering knowledge gaps." },
  { title: "Practical workflows", body: "Azure AD B2C auth checklists, Playwright test scripts and roadblock notes per concept." },
];

export default async function Home() {
  const user = await getSessionUser();
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-sky-50">
      <div className="mx-auto max-w-5xl px-4 py-16">
        <header className="flex items-center justify-between">
          <span className="text-lg font-bold">
            Rails <span className="text-indigo-600">→</span> .NET Rosetta
          </span>
          {user ? (
            <Link className="btn-primary" href="/dashboard">Go to dashboard</Link>
          ) : (
            <div className="flex gap-2">
              <Link className="btn" href="/auth/sign-in">Sign in</Link>
              <Link className="btn-primary" href="/auth/sign-up">Get started</Link>
            </div>
          )}
        </header>
        <section className="mt-16 max-w-2xl">
          <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Translate your Rails &amp; AWS instincts into <span className="text-indigo-600">C#, .NET &amp; Azure</span>.
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            A personal learning workspace for experienced Rubyists: build concept mappings, practice DDD, and let spaced repetition
            tell you what to study next.
          </p>
          <div className="mt-8 flex gap-3">
            <Link className="btn-primary px-5 py-3 text-base" href={user ? "/dashboard" : "/auth/sign-up"}>
              {user ? "Continue learning" : "Create a free account"}
            </Link>
          </div>
        </section>
        <section className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card">
              <h3 className="font-semibold text-slate-900">{f.title}</h3>
              <p className="muted mt-1">{f.body}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
