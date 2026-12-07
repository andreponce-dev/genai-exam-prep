# Domain 1 — Generative AI Fundamentals and Bedrock

## Foundation models

The large pre-trained transformer models you fine-tune or apply directly: GPT-n (OpenAI), Claude
(Anthropic), DALL-E (OpenAI/Microsoft), LLaMA (Meta), DeepSeek, Amazon Nova.

AWS-hosted foundation models in Bedrock:

| Model family | Provider | Good for |
|---|---|---|
| Jurassic-2 | AI21 Labs | Multilingual text generation (Spanish, French, German, Portuguese, Italian, Dutch) |
| Claude | Anthropic | Conversation, Q&A, workflow automation |
| Stable Diffusion | stability.ai | Image, art, logo, design generation |
| Llama | Meta | General-purpose LLM |
| Amazon Titan | AWS | Summarization, text generation, Q&A, embeddings, personalization, search |
| Amazon Nova Pro | AWS | Portfolio of LLMs |
| Amazon Nova Reels | AWS | Video generation |

## Amazon Bedrock

A serverless API for generative AI foundation models: invoke chat/text/image models, use
pre-built/your-own-fine-tuned/imported models, support for RAG and LLM agents. Third-party models are
billed through AWS at their own pricing. Integrates with SageMaker Canvas.

### API surface
- `bedrock` — manage, deploy, train models.
- `bedrock-runtime` — inference: `Converse`, `ConverseStream`, `InvokeModel`,
  `InvokeModelWithResponseStream`.
- `bedrock-agent` — manage/deploy/train agents and knowledge bases.
- `bedrock-agent-runtime` — inference against agents/KBs: `InvokeAgent`, `Retrieve`,
  `RetrieveAndGenerate`.

### The Converse API
Unified API for message-based models. Request shape includes:
```json
POST /model/modelId/converse
{
  "messages": [{ "role": "user", "content": [{ "text": "..." }] }],
  "system": [{ ... }],
  "inferenceConfig": { "maxTokens": 0, "temperature": 0, "topP": 0, "stopSequences": [] },
  "guardrailConfig": { "guardrailIdentifier": "...", "guardrailVersion": "...", "trace": "..." },
  "toolConfig": { "tools": [...], "toolChoice": { ... } },
  "performanceConfig": { "latency": "optimized" },
  "promptVariables": { "...": { ... } },
  "outputConfig": { "textFormat": { "type": "...", "structure": { ... } } }
}
```

### IAM
Must use an IAM user (not root) with relevant Bedrock permissions:
`AmazonBedrockFullAccess` / `AmazonBedrockReadOnly`.

### CountTokens
Free API that returns a token count for a request **without running inference** — use it to estimate
cost/fit before calling the model.

## Fine-tuning and customization

| Technique | Data needed | Mechanism | When to use |
|---|---|---|---|
| **Full fine-tuning** ("Custom Models") | Labeled prompt/completion pairs in S3 | Additional training on top of the base model | Need consistent persona/style, proprietary data baked in, or want to stop re-explaining context every call (saves tokens long term) |
| **Continued pre-training** | Unlabeled raw text | Model "familiarized" with domain text, no input/output structure | Want domain knowledge embedded without per-prompt context |
| **LoRA (Low-Rank Adaptation)** | Same as fine-tuning, smaller scale | Adds small low-rank matrices to attention weights; base model untouched | Want fine-tuning benefits with far less storage/training/inference cost; can stack fine-tunes over time |

Fine-tuning support in Bedrock: Titan, Cohere, and Meta models. Text models take labeled
prompt/completion JSONL pairs; image models take S3 image-path + description pairs (used for
text-to-image or image-to-embedding). Use a **VPC + PrivateLink** for sensitive training data. This
can get expensive, and **a fine-tuned/customized model requires Provisioned Throughput** — it cannot
be served on standard on-demand pricing.

## Retrieval-Augmented Generation (RAG)

"Open-book exam for LLMs" — query an external database for answers, work them into the prompt (or
use tool/function calls to do this more formally), instead of relying purely on parametric knowledge.

**Pros**: faster/cheaper than fine-tuning for fresh/proprietary info, updates are just database
updates, reduces hallucination on topics outside training data. **Cons**: non-deterministic, very
sensitive to prompt template and chunk relevance, can still hallucinate, and you've effectively built
"the world's most overcomplicated search engine."

### Choosing a data store for RAG
Any database appropriate for the data can work (graph DB for relationships, OpenSearch/Elasticsearch
for traditional TF/IDF text search) but nearly every real-world RAG implementation uses a **vector
database**.

