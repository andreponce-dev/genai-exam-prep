"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export function ReadingProgressWidget({
  pagesRead,
  totalPages,
  unlockedCount,
  totalCount,
}: {
  pagesRead: number;
  totalPages: number;
  unlockedCount: number;
  totalCount: number;
}) {
  const router = useRouter();
  const [value, setValue] = useState(String(pagesRead));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await fetch("/api/reading-progress", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pagesRead: Number(value) }),
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const pct = Math.round((pagesRead / totalPages) * 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-1.5">
          <BookOpen className="size-4" /> Reading Progress
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            max={totalPages}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && save()}
            className="h-8 w-24"
          />
          <span className="text-sm text-muted-foreground">of {totalPages} pages</span>
          <Button size="sm" onClick={save} disabled={saving} className="ml-auto">
            {saving ? "Saving..." : "Update"}
          </Button>
        </div>
        <Progress value={pct} />
        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Lock className="size-3" />
          {unlockedCount} of {totalCount} scenarios unlocked at this page
        </p>
      </CardContent>
    </Card>
  );
}
