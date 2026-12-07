import Anthropic from "@anthropic-ai/sdk";
import { readFile } from "node:fs/promises";
import path from "node:path";

const DOMAIN_DOC_FILES: Record<string, string> = {
  "fundamentals-bedrock": "01-fundamentals-and-bedrock.md",
  "managing-data": "02-managing-data.md",
  "agentic-ai": "03-agentic-ai.md",
  "operational-efficiency": "04-operational-efficiency.md",
  sagemaker: "05-sagemaker.md",
  "more-tools": "06-more-tools.md",
  "governance-qa": "07-governance-qa.md",
  "security-identity-compliance": "08-security-identity-compliance.md",
};

async function loadDomainReference(domainSlug: string): Promise<string> {
  const file = DOMAIN_DOC_FILES[domainSlug];
  if (!file) return "";
  try {
    const full = await readFile(path.join(process.cwd(), "docs", "domains", file), "utf-8");
    // Keep the prompt a reasonable size - the reference docs are dense but long.
    return full.slice(0, 12000);
  } catch {
    return "";
  }
}

export interface GeneratedOption {
  label: string;
  text: string;
  isCorrect: boolean;
  rubric: string;
}

export interface GeneratedScenario {
  title: string;
  situation: string;
  constraints: string;
  question: string;
  referenceSolution: string;
  rubricNotes: string;
  tags: string[];
  options: GeneratedOption[];
}

const SCENARIO_TOOL: Anthropic.Tool = {
  name: "submit_scenario_draft",
  description: "Submit a complete, exam-realistic practice scenario draft.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string", description: "Short, specific title (under 12 words)." },
      situation: { type: "string", description: "2-4 sentences describing a realistic, concrete business/technical situation." },
      constraints: {
        type: "string",
        description: "A short bullet list (lines starting with '- ') of concrete constraints: traffic, budget, latency, compliance, team size, etc. Use specific numbers where plausible.",
      },
      question: { type: "string", description: "One clear sentence stating exactly what the candidate must decide or design." },
      referenceSolution: {
        type: "string",
        description: "150-300 words explaining the correct approach in depth: what to do, which AWS services, and why - referencing specific facts, numbers, or trade-offs from the provided reference material where relevant.",
      },
      rubricNotes: {
        type: "string",
        description: "80-150 words of guidance for an AI grader scoring a free-text answer to this scenario: what correctness/cost/performance/security/reliability should look like here specifically.",
      },
      tags: {
        type: "array",
        items: { type: "string" },
        description: "2-4 short skill tags (e.g. 'RAG', 'Cost Optimization', 'IAM & Security').",
      },
      options: {
        type: "array",
        description:
          "Exactly 4 multiple-choice options, labeled A-D, exactly one with isCorrect true. All four MUST read as roughly the same length and level of technical detail - within about 20% word count of each other. Never let length, hedging, or specificity be a tell for which one is correct: the correct option should not be noticeably longer or more thoroughly justified than the wrong ones, and wrong options must not be noticeably longer either (padding a wrong option with extra caveats to make it 'sound more correct' is also a tell, and just as bad). A candidate who has only skimmed the material should find at least one wrong option genuinely tempting, not eliminable by surface tone alone.",
        items: {
          type: "object",
          properties: {
            label: { type: "string", enum: ["A", "B", "C", "D"] },
            text: {
              type: "string",
              description:
                "The option's proposed answer, one or two sentences, matched in length and phrasing style to the other three options. Do not make wrong options silly, extreme, or obviously-wrong-sounding (e.g. absurd overkill, nonsensical jargon, or a strawman nobody would propose) - each should be a specific, realistic choice a reasonably prepared candidate could defend, wrong for a non-obvious reason rather than on its face.",
            },
            isCorrect: { type: "boolean" },
            rubric: {
              type: "string",
              description: "1-3 sentences: if correct, why it wins; if wrong, the SPECIFIC flaw that makes it wrong (not just 'this is incorrect').",
            },
          },
          required: ["label", "text", "isCorrect", "rubric"],
        },
        minItems: 4,
        maxItems: 4,
      },
    },
    required: ["title", "situation", "constraints", "question", "referenceSolution", "rubricNotes", "tags", "options"],
  },
};

export async function generateScenarioDraft(args: {
  domainName: string;
  domainSlug: string;
  type: string;
  difficulty: string;
  topic: string;
}): Promise<GeneratedScenario> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set. Add it to your .env file to use AI-assisted scenario generation.");
  }

  const reference = await loadDomainReference(args.domainSlug);
  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

  const typeGuidance: Record<string, string> = {
    OPTIMIZE: "The candidate must improve an EXISTING system's cost, latency, throughput, or reliability - not redesign it from scratch.",
    AGENTIC_DESIGN: "The candidate must design an agentic system from scratch: model choice, tools, memory, orchestration pattern, guardrails, and evaluation.",
    ARCHITECTURE: "The candidate must produce a full end-to-end architecture for a new system under the stated constraints.",
  };

  const prompt = `You are writing a practice scenario for the AWS Certified Generative AI Developer - Professional (AIP-C01) exam, in the same style and rigor as real exam scenarios: a realistic situation, concrete constraints, one clear question, 4 plausible multiple-choice options (one correct, three wrong for SPECIFIC reasons - not generically wrong), and a detailed reference solution.

Domain: ${args.domainName}
Scenario type: ${args.type} - ${typeGuidance[args.type] ?? ""}
Difficulty: ${args.difficulty}
Topic/angle the user wants this scenario to focus on: "${args.topic}"

${reference ? `Ground your scenario in the following reference material for this domain - use its specific facts, numbers, service names, and trade-offs rather than generic knowledge:\n\n${reference}` : ""}

Write one complete scenario now. The three wrong options should each be wrong for a distinct, specific, plausible-sounding reason (common misconceptions or traps), not strawmen.

Critical: make all 4 options the same approximate length and tone. Do NOT write the correct answer as the longest, most detailed, or most hedged option, and do NOT make wrong options short, silly, or obviously-wrong-sounding. A test-taker should not be able to guess the correct answer by scanning for "the one that sounds most thorough" or eliminating "the one that sounds dumbest" - they should have to actually reason about the trade-offs and feel genuinely unsure until they commit. After drafting, check your own options for this length/tone bias and rewrite any that stand out before submitting.`;

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    tools: [SCENARIO_TOOL],
    tool_choice: { type: "tool", name: "submit_scenario_draft" },
    messages: [{ role: "user", content: prompt }],
  });

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
  );
  if (!toolUse) {
    throw new Error("The assistant did not return a structured scenario.");
  }

  return toolUse.input as GeneratedScenario;
}
