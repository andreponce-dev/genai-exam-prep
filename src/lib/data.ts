import type { Difficulty, ScenarioType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cached, REVALIDATE, TAGS } from "@/lib/cache";

// Cached database reads used by pages. Each loader is tagged with every kind
// of data it reads, so a write to any of them (see invalidate() in the API
// routes) refreshes it. Queries select only the fields pages use, to keep
// cache entries small.

// --- Seeded content ---------------------------------------------------------

export const getDomains = cached(
  () => prisma.domain.findMany({ orderBy: { order: "asc" } }),
  "domains",
  [TAGS.catalog],
  REVALIDATE.content
);

export const getSkillTags = cached(
  () => prisma.tag.findMany({ orderBy: { name: "asc" } }),
  "skill-tags",
  [TAGS.catalog],
  REVALIDATE.content
);

export const getServices = cached(
  () => prisma.service.findMany({ orderBy: [{ category: "asc" }, { name: "asc" }] }),
  "services",
  [TAGS.catalog],
  REVALIDATE.content
);

export const getPatternList = cached(
  () =>
    prisma.pattern.findMany({
      orderBy: { name: "asc" },
      select: {
        slug: true,
        name: true,
        description: true,
        scenarios: { select: { services: { select: { slug: true, name: true } } } },
      },
    }),
  "pattern-list",
  [TAGS.catalog, TAGS.scenarios],
  REVALIDATE.content
);

// --- Scenarios --------------------------------------------------------------

/** Just enough of every scenario to compute unlock counts. */
export const getScenarioGates = cached(
  () => prisma.scenario.findMany({ select: { domainId: true, pageRequired: true } }),
  "scenario-gates",
  [TAGS.scenarios],
  REVALIDATE.content
);

export type ScenarioFilters = {
  domain?: string;
  type?: string;
  difficulty?: string;
  tag?: string;
};

export const getScenarioList = cached(
  (filters: ScenarioFilters) =>
    prisma.scenario.findMany({
      where: {
        domain: filters.domain ? { slug: filters.domain } : undefined,
        type: filters.type ? (filters.type as ScenarioType) : undefined,
        difficulty: filters.difficulty ? (filters.difficulty as Difficulty) : undefined,
        tags: filters.tag ? { some: { slug: filters.tag } } : undefined,
      },
      select: {
        id: true,
        slug: true,
        title: true,
        type: true,
        difficulty: true,
        pageRequired: true,
        domain: { select: { name: true } },
        tags: { select: { slug: true, name: true } },
        attempts: { orderBy: { createdAt: "desc" }, take: 1, select: { score: true } },
      },
      orderBy: { pageRequired: "asc" },
    }),
  "scenario-list",
  [TAGS.scenarios, TAGS.attempts],
  REVALIDATE.activity
);

export const getScenarioDetail = cached(
  (slug: string) =>
    prisma.scenario.findUnique({
      where: { slug },
      include: {
        domain: true,
        tags: true,
        patterns: true,
        options: { orderBy: { order: "asc" } },
        notes: { orderBy: { createdAt: "desc" } },
        attempts: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    }),
  "scenario-detail",
  [TAGS.scenarios, TAGS.catalog, TAGS.attempts, TAGS.notes],
  REVALIDATE.activity
);

/** The next scenario after `pageRequired` that is already unlocked at `pagesRead`. */
export const getNextUnlockedScenario = cached(
  (scenarioId: string, pageRequired: number, pagesRead: number) =>
    prisma.scenario.findFirst({
      where: { id: { not: scenarioId }, pageRequired: { gt: pageRequired, lte: pagesRead } },
      orderBy: { pageRequired: "asc" },
      select: { slug: true },
    }),
  "next-unlocked-scenario",
  [TAGS.scenarios],
  REVALIDATE.content
);

// --- Activity ---------------------------------------------------------------

export const getAttemptsForDashboard = cached(
  () =>
    prisma.attempt.findMany({
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        scenarioId: true,
        mode: true,
        score: true,
        createdAt: true,
        scenario: {
          select: {
            slug: true,
            title: true,
            domain: { select: { slug: true, name: true } },
            tags: { select: { slug: true, name: true } },
          },
        },
      },
    }),
  "dashboard-attempts",
  [TAGS.attempts, TAGS.scenarios, TAGS.catalog],
  REVALIDATE.activity
);

export const getServiceDetail = cached(
  (slug: string) =>
    prisma.service.findUnique({
      where: { slug },
      include: {
        scenarios: { select: { slug: true, title: true } },
        notes: { orderBy: { createdAt: "desc" } },
      },
    }),
  "service-detail",
  [TAGS.catalog, TAGS.scenarios, TAGS.notes],
  REVALIDATE.activity
);

export const getPatternDetail = cached(
  (slug: string) =>
    prisma.pattern.findUnique({
      where: { slug },
      include: {
        scenarios: {
          select: { slug: true, title: true, services: { select: { slug: true, name: true } } },
        },
        notes: { orderBy: { createdAt: "desc" } },
        diagrams: { orderBy: { updatedAt: "desc" }, select: { id: true, name: true, updatedAt: true } },
      },
    }),
  "pattern-detail",
  [TAGS.catalog, TAGS.scenarios, TAGS.notes, TAGS.diagrams],
  REVALIDATE.activity
);

export const getDiagramList = cached(
  () =>
    prisma.diagram.findMany({
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, updatedAt: true, nodesJson: true },
    }),
  "diagram-list",
  [TAGS.diagrams],
  REVALIDATE.activity
);

export const getDiagramDetail = cached(
  (id: string) =>
    prisma.diagram.findUnique({
      where: { id },
      include: {
        pattern: { select: { slug: true, name: true } },
        notes: { orderBy: { createdAt: "desc" } },
      },
    }),
  "diagram-detail",
  [TAGS.diagrams, TAGS.notes],
  REVALIDATE.activity
);
