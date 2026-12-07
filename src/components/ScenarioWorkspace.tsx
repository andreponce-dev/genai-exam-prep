"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, Sparkles, Lock, ArrowRight } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "cn";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { DifficultyBadge, TypeBadge } from "@/components/StatusBadges";

type Mode = "exam" | "open";

interface OptionLite {
  id: string;
  label: string;
  text: string;
}

interface GradedOption extends OptionLite {
  isCorrect: boolean;
  rubric: string;
}

interface ExamResult {
  correct: boolean;
  score: number;
  options: GradedOption[];
  referenceSolution: string;
}

interface OpenResult {
  overallScore: number;
  scores: {
    correctness: number;
    cost: number;
    performance: number;
    security: number;
    reliability: number;
  };
  strengths: string[];
  missed: string[];
  productionRisks: string[];
  summary: string;
  referenceSolution: string;
}

function scoreClass(score: number) {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

function barClass(score: number) {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-rose-500";
}

export function ScenarioWorkspace({
  slug,
  options,
  type,
  difficulty,
  domainName,
  tags,
  alreadyAttempted,
  initialMode,
  initialExamResult,
  initialOpenResult,
  initialSelectedOption,
  initialAnswer,
  nextSlug,
}: {
  slug: string;
  options: OptionLite[];
  type: string;
  difficulty: string;
  domainName: string;
  tags: string[];
  alreadyAttempted: boolean;
  initialMode?: Mode;
  initialExamResult?: ExamResult | null;
  initialOpenResult?: OpenResult | null;
  initialSelectedOption?: string;
  initialAnswer?: string;
  nextSlug: string | null;
}) {
  const [mode, setMode] = useState<Mode>(initialMode ?? "exam");
  const [selectedOption, setSelectedOption] = useState<string>(initialSelectedOption ?? "");
  const [answer, setAnswer] = useState(initialAnswer ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [examResult, setExamResult] = useState<ExamResult | null>(initialExamResult ?? null);
  const [openResult, setOpenResult] = useState<OpenResult | null>(initialOpenResult ?? null);

  const reset = () => {
    setExamResult(null);
    setOpenResult(null);
    setSelectedOption("");
    setAnswer("");
    setError(null);
  };

  const submitExam = async () => {
    if (!selectedOption) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/scenarios/${slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "EXAM", optionId: selectedOption }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setExamResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const submitOpen = async () => {
    if (!answer.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/scenarios/${slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "OPEN", answer }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Grading failed");
      setOpenResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const revealed = alreadyAttempted || !!examResult || !!openResult;

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <Tabs
          value={mode}
          onValueChange={(v) => {
            setMode(v as Mode);
            reset();
          }}
        >
          <TabsList>
            <TabsTrigger value="exam">Exam Mode</TabsTrigger>
            <TabsTrigger value="open">Open Mode</TabsTrigger>
          </TabsList>
        </Tabs>
        {revealed ? (
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <TypeBadge type={type} />
            <Badge variant="secondary">{domainName}</Badge>
            <DifficultyBadge difficulty={difficulty} />
            {tags.map((t) => (
              <Badge key={t} variant="outline" className="text-[11px]">
                {t}
              </Badge>
            ))}
          </div>
        ) : (
          <Badge variant="outline" className="text-muted-foreground gap-1">
            <Lock className="size-3" /> Hidden until you finish
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {mode === "exam" && !examResult && (
          <div className="space-y-4">
            <RadioGroup value={selectedOption} onValueChange={setSelectedOption}>
              {options.map((o) => (
                <Label
                  key={o.id}
                  htmlFor={o.id}
                  className={cn(
                    "flex items-start gap-3 rounded-lg border p-3 text-sm cursor-pointer transition-colors",
                    selectedOption === o.id ? "border-primary bg-muted/50" : "hover:border-muted-foreground/40"
                  )}
                >
                  <RadioGroupItem value={o.id} id={o.id} className="mt-0.5" />
                  <span>
                    <span className="font-semibold mr-1.5">{o.label}.</span>
                    {o.text}
                  </span>
                </Label>
              ))}
            </RadioGroup>
            <Button onClick={submitExam} disabled={!selectedOption || loading}>
              {loading ? "Grading..." : "Submit answer"}
            </Button>
          </div>
        )}

        {mode === "exam" && examResult && (
          <div className="space-y-4">
            <Alert
              variant={examResult.correct ? "default" : "destructive"}
              className={
                examResult.correct
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : undefined
              }
            >
              {examResult.correct ? <CheckCircle2 /> : <XCircle />}
              <AlertTitle>{examResult.correct ? "Correct!" : "Not quite."}</AlertTitle>
              <AlertDescription className={examResult.correct ? "text-emerald-700 dark:text-emerald-400" : undefined}>
                Score: {examResult.score}%
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              {examResult.options.map((o) => (
                <div
                  key={o.id}
                  className={cn(
                    "rounded-lg border p-3 text-sm",
                    o.isCorrect
                      ? "border-emerald-300 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/30"
                      : o.id === selectedOption
                      ? "border-rose-300 bg-rose-50/50 dark:border-rose-900 dark:bg-rose-950/30"
                      : ""
                  )}
                >
                  <p className="flex items-start gap-1.5">
                    <span className="font-semibold">{o.label}.</span>
                    <span className="flex-1">{o.text}</span>
                    {o.isCorrect && (
                      <Badge className="bg-emerald-600 text-white shrink-0">Correct</Badge>
                    )}
                  </p>
                  <p className="text-muted-foreground mt-1">{o.rubric}</p>
                </div>
              ))}
            </div>
            <ReferenceSolution markdown={examResult.referenceSolution} />
            <div className="flex gap-2">
              <Button variant="outline" onClick={reset}>
                Try another attempt
              </Button>
              <NextScenarioButton nextSlug={nextSlug} />
            </div>
          </div>
        )}

        {mode === "open" && !openResult && (
          <div className="space-y-4">
            <Textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={10}
              placeholder="Write your architecture / design answer here, in your own words..."
            />
            <Button onClick={submitOpen} disabled={!answer.trim() || loading}>
              <Sparkles /> {loading ? "Grading with AI..." : "Submit for AI grading"}
            </Button>
          </div>
        )}

        {mode === "open" && openResult && (
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <span className={`text-3xl font-bold shrink-0 ${scoreClass(openResult.overallScore)}`}>
                {openResult.overallScore}%
              </span>
              <p className="text-sm text-muted-foreground pt-1">{openResult.summary}</p>
            </div>

            <div className="space-y-2.5">
              {Object.entries(openResult.scores).map(([key, value]) => (
                <div key={key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="uppercase tracking-wide text-muted-foreground">{key}</span>
                    <span className="font-semibold">{value}%</span>
                  </div>
                  <Progress value={value} indicatorClassName={barClass(value)} />
                </div>
              ))}
            </div>

            <FeedbackList title="What you got right" items={openResult.strengths} tone="good" />
            <FeedbackList title="What you missed" items={openResult.missed} tone="warn" />
            <FeedbackList title="What would break in production" items={openResult.productionRisks} tone="bad" />

            <ReferenceSolution markdown={openResult.referenceSolution} />
            <div className="flex gap-2">
              <Button variant="outline" onClick={reset}>
                Try another attempt
              </Button>
              <NextScenarioButton nextSlug={nextSlug} />
            </div>
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <XCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}

function NextScenarioButton({ nextSlug }: { nextSlug: string | null }) {
  if (!nextSlug) {
    return (
      <span className="text-xs text-muted-foreground self-center">
        That&apos;s the last unlocked scenario for now.
      </span>
    );
  }
  return (
    <Button nativeButton={false} render={<Link href={`/scenarios/${nextSlug}`} />}>
      Next scenario <ArrowRight />
    </Button>
  );
}

function FeedbackList({ title, items, tone }: { title: string; items: string[]; tone: "good" | "warn" | "bad" }) {
  if (!items || items.length === 0) return null;
  const toneClass = {
    good: "text-emerald-700 dark:text-emerald-400",
    warn: "text-amber-700 dark:text-amber-400",
    bad: "text-rose-700 dark:text-rose-400",
  }[tone];
  return (
    <div>
      <h4 className={`text-sm font-semibold mb-1 ${toneClass}`}>{title}</h4>
      <ul className="list-disc list-inside text-sm space-y-0.5 text-foreground/80">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function ReferenceSolution({ markdown }: { markdown: string }) {
  return (
    <div className="rounded-lg bg-muted/40 border p-4">
      <h4 className="text-xs font-semibold uppercase tracking-wide mb-2 text-muted-foreground">
        Reference solution
      </h4>
      <div className="prose prose-sm dark:prose-invert max-w-none">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
      </div>
    </div>
  );
}
