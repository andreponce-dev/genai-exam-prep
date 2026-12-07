"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NewDiagramButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const create = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/diagrams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Untitled diagram" }),
      });
      const diagram = await res.json();
      router.push(`/canvas/${diagram.id}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={create} disabled={loading}>
      <Plus /> New diagram
    </Button>
  );
}
