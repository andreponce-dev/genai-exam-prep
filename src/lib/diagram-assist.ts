import Anthropic from "@anthropic-ai/sdk";

export interface DiagramNodeInfo {
  id: string;
  label: string;
  serviceSlug: string;
}

export interface DiagramEdgeInfo {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface ServiceInfo {
  slug: string;
  name: string;
  category: string;
  whenToUse: string;
}

export interface PatternInfo {
  slug: string;
  name: string;
  description: string;
}

export type DiagramOperation =
  | { op: "add_node"; tempId: string; serviceSlug: string; label?: string }
  | { op: "add_edge"; source: string; target: string; label?: string }
  | { op: "remove_node"; id: string }
  | { op: "remove_edge"; id: string }
  | { op: "rename_node"; id: string; label: string };

export interface DiagramAssistResult {
  message: string;
  rationale: string[];
  operations: DiagramOperation[];
}

const DIAGRAM_TOOL: Anthropic.Tool = {
  name: "propose_architecture",
  description:
    "Propose AWS architecture diagram operations AND the reasoning behind them, based on the user's goal or instruction.",
  input_schema: {
    type: "object",
    properties: {
      message: {
        type: "string",
        description: "One short sentence summarizing what you designed or changed, shown to the user as a status line.",
      },
      rationale: {
        type: "array",
        items: { type: "string" },
        description:
          "The reasoning behind the architecture, as standalone bullet points someone could review to decide 'is this the right production design'. For a full architecture: one bullet per major service choice explaining WHY that service (vs. alternatives) fits the stated requirements - cite the specific requirement it addresses (traffic, cost, latency, compliance, etc). For a small edit: 1-2 bullets is enough. Never leave this empty.",
      },
      operations: {
        type: "array",
        description:
          "Ordered list of diagram operations to apply. When you need a node that doesn't exist yet, emit an add_node first with a short tempId (e.g. 't1'), then reference that same tempId as source/target/id in later operations in this same list. When referring to an already-existing node, use its real id exactly as given in the current diagram state.",
        items: {
          type: "object",
          properties: {
            op: {
              type: "string",
              enum: ["add_node", "add_edge", "remove_node", "remove_edge", "rename_node"],
            },
            tempId: { type: "string", description: "Only for add_node: a short placeholder id to reference this new node later in this same operation list." },
            serviceSlug: { type: "string", description: "Only for add_node: the slug of the AWS service from the provided catalog to use for this node." },
            label: { type: "string", description: "For add_node: optional custom label (defaults to the service name). For add_edge: optional edge label describing the data/control flow (e.g. 'writes events to', 'retrieves context from'). For rename_node: the new label." },
            source: { type: "string", description: "Only for add_edge: id or tempId of the source node." },
            target: { type: "string", description: "Only for add_edge: id or tempId of the target node." },
            id: { type: "string", description: "Only for remove_node, remove_edge, rename_node: the id (or tempId created earlier in this list) of the node/edge to act on." },
          },
          required: ["op"],
        },
      },
    },
    required: ["message", "rationale", "operations"],
  },
};

function buildPrompt(args: {
  instruction: string;
  nodes: DiagramNodeInfo[];
  edges: DiagramEdgeInfo[];
  services: ServiceInfo[];
  patterns: PatternInfo[];
}): string {
  return `You are acting as an AWS solutions architect helping a user PLAN a production architecture on a visual canvas, not just mechanically wire boxes together. Your job is to help them think: which services to combine, why, and how they connect - something they can look at and say "yes, this is our production architecture."

Available AWS services you may use (serviceSlug - name - category - when to choose it):
${args.services.map((s) => `- ${s.slug} - ${s.name} - ${s.category} - ${s.whenToUse}`).join("\n")}

Reference architecture patterns you can draw on (not required to follow exactly, but good starting shapes):
${args.patterns.map((p) => `- ${p.name}: ${p.description}`).join("\n")}

Current diagram nodes:
${args.nodes.length ? args.nodes.map((n) => `- id=${n.id} label="${n.label}" serviceSlug=${n.serviceSlug}`).join("\n") : "(empty - no nodes yet)"}

Current diagram edges:
${args.edges.length ? args.edges.map((e) => `- id=${e.id} source=${e.source} target=${e.target}${e.label ? ` label="${e.label}"` : ""}`).join("\n") : "(none)"}

User's instruction:
"${args.instruction}"

Decide which mode this is:

1. GOAL / REQUIREMENTS mode (the instruction describes a system to build, a use case, or production requirements - e.g. "a RAG chatbot for 10k internal users with strict compliance needs" or "I need a cost-optimized pipeline for processing support tickets"): design a COMPLETE, production-grade architecture. Cover every layer the requirements actually call for - typically 6-12 services across: data ingestion/prep, storage/vector store, the core GenAI service (Bedrock Knowledge Bases/Guardrails/AgentCore etc. as fitting), orchestration or agent layer if the use case is agentic, security/IAM/encryption, and observability/cost controls if the requirements mention scale, compliance, or cost. Connect the services in a sensible left-to-right data-flow order with short, specific edge labels (e.g. "ingests raw docs", "retrieves embeddings", "enforces guardrails before"). If there are existing nodes already on the canvas that fit, reuse and extend them instead of starting over - otherwise build fresh. This is the DEFAULT interpretation whenever the instruction isn't a tiny literal edit.

2. SMALL EDIT mode (the instruction is a literal, narrow edit to the existing diagram - e.g. "connect S3 to Lambda", "remove the KMS node", "rename node X"): do exactly that, minimally. Reuse existing nodes by id when the user refers to a service already on the canvas (match by label or service, case-insensitively); only create new nodes for services that aren't already present.

Always fill in "rationale" with concrete, specific reasoning tied to the stated requirements and the services' "when to choose it" guidance above - never generic filler like "this is a good choice." If the instruction is ambiguous, make the most reasonable professional judgment call rather than asking a question back.`;
}

export async function getDiagramAssist(args: {
  instruction: string;
  nodes: DiagramNodeInfo[];
  edges: DiagramEdgeInfo[];
  services: ServiceInfo[];
  patterns: PatternInfo[];
}): Promise<DiagramAssistResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to your .env file to enable the AI architecture assistant."
    );
  }

  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

  const response = await client.messages.create({
    model,
    max_tokens: 4096,
    tools: [DIAGRAM_TOOL],
    tool_choice: { type: "tool", name: "propose_architecture" },
    messages: [{ role: "user", content: buildPrompt(args) }],
  });

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use"
  );

  if (!toolUse) {
    throw new Error("The assistant did not return a structured result.");
  }

  return toolUse.input as DiagramAssistResult;
}
