import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const diagrams = await prisma.diagram.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, createdAt: true, updatedAt: true },
  });
  return NextResponse.json(diagrams);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const name = (body.name as string)?.trim() || "Untitled diagram";

  const diagram = await prisma.diagram.create({
    data: { name, nodesJson: "[]", edgesJson: "[]" },
  });

  return NextResponse.json(diagram, { status: 201 });
}
