import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CanvasEditor } from "@/components/canvas/CanvasEditor";

export default async function CanvasEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [diagram, services] = await Promise.all([
    prisma.diagram.findUnique({
      where: { id },
      include: {
        pattern: { select: { slug: true, name: true } },
        notes: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.service.findMany({
      select: { slug: true, name: true, category: true },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    }),
  ]);

  if (!diagram) notFound();

  return (
    <CanvasEditor
      diagram={{
        id: diagram.id,
        name: diagram.name,
        nodesJson: diagram.nodesJson,
        edgesJson: diagram.edgesJson,
        pattern: diagram.pattern,
        notes: diagram.notes,
      }}
      services={services}
    />
  );
}
