"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface NoteLite {
  id: string;
  content: string;
  createdAt: string | Date;
}

interface NotesWidgetProps {
  scenarioId?: string;
  serviceId?: string;
  patternId?: string;
  diagramId?: string;
  initialNotes: NoteLite[];
  title?: string;
}

export function NotesWidget({
  scenarioId,
  serviceId,
  patternId,
  diagramId,
  initialNotes,
  title = "Your notes",
}: NotesWidgetProps) {
  const [notes, setNotes] = useState(initialNotes);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!draft.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft, scenarioId, serviceId, patternId, diagramId }),
      });
      const note = await res.json();
      if (res.ok) {
        setNotes((prev) => [note, ...prev]);
        setDraft("");
      }
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            placeholder="Jot down a note..."
          />
          <Button size="sm" onClick={add} disabled={!draft.trim() || saving}>
            Add note
          </Button>
        </div>
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="text-sm bg-muted/50 rounded-md p-2 flex justify-between gap-2">
              <span className="whitespace-pre-wrap">{n.content}</span>
              <button
                onClick={() => remove(n.id)}
                className="text-muted-foreground hover:text-destructive shrink-0"
                aria-label="Delete note"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
          {notes.length === 0 && <p className="text-xs text-muted-foreground">No notes yet.</p>}
        </ul>
      </CardContent>
    </Card>
  );
}
