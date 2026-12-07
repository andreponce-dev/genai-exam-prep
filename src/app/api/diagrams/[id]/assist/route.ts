import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDiagramAssist } from "@/lib/diagram-assist";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const instruction = (body.instruction as string)?.trim();
  const nodes = (body.nodes ?? []) as { id: string; data: { label: string; serviceSlug: string } }[];
  const edges = (body.edges ?? []) as { id: string; source: string; target: string; label?: string }[];

  if (!instruction) {
    return NextResponse.json({ error: "Instruction cannot be empty" }, { status: 400 });
  }

  const diagram = await prisma.diagram.findUnique({ where: { id } });
  if (!diagram) {
    return NextResponse.json({ error: "Diagram not found" }, { status: 404 });
  }

  const [services, patterns] = await Promise.all([
    prisma.service.findMany({
      select: { slug: true, name: true, category: true, whenToUse: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
    prisma.pattern.findMany({
      select: { slug: true, name: true, description: true },
      orderBy: { name: "asc" },
    }),
  ]);

  try {
    const result = await getDiagramAssist({
      instruction,
      nodes: nodes.map((n) => ({ id: n.id, label: n.data.label, serviceSlug: n.data.serviceSlug })),
      edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, label: e.label })),
      services,
      patterns,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Assist request failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
