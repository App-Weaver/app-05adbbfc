import Link from "next/link";
import { COURSES, PATH } from "@/lib/learning/curriculum";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const STEPS = [
  { title: "Read", body: "Short lessons that start from the Rails or AWS idea you already know and show the C#, .NET or Azure equivalent." },
  { title: "Quiz", body: "Answer three questions at the end of each lesson. You get an explanation for every answer." },
  { title: "Code", body: "Rewrite a real Rails snippet in C#. The checker shows which parts match and gives hints for the rest." },
  { title: "Unlock", body: "Pass the quiz and the coding challenge to unlock the next lesson. Your progress is saved." },
];

const TOOLKIT = [
  { title: "Rosetta mappings", body: "Your own Rails/AWS → .NET/Azure cards with side-by-side code." },
  { title: "Daily review", body: "Spaced repetition surfaces 3–5 low-confidence concepts each day." },
  { title: "DDD glossary", body: "Bounded contexts, ubiquitous language and term relationships." },
  { title: "Azure auth checklists", body: "Repeatable Azure AD B2C OIDC and OAuth 2.1 setups." },
];

export default async function Home() {
  const user = await getSessionUser();
  const primaryHref = user ? "/learn" : "/auth/sign-up";
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-sky-50">
      <div className="mx-auto max-w-5xl px-4 py-12">
        <header className="flex items-center justify-between">
          <span className="text-lg font-bold">
            Rails <span className="text-indigo-600">→</span> .NET Rosetta
          </span>
          {user ? (
            <Link className="btn-primary" href="/learn">Continue learning</Link>
          ) : (
            <div className="flex gap-2">
              <Link className="btn" href="/auth/sign-in">Sign in</Link>
              <Link className="btn-primary" href="/auth/sign-up">Start the path</Link>
            </div>
          )}
        </header>

        <section className="mt-14 max-w-3xl">
          <span className="badge bg-indigo-100 text-indigo-800">
            Guided learning path · {COURSES.length} courses · {PATH.length} lessons
          </span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Go from Rails &amp; AWS to <span className="text-indigo-600">C#, .NET &amp; Azure</span>, one lesson at a time.
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            A step-by-step course for experienced Rubyists. Each lesson builds on what you already know, ends with a quiz, and asks
            you to rewrite a Rails snippet in C#, with instant feedback on your code.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="btn-primary px-5 py-3 text-base" href={primaryHref}>
              {user ? "Go to my learning path" : "Start lesson 1 for free"}
            </Link>
            {!user && <Link className="btn px-5 py-3 text-base" href="/auth/sign-in">I already have an account</Link>}
          </div>
        </section>

        <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.title} className="card">
              <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">{i + 1}</div>
              <h3 className="font-semibold text-slate-900">{s.title}</h3>
              <p className="muted mt-1">{s.body}</p>
            </div>
          ))}
        </section>

        <section className="mt-14">
          <h2 className="h2 mb-4">The curriculum</h2>
          <ol className="grid gap-4 md:grid-cols-2">
            {COURSES.map((c, ci) => (
              <li key={c.slug} className="card">
                <div className="label">Course {ci + 1}</div>
                <h3 className="font-semibold text-slate-900">{c.title}</h3>
                <p className="muted mt-1">{c.description}</p>
                <ul className="mt-3 space-y-1 text-sm text-slate-700">
                  {c.lessons.map((l) => (
                    <li key={l.slug} className="flex justify-between gap-2">
                      <span>{l.title}</span>
                      <span className="shrink-0 text-slate-400">{l.minutes} min</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14">
          <h2 className="h2">Tools to reinforce what you learn</h2>
          <p className="muted mb-4">Keep your own notes and review them alongside the path.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLKIT.map((f) => (
              <div key={f.title} className="rounded-xl border border-slate-200 bg-white/70 p-4">
                <h3 className="text-sm font-semibold text-slate-900">{f.title}</h3>
                <p className="muted mt-1">{f.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
