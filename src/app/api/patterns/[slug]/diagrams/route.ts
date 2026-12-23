import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";

// Lists diagrams already based on this pattern.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const pattern = await prisma.pattern.findUnique({ where: { slug } });
  if (!pattern) {
    return NextResponse.json({ error: "Pattern not found" }, { status: 404 });
  }

  const diagrams = await prisma.diagram.findMany({
    where: { patternId: pattern.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, updatedAt: true },
  });

  return NextResponse.json(diagrams);
}

// Creates a new diagram seeded with the services this pattern's scenarios
// typically use, pre-arranged left-to-right, and linked back to the pattern.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const pattern = await prisma.pattern.findUnique({
    where: { slug },
    include: { scenarios: { include: { services: true } } },
  });
  if (!pattern) {
    return NextResponse.json({ error: "Pattern not found" }, { status: 404 });
  }

  const services = Array.from(
    new Map(pattern.scenarios.flatMap((s) => s.services).map((s) => [s.slug, s])).values()
  );

  const nodes = services.map((s, i) => ({
    id: `n${i}`,
    type: "service",
    position: { x: 80 + (i % 4) * 220, y: 80 + Math.floor(i / 4) * 140 },
    data: { label: s.name, serviceSlug: s.slug, category: s.category },
  }));

  const diagram = await prisma.diagram.create({
    data: {
      name: pattern.name,
      nodesJson: JSON.stringify(nodes),
      edgesJson: "[]",
      patternId: pattern.id,
    },
  });
  invalidate(TAGS.diagrams);

  return NextResponse.json(diagram, { status: 201 });
}
