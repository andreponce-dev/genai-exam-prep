import Link from "next/link";
import { Plus } from "lucide-react";
import { getDomains, getScenarioGates, getScenarioList, getSkillTags } from "@/lib/data";
import { getReadingProgress } from "@/lib/reading-progress";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ScenarioFilters } from "@/components/ScenarioFilters";
import { ScenarioTableRow } from "@/components/ScenarioTableRow";
import { ReadingProgressWidget } from "@/components/ReadingProgressWidget";

export default async function ScenariosPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string; type?: string; difficulty?: string; tag?: string }>;
}) {
  const sp = await searchParams;

  const [domains, tags, scenarios, readingProgress, scenarioGates] = await Promise.all([
    getDomains(),
    getSkillTags(),
    // Only the four known filters, so unrelated query params don't fragment the cache.
    getScenarioList({ domain: sp.domain, type: sp.type, difficulty: sp.difficulty, tag: sp.tag }),
    getReadingProgress(),
    getScenarioGates(),
  ]);

  const totalCount = scenarioGates.length;
  const unlockedCount = scenarioGates.filter((s) => s.pageRequired <= readingProgress.pagesRead).length;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Scenario Library</h1>
          <p className="text-sm text-muted-foreground">
            {scenarios.length} scenario{scenarios.length === 1 ? "" : "s"} &middot; optimize, design an
            agentic system, or architect it from scratch
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/scenarios/new" />}>
          <Plus /> New scenario
        </Button>
      </div>

      <ReadingProgressWidget
        pagesRead={readingProgress.pagesRead}
        totalPages={readingProgress.totalPages}
        unlockedCount={unlockedCount}
        totalCount={totalCount}
      />

      <ScenarioFilters
        domains={domains.map((d) => ({ value: d.slug, label: d.name }))}
        tags={tags.map((t) => ({ value: t.slug, label: t.name }))}
      />

      <Card className="p-0">
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Domain</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Skills</TableHead>
                <TableHead className="text-right">Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scenarios.map((s, i) => (
                <ScenarioTableRow
                  key={s.id}
                  index={i + 1}
                  scenario={{
                    slug: s.slug,
                    title: s.title,
                    type: s.type,
                    difficulty: s.difficulty,
                    domainName: s.domain.name,
                    tags: s.tags.map((t) => ({ slug: t.slug, name: t.name })),
                    lastScore: s.attempts[0]?.score ?? null,
                    pageRequired: s.pageRequired,
                    locked: s.pageRequired > readingProgress.pagesRead,
                  }}
                />
              ))}
            </TableBody>
          </Table>
          {scenarios.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              No scenarios match these filters.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
