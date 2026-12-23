import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const scenarioId = searchParams.get("scenarioId");
  const serviceId = searchParams.get("serviceId");
  const patternId = searchParams.get("patternId");
  const diagramId = searchParams.get("diagramId");

  const notes = await prisma.note.findMany({
    where: {
      content: q ? { contains: q } : undefined,
      scenarioId: scenarioId ?? undefined,
      serviceId: serviceId ?? undefined,
      patternId: patternId ?? undefined,
      diagramId: diagramId ?? undefined,
    },
    include: {
      scenario: { select: { slug: true, title: true } },
      service: { select: { slug: true, name: true } },
      pattern: { select: { slug: true, name: true } },
      diagram: { select: { id: true, name: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(notes);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { content, scenarioId, serviceId, patternId, diagramId } = body;

  if (!content || typeof content !== "string" || !content.trim()) {
    return NextResponse.json({ error: "Content is required" }, { status: 400 });
  }

  const note = await prisma.note.create({
    data: {
      content,
      scenarioId: scenarioId || null,
      serviceId: serviceId || null,
      patternId: patternId || null,
      diagramId: diagramId || null,
    },
  });
  invalidate(TAGS.notes);

  return NextResponse.json(note, { status: 201 });
}
