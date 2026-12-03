import ConceptForm from "@/components/ConceptForm";
import { createConcept } from "@/lib/actions";
import { listContexts } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function NewConceptPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const user = await requireUser();
  const { kind } = await searchParams;
  const contexts = await listContexts(user.id);
  return (
    <div className="space-y-4">
      <h1 className="h1">New concept mapping</h1>
      <ConceptForm action={createConcept} contexts={contexts} defaultKind={kind === "cloud" ? "cloud" : "language"} />
    </div>
  );
}
