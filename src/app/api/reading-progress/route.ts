import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";

async function getOrCreate() {
  return prisma.readingProgress.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", pagesRead: 0, totalPages: 682 },
  });
}

export async function GET() {
  const progress = await getOrCreate();
  return NextResponse.json(progress);
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const current = await getOrCreate();
  const pagesRead = Math.max(0, Math.min(current.totalPages, Math.round(Number(body.pagesRead) || 0)));

  const progress = await prisma.readingProgress.update({
    where: { id: "singleton" },
    data: { pagesRead },
  });
  invalidate(TAGS.readingProgress);
  return NextResponse.json(progress);
}
