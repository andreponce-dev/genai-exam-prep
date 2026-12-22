"use client";

import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";
import { DifficultyBadge, TypeBadge } from "@/components/StatusBadges";
import { Badge } from "@/components/ui/badge";
import { cn } from "cn";

interface ScenarioRowData {
  slug: string;
  title: string;
  type: string;
  difficulty: string;
  domainName: string;
  tags: { slug: string; name: string }[];
  lastScore: number | null;
  pageRequired: number;
  locked: boolean;
}

function scoreClass(score: number) {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

export function ScenarioTableRow({ index, scenario }: { index: number; scenario: ScenarioRowData }) {
  const router = useRouter();
  const { locked } = scenario;

  return (
    <TableRow
      className={cn(locked ? "cursor-not-allowed opacity-50" : "cursor-pointer")}
      onClick={() => !locked && router.push(`/scenarios/${scenario.slug}`)}
      // Rows aren't <Link>s, so warm the route on hover the way a Link would.
      onMouseEnter={() => !locked && router.prefetch(`/scenarios/${scenario.slug}`)}
    >
      <TableCell className="text-muted-foreground">{index}</TableCell>
      <TableCell className="font-medium max-w-xs truncate">
        {locked && <Lock className="inline size-3 mr-1.5 -mt-0.5 text-muted-foreground" />}
        {scenario.title}
      </TableCell>
      <TableCell className="text-muted-foreground whitespace-nowrap">
        {locked ? (
          <span className="text-muted-foreground">&mdash;</span>
        ) : scenario.lastScore !== null ? (
          scenario.domainName
        ) : (
          <span className="text-muted-foreground">&mdash;</span>
        )}
      </TableCell>
      <TableCell>{!locked && <TypeBadge type={scenario.type} />}</TableCell>
      <TableCell>
        {!locked && scenario.lastScore !== null ? (
          <DifficultyBadge difficulty={scenario.difficulty} />
        ) : (
          <span className="text-muted-foreground">&mdash;</span>
        )}
      </TableCell>
      <TableCell className="max-w-48 overflow-hidden">
        {locked ? (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            Unlocks at page {scenario.pageRequired}
          </span>
        ) : (
          <div className="flex flex-nowrap items-center gap-1 overflow-hidden">
            {scenario.tags.slice(0, 1).map((t) => (
              <Badge key={t.slug} variant="secondary" className="text-[10px] shrink-0">
                {t.name}
              </Badge>
            ))}
            {scenario.tags.length > 1 && (
              <Badge variant="outline" className="text-[10px] shrink-0">
                +{scenario.tags.length - 1}
              </Badge>
            )}
          </div>
        )}
      </TableCell>
      <TableCell className="text-right">
        {locked ? (
          <Lock className="inline size-3.5 text-muted-foreground" />
        ) : scenario.lastScore !== null ? (
          <span className={`font-semibold ${scoreClass(scenario.lastScore)}`}>{scenario.lastScore}%</span>
        ) : (
          <span className="text-muted-foreground">&mdash;</span>
        )}
      </TableCell>
    </TableRow>
  );
}