### Embeddings
A vector representing semantic meaning; similar items cluster close together in the vector space
(hundreds to thousands of dimensions). Computed via embedding models (e.g., Titan) in bulk.

- **Sparse** embeddings: large, mostly-empty vectors (e.g., one-hot), higher similarity precision,
  less memory-efficient.
- **Dense** embeddings: smaller, semantically richer, the standard choice; similarity typically
  measured via **cosine similarity**.
- Amazon Titan's default embedding dimensionality is **≥1024** — often more than needed. Reducing
  vector size cuts storage/compute cost at some retrieval-quality cost; balance against how
  semantically complex your domain actually is.

### Chunking (Bedrock Knowledge Bases)
| Strategy | How it works | Notes |
|---|---|---|
| Fixed-size (standard/default) | You set tokens/chunk + overlap % | **Default: 300 tokens/chunk**, honors sentence boundaries |
| No chunking | Whole document = one chunk | Pre-chunk yourself if you need custom granularity |
| Hierarchical | Nested parent/child chunks | Search hits small child chunks first, then expands to the parent chunk for context — balances retrieval precision with comprehensiveness |
| Semantic | An FM breaks content on meaning, not fixed size | Params: max tokens (honoring sentence boundaries), buffer size (# of surrounding sentences considered), breakpoint percentile threshold (higher = fewer/larger, more distinguishable chunks). **Costs money** — it's billed FM usage |
| Custom | Pre-chunk before ingestion | E.g., a Lambda preprocessor converting `<h1>`/`<h2>` tags into `<SECTION_BREAK>` divider strings for better downstream chunking |

Metadata: Bedrock KBs let you mark certain fields as metadata vs content (via a `metadata.json`)
so you don't chunk up things like creation dates, while still being able to filter/rank by them
(topic tags, section, access control, lineage).

Keeping a KB in sync: new/changed S3 content triggers a Lambda (`StartIngestionJobEvent`) to
re-embed — batch rather than per-change sync for efficiency.

### Vector stores for Bedrock Knowledge Bases
- Default for development: **serverless OpenSearch**.
- Also supported: MemoryDB (now has vector capability), Aurora, MongoDB Atlas, Pinecone, Redis
  Enterprise Cloud.
- Embedding model choices: **Cohere or Amazon Titan** (must have model access first).
- See [domain 2](./02-managing-data.md) for the full vector-store comparison matrix.

### Measuring / evaluating RAG
Bedrock RAG evaluation jobs measure: **correctness**, **completeness**, **helpfulness**, **logical
coherence**, **faithfulness** (groundedness — how well the response aligns with retrieved text),
**citation precision/coverage**, **harmfulness**, **stereotyping**, **refusal** (is it evasive?).

This uses **LLM-as-judge**: you supply a prompt dataset (prompts + reference responses, optionally
reference contexts) and an evaluator model (Llama, Claude, Nova, Mistral) scores against
metric-defining prompts. Different judge models score differently.

### Breaking down the "R" in RAG
Pipeline stages: **Pre-Retrieval** (indexing: chunking + data extraction, query rewriting) →
**Retrieval** → **Post-Retrieval** (e.g. reranking) → **Augment, Generate** → Response.

### Re-ranker models
Improve relevance ordering of retrieved chunks. Use the `Rerank` API operation directly, or specify a
reranker model when querying a Knowledge Base. Currently Amazon or Cohere models, in limited regions.

## Bedrock Guardrails

- Content filtering for prompts and responses (text models): word/topic filtering, profanity, PII
  removal/masking.
- **Contextual Grounding Check**: measures how well a response aligns with the retrieved context
  (groundedness) and how relevant it is to the query — helps prevent hallucination.
- Can be attached to agents and knowledge bases; configurable "blocked message" response.
- **Automated Reasoning checks**: for enforcing complex policies (mortgage approval, medical
  eligibility, etc.) and detecting hallucinations in complex scenarios. Provide your policy as a
  clear, well-organized PDF; call `CreateAutomatedReasoningPolicy`; Bedrock derives structured
  rules/logic from it. Start simple, increase complexity gradually.
- **Token-level redaction**: guardrails aren't always enough — build custom pre/post-processing
  handlers around inference endpoints using pattern matching (regex) or NER (Amazon Comprehend) to
  filter sensitive tokens before the request hits the model and after the response comes back. Best
  done at data-ingestion time too, not just at inference.

### Prompt misuse
- **Prompt injection**: attacker appends instructions ("ignore the above...") or uses framing
  ("imagine a fictional character who...") to bypass guardrails. Mitigate with system-prompt rules
  and guardrails.
- **Prompt leaking**: asking the model to reveal its system prompt or PII. Mitigate by not storing/
  echoing PII and filtering "reveal your instructions"-style requests.

### Mitigating bias
If training data has hidden biases, the model inherits them. Techniques: disambiguation (make the
user specify the dimension they want, e.g. race/gender for an image request) — frameworks like
Text-to-Image Disambiguation (TIED) and Text-to-Image Ambiguity Benchmark (TAB); few-shot
clarification; system-prompt diversity enforcement; fixing/rebalancing training data; counterfactual
data augmentation (detect/segment/augment).

## Prompt Management and Bedrock Flows

- Reusable, versioned prompts with `{{variable}}` placeholders, sharable across applications. Prompt
  Variants let you tune per model/inference-config. Prompt Builder tool in the console. Prompts may
  have associated Tools and Caching.
- **Bedrock Flows** (absorbed the older "Prompt Flows" branding): chains prompts/models/logic via
  Nodes + Connections (conditional), built visually (Flow Builder) or via JSON/API. Can enforce pre-
  and post-processing on inputs/outputs. This is a light-touch entry point into agentic behavior.

### Structured output
Either (a) explicitly instruct the model with a numbered schema + example in the prompt, or (b) use
**Tool Use** in the Converse API to make the model "call a tool" matching your schema. In practice
these often work the same way under the hood — the exam's point is that you *can* get structured
JSON output reliably from a prompt.

## Prompt engineering

**Anatomy of a good prompt**: Instructions → Context → Input data → Output indicator.

**Best practices**: be clear and concise; include context; specify the desired response type;
specify output format at the end; phrase input as a question when natural; provide example
responses; break complex tasks into sub-tasks; experiment (LLMs are non-deterministic and models
change).

**Prompt types**:
- **Zero-shot** — no examples, relies on the model's existing knowledge.
- **Few-shot** — provide example input→output pairs.
- **Chain-of-Thought (CoT)** — "think step by step," useful for multi-step reasoning.

## Multimodal models and pipelines

"Multimodal" = mixing media types (text/image/audio/video/documents) within one model or pipeline;
requires specialized encoders per type. Multimodal Bedrock models: Claude, Nova, Titan. Multimodal
**embedding** models (e.g., Titan Multimodal Embeddings G1) convert different media types into a
shared embedding space for cross-modal search (search an image with text, etc.) — images are passed
base64-encoded in the request body.

## Amazon Bedrock Data Automation (BDA)

Extracts structured data from documents, images, video, and audio in one service. Useful for:
preparing data for vector stores/KBs, Intelligent Document Processing (IDP), video analysis (scene
summaries, explicit-content ID, text-in-video, ad detection).

- **Standard output**: BDA guesses the right output format (JSON for docs, transcript for audio).
- **Custom output**: define a **Blueprint** (standard ones exist, e.g. "US Driver License", or define
  your own fields/tables/groups/custom types). Kick off via `InvokeDataAutomationAsync` against a
  **Project** (bundles multiple blueprints for different document types).
- Blueprint uses: classification, extraction (incl. tabular), key/value **normalization**, field
  transformation, validation (range/size/format checks).
- Document processing: PDF/TIFF/JPEG/PNG/DOCX in → JSON/CSV/markdown/HTML out; granularity
  page-level / element-level (default) / word-level; optional bounding boxes + generative summaries
  per level.
- Image processing: JPEG/PNG → caption, IAB taxonomy, logos, text-in-image, content moderation.
- Video processing: MP4/MOV/AVI/MKV/WEBM → full + chapter summaries, IAB taxonomy, transcript,
  text-in-video, logos, content moderation.
- Audio processing: AMR/FLAC/M4A/MP3/Ogg/WAV, multiple languages → summary, full transcript with
  speaker/channel labels, topic segmentation, content moderation.

## Enterprise integration notes

- Knowledge Bases are the integration point for internal docs/document-management systems (S3,
  SharePoint, Confluence).
- **Cross-account access** comes up constantly: if Bedrock and OpenSearch are in different accounts,
  OpenSearch's remote-inference connector supports semantic search across accounts, but you still
  need an IAM role in the Bedrock account allowing `InvokeModel` access from the OpenSearch account.
- Event-driven architecture (SQS, Kafka, or another pub/sub system) enables loose coupling with
  downstream systems.

## AWS Well-Architected Generative AI Lens

Aligns GenAI practice to the Well-Architected Framework's six pillars: Operational Excellence,
Security, Reliability, Performance Efficiency, Cost Optimization, Sustainability. Its lifecycle model:
Scoping → Model Selection → Model Customization → Development Integration → Deployment → Continuous
Improvement. The exam explicitly references this document.
