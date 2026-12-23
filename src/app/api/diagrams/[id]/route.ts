import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const diagram = await prisma.diagram.findUnique({
    where: { id },
    include: {
      pattern: { select: { slug: true, name: true } },
      notes: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!diagram) {
    return NextResponse.json({ error: "Diagram not found" }, { status: 404 });
  }
  return NextResponse.json(diagram);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const data: { name?: string; nodesJson?: string; edgesJson?: string } = {};
  if (typeof body.name === "string") data.name = body.name;
  if (body.nodes) data.nodesJson = JSON.stringify(body.nodes);
  if (body.edges) data.edgesJson = JSON.stringify(body.edges);

  const diagram = await prisma.diagram.update({ where: { id }, data });
  invalidate(TAGS.diagrams);
  return NextResponse.json(diagram);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.diagram.delete({ where: { id } });
  invalidate(TAGS.diagrams);
  return NextResponse.json({ ok: true });
}
