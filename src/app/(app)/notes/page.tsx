"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface NoteRow {
  id: string;
  content: string;
  createdAt: string;
  scenario: { slug: string; title: string } | null;
  service: { slug: string; name: string } | null;
  pattern: { slug: string; name: string } | null;
}

function attachmentHref(n: NoteRow) {
  if (n.scenario) return { href: `/scenarios/${n.scenario.slug}`, label: n.scenario.title };
  if (n.service) return { href: `/services/${n.service.slug}`, label: n.service.name };
  if (n.pattern) return { href: `/patterns/${n.pattern.slug}`, label: n.pattern.name };
  return null;
}

export default function NotesPage() {
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    const res = await fetch(`/api/notes${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    const data = await res.json();
    setNotes(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(query), 250);
    return () => clearTimeout(t);
  }, [query, load]);

  const removeNote = async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await fetch(`/api/notes/${id}`, { method: "DELETE" });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Notes</h1>
        <p className="text-sm text-muted-foreground">
          Everything you&apos;ve jotted down across scenarios, services, and patterns.
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search your notes..."
          className="pl-9"
        />
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading...</p>}

      <Card className="p-0">
        <CardContent className="p-0">
          <ul className="divide-y">
            {notes.map((n) => {
              const link = attachmentHref(n);
              return (
                <li key={n.id} className="px-5 py-4">
                  <p className="text-sm whitespace-pre-wrap">{n.content}</p>
                  <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      {link ? (
                        <Link href={link.href} className="text-primary hover:underline">
                          {link.label}
                        </Link>
                      ) : (
                        <Badge variant="outline">unattached</Badge>
                      )}
                      <span>&middot; {new Date(n.createdAt).toLocaleDateString()}</span>
                    </span>
                    <button
                      onClick={() => removeNote(n.id)}
                      className="hover:text-destructive flex items-center gap-1"
                    >
                      <Trash2 className="size-3.5" /> Delete
                    </button>
                  </div>
                </li>
              );
            })}
            {!loading && notes.length === 0 && (
              <li className="px-5 py-10 text-center text-sm text-muted-foreground">
                No notes {query ? "match your search" : "yet"}. Add notes from any scenario, service, or
                pattern page.
              </li>
            )}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
