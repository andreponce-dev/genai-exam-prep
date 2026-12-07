"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface RecentAttempt {
  id: string;
  mode: string;
  score: number;
  createdAt: string;
  scenario: { slug: string; title: string };
}

const PAGE_SIZE = 10;

function scoreClass(score: number) {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

export function RecentAttemptsList({ attempts }: { attempts: RecentAttempt[] }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visible = attempts.slice(0, visibleCount);
  const hasMore = visibleCount < attempts.length;

  return (
    <>
      <ul className="divide-y">
        {visible.map((a) => (
          <li key={a.id}>
            <Link
              href={`/scenarios/${a.scenario.slug}`}
              className="flex items-center justify-between gap-3 px-6 py-3 text-sm hover:bg-muted/50 transition-colors"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{a.scenario.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant="secondary" className="text-[10px]">
                    {a.mode === "EXAM" ? "Exam" : "Open"}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {new Date(a.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
              </div>
              <span className={`font-semibold shrink-0 ${scoreClass(a.score)}`}>{a.score}%</span>
            </Link>
          </li>
        ))}
      </ul>
      {hasMore && (
        <div className="flex justify-center py-3 border-t">
          <Button variant="outline" size="sm" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
            Load more
          </Button>
        </div>
      )}
    </>
  );
}
