"use client";

import { useActionState } from "react";
import { submitQuiz, type QuizState } from "@/lib/learning/actions";

type Question = { id: string; prompt: string; options: string[] };

export default function QuizForm({
  lessonId,
  questions,
  passMark,
  alreadyPassed,
}: {
  lessonId: string;
  questions: Question[];
  passMark: number;
  alreadyPassed: boolean;
}) {
  const [state, action, pending] = useActionState<QuizState, FormData>(submitQuiz, null);
  const graded = state?.ok ? new Map(state.results.map((r) => [r.id, r])) : null;

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="lesson_id" value={lessonId} />
      {questions.map((q, qi) => {
        const r = graded?.get(q.id);
        return (
          <fieldset
            key={q.id}
            className={`rounded-lg border p-4 ${
              r ? (r.correct ? "border-emerald-300 bg-emerald-50/50" : "border-red-300 bg-red-50/50") : "border-slate-200"
            }`}
          >
            <legend className="px-1 text-sm font-semibold text-slate-900">
              {qi + 1}. {q.prompt}
            </legend>
            <div className="mt-2 space-y-1.5">
              {q.options.map((opt, oi) => (
                <label
                  key={oi}
                  className={`flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50 ${
                    r && oi === r.answer ? "font-medium text-emerald-800" : ""
                  }`}
                >
                  <input type="radio" name={q.id} value={oi} required className="mt-0.5" defaultChecked={r?.chosen === oi} />
                  <span className="font-mono text-[0.85rem]">{opt}</span>
                </label>
              ))}
            </div>
            {r && (
              <p className={`mt-2 text-sm ${r.correct ? "text-emerald-700" : "text-red-700"}`}>
                <strong>{r.correct ? "Correct." : "Not quite."}</strong> {r.explanation}
              </p>
            )}
          </fieldset>
        );
      })}

      {state && !state.ok && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.ok && (
        <div
          role="status"
          className={`rounded-lg px-4 py-3 text-sm ${state.passed ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}
        >
          You scored <strong>{state.score}/{state.total}</strong>.{" "}
          {state.passed ? "Quiz passed!" : `You need ${passMark}/${state.total} to pass — review the explanations and try again.`}
          {state.lessonComplete && " Lesson complete — the next lesson is unlocked."}
        </div>
      )}

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>
          {pending ? "Grading…" : state?.ok ? "Resubmit answers" : "Submit answers"}
        </button>
        <span className="muted">
          Pass mark: {passMark}/{questions.length}
          {alreadyPassed && " · already passed"}
        </span>
      </div>
    </form>
  );
}
