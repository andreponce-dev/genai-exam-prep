import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateScenarioDraft } from "@/lib/scenario-generator";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const domainSlug = body.domainSlug as string;
  const type = body.type as string;
  const difficulty = body.difficulty as string;
  const topic = (body.topic as string)?.trim();

  if (!domainSlug || !type || !difficulty || !topic) {
    return NextResponse.json({ error: "domainSlug, type, difficulty, and topic are required" }, { status: 400 });
  }

  const domain = await prisma.domain.findUnique({ where: { slug: domainSlug } });
  if (!domain) {
    return NextResponse.json({ error: "Unknown domain" }, { status: 400 });
  }

  try {
    const draft = await generateScenarioDraft({
      domainName: domain.name,
      domainSlug,
      type,
      difficulty,
      topic,
    });
    return NextResponse.json(draft);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
