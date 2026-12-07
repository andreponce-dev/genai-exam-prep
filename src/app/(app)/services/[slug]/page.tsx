import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NotesWidget } from "@/components/NotesWidget";
import { ServiceIcon } from "@/components/ServiceIcon";

const SECTIONS = [
  { id: "overview", label: "Overview", field: "description" as const },
  { id: "when-to-use", label: "When to choose it", field: "whenToUse" as const, tone: "good" as const },
  { id: "when-not-to-use", label: "When not to use it", field: "whenNotToUse" as const, tone: "bad" as const },
  { id: "limits", label: "Limits", field: "limits" as const },
  { id: "alternatives", label: "Alternatives", field: "alternatives" as const },
];

export default async function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = await prisma.service.findUnique({
    where: { slug },
    include: {
      scenarios: { select: { slug: true, title: true } },
      notes: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!service) notFound();

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <ServiceIcon slug={service.slug} name={service.name} size={56} />
          <div>
            <Badge variant="secondary">{service.category}</Badge>
            <h1 className="text-2xl font-semibold tracking-tight mt-2">{service.name}</h1>
          </div>
        </div>
        {service.docsUrl && (
          <a
            href={service.docsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-muted/50 transition-colors shrink-0"
          >
            View official AWS documentation <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>

      <div className="grid lg:grid-cols-[1fr_260px] gap-10">
        <article className="min-w-0 divide-y">
          {SECTIONS.map((s) => (
            <DocSection key={s.id} id={s.id} label={s.label} tone={s.tone} value={service[s.field]} />
          ))}
        </article>

        <aside className="space-y-6">
          <nav className="text-sm space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
              On this page
            </p>
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="block text-muted-foreground hover:text-foreground transition-colors"
              >
                {s.label}
              </a>
            ))}
          </nav>

          {service.scenarios.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Practice scenarios</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-sm">
                  {service.scenarios.map((s) => (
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
          <NotesWidget serviceId={service.id} initialNotes={service.notes} />
        </aside>
      </div>
    </div>
  );
}

function DocSection({
  id,
  label,
  value,
  tone,
}: {
  id: string;
  label: string;
  value: string;
  tone?: "good" | "bad";
}) {
  const accent =
    tone === "good"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "bad"
      ? "text-rose-600 dark:text-rose-400"
      : "text-foreground";
  return (
    <section id={id} className="py-6 first:pt-0 scroll-mt-20">
      <h2 className={`text-sm font-semibold mb-2 ${accent}`}>{label}</h2>
      <p className="text-[15px] leading-relaxed text-foreground/90 whitespace-pre-wrap">{value}</p>
    </section>
  );
}
