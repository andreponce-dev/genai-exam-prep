import Link from "next/link";
import { ArrowRight, Flame, ListChecks, Target, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ReadingProgressWidget } from "@/components/ReadingProgressWidget";
import { KnowledgeRadar } from "@/components/KnowledgeRadar";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";

// This page summarizes live attempt data (scores, recent activity), so it
// must never be served from a build-time static cache.
export const dynamic = "force-dynamic";

function pct(n: number | null) {
  return n === null ? "-" : `${n}%`;
}

function scoreClass(score: number) {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

export default async function DashboardPage() {
  const totalScenarios = await prisma.scenario.count();
  const readingProgress = await prisma.readingProgress.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", pagesRead: 0, totalPages: 682 },
  });
  const unlockedCount = await prisma.scenario.count({
    where: { pageRequired: { lte: readingProgress.pagesRead } },
  });
  const attempts = await prisma.attempt.findMany({
    include: { scenario: { include: { domain: true, tags: true } } },
    orderBy: { createdAt: "asc" },
  });

  type Bucket = { name: string; count: number; totalScore: number };
  const byDomain = new Map<string, Bucket>();
  const bySkill = new Map<string, Bucket>();
  const byMode = new Map<string, Bucket>();

  const bump = (map: Map<string, Bucket>, key: string, name: string, score: number) => {
    const b = map.get(key) ?? { name, count: 0, totalScore: 0 };
    b.count += 1;
    b.totalScore += score;
    map.set(key, b);
  };

  for (const a of attempts) {
    bump(byDomain, a.scenario.domain.slug, a.scenario.domain.name, a.score);
    bump(byMode, a.mode, a.mode === "EXAM" ? "Exam Mode" : "Open Mode", a.score);
    for (const t of a.scenario.tags) bump(bySkill, t.slug, t.name, a.score);
  }

  // Ranked strongest -> weakest, so growth areas read as the tail of a
  // spectrum rather than a called-out "weakest" list.
  const toArray = (map: Map<string, Bucket>) =>
    Array.from(map.entries())
      .map(([slug, b]) => ({ slug, name: b.name, attempts: b.count, avgScore: Math.round(b.totalScore / b.count) }))
      .sort((a, b) => b.avgScore - a.avgScore);

  const domainStats = toArray(byDomain);
  const skillStats = toArray(bySkill);
  const modeStats = toArray(byMode);

  const allDomains = await prisma.domain.findMany({ orderBy: { order: "asc" } });
  const unlockedByDomain = await prisma.scenario.groupBy({
    by: ["domainId"],
    where: { pageRequired: { lte: readingProgress.pagesRead } },
    _count: { _all: true },
  });
  const unlockedCountByDomainId = new Map(unlockedByDomain.map((r) => [r.domainId, r._count._all]));

  // The radar's radius is "coverage-weighted mastery" (score earned / unlocked
  // scenarios in that domain, treating un-attempted ones as 0) rather than
  // raw average accuracy - otherwise acing 1 of 40 unlocked scenarios would
  // read as "100% mastered", which overstates it.
  const radarData = allDomains.map((d) => {
    const b = byDomain.get(d.slug);
    const unlockedTotal = unlockedCountByDomainId.get(d.id) ?? 0;
    return {
      slug: d.slug,
      name: d.name,
      score: unlockedTotal > 0 ? Math.round((b?.totalScore ?? 0) / unlockedTotal) : 0,
      avgScore: b ? Math.round(b.totalScore / b.count) : 0,
      attempts: b?.count ?? 0,
      unlockedTotal,
    };
  });

  const dayCounts = new Map<string, number>();
  for (const a of attempts) {
    const key = a.createdAt.toISOString().slice(0, 10);
    dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
  }
  const activityData = Array.from(dayCounts.entries()).map(([date, count]) => ({ date, count }));

  const scenariosAttempted = new Set(attempts.map((a) => a.scenarioId)).size;
  const overallAvg =
    attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + a.score, 0) / attempts.length) : null;

  const recentAttempts = attempts.slice(-10).reverse();

  if (attempts.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Your progress across the AIP-C01 exam domains.</p>
        </div>
        <ReadingProgressWidget
          pagesRead={readingProgress.pagesRead}
          totalPages={readingProgress.totalPages}
          unlockedCount={unlockedCount}
          totalCount={totalScenarios}
        />
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <Target className="size-10 text-muted-foreground" />
            <div>
              <p className="font-medium">No attempts yet</p>
              <p className="text-sm text-muted-foreground">
                There are {totalScenarios} scenarios ready to go.
              </p>
            </div>
            <Button nativeButton={false} render={<Link href="/scenarios" />}>
              Start your first scenario <ArrowRight />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Your progress across the AIP-C01 exam domains.</p>
        </div>
        <Button nativeButton={false} render={<Link href="/scenarios" />}>
          Practice a scenario <ArrowRight />
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={ListChecks} label="Scenarios" value={String(totalScenarios)} />
        <StatCard icon={Target} label="Attempted" value={`${scenariosAttempted}/${totalScenarios}`} />
        <StatCard icon={Flame} label="Total attempts" value={String(attempts.length)} />
        <StatCard
          icon={TrendingUp}
          label="Overall avg score"
          value={pct(overallAvg)}
          valueClassName={overallAvg !== null ? scoreClass(overallAvg) : undefined}
        />
      </div>

      <ReadingProgressWidget
        pagesRead={readingProgress.pagesRead}
        totalPages={readingProgress.totalPages}
        unlockedCount={unlockedCount}
        totalCount={totalScenarios}
      />

      <div className="grid lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Knowledge Profile</CardTitle>
            <p className="text-xs text-muted-foreground">
              Weighted by how much of each domain you&apos;ve actually covered, not just accuracy on the
              few you&apos;ve tried.
            </p>
          </CardHeader>
          <CardContent>
            <KnowledgeRadar data={radarData} />
          </CardContent>
        </Card>
        <ListCard title="Domain Strength" items={domainStats} hrefPrefix="/scenarios?domain=" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <ListCard title="Skill Strength" items={skillStats} hrefPrefix="/scenarios?tag=" />
        <ListCard title="By Mode" items={modeStats} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Daily Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ActivityHeatmap data={activityData} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Recent attempts</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y">
            {recentAttempts.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/scenarios/${a.scenario.slug}`}
                  className="flex items-center justify-between gap-3 px-6 py-3 text-sm hover:bg-muted/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.scenario.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="secondary" className="text-[10px]">
                        {a.mode === "EXAM" ? "Exam" : "Open"}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <span className={`font-semibold shrink-0 ${scoreClass(a.score)}`}>{a.score}%</span>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  valueClassName,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3">
        <div className="flex size-9 items-center justify-center rounded-lg bg-muted">
          <Icon className="size-4 text-muted-foreground" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className={`text-xl font-semibold ${valueClassName ?? ""}`}>{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ListCard({
  title,
  items,
  hrefPrefix,
}: {
  title: string;
  items: { slug: string; name: string; attempts: number; avgScore: number }[];
  hrefPrefix?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No data yet.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => {
              const row = (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="truncate pr-2">{item.name}</span>
                    <span className="flex items-center gap-2 shrink-0 text-xs">
                      <span className="text-muted-foreground">{item.attempts} attempts</span>
                      <span className={`font-semibold ${scoreClass(item.avgScore)}`}>{item.avgScore}%</span>
                    </span>
                  </div>
                  <Progress value={item.avgScore} className="h-1.5" />
                </div>
              );
              return (
                <li key={item.slug}>
                  {hrefPrefix ? (
                    <Link href={`${hrefPrefix}${item.slug}`} className="block hover:opacity-80 transition-opacity">
                      {row}
                    </Link>
                  ) : (
                    row
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
