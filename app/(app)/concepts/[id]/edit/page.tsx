import { notFound } from "next/navigation";
import ConceptForm from "@/components/ConceptForm";
import { updateConcept } from "@/lib/actions";
import { isUuid } from "@/lib/db";
import { getConcept, listContexts } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EditConceptPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [concept, contexts] = await Promise.all([getConcept(user.id, id), listContexts(user.id)]);
  if (!concept) notFound();
  return (
    <div className="space-y-4">
      <h1 className="h1">Edit mapping</h1>
      <ConceptForm action={updateConcept} contexts={contexts} concept={concept} />
    </div>
  );
}
