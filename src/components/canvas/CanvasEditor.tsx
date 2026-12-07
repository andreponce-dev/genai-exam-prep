"use client";

import { useCallback, useRef, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  MarkerType,
  addEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  type Connection,
  type DefaultEdgeOptions,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Sparkles,
  Trash2,
  Maximize2,
  Lightbulb,
  PanelRightClose,
  PanelRightOpen,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ServicePalette, DRAG_MIME, type PaletteService } from "@/components/canvas/ServicePalette";
import { ServiceNode, type ServiceNodeData } from "@/components/canvas/ServiceNode";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotesWidget } from "@/components/NotesWidget";

const nodeTypes = { service: ServiceNode };

interface DiagramPayload {
  id: string;
  name: string;
  nodesJson: string;
  edgesJson: string;
  pattern?: { slug: string; name: string } | null;
  notes?: { id: string; content: string; createdAt: string | Date }[];
}

interface AssistOperation {
  op: "add_node" | "add_edge" | "remove_node" | "remove_edge" | "rename_node";
  tempId?: string;
  serviceSlug?: string;
  label?: string;
  source?: string;
  target?: string;
  id?: string;
}

const defaultEdgeOptions: DefaultEdgeOptions = {
  type: "smoothstep",
  animated: true,
  style: { strokeWidth: 2, stroke: "var(--color-primary)" },
  markerEnd: { type: MarkerType.ArrowClosed, color: "var(--color-primary)", width: 18, height: 18 },
};

let idCounter = 0;
function nextId() {
  idCounter += 1;
  return `n${Date.now().toString(36)}${idCounter}`;
}

