import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const pattern = await prisma.pattern.findUnique({
    where: { slug },
    include: {
      scenarios: { select: { slug: true, title: true } },
      notes: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!pattern) {
    return NextResponse.json({ error: "Pattern not found" }, { status: 404 });
  }

  return NextResponse.json(pattern);
}
