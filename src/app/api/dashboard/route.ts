import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const attempts = await prisma.attempt.findMany({
    include: {
      scenario: {
        include: { domain: true, tags: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const totalScenarios = await prisma.scenario.count();

  type Bucket = { count: number; totalScore: number; name: string };
  const byDomain = new Map<string, Bucket>();
  const bySkill = new Map<string, Bucket>();
  const byMode = new Map<string, Bucket>();

  const bump = (map: Map<string, Bucket>, key: string, name: string, score: number) => {
    const existing = map.get(key) ?? { count: 0, totalScore: 0, name };
    existing.count += 1;
    existing.totalScore += score;
    map.set(key, existing);
  };

  for (const a of attempts) {
    bump(byDomain, a.scenario.domain.slug, a.scenario.domain.name, a.score);
    bump(byMode, a.mode, a.mode, a.score);
    for (const t of a.scenario.tags) {
      bump(bySkill, t.slug, t.name, a.score);
    }
  }

  const toArray = (map: Map<string, Bucket>) =>
    Array.from(map.entries())
      .map(([slug, b]) => ({
        slug,
        name: b.name,
        attempts: b.count,
        avgScore: Math.round(b.totalScore / b.count),
      }))
      .sort((a, b) => a.avgScore - b.avgScore);

  const domainStats = toArray(byDomain);
  const skillStats = toArray(bySkill);
  const modeStats = toArray(byMode);

  const scenariosAttempted = new Set(attempts.map((a) => a.scenarioId)).size;
  const overallAvg =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length)
      : null;

  const weakestDomains = domainStats.filter((d) => d.attempts >= 1).slice(0, 3);
  const weakestSkills = skillStats.filter((s) => s.attempts >= 1).slice(0, 5);

  const recentAttempts = attempts
    .slice(-15)
    .reverse()
    .map((a) => ({
      id: a.id,
      scenarioTitle: a.scenario.title,
      scenarioSlug: a.scenario.slug,
      mode: a.mode,
      score: a.score,
      createdAt: a.createdAt,
    }));

  return NextResponse.json({
    totalScenarios,
    scenariosAttempted,
    totalAttempts: attempts.length,
    overallAvg,
    domainStats,
    skillStats,
    modeStats,
    weakestDomains,
    weakestSkills,
    recentAttempts,
  });
}
