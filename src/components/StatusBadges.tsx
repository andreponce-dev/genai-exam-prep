import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "cn";

const TYPE_LABELS: Record<string, string> = {
  OPTIMIZE: "Optimize",
  AGENTIC_DESIGN: "Agentic Design",
  ARCHITECTURE: "Architecture",
};

const TYPE_STYLES: Record<string, string> = {
  OPTIMIZE: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  AGENTIC_DESIGN: "bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300",
  ARCHITECTURE: "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-900/40 dark:text-fuchsia-300",
};

const DIFFICULTY_LEVEL: Record<string, number> = { EASY: 1, MEDIUM: 2, HARD: 3 };
const DIFFICULTY_LABEL: Record<string, string> = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };
// Green -> purple scale: each level lights up one more bar, in its own hue along the scale.
const DIFFICULTY_COLOR: Record<string, string> = {
  EASY: "bg-emerald-500",
  MEDIUM: "bg-indigo-500",
  HARD: "bg-purple-600",
};
const BAR_HEIGHTS = ["h-2", "h-3", "h-4"];

export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const level = DIFFICULTY_LEVEL[difficulty] ?? 1;
  const color = DIFFICULTY_COLOR[difficulty] ?? "bg-muted-foreground";

  return (
    <Tooltip>
      <TooltipTrigger className="group flex items-end gap-0.5 rounded-sm p-0.5 -m-0.5 cursor-default outline-none">
        {BAR_HEIGHTS.map((height, i) => {
          const barNumber = i + 1;
          const filled = barNumber <= level;
          return (
            <span
              key={barNumber}
              className={cn(
                "w-1 rounded-full transition-all duration-150",
                height,
                filled ? color : "bg-muted",
                filled && "group-hover:brightness-110 group-hover:scale-y-110",
                !filled && "group-hover:bg-muted-foreground/30"
              )}
            />
          );
        })}
      </TooltipTrigger>
      <TooltipContent>{DIFFICULTY_LABEL[difficulty] ?? difficulty}</TooltipContent>
    </Tooltip>
  );
}

export function TypeBadge({ type }: { type: string }) {
  return (
    <Badge variant="outline" className={cn("border-transparent", TYPE_STYLES[type])}>
      {TYPE_LABELS[type] ?? type}
    </Badge>
  );
}
