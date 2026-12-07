import Anthropic from "@anthropic-ai/sdk";

export interface GradingInput {
  title: string;
  type: string;
  domain: string;
  situation: string;
  constraints: string;
  question: string;
  referenceSolution: string;
  rubricNotes: string;
  answer: string;
}

export interface GradingResult {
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
}

const GRADING_TOOL: Anthropic.Tool = {
  name: "submit_grading",
  description:
    "Submit a structured grade for the candidate's answer to an AWS architecture/agentic-design scenario.",
  input_schema: {
    type: "object",
    properties: {
      overallScore: {
        type: "integer",
        description: "Overall score from 0-100 weighing all dimensions.",
      },
      scores: {
        type: "object",
        properties: {
          correctness: { type: "integer", description: "0-100: does the answer actually solve the stated problem?" },
          cost: { type: "integer", description: "0-100: is the proposed solution cost-appropriate for the stated budget/traffic?" },
          performance: { type: "integer", description: "0-100: does it meet the latency/throughput constraints?" },
          security: { type: "integer", description: "0-100: does it address the compliance/security constraints?" },
          reliability: { type: "integer", description: "0-100: would this hold up in production (failure modes, scaling, operability)?" },
        },
        required: ["correctness", "cost", "performance", "security", "reliability"],
      },
      strengths: {
        type: "array",
        items: { type: "string" },
        description: "Specific things the candidate got right.",
      },
      missed: {
        type: "array",
        items: { type: "string" },
        description: "Specific requirements, services, or trade-offs the candidate missed.",
      },
      productionRisks: {
        type: "array",
        items: { type: "string" },
        description: "Concrete ways this answer would break or underperform in a real production deployment.",
      },
      summary: {
        type: "string",
        description: "2-4 sentence plain-language summary of the grade.",
      },
    },
    required: ["overallScore", "scores", "strengths", "missed", "productionRisks", "summary"],
  },
};

function buildPrompt(input: GradingInput): string {
  return `You are grading a candidate's answer for an AWS Certified Generative AI Developer - Professional exam practice app.

Scenario type: ${input.type}
Domain: ${input.domain}
Title: ${input.title}

Situation:
${input.situation}

Constraints:
${input.constraints}

Question asked:
${input.question}

Reference solution (for your grading reference - do not just check for a verbatim match, check whether the candidate's answer achieves the same outcomes and respects the same trade-offs):
${input.referenceSolution}

Rubric notes (what correctness/cost/performance/security/reliability should look like for this specific scenario):
${input.rubricNotes}

Candidate's answer:
${input.answer}

Grade this answer on correctness, cost-appropriateness, performance, security/compliance, and production reliability. Be specific and concrete - cite exact services, numbers, or trade-offs the candidate got right or wrong. Call out what would actually break in production if this were shipped as-is. Do not be generically encouraging; be precise and exam-grade strict, matching the rigor of a real Professional-level certification.`;
}

export async function gradeOpenAnswer(input: GradingInput): Promise<GradingResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to your .env file to enable AI grading in Open Mode."
    );
  }

  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

  const response = await client.messages.create({
    model,
    max_tokens: 2048,
    tools: [GRADING_TOOL],
    tool_choice: { type: "tool", name: "submit_grading" },
    messages: [{ role: "user", content: buildPrompt(input) }],
  });

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
  );

  if (!toolUse) {
    throw new Error("Grading model did not return a structured result.");
  }

  return toolUse.input as GradingResult;
}
