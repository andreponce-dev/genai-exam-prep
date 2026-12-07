import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { NewDiagramButton } from "@/components/canvas/NewDiagramButton";
import { DiagramRow } from "@/components/canvas/DiagramRow";

export const dynamic = "force-dynamic";

export default async function CanvasListPage() {
  const diagrams = await prisma.diagram.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, updatedAt: true, nodesJson: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Architecture Canvas</h1>
          <p className="text-sm text-muted-foreground">
            Drag AWS services onto a canvas and connect them &mdash; or just tell the AI what to wire up.
          </p>
        </div>
        <NewDiagramButton />
      </div>

      {diagrams.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <p className="text-sm text-muted-foreground">No diagrams yet.</p>
            <NewDiagramButton />
          </CardContent>
        </Card>
      ) : (
        <Card className="p-0">
          <CardContent className="p-0">
            <ul className="divide-y">
              {diagrams.map((d) => (
                <DiagramRow
                  key={d.id}
                  id={d.id}
                  name={d.name}
                  nodeCount={JSON.parse(d.nodesJson || "[]").length}
                  updatedAt={d.updatedAt.toISOString()}
                />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
