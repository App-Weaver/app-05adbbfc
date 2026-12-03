const COLORS = ["", "bg-red-500", "bg-orange-500", "bg-amber-400", "bg-lime-500", "bg-emerald-500"];
export const CONFIDENCE_LABELS = ["", "Lost", "Shaky", "Getting there", "Comfortable", "Mastered"];

export function ConfidenceBadge({ value }: { value: number | null }) {
  if (!value) return <span className="badge bg-slate-100 text-slate-500">Unrated</span>;
  return (
    <span className="badge gap-1.5" title={CONFIDENCE_LABELS[value]}>
      <span className={`h-2 w-2 rounded-full ${COLORS[value]}`} />
      {value}/5
    </span>
  );
}

export function ConfidenceForm({
  action,
  conceptId,
  current,
}: {
  action: (formData: FormData) => Promise<void>;
  conceptId: string;
  current: number | null;
}) {
  return (
    <form action={action} className="flex flex-wrap items-center gap-1.5">
      <input type="hidden" name="concept_id" value={conceptId} />
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          name="score"
          value={n}
          title={CONFIDENCE_LABELS[n]}
          className={`h-8 w-8 rounded-lg border text-sm font-semibold transition ${
            current === n
              ? "border-indigo-600 bg-indigo-600 text-white"
              : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50"
          }`}
        >
          {n}
        </button>
      ))}
    </form>
  );
}
