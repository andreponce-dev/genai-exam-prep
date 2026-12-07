"use client";

import { useMemo, useState } from "react";
import { Search, GripVertical } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ServiceIcon } from "@/components/ServiceIcon";

export interface PaletteService {
  slug: string;
  name: string;
  category: string;
}

export const DRAG_MIME = "application/x-aws-service";

export function ServicePalette({ services }: { services: PaletteService[] }) {
  const [query, setQuery] = useState("");

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? services.filter((s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
      : services;
    const map = new Map<string, PaletteService[]>();
    for (const s of filtered) {
      const arr = map.get(s.category) ?? [];
      arr.push(s);
      map.set(s.category, arr);
    }
    return Array.from(map.entries());
  }, [services, query]);

  return (
    <div className="flex h-full flex-col border-r">
      <div className="p-3 border-b">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services..."
            className="pl-8 h-8 text-sm"
          />
        </div>
        <p className="text-[11px] text-muted-foreground mt-1.5">Drag a service onto the canvas</p>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-3">
          {grouped.map(([category, items]) => (
            <div key={category}>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground px-1.5 mb-1">
                {category}
              </p>
              <div className="space-y-1">
                {items.map((s) => (
                  <div
                    key={s.slug}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData(DRAG_MIME, JSON.stringify(s));
                      e.dataTransfer.effectAllowed = "move";
                    }}
                    className="flex items-center gap-1.5 rounded-md border bg-card px-2 py-1.5 text-xs cursor-grab active:cursor-grabbing hover:border-primary/50 hover:bg-muted/50 transition-colors select-none"
                  >
                    <GripVertical className="size-3 text-muted-foreground shrink-0" />
                    <ServiceIcon slug={s.slug} name={s.name} size={18} />
                    <span className="truncate">{s.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {grouped.length === 0 && (
            <p className="text-xs text-muted-foreground px-2 py-4 text-center">No services match.</p>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
