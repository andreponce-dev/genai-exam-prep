"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Option {
  value: string;
  label: string;
}

const TYPE_OPTIONS: Option[] = [
  { value: "OPTIMIZE", label: "Optimize" },
  { value: "AGENTIC_DESIGN", label: "Agentic Design" },
  { value: "ARCHITECTURE", label: "Architecture" },
];

const DIFFICULTY_OPTIONS: Option[] = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
];

export function ScenarioFilters({
  domains,
  tags,
}: {
  domains: Option[];
  tags: Option[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const set = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    router.push(`/scenarios${params.toString() ? `?${params}` : ""}`);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <FilterSelect
        placeholder="Domain"
        allLabel="All domains"
        value={searchParams.get("domain") ?? "all"}
        options={domains}
        onChange={(v) => set("domain", v)}
      />
      <FilterSelect
        placeholder="Type"
        allLabel="All types"
        value={searchParams.get("type") ?? "all"}
        options={TYPE_OPTIONS}
        onChange={(v) => set("type", v)}
      />
      <FilterSelect
        placeholder="Difficulty"
        allLabel="All difficulties"
        value={searchParams.get("difficulty") ?? "all"}
        options={DIFFICULTY_OPTIONS}
        onChange={(v) => set("difficulty", v)}
      />
      <FilterSelect
        placeholder="Skill"
        allLabel="All skills"
        value={searchParams.get("tag") ?? "all"}
        options={tags}
        onChange={(v) => set("tag", v)}
      />
    </div>
  );
}

function FilterSelect({
  placeholder,
  allLabel,
  value,
  options,
  onChange,
}: {
  placeholder: string;
  allLabel: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  const labelFor = (v: string) => (v === "all" ? allLabel : options.find((o) => o.value === v)?.label ?? placeholder);

  return (
    <Select value={value} onValueChange={(v) => onChange(v ?? "all")}>
      <SelectTrigger className="w-[170px]">
        <SelectValue placeholder={placeholder}>{(v: string) => labelFor(v)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{allLabel}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
