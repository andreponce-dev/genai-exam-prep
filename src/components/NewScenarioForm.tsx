"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TYPE_OPTIONS = [
  { value: "OPTIMIZE", label: "Optimize an existing system" },
  { value: "AGENTIC_DESIGN", label: "Design an agentic system" },
  { value: "ARCHITECTURE", label: "Full architecture" },
];
const DIFFICULTY_OPTIONS = [
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
];
const LABELS = ["A", "B", "C", "D"];

interface OptionDraft {
  label: string;
  text: string;
  rubric: string;
}

export function NewScenarioForm({ domains }: { domains: { slug: string; name: string }[] }) {
  const router = useRouter();

  const [domainSlug, setDomainSlug] = useState(domains[0]?.slug ?? "");
  const [type, setType] = useState("ARCHITECTURE");
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [topic, setTopic] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [situation, setSituation] = useState("");
  const [constraints, setConstraints] = useState("");
  const [question, setQuestion] = useState("");
  const [referenceSolution, setReferenceSolution] = useState("");
  const [rubricNotes, setRubricNotes] = useState("");
  const [options, setOptions] = useState<OptionDraft[]>(
    LABELS.map((label) => ({ label, text: "", rubric: "" }))
  );
  const [correctLabel, setCorrectLabel] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const updateOption = (index: number, field: "text" | "rubric", value: string) => {
    setOptions((prev) => prev.map((o, i) => (i === index ? { ...o, [field]: value } : o)));
  };

  const generate = async () => {
    if (!topic.trim()) return;
    setGenerating(true);
    setGenerateError(null);
    try {
      const res = await fetch("/api/scenarios/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainSlug, type, difficulty, topic }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Generation failed");

      setTitle(data.title);
      setSituation(data.situation);
      setConstraints(data.constraints);
      setQuestion(data.question);
      setReferenceSolution(data.referenceSolution);
      setRubricNotes(data.rubricNotes);
      setTags((data.tags ?? []).join(", "));
      setOptions(
        LABELS.map((label, i) => {
          const match = data.options?.find((o: { label: string }) => o.label === label) ?? data.options?.[i];
          return { label, text: match?.text ?? "", rubric: match?.rubric ?? "" };
        })
      );
      const correct = data.options?.find((o: { isCorrect: boolean }) => o.isCorrect);
      setCorrectLabel(correct?.label ?? "");
    } catch (e) {
      setGenerateError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setGenerating(false);
    }
  };

  const save = async () => {
    setSaveError(null);
    if (!title.trim() || !situation.trim() || !constraints.trim() || !question.trim() || !referenceSolution.trim() || !rubricNotes.trim()) {
      setSaveError("Fill in the title, situation, constraints, question, reference solution, and rubric notes.");
      return;
    }
    if (!correctLabel) {
      setSaveError("Mark exactly one option as correct.");
      return;
    }
    if (options.some((o) => !o.text.trim() || !o.rubric.trim())) {
      setSaveError("Every option needs its own text and rubric explanation.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          domainSlug,
          type,
          difficulty,
          situation,
          constraints,
          question,
          referenceSolution,
          rubricNotes,
          tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
          options: options.map((o) => ({ ...o, isCorrect: o.label === correctLabel })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save scenario");
      router.push(`/scenarios/${data.slug}`);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-1.5">
            <Sparkles className="size-4" /> Generate a draft with AI (optional)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Domain">
              <Select value={domainSlug} onValueChange={(v) => setDomainSlug(v ?? "")}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {domains.map((d) => (
                    <SelectItem key={d.slug} value={d.slug}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Type">
              <Select value={type} onValueChange={(v) => setType(v ?? "")}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Difficulty">
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v ?? "")}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DIFFICULTY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="What should this scenario be about?">
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. choosing between OpenSearch and S3 Vectors for a customer-support chatbot"
            />
          </Field>
          <Button onClick={generate} disabled={generating || !topic.trim()}>
            {generating ? "Drafting..." : "Generate draft"}
          </Button>
          {generateError && (
            <Alert variant="destructive"><AlertDescription>{generateError}</AlertDescription></Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-sm">Scenario</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Field label="Title">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short, specific title" />
          </Field>
          <Field label="Skill tags (comma-separated)">
            <Input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="RAG, Cost Optimization" />
          </Field>
          <Field label="Situation">
            <Textarea rows={3} value={situation} onChange={(e) => setSituation(e.target.value)} />
          </Field>
          <Field label="Constraints">
            <Textarea rows={3} value={constraints} onChange={(e) => setConstraints(e.target.value)} />
          </Field>
          <Field label="Question">
            <Textarea rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Answer options</CardTitle>
        </CardHeader>
        <CardContent>
          <RadioGroup value={correctLabel} onValueChange={setCorrectLabel} className="space-y-3">
            {options.map((o, i) => (
              <div key={o.label} className="rounded-lg border p-3 space-y-2">
                <Label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <RadioGroupItem value={o.label} />
                  Option {o.label} {correctLabel === o.label && <span className="text-emerald-600">(correct)</span>}
                </Label>
                <Textarea
                  rows={2}
                  placeholder="Option text"
                  value={o.text}
                  onChange={(e) => updateOption(i, "text", e.target.value)}
                />
                <Textarea
                  rows={2}
                  placeholder="Rubric: why this wins, or the specific flaw that makes it wrong"
                  value={o.rubric}
                  onChange={(e) => updateOption(i, "rubric", e.target.value)}
                />
              </div>
            ))}
          </RadioGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-sm">Grading reference</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <Field label="Reference solution (shown after submitting)">
            <Textarea rows={5} value={referenceSolution} onChange={(e) => setReferenceSolution(e.target.value)} />
          </Field>
          <Field label="Rubric notes for the AI grader (Open Mode)">
            <Textarea rows={3} value={rubricNotes} onChange={(e) => setRubricNotes(e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      {saveError && (
        <Alert variant="destructive"><AlertDescription>{saveError}</AlertDescription></Alert>
      )}

      <Button size="lg" onClick={save} disabled={saving}>
        <Save /> {saving ? "Saving..." : "Save scenario"}
      </Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
