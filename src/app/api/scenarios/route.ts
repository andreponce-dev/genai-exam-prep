import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const domain = searchParams.get("domain");
  const type = searchParams.get("type");
  const difficulty = searchParams.get("difficulty");
  const tag = searchParams.get("tag");

  const scenarios = await prisma.scenario.findMany({
    where: {
      domain: domain ? { slug: domain } : undefined,
      type: type ? (type as "OPTIMIZE" | "AGENTIC_DESIGN" | "ARCHITECTURE") : undefined,
      difficulty: difficulty
        ? (difficulty as "EASY" | "MEDIUM" | "HARD")
        : undefined,
      tags: tag ? { some: { slug: tag } } : undefined,
    },
    include: {
      domain: true,
      tags: true,
      attempts: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const result = scenarios.map((s) => ({
    id: s.id,
    slug: s.slug,
    title: s.title,
    type: s.type,
    difficulty: s.difficulty,
    domain: { slug: s.domain.slug, name: s.domain.name },
    tags: s.tags.map((t) => ({ slug: t.slug, name: t.name })),
    lastAttempt: s.attempts[0]
      ? { mode: s.attempts[0].mode, score: s.attempts[0].score }
      : null,
  }));

  return NextResponse.json(result);
}

// Authored/AI-drafted options arrive with the correct one first far more
// often than chance - shuffling here, at the single place scenarios get
// persisted, is what actually fixes the "answer is always A" tell for every
// creation path (generator, manual form) rather than relying on prompting.
function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  const title = (body.title as string)?.trim();
  const domainSlug = body.domainSlug as string;
  const type = body.type as "OPTIMIZE" | "AGENTIC_DESIGN" | "ARCHITECTURE";
  const difficulty = body.difficulty as "EASY" | "MEDIUM" | "HARD";
  const situation = (body.situation as string)?.trim();
  const constraints = (body.constraints as string)?.trim();
  const question = (body.question as string)?.trim();
  const referenceSolution = (body.referenceSolution as string)?.trim();
  const rubricNotes = (body.rubricNotes as string)?.trim();
  const tagNames = ((body.tags as string[]) ?? []).map((t) => t.trim()).filter(Boolean);
  const options = (body.options ?? []) as { label: string; text: string; isCorrect: boolean; rubric: string }[];

  if (!title || !domainSlug || !type || !difficulty || !situation || !constraints || !question || !referenceSolution || !rubricNotes) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (options.length < 2) {
    return NextResponse.json({ error: "At least 2 options are required" }, { status: 400 });
  }
  if (options.filter((o) => o.isCorrect).length !== 1) {
    return NextResponse.json({ error: "Exactly one option must be marked correct" }, { status: 400 });
  }
  if (options.some((o) => !o.text?.trim() || !o.rubric?.trim())) {
    return NextResponse.json({ error: "Every option needs text and a rubric" }, { status: 400 });
  }

  const domain = await prisma.domain.findUnique({ where: { slug: domainSlug } });
  if (!domain) {
    return NextResponse.json({ error: "Unknown domain" }, { status: 400 });
  }

  let slug = slugify(title);
  if (!slug) slug = `scenario-${Date.now()}`;
  const existing = await prisma.scenario.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now().toString(36)}`;

  const scenario = await prisma.scenario.create({
    data: {
      slug,
      title,
      type,
      difficulty,
      domainId: domain.id,
      situation,
      constraints,
      question,
      referenceSolution,
      rubricNotes,
      // User-authored scenarios aren't tied to the source deck, so they're
      // unlocked immediately rather than gated behind reading progress.
      pageRequired: 0,
      tags: {
        connectOrCreate: tagNames.map((name) => ({
          where: { slug: slugify(name) },
          create: { slug: slugify(name), name },
        })),
      },
      options: {
        create: shuffle(options).map((o, idx) => ({
          label: String.fromCharCode(65 + idx),
          text: o.text.trim(),
          isCorrect: o.isCorrect,
          rubric: o.rubric.trim(),
          order: idx,
        })),
      },
    },
  });
  invalidate(TAGS.scenarios, TAGS.catalog);

  return NextResponse.json(scenario, { status: 201 });
}
