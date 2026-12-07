"use client";

import { useId, useState } from "react";

export interface RadarDatum {
  slug: string;
  name: string;
  /** Coverage-weighted mastery (0-100): score earned / unlocked scenarios in the domain. */
  score: number;
  /** Raw average accuracy on attempted scenarios only - shown in the tooltip for context. */
  avgScore: number;
  attempts: number;
  unlockedTotal: number;
}

// Full domain names are too long for an axis label - short, scannable labels
// for the eight fixed AIP-C01 domains instead.
const SHORT_LABEL: Record<string, string> = {
  "fundamentals-bedrock": "Fundamentals",
  "managing-data": "Data",
  "agentic-ai": "Agentic AI",
  "operational-efficiency": "Ops & Cost",
  sagemaker: "SageMaker",
  "more-tools": "Integration",
  "governance-qa": "Governance",
  "security-identity-compliance": "Security",
};

const SIZE = 300;
const CENTER = SIZE / 2;
const RADIUS = 104;
const RINGS = [0.25, 0.5, 0.75, 1];
const BAND_FILLS = ["var(--color-card)", "var(--color-muted)"];

function point(angle: number, r: number) {
  return { x: CENTER + r * Math.cos(angle), y: CENTER + r * Math.sin(angle) };
}

function scoreColorClass(score: number) {
  if (score >= 80) return "fill-emerald-500 stroke-emerald-500 dark:fill-emerald-400 dark:stroke-emerald-400";
  if (score >= 50) return "fill-amber-500 stroke-amber-500 dark:fill-amber-400 dark:stroke-amber-400";
  return "fill-rose-500 stroke-rose-500 dark:fill-rose-400 dark:stroke-rose-400";
}

export function KnowledgeRadar({ data }: { data: RadarDatum[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const gradientId = useId();
  const n = data.length;
  const angleFor = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

  const vertices = data.map((d, i) => {
    const a = angleFor(i);
    const r = (Math.max(0, Math.min(100, d.score)) / 100) * RADIUS;
    return { ...d, angle: a, ...point(a, r) };
  });

  const polygonPoints = vertices.map((v) => `${v.x},${v.y}`).join(" ");
  const active = hovered !== null ? vertices[hovered] : null;

  return (
    <div className="relative w-full max-w-sm mx-auto">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full h-auto overflow-visible">
        <defs>
          <radialGradient id={gradientId}>
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.08" />
          </radialGradient>
        </defs>

        {/* background bands - alternating fill so rings read as filled zones, not just outlines */}
        {[...RINGS].sort((a, b) => b - a).map((f, idx) => (
          <polygon
            key={`band-${f}`}
            points={Array.from({ length: n }, (_, i) => {
              const p = point(angleFor(i), RADIUS * f);
              return `${p.x},${p.y}`;
            }).join(" ")}
            fill={BAND_FILLS[idx % BAND_FILLS.length]}
          />
        ))}

        {/* grid rings */}
        {RINGS.map((f) => (
          <polygon
            key={f}
            points={Array.from({ length: n }, (_, i) => {
              const p = point(angleFor(i), RADIUS * f);
              return `${p.x},${p.y}`;
            }).join(" ")}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={1}
          />
        ))}

        {/* spokes */}
        {vertices.map((v, i) => {
          const edge = point(v.angle, RADIUS);
          return (
            <line
              key={i}
              x1={CENTER}
              y1={CENTER}
              x2={edge.x}
              y2={edge.y}
              stroke="var(--color-border)"
              strokeWidth={1}
            />
          );
        })}

        {/* data shape */}
        <polygon points={polygonPoints} fill={`url(#${gradientId})`} stroke="var(--color-primary)" strokeWidth={2} />

        {/* vertex markers + hover targets */}
        {vertices.map((v, i) => (
          <g key={v.slug}>
            <circle
              cx={v.x}
              cy={v.y}
              r={v.attempts > 0 ? 4 : 3}
              className={v.attempts > 0 ? scoreColorClass(v.score) : undefined}
              fill={v.attempts > 0 ? undefined : "var(--color-card)"}
              stroke={v.attempts > 0 ? undefined : "var(--color-border)"}
              strokeWidth={v.attempts > 0 ? 0 : 1.5}
              strokeDasharray={v.attempts > 0 ? undefined : "2 2"}
            />
            <circle
              cx={v.x}
              cy={v.y}
              r={16}
              fill="transparent"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered((h) => (h === i ? null : h))}
              className="cursor-default"
            />
          </g>
        ))}

        {/* axis labels + real mastery % so the shape isn't the only way to read the data */}
        {vertices.map((v, i) => {
          const label = point(v.angle, RADIUS + 22);
          const cos = Math.cos(v.angle);
          const anchor = cos > 0.3 ? "start" : cos < -0.3 ? "end" : "middle";
          return (
            <text
              key={v.slug}
              x={label.x}
              y={label.y}
              textAnchor={anchor}
              className="text-[10px] font-medium"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered((h) => (h === i ? null : h))}
            >
              <tspan x={label.x} className="fill-muted-foreground">
                {SHORT_LABEL[v.slug] ?? v.name}
              </tspan>
              <tspan
                x={label.x}
                dy="13"
                className={`font-semibold ${v.attempts > 0 ? scoreColorClass(v.score) : "fill-muted-foreground"}`}
              >
                {v.score}%
              </tspan>
            </text>
          );
        })}
      </svg>
      <p className="text-center text-[10px] text-muted-foreground mt-1">
        Shaded rings mark 25/50/75/100% mastery. Colored number at each point = domain mastery.
      </p>

      {active && (
        <div
          className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-md"
          style={{ left: `${(active.x / SIZE) * 100}%`, top: `${(active.y / SIZE) * 100}%` }}
        >
          <p className="font-medium">{active.name}</p>
          {active.attempts > 0 ? (
            <>
              <p className="text-muted-foreground">
                {active.attempts} of {active.unlockedTotal} unlocked attempted - {active.avgScore}% avg
              </p>
              <p className="text-muted-foreground">{active.score}% domain mastery</p>
            </>
          ) : (
            <p className="text-muted-foreground">
              Not attempted yet ({active.unlockedTotal} unlocked)
            </p>
          )}
        </div>
      )}
    </div>
  );
}
