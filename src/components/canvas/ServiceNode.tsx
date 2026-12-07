import { Handle, Position, type NodeProps } from "@xyflow/react";
import { awsIconFor } from "@/lib/aws-icons";

export interface ServiceNodeData extends Record<string, unknown> {
  label: string;
  serviceSlug: string;
  category?: string;
}

export function ServiceNode({ data, selected }: NodeProps) {
  const nodeData = data as ServiceNodeData;

  return (
    <div className="flex w-24 flex-col items-center gap-1.5">
      <Handle
        type="target"
        position={Position.Left}
        className="!size-2.5 !border-2 !border-background !bg-muted-foreground/50"
      />
      <div
        className={`flex size-14 items-center justify-center rounded-xl bg-card shadow-sm transition-all ${
          selected ? "ring-2 ring-primary shadow-md" : "border border-border"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny fixed-size static AWS icon */}
        <img src={awsIconFor(nodeData.serviceSlug)} alt="" width={40} height={40} className="rounded-md" />
      </div>
      <p className="w-full truncate text-center text-[11px] font-medium leading-tight" title={nodeData.label}>
        {nodeData.label}
      </p>
      {nodeData.category && (
        <p className="w-full truncate text-center text-[9px] text-muted-foreground leading-tight">
          {nodeData.category}
        </p>
      )}
      <Handle
        type="source"
        position={Position.Right}
        className="!size-2.5 !border-2 !border-background !bg-muted-foreground/50"
      />
    </div>
  );
}
