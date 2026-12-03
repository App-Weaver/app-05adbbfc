"use client";

import { useActionState, useState, type KeyboardEvent } from "react";
import { submitExercise, type ExerciseState } from "@/lib/learning/actions";

export default function CodeExercise({
  lessonId,
  starter,
  initialCode,
  checkLabels,
  initialSolution,
  attempts,
  revealAfter,
}: {
  lessonId: string;
  starter: string;
  initialCode: string;
  checkLabels: string[];
  initialSolution: string | null;
  attempts: number;
  revealAfter: number;
}) {
  const [code, setCode] = useState(initialCode || starter);
  const [state, action, pending] = useActionState<ExerciseState, FormData>(submitExercise, null);
  const solution = state?.ok ? state.solution ?? initialSolution : initialSolution;
  const attemptCount = state?.ok ? state.attempts : attempts;

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Tab" || e.shiftKey) return;
    e.preventDefault();
    const el = e.currentTarget;
    const { selectionStart: start, selectionEnd: end } = el;
    const next = code.slice(0, start) + "    " + code.slice(end);
    setCode(next);
    requestAnimationFrame(() => el.setSelectionRange(start + 4, start + 4));
  }

  return (
    <div className="space-y-4">
      <form action={action} className="space-y-3">
        <input type="hidden" name="lesson_id" value={lessonId} />
        <label className="label" htmlFor={`code-${lessonId}`}>Your C# solution</label>
        <textarea
          id={`code-${lessonId}`}
          name="code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={onKeyDown}
          spellCheck={false}
          rows={Math.max(12, code.split("\n").length + 2)}
          className="w-full rounded-lg border border-slate-700 bg-[#0d1117] p-3 font-mono text-xs leading-5 text-slate-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-primary" disabled={pending}>{pending ? "Checking…" : "Check my code"}</button>
          <button type="button" className="btn" onClick={() => setCode(starter)}>Reset</button>
          <span className="muted">
            Attempts: {attemptCount}
            {!solution && ` · reference solution unlocks after ${revealAfter} attempts`}
          </span>
        </div>
      </form>

      {state && !state.ok && <p className="text-sm text-red-600">{state.error}</p>}

      <div>
        <div className="label">Checks</div>
        <ul className="space-y-1.5">
          {(state?.ok ? state.results : checkLabels.map((label) => ({ label, passed: null as boolean | null, hint: "" }))).map((r) => (
            <li key={r.label} className="flex items-start gap-2 text-sm">
              <span
                aria-hidden
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  r.passed === null ? "bg-slate-200 text-slate-500" : r.passed ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
                }`}
              >
                {r.passed === null ? "•" : r.passed ? "✓" : "✗"}
              </span>
              <span>
                <span className={r.passed === false ? "font-medium text-red-700" : "text-slate-800"}>{r.label}</span>
                {r.passed === false && r.hint && <span className="block text-slate-500">Hint: {r.hint}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {state?.ok && (
        <div
          role="status"
          className={`rounded-lg px-4 py-3 text-sm ${state.passed ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}
        >
          {state.passed
            ? "All checks passed — your C# matches the Rails behaviour."
            : `${state.results.filter((r) => !r.passed).length} check(s) still failing. Use the hints and try again.`}
          {state.lessonComplete && " Lesson complete — the next lesson is unlocked."}
        </div>
      )}

      {solution && (
        <details className="rounded-lg border border-slate-200 bg-slate-50 p-3" open={state?.ok && state.passed}>
          <summary className="cursor-pointer text-sm font-medium text-slate-700">Reference solution</summary>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-[#0d1117] p-3 font-mono text-xs leading-5 text-slate-100">
            <code>{solution}</code>
          </pre>
        </details>
      )}
    </div>
  );
}
