# Domain 3 — Agentic AI

## LLM agent anatomy

An agent = Memory + Agent Core (planning module) + Tools Core, driven by a user request. In practice:
"memory" is just chat history + external data stores, and "planning" is guidance that helps the LLM
decompose a question into sub-questions the available tools can help answer. Tools are just functions
exposed through a tools API (in Bedrock, often a Lambda function); prompts guide the LLM on when/how
to use each one.

## Bedrock Agents (classic) — being phased out for new builds

- **Action Groups** define tools: name, description, parameter types, required/optional. The
  description is what the LLM actually reads to decide when/how to call the tool — it matters a lot.
  Can be defined via OpenAPI-style schema or visually in the console.
- Agents can have attached **Knowledge Bases** — a prompt tells the LLM when to use it ("agentic
  RAG": RAG is just another tool from the agent's perspective).
- Optional **Code Interpreter** lets the agent write its own code to answer questions or produce
  charts.
- Deployment: create an **alias** (a deployed snapshot). **On-Demand Throughput (ODT)** uses
  account-level quotas; **Provisioned Throughput (PT)** purchases guaranteed rate/token capacity.
  Runtime calls use `InvokeAgent` against the alias.
- **AWS now recommends migrating to AgentCore.** Migration: `agentcore create --type import` with
  your agent-id/alias-id/region generates Strands (or LangChain/LangGraph) code in an output
  directory, which you then deploy/test like any other AgentCore agent.

## Multi-agent orchestration patterns (core vocabulary)

| Pattern | Mechanism | Use when |
|---|---|---|
| **Orchestrator–Workers** (manager pattern) | Orchestrator decomposes the task and delegates to worker LLMs (each with its own tools/memory); a Synthesizer combines results | One agent has too many tools to choose from well, or prompt logic has gotten too conditionally complex |
| **Routing** | A router LLM classifies the request and sends it to exactly one specialized agent/model | Discrete classification decisions — e.g., picking model size by query complexity, or customer-service intent routing |
| **Parallelization — sectioning** | Independent subtasks run concurrently | E.g., running multiple guardrails or evaluations at once |
| **Parallelization — voting** | Same task run by multiple models/prompts, results voted on | Want consensus/robustness over a single model's answer |
| **Prompt chaining** | Sequential pipeline; each LLM processes the prior one's output, optional validation "gates" | Task has a discrete, known sequence of steps (write→translate, outline→slides) |
| **Evaluator–Optimizer** | A generator produces, an evaluator critiques, loop with feedback until acceptable | Code review loops, multi-round search refinement |

**Rule of thumb**: keep deterministic workflows simple — only reach for multi-agent systems when the
decision complexity actually requires it.

## Memory

- **Short-term**: chat history / events within a session, enables conversational continuity. Can live
  in-memory or in a distributed cache (ElastiCache, MemoryDB, even DynamoDB).
- **Long-term**: extracted insights — summaries of past sessions, user preferences, previously-stated
  facts. Framed as "Memory Records" / "Strategies" for user preferences, semantic facts, session
  summaries. Storage options: DynamoDB, SQLite, RDS, Aurora, **AgentCore Memory**, or **Mem0**
  (which Strands uses). You can also frame Knowledge Bases themselves as a form of long-term memory.

## Strands Agents

AWS's open-source Python agent SDK — a peer to OpenAI Agents SDK, CrewAI, LangGraph, Google ADK. Not
locked to AWS: works with OpenAI and other model providers too, though it has tighter native AWS
integration (Bedrock models, Lambda, Step Functions).

- Supports specialized agents and multi-agent systems, complex task decomposition, collaborative
  problem solving, multimodal input (text/speech/image/video), and **MCP** support.
- **Agent loop**: Input/context → Tool selection → LLM reasoning → Tool execution → Response.
- **Built-in tools**: AWS services/boto3, RAG+memory via Bedrock Knowledge Bases, Mem0 agent
  memory/personalization, Python REPL, `http` (call anything external), shell commands, file
  manipulation, coordinating agent swarms, speech via Amazon Polly — plus arbitrary custom
  Python tools via a `@tool` decorator.
- Minimal example:
  ```python
  from strands import Agent, tool
  from strands_tools import calculator, current_time, python_repl

  @tool
  def letter_counter(word: str, letter: str) -> int:
      return word.lower().count(letter.lower())

  agent = Agent(tools=[calculator, current_time, python_repl, letter_counter])
  agent("What time is it, and how many r's are in 'strawberry'?")
  ```

## AWS Agent Squad

Open-source multi-agent **routing** framework (Python and TypeScript):
`https://github.com/awslabs/agent-squad`.

- Intelligent intent classification routes queries to the right agent.
- Shares context across agents; many pre-built agents/classifiers.
- Integrates with Bedrock Agents, can extend Bedrock Flows. Conversation memory, orchestration.
- **Supervisor Agent** coordinates multiple specialized agents (conceptually similar to Strands'
  swarm coordination).

**Key distinction (frequently tested)**: **Agent Squad is focused on routing across many agents.
Strands is focused on tool use within a single agent's reasoning loop.** They're complementary, not
competing — Strands agents can sit behind Agent Squad's routing layer.

## Amazon Bedrock AgentCore

Handles deployment and operation of AI agents **at scale**, serverless, and **framework-agnostic**:
works with Strands, LangGraph/LangChain, CrewAI, OpenAI Agents SDK, Google ADK, or anything else (not
limited to Bedrock Agents or even to AWS-native frameworks, though Strands gets the tightest support).
The `agentcore` CLI handles deployment (uses CodeBuild under the hood) with no manual
Docker/ECR/ECS work, though you can still bring your own container.

### AgentCore capabilities
| Capability | What it does |
|---|---|
| **Agent Runtime** | Serverless endpoints; multiple endpoints per agent; observability dashboard via CloudWatch "GenAI Observability" |
| **Memory** | Short-term: Session objects containing Events. Long-term: "Memory Records" holding structured extracted info ("Strategies" for preferences/facts/summaries) |
| **Gateway** | Converts APIs, Lambda functions, or other services into **MCP tools**; targets can be OpenAPI (REST), Smithy models, or Lambda; manages OAuth credentials; semantic tool selection |
| **Identity** | Central repository for *agent* identities (distinct from user-facing OAuth) — like a Cognito user pool for agents; secure credential storage, OAuth 2.0, built-in support for Google/GitHub/Slack/Salesforce/Atlassian |
| **Policy** | Integrates with Gateway; intercepts tool calls and evaluates them against policies written in the **Cedar** language (or built via NLP/a form); deny-by-default; contextual validation (OAuth sub-claims, tool arguments); **enforce** mode (actively blocks) vs **log-only** mode (test/validate); evaluated *outside* the agent's own code |
| **Evaluations** | Assesses task performance, edge-case handling, consistency; integrates with Strands, LangGraph, OpenTelemetry, OpenInference; visualized in CloudWatch via **AgentCore Observability Insights** |
| **Built-in tools** | **Browser Tool** (control a browser to interact with the web), **Code Interpreter** (run Python/JS/TS in an isolated container) |

AgentCore built-in evaluation metrics (prompt-template based): correctness, helpfulness, conciseness,
instruction following, faithfulness, response relevance, coherence, refusal, goal success rate, tool
selection/parameter accuracy, harmfulness, stereotyping. **Custom evaluators**: pick a judge model,
configure it, define it with a prompt (optionally starting from a built-in one), define result scales
(ranges → labels), define evaluation level (session, trace, or tool call).

**AgentCore cross-region inference**: automatically selects the optimal region for processing; data
stays resident to where the request originated but may be transmitted (encrypted) to other regions
for processing.

## Model Context Protocol (MCP)

Standardized interface for agent↔tool interactions — "like a USB-C port for AI applications"
(Anthropic). Data layer is **JSON-RPC 2.0**; transport is **stdio or HTTP streaming**. Servers can
expose tools, resources, and prompts. Popular MCP servers: GitHub, Atlassian, PostgreSQL, Slack,
Google Maps, even Udemy. Virtually any agent SDK (including Strands) can call external MCP servers.

Deploying your own MCP server: **Lambda** for stateless/lightweight access, **ECS/Fargate** for
complex tools, **API Gateway** can also expose MCP endpoints. Use existing MCP client libraries rather
than reinventing the protocol. AgentCore can host MCP servers too.

**OpenAPI for tool definitions**: standardizes function definitions (inputs/outputs/error conditions)
for tools, usable with Bedrock Action Groups (schema uploaded to S3 or edited in console) to guide
tool use reliably.

## Humans in the Loop

- Low-tech "human augmentation pattern": AI prepares drafts, humans refine.
- **Escalation criteria**: route complex/uncertain cases to human experts based on confidence scores
  or risk assessments.
- Continuous improvement via feedback: front a "rate my response" UI with API Gateway → Lambda →
  store in DynamoDB (indexed) for later analysis — e.g., to measure which model/prompt variant users
  prefer.

## Amazon Q Business

Fully managed GenAI assistant for employees, built on Bedrock (underlying FM is not user-selectable).
Answers questions, summarizes, generates content, automates tasks (e.g., submit time-off requests,
send meeting invites) grounded in company data.

- **Data Connectors** (fully-managed RAG): 40+ sources — S3, RDS, Aurora, WorkDocs, Microsoft 365,
  Salesforce, Google Drive, Gmail, Slack, SharePoint, etc.
- **Plugins**: interact with 3rd-party services (Jira, ServiceNow, Zendesk, Salesforce).
- **Custom Plugins**: connect to any 3rd-party API.
- **IAM Identity Center integration**: users authenticate and receive responses generated **only**
  from documents they personally have access to — "permission-aware answers." Can federate external
  IdPs (Google, Microsoft AD).
- **Admin Controls** = guardrails: block specific words/topics, restrict to internal-only knowledge
  (vs. allowing external knowledge), with both global and topic-level granularity.
- **Amazon Q Apps**: build no-code GenAI mini-apps from natural language, leveraging company data and
  plugins.

## Amazon Quick (evolved from QuickSight)

Agentic AI for business users; QuickSight continues to exist as "Quick Sight" inside Quick (existing
APIs/integrations keep working). Fully managed — no infra, no models to host, no ML expertise needed.
Grounded in your systems through knowledge bases, connectors, structured data. Open standards (MCP,
OpenAPI) connect anything. Available via web, desktop, or embedded in Chrome/Slack/Teams/M365.

### The five building blocks
1. **Chat** — the natural-language front door: answer from data, generate content, run a flow, start
   research, or trigger an action in a connected app. Scoping options: all data/apps, general
   knowledge only (no enterprise resources), or specific selected resources.
2. **Agents** — instructions + knowledge sources + tools. A chat agent's answers are always scoped to
   what the invoking user may already see. "My assistant" is the always-available system agent with
   no data of its own (resolves user resources at chat time); custom chat agents are built for a
   domain/persona and shared, admin-gated.
3. **Spaces** — shared context scoped to a team/domain: files, dashboards, datasets, knowledge bases,
   application actions. Owners share/link/unlink; viewers ask questions and download. **Sharing a
   space does not automatically grant access to the underlying linked assets** — a common trap.
   No nesting; max 20 resources per type per space.
4. **Integrations** — knowledge bases (indexed for AI retrieval: S3, SharePoint Online, OneDrive,
   Google Drive, Confluence Cloud, web crawler), action connectors (real-time calls into ~50
   supported apps: Slack, Teams, Jira, Salesforce, ServiceNow, GitHub, Notion, HubSpot, QuickBooks,
   Box, Asana), and data access integrations (the foundation layer knowledge bases are built on).
   You can also build your own via MCP servers, OpenAPI specs, or REST APIs.
5. **Features** — Sight (BI), **Flows**, **Automate**, **Research**, **Apps**.

### Quick Flows vs. Quick Automate (siblings, not tiers)
| | Quick Flows | Quick Automate |
|---|---|---|
| Who | Any individual business user | Centralized/enterprise-wide, runs independent of any one user |
| Scope | Short tasks: reports, drafts, ticket replies | Long-running, high-volume: loan processing, invoice processing, vendor compliance |
| Customization | No-code building blocks | Control flow, case management, error handling, custom code, human-in-the-loop |
| Availability | All plans | **Enterprise only** |

Flow step categories: User input (text/files), AI responses (chat agent/research/web search/general
knowledge/UI agent/create image), Data insights (spaces/knowledge bases/dashboards/topics), Actions
(application actions), Flow logic (reasoning groups).

### Quick Research
Multi-source investigation (market/competitor analysis, literature reviews, regulatory research) over
web search, uploaded files, spaces, knowledge bases, application actions, and third-party datasets
(Moody's, Dun & Bradstreet, HG Insights) → a cited, structured report in minutes. Also usable as a
step inside Flows.

### Security/governance
Identity (IAM, IAM Identity Center, SAML 2.0, AD, MFA, RBAC, SSO), private network paths (VPC/Direct
Connect/Site-to-Site VPN), encryption (TLS 1.2 minimum, SPICE block-level at rest, customer-managed
KMS keys — must be configured *before* resources are created), data controls (row-level security,
multi-tenant namespaces, domain allow-listing, data sovereignty), guardrails/toxicity filters,
CloudTrail audit logging. **Your data is not used to train models.**

### Pricing and limits (notable exam-style facts)
Free / Plus ($20/mo annual) / Professional ($20/mo) / Enterprise ($40/mo) per user, plus a
**$250/account/month** infrastructure fee for Professional and Enterprise. Agent-hours beyond 4 (Pro)
or 8 (Enterprise) per month cost **$3/agent-hour, $6/research-hour**. Pooled index storage: ~1GB
(Free) / 10GB (Plus) / 25GB (Professional) / 50GB (Enterprise); overage $5/GB/month.

**Notable gotchas**: **AWS GovCloud (US) only supports classic QuickSight BI — no AI features at
all.** Space capacity: 10,000 files under 10GB total, 500MB max per PDF/Word/PPT file (50MB for
others). Regular chat uploads capped at 20 files. Most of the ~50 integrations support actions only —
the knowledge-base-capable source list is much shorter. Quick Automate, dashboard authoring, and
asset certification are Enterprise-only.
