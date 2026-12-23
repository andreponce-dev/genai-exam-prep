import { notFound } from "next/navigation";
import { getDiagramDetail, getServices } from "@/lib/data";
import { CanvasEditor } from "@/components/canvas/CanvasEditor";

export default async function CanvasEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [diagram, services] = await Promise.all([
    getDiagramDetail(id),
    getServices(),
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
      services={services.map((s) => ({ slug: s.slug, name: s.name, category: s.category }))}
    />
  );
}
