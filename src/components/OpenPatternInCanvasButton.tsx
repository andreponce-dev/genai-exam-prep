"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OpenPatternInCanvasButton({ patternSlug }: { patternSlug: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const open = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/patterns/${patternSlug}/diagrams`, { method: "POST" });
      const diagram = await res.json();
      if (res.ok) router.push(`/canvas/${diagram.id}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button variant="outline" size="sm" onClick={open} disabled={loading}>
      <Workflow /> {loading ? "Opening..." : "Open in Architecture Canvas"}
    </Button>
  );
}
