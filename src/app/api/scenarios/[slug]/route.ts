import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  const scenario = await prisma.scenario.findUnique({
    where: { slug },
    include: {
      domain: true,
      tags: true,
      services: true,
      patterns: true,
      options: {
        orderBy: { order: "asc" },
        select: { id: true, label: true, text: true, order: true },
      },
      attempts: {
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
  });

  if (!scenario) {
    return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
  }

  return NextResponse.json(scenario);
}