function CanvasEditorInner({ diagram, services }: { diagram: DiagramPayload; services: PaletteService[] }) {
  const router = useRouter();
  const { screenToFlowPosition, fitView } = useReactFlow();
  const { resolvedTheme } = useTheme();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const [name, setName] = useState(diagram.name);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ServiceNodeData>>(
    JSON.parse(diagram.nodesJson || "[]")
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(JSON.parse(diagram.edgesJson || "[]"));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [instruction, setInstruction] = useState("");
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistMessage, setAssistMessage] = useState<string | null>(null);
  const [rationale, setRationale] = useState<string[]>([]);
  const [assistError, setAssistError] = useState<string | null>(null);

  const markDirty = useCallback(() => setDirty(true), []);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge({ ...connection, id: nextId() }, eds));
      markDirty();
    },
    [setEdges, markDirty]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData(DRAG_MIME);
      if (!raw) return;
      const service = JSON.parse(raw) as PaletteService;
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const newNode: Node<ServiceNodeData> = {
        id: nextId(),
        type: "service",
        position,
        data: { label: service.name, serviceSlug: service.slug, category: service.category },
      };
      setNodes((nds) => [...nds, newNode]);
      markDirty();
    },
    [screenToFlowPosition, setNodes, markDirty]
  );

  const save = useCallback(async () => {
    setSaving(true);
    try {
      await fetch(`/api/diagrams/${diagram.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, nodes, edges }),
      });
      setDirty(false);
    } finally {
      setSaving(false);
    }
  }, [diagram.id, name, nodes, edges]);

  const clearCanvas = useCallback(() => {
    setNodes([]);
    setEdges([]);
    markDirty();
  }, [setNodes, setEdges, markDirty]);

  const runAssist = useCallback(async () => {
    if (!instruction.trim()) return;
    setAssistLoading(true);
    setAssistError(null);
    setAssistMessage(null);
    try {
      const res = await fetch(`/api/diagrams/${diagram.id}/assist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction, nodes, edges }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Assist failed");

      const tempIdMap = new Map<string, string>();
      let nextNodes = [...nodes];
      let nextEdges = [...edges];

      const resolve = (ref: string) => tempIdMap.get(ref) ?? ref;

      for (const op of data.operations as AssistOperation[]) {
        if (op.op === "add_node" && op.serviceSlug) {
          const service = services.find((s) => s.slug === op.serviceSlug);
          const realId = nextId();
          if (op.tempId) tempIdMap.set(op.tempId, realId);
          const count = nextNodes.length;
          nextNodes = [
            ...nextNodes,
            {
              id: realId,
              type: "service",
              position: { x: 100 + (count % 4) * 220, y: 100 + Math.floor(count / 4) * 140 },
              data: {
                label: op.label || service?.name || op.serviceSlug,
                serviceSlug: op.serviceSlug,
                category: service?.category,
              },
            },
          ];
        } else if (op.op === "add_edge" && op.source && op.target) {
          nextEdges = [
            ...nextEdges,
            { id: nextId(), source: resolve(op.source), target: resolve(op.target), label: op.label },
          ];
        } else if (op.op === "remove_node" && op.id) {
          const realId = resolve(op.id);
          nextNodes = nextNodes.filter((n) => n.id !== realId);
          nextEdges = nextEdges.filter((e) => e.source !== realId && e.target !== realId);
        } else if (op.op === "remove_edge" && op.id) {
          nextEdges = nextEdges.filter((e) => e.id !== resolve(op.id!));
        } else if (op.op === "rename_node" && op.id && op.label) {
          const realId = resolve(op.id);
          nextNodes = nextNodes.map((n) => (n.id === realId ? { ...n, data: { ...n.data, label: op.label! } } : n));
        }
      }

      setNodes(nextNodes);
      setEdges(nextEdges);
      setAssistMessage(data.message);
      setRationale(data.rationale ?? []);
      setInstruction("");
      markDirty();
      setTimeout(() => fitView({ duration: 400 }), 50);
    } catch (e) {
      setAssistError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setAssistLoading(false);
    }
  }, [instruction, nodes, edges, diagram.id, services, setNodes, setEdges, markDirty, fitView]);

  return (
    <div className="flex h-screen flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        <Button variant="ghost" size="icon" onClick={() => router.push("/canvas")} aria-label="Back to diagrams">
          <ArrowLeft />
        </Button>
        <Input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            markDirty();
          }}
          className="h-8 max-w-56 font-medium"
        />
        <span className="text-xs text-muted-foreground">{dirty ? "Unsaved changes" : "Saved"}</span>
        {diagram.pattern && (
          <Link
            href={`/patterns/${diagram.pattern.slug}`}
            className="flex items-center gap-1 rounded-full border bg-muted/50 px-2.5 py-1 text-xs hover:bg-muted transition-colors"
          >
            <Workflow className="size-3" /> Based on: {diagram.pattern.name}
          </Link>
        )}
        <span className="flex-1" />
        <Button variant="outline" size="sm" onClick={() => fitView({ duration: 300 })}>
          <Maximize2 /> Fit view
        </Button>
        <Button variant="outline" size="sm" onClick={clearCanvas}>
          <Trash2 /> Clear
        </Button>
        <Button size="sm" onClick={save} disabled={saving}>
          <Save /> {saving ? "Saving..." : "Save"}
        </Button>
        <Button
          variant={panelOpen ? "secondary" : "outline"}
          size="sm"
          onClick={() => setPanelOpen((v) => !v)}
        >
          {panelOpen ? <PanelRightClose /> : <PanelRightOpen />} Architecture Advisor
        </Button>
        <ThemeToggle />
      </header>

      <div className="flex flex-1 min-h-0">
        <div className="w-56 shrink-0">
          <ServicePalette services={services} />
        </div>

        <div
          className="flex-1 relative"
          ref={wrapperRef}
          data-theme={resolvedTheme === "dark" ? "dark" : "light"}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={(c) => {
              onNodesChange(c);
              markDirty();
            }}
            onEdgesChange={(c) => {
              onEdgesChange(c);
              markDirty();
            }}
            onConnect={onConnect}
            onDrop={onDrop}
            onDragOver={onDragOver}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={18} size={1.5} className="opacity-40" />
            <Controls showInteractive={false} />
            <MiniMap
              pannable
              zoomable
              className="!bg-card !border !rounded-lg overflow-hidden"
              maskColor="var(--color-muted)"
              nodeColor="var(--color-primary)"
            />
          </ReactFlow>
        </div>

        {panelOpen && (
          <div className="w-80 shrink-0 border-l flex flex-col">
            <div className="p-3 border-b space-y-2">
              <p className="text-sm font-medium flex items-center gap-1.5">
                <Sparkles className="size-4" /> Architecture Advisor
              </p>
              <p className="text-xs text-muted-foreground">
                Describe what you&apos;re building and its requirements - traffic, budget, latency,
                compliance - and get a complete proposed architecture with the reasoning behind it.
                Or give a small edit like &quot;connect S3 to Lambda&quot;.
              </p>
              <Textarea
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder="e.g. A production RAG chatbot for 10k internal employees, strict compliance requirements, cost-conscious, needs guardrails and audit logging."
                rows={5}
                className="text-sm"
              />
              <Button onClick={runAssist} disabled={assistLoading || !instruction.trim()} className="w-full">
                {assistLoading ? "Designing..." : "Design architecture"}
              </Button>
              {assistError && (
                <Alert variant="destructive" className="py-2">
                  <AlertDescription className="text-xs">{assistError}</AlertDescription>
                </Alert>
              )}
            </div>
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-3">
                {assistMessage && <p className="text-sm font-medium">{assistMessage}</p>}
                {rationale.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                      <Lightbulb className="size-3.5" /> Why this design
                    </p>
                    <ul className="space-y-2">
                      {rationale.map((r, i) => (
                        <li key={i} className="text-sm leading-relaxed rounded-lg bg-muted/50 p-2.5">
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Reasoning for the proposed architecture will show up here after you ask for a
                    design.
                  </p>
                )}

                <div className="pt-2 border-t">
                  <NotesWidget
                    diagramId={diagram.id}
                    initialNotes={diagram.notes ?? []}
                    title="Explanation"
                  />
                </div>
              </div>
            </ScrollArea>
          </div>
        )}
      </div>
    </div>
  );
}

export function CanvasEditor(props: { diagram: DiagramPayload; services: PaletteService[] }) {
  return (
    <ReactFlowProvider>
      <CanvasEditorInner {...props} />
    </ReactFlowProvider>
  );
}
