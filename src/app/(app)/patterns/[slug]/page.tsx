import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NotesWidget } from "@/components/NotesWidget";
import { ServiceIcon } from "@/components/ServiceIcon";
import { OpenPatternInCanvasButton } from "@/components/OpenPatternInCanvasButton";
import { PatternFlow3D, type FlowStep } from "@/components/patterns/PatternFlow3D";

export default async function PatternDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pattern = await prisma.pattern.findUnique({
    where: { slug },
    include: {
      scenarios: { select: { slug: true, title: true, services: true } },
      notes: { orderBy: { createdAt: "desc" } },
      diagrams: { orderBy: { updatedAt: "desc" }, select: { id: true, name: true, updatedAt: true } },
    },
  });

  if (!pattern) notFound();

  const services = Array.from(
    new Map(pattern.scenarios.flatMap((s) => s.services).map((s) => [s.slug, s])).values()
  );

  let flowSteps: FlowStep[] = [];
  try {
    flowSteps = JSON.parse(pattern.flowStepsJson || "[]");
  } catch {
    flowSteps = [];
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-2xl font-semibold tracking-tight">{pattern.name}</h1>
          <OpenPatternInCanvasButton patternSlug={pattern.slug} />
        </div>
        {services.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 mt-3">
            {services.map((s) => (
              <Link
                key={s.slug}
                href={`/services/${s.slug}`}
                className="flex items-center gap-1.5 rounded-full border bg-card pl-1.5 pr-3 py-1 text-xs hover:bg-muted/50 transition-colors"
              >
                <ServiceIcon slug={s.slug} name={s.name} size={20} />
                {s.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {flowSteps.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">How this pattern flows</CardTitle>
            <p className="text-xs text-muted-foreground">
              Watch the request move through each step. Real AWS services carry their icon; generic
              steps are the design decisions you make in between.
            </p>
          </CardHeader>
          <CardContent>
            <PatternFlow3D steps={flowSteps} />
          </CardContent>
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Field label="Shape" value={pattern.description} />
          <Field label="Capacity" value={pattern.capacity} />
          <Field label="Cost profile" value={pattern.costProfile} />
          <Field label="Trade-offs" value={pattern.tradeoffs} />
          <Field label="Use cases" value={pattern.useCases} />
        </div>
        <div className="space-y-6">
          {pattern.scenarios.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Practice scenarios</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-sm">
                  {pattern.scenarios.map((s) => (
                    <li key={s.slug}>
                      <Link href={`/scenarios/${s.slug}`} className="text-primary hover:underline">
                        {s.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          {pattern.diagrams.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Your diagrams</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-sm">
                  {pattern.diagrams.map((d) => (
                    <li key={d.id}>
                      <Link href={`/canvas/${d.id}`} className="text-primary hover:underline">
                        {d.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          <NotesWidget patternId={pattern.id} initialNotes={pattern.notes} />
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent>
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{label}</h2>
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{value}</p>
      </CardContent>
    </Card>
  );
}
