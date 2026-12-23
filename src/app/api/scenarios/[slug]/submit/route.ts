import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidate, TAGS } from "@/lib/cache";
import { gradeOpenAnswer } from "@/lib/grading";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const body = await req.json();
  const mode = body.mode as "EXAM" | "OPEN";

  const scenario = await prisma.scenario.findUnique({
    where: { slug },
    include: { domain: true, options: { orderBy: { order: "asc" } } },
  });

  if (!scenario) {
    return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
  }

  if (mode === "EXAM") {
    const optionId = body.optionId as string;
    const selected = scenario.options.find((o) => o.id === optionId);
    if (!selected) {
      return NextResponse.json({ error: "Invalid option" }, { status: 400 });
    }

    const correct = selected.isCorrect;
    const score = correct ? 100 : 0;

    await prisma.attempt.create({
      data: {
        scenarioId: scenario.id,
        mode: "EXAM",
        selectedOption: optionId,
        score,
        correct,
      },
    });
    invalidate(TAGS.attempts);

    return NextResponse.json({
      correct,
      score,
      options: scenario.options.map((o) => ({
        id: o.id,
        label: o.label,
        text: o.text,
        isCorrect: o.isCorrect,
        rubric: o.rubric,
      })),
      referenceSolution: scenario.referenceSolution,
    });
  }

  if (mode === "OPEN") {
    const answer = (body.answer as string) ?? "";
    if (!answer.trim()) {
      return NextResponse.json({ error: "Answer cannot be empty" }, { status: 400 });
    }

    try {
      const result = await gradeOpenAnswer({
        title: scenario.title,
        type: scenario.type,
        domain: scenario.domain.name,
        situation: scenario.situation,
        constraints: scenario.constraints,
        question: scenario.question,
        referenceSolution: scenario.referenceSolution,
        rubricNotes: scenario.rubricNotes,
        answer,
      });

      await prisma.attempt.create({
        data: {
          scenarioId: scenario.id,
          mode: "OPEN",
          openAnswer: answer,
          score: result.overallScore,
          feedback: JSON.stringify(result),
        },
      });
      invalidate(TAGS.attempts);

      return NextResponse.json({
        ...result,
        referenceSolution: scenario.referenceSolution,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Grading failed";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
}
