import { notFound } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScenarioWorkspace } from "@/components/ScenarioWorkspace";
import { NotesWidget } from "@/components/NotesWidget";

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const scenario = await prisma.scenario.findUnique({
    where: { slug },
    include: {
      domain: true,
      tags: true,
      services: true,
      patterns: true,
      options: {
        orderBy: { order: "asc" },
        select: { id: true, label: true, text: true },
      },
      notes: { orderBy: { createdAt: "desc" } },
      attempts: { select: { id: true }, take: 1 },
    },
  });

  if (!scenario) notFound();

  const readingProgress = await prisma.readingProgress.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", pagesRead: 0, totalPages: 682 },
  });
  const locked = scenario.pageRequired > readingProgress.pagesRead;

  const nextScenario = await prisma.scenario.findFirst({
    where: {
      id: { not: scenario.id },
      pageRequired: { gt: scenario.pageRequired, lte: readingProgress.pagesRead },
    },
    orderBy: { pageRequired: "asc" },
    select: { slug: true },
  });

  if (locked) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <Lock className="size-5 text-muted-foreground" />
            </div>
            <div>
              <p className="font-medium">{scenario.title}</p>
              <p className="text-sm text-muted-foreground mt-1">
                This scenario unlocks once you&apos;ve read up to page {scenario.pageRequired} of the
                source material. You&apos;re currently at page {readingProgress.pagesRead}.
              </p>
            </div>
            <Button nativeButton={false} render={<Link href="/scenarios" />}>
              Back to the library
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{scenario.title}</h1>

      <Card>
        <CardContent className="space-y-4 text-sm leading-relaxed">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{scenario.situation}</ReactMarkdown>
          </div>
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{scenario.constraints}</ReactMarkdown>
          </div>
          <div className="prose prose-sm dark:prose-invert max-w-none font-medium">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{scenario.question}</ReactMarkdown>
          </div>
        </CardContent>
      </Card>

      <ScenarioWorkspace
        slug={scenario.slug}
        options={scenario.options}
        type={scenario.type}
        difficulty={scenario.difficulty}
        domainName={scenario.domain.name}
        tags={scenario.tags.map((t) => t.name)}
        alreadyAttempted={scenario.attempts.length > 0}
        nextSlug={nextScenario?.slug ?? null}
      />

      <div className="grid sm:grid-cols-2 gap-6 pt-4">
        <div className="space-y-6">
          {scenario.services.length > 0 && (
            <SidebarList
              title="Related services"
              items={scenario.services.map((s) => ({ href: `/services/${s.slug}`, label: s.name }))}
            />
          )}
          {scenario.patterns.length > 0 && (
            <SidebarList
              title="Related patterns"
              items={scenario.patterns.map((p) => ({ href: `/patterns/${p.slug}`, label: p.name }))}
            />
          )}
        </div>
        <NotesWidget scenarioId={scenario.id} initialNotes={scenario.notes} />
      </div>
    </div>
  );
}

function SidebarList({ title, items }: { title: string; items: { href: string; label: string }[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1.5 text-sm">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="text-primary hover:underline">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
