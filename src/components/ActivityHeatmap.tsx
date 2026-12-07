"use client";

import { useMemo, useState } from "react";

export interface DayCount {
  date: string; // YYYY-MM-DD (UTC)
  count: number;
}

const WEEKS = 20;
const CELL = 12;
const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function toKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

function levelStyle(count: number, maxCount: number): { background: string; opacity: number } {
  if (count === 0) return { background: "var(--color-muted)", opacity: 1 };
  const ratio = count / Math.max(maxCount, 1);
  if (ratio <= 0.34) return { background: "var(--color-primary)", opacity: 0.35 };
  if (ratio <= 0.67) return { background: "var(--color-primary)", opacity: 0.65 };
  return { background: "var(--color-primary)", opacity: 1 };
}

export function ActivityHeatmap({ data }: { data: DayCount[] }) {
  const [hovered, setHovered] = useState<{ date: string; count: number; x: number; y: number } | null>(null);
  const countByDate = useMemo(() => new Map(data.map((d) => [d.date, d.count])), [data]);

  const { columns, monthMarks, maxCount, totalCount } = useMemo(() => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const totalDays = WEEKS * 7;
    const start = new Date(today);
    start.setUTCDate(start.getUTCDate() - (totalDays - 1));
    const startSunday = new Date(start);
    startSunday.setUTCDate(startSunday.getUTCDate() - startSunday.getUTCDay());

    const cols: { date: string; count: number; inRange: boolean }[][] = [];
    const marks: { col: number; label: string }[] = [];
    let max = 0;
    let total = 0;
    let lastMonth = -1;
    const cursor = new Date(startSunday);
    const weeksNeeded = Math.ceil((today.getTime() - startSunday.getTime()) / (7 * 86400000)) + 1;

    for (let w = 0; w < weeksNeeded; w++) {
      const col: { date: string; count: number; inRange: boolean }[] = [];
      for (let d = 0; d < 7; d++) {
        const key = toKey(cursor);
        const count = countByDate.get(key) ?? 0;
        const inRange = cursor >= start && cursor <= today;
        if (inRange) {
          max = Math.max(max, count);
          total += count;
        }
        if (d === 0) {
          const month = cursor.getUTCMonth();
          if (month !== lastMonth && cursor >= start) {
            marks.push({ col: w, label: MONTH_LABELS[month] });
            lastMonth = month;
          }
        }
        col.push({ date: key, count, inRange });
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }
      cols.push(col);
    }
    return { columns: cols, monthMarks: marks, maxCount: max, totalCount: total };
  }, [countByDate]);

  return (
    <div className="relative">
      <p className="text-xs text-muted-foreground mb-3">
        {totalCount} exercise{totalCount === 1 ? "" : "s"} solved in the last {WEEKS} weeks.
      </p>
      <div className="flex gap-[3px] w-full">
        <div className="flex flex-col gap-[3px] pr-1 shrink-0">
          {DAY_LABELS.map((l, i) => (
            <span
              key={i}
              className="text-[9px] text-muted-foreground leading-none w-4 flex-1 flex items-center"
            >
              {l}
            </span>
          ))}
        </div>
        <div className="flex-1 min-w-0">
          <div className="relative mb-1 h-3.5">
            {monthMarks.map((m, i) => (
              <span
                key={i}
                className="absolute text-[10px] text-muted-foreground"
                style={{ left: `${(m.col / columns.length) * 100}%` }}
              >
                {m.label}
              </span>
            ))}
          </div>
          <div className="flex gap-[3px]">
            {columns.map((col, wi) => (
              <div key={wi} className="flex-1 min-w-0 flex flex-col gap-[3px]">
                {col.map((day, di) => (
                  <div
                    key={di}
                    className="w-full aspect-square rounded-[2px] transition-transform hover:scale-125"
                    style={{
                      visibility: day.inRange ? "visible" : "hidden",
                      cursor: day.inRange ? "pointer" : "default",
                      ...levelStyle(day.count, maxCount),
                    }}
                    onMouseEnter={(e) => {
                      if (!day.inRange) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHovered({ date: day.date, count: day.count, x: rect.left, y: rect.top });
                    }}
                    onMouseLeave={() => setHovered(null)}
                  />
                ))}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1.5 mt-2 justify-end text-[10px] text-muted-foreground">
            <span>Less</span>
            {[0, 1, 2, 3].map((l) => (
              <div
                key={l}
                className="rounded-[2px]"
                style={{ width: CELL, height: CELL, ...levelStyle(l === 0 ? 0 : Math.max(1, Math.ceil((l / 3) * maxCount)), maxCount) }}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>

      {hovered && (
        <div
          className="pointer-events-none fixed z-50 rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: hovered.x, top: hovered.y - 48 }}
        >
          <p className="font-medium">
            {hovered.count} {hovered.count === 1 ? "exercise" : "exercises"}
          </p>
          <p className="text-muted-foreground">
            {new Date(`${hovered.date}T00:00:00Z`).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
          </p>
        </div>
      )}
    </div>
  );
}
