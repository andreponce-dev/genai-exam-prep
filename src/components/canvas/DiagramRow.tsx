"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronRight, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function DiagramRow({
  id,
  name,
  nodeCount,
  updatedAt,
}: {
  id: string;
  name: string;
  nodeCount: number;
  updatedAt: string;
}) {
  const router = useRouter();
  const [removed, setRemoved] = useState(false);

  if (removed) return null;

  return (
    <li
      className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/50 transition-colors cursor-pointer"
      onClick={() => router.push(`/canvas/${id}`)}
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium text-sm truncate">{name}</p>
        <p className="text-xs text-muted-foreground">
          Updated {new Date(updatedAt).toLocaleDateString()}
        </p>
      </div>
      <Badge variant="secondary" className="text-[10px]">
        {nodeCount} node{nodeCount === 1 ? "" : "s"}
      </Badge>
      <button
        onClick={async (e) => {
          e.stopPropagation();
          setRemoved(true);
          await fetch(`/api/diagrams/${id}`, { method: "DELETE" });
        }}
        className="text-muted-foreground hover:text-destructive p-1"
        aria-label="Delete diagram"
      >
        <Trash2 className="size-4" />
      </button>
      <ChevronRight className="size-4 text-muted-foreground shrink-0" />
    </li>
  );
}
