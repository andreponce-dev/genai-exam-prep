import { prisma } from "@/lib/prisma";
import { NewScenarioForm } from "@/components/NewScenarioForm";

export default async function NewScenarioPage() {
  const domains = await prisma.domain.findMany({ orderBy: { order: "asc" } });

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New Scenario</h1>
        <p className="text-sm text-muted-foreground">
          Write your own practice scenario, or let the AI draft one for you to edit.
        </p>
      </div>
      <NewScenarioForm domains={domains.map((d) => ({ slug: d.slug, name: d.name }))} />
    </div>
  );
}
