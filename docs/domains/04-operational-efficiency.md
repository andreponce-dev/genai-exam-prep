# Domain 4 — Operational Efficiency and Optimization

## Token efficiency

- **`CountTokens` API**: free, returns token count for a request without running inference — use it
  to estimate cost and check fit against context limits before calling the model.
- CloudWatch tracks `InputTokenCount` / `outputTokenCount` natively, plus request count/latency,
  **Time to First Token (TTFT)** for streaming, throttles, and server/client errors on invocation.
- **Context window optimization / pruning**: limit the number of retrieved RAG chunks, filter chunks
  by metadata to drop irrelevant ones, summarize or discard older conversation turns.
- **Response size controls**: use `maxTokens`; bake a length constraint into the prompt ("respond in
  50 words or less"); use few-shot examples to model the desired verbosity; force JSON output to cap
  length/format.
- **Prompt compression**: use a small model to summarize large chats/documents before sending to the
  big model; prefer Knowledge Base retrieval over pasting entire documents into the prompt.

## Cost-effective model selection

- Don't default to the largest/most expensive model — if the "smarts" live in RAG and tool use, a
  smaller model may be entirely sufficient. Smaller models are also well-suited to pre-processing
  (summarization, compression, classification, chunking) that doesn't need top-tier reasoning.
- **Dynamic routing / Intelligent Prompt Routing**: route to different models based on query
  complexity — now a native Bedrock feature, but can also be implemented via a conditional Flow,
  Lambda, Agent Squad, or a Strands agent with a "complexity scoring" tool. (This is conceptually how
  ChatGPT routes under the hood.)
- **Measuring price:performance**: use **Bedrock Evaluations** (with human or LLM judges, or
  predefined metrics) against your own prompt dataset; the "compare" feature visualizes different
  models' performance side by side. Pair with token counting/cost tracking to make informed
  trade-offs.

## Maximizing resource utilization

- **Batching**: batch embedding generation for vector stores; **Bedrock Batch Inference** — submit
  many prompts together via S3, get responses back via S3 (best for non-interactive bulk workloads,
  cheapest per-token option when latency doesn't matter).
- **Capacity planning**: work from desired **tokens per minute (TPM)** and **requests per minute
  (RPM)**; AWS Service Quotas has a dedicated Bedrock capacity-planning tool; request a quota increase
  or use Provisioned Throughput if needed. CloudFormation templates can help template capacity setup.
- **Tensor parallelism**: shards LLM weights across GPUs for better per-container memory utilization.
- **Provisioned Throughput**: provision by Tokens or **Model Units (MUs)**, which correspond to token
  throughput. **Required for customized/fine-tuned models** — they cannot run on standard on-demand
  pricing. You must reference the provisioned model's ARN as the `modelId` at inference time. Good
  for consistent performance under high, predictable volume.
- **Utilization monitoring**: CloudWatch dashboards; **AWS Cost Explorer** to attribute model costs to
  business functions.
- **Auto-scaling**: serverless building blocks (Lambda, Bedrock on-demand, OpenSearch Serverless,
  AgentCore) scale automatically without capacity planning.

## Caching — three distinct tiers (a common exam distinction)

| Tier | Mechanism | Notes |
|---|---|---|
| **Semantic caching** | Cache *embeddings* of prompts+responses in an in-memory vector store (ElastiCache for Valkey, MemoryDB, or even OpenSearch). New prompt → embed → nearest-neighbor lookup → if similarity > threshold, return the cached response. | Tune the similarity threshold carefully — too loose returns stale/irrelevant answers, too tight kills the cache hit rate. Make sure cache-check overhead doesn't outweigh the latency savings. |
| **Prompt caching** (native Bedrock feature) | Cache a static prompt **prefix** (system instructions, few-shot examples — like a system prompt), with dynamic content placed after a cache checkpoint. Avoids re-tokenizing the static part on every call. | Cached reads are discounted per token; cache **writes** may be more expensive. Also useful for caching a repeatedly-queried uploaded document. Monitored in CloudWatch; also configurable in Bedrock Prompt Management. |
| **Edge caching** | CloudFront in front of API Gateway/Lambda/Bedrock, for deterministic/fingerprinted GET requests (hash the request into the URL so CloudFront can cache it). | Only works for genuinely common/repeatable prompt-response pairs; consider an aggressive TTL if underlying content changes often; remember to cache the non-LLM parts of the app too. |

## Building responsive AI systems

- Use **parallel requests** for complex workflows — parallel multi-agent calls, or Step Functions
  fan-out.
- Pre-compute/cache predictable queries; use response **streaming**.
- **Latency-optimized inference**: set `performanceConfig={'latency': 'optimized'}` on Bedrock calls
  — optimizes Time to First Token (TTFT), Output Tokens Per Second (OTPS), and end-to-end latency.
- Use **Intelligent Prompt Routing** to send requests to appropriately-sized models.
- Keep prompts concise with the important content **first** (risk of truncation otherwise).
- Context pruning: drop RAG results that aren't valuable or are redundant. Limit response sizes.
  Break complex tasks into smaller ones.

## Optimizing retrieval performance

(Deep dive in [domain 2](./02-managing-data.md) for vector-store-specific tuning.) General
techniques: **hybrid search** (vector + keyword) usually beats pure semantic search for relevancy;
build custom hybrid scoring functions if needed; **query preprocessing** — normalize query style to
match the corpus, split multi-part questions into single-topic queries, filter out irrelevant terms,
extract keywords specifically to support hybrid search.

## Optimizing for specific use cases (model parameters)

- **Temperature**: randomness (0 = deterministic, 1 = "creative").
- **Top_p** (nucleus sampling): probability-mass threshold for candidate tokens — specify this *or*
  temperature, not both.
- **Top_k**: how many top candidate tokens to sample from.
- A/B test parameter/prompt changes with **Bedrock Evaluations** or **CloudWatch Evidently**.

## Optimizing foundation model system performance

- **API call profiling**: find request patterns that reveal caching/batching/RAG-improvement
  opportunities.
- Use structured input/output (JSON/XML templates) for efficiency and accuracy.
- Chain-of-Thought prompting improves accuracy on complex reasoning tasks (at a token-cost
  trade-off).
- Feedback loops capturing user satisfaction/behavior help identify which prompts actually work.

### SageMaker-specific performance notes
- Models up to **500GB** are deployable — raise container health-check and download-timeout quotas
  accordingly.
- Third-party parallelization frameworks supported: Triton, FasterTransformer, DeepSpeed.
- Instance guidance: large models → `ml.p4d.24xlarge` (GPU); small models (e.g., NER) →
  `ml.c5.9xlarge` (CPU).
- **UltraServers** (Trn2, P6e-GB200): connect EC2 instances hosting AI/ML workloads with low-latency,
  high-bandwidth accelerator interconnects.
- Lambda-based endpoint lifecycle management can auto-initialize endpoints and download model
  artifacts from S3 on demand, only when processing is actually triggered.

## Reliability patterns — exact numbers worth memorizing

- **Exponential backoff**: start at **100ms**, backoff factor **2x**, max **3–5** retry attempts,
  jitter of **±100ms** to avoid synchronized retries across clients.
- **Connection pooling** (HTTP clients): maintain **10–20 connections per instance**, connection TTL
  of **60–300 seconds** — balances resource utilization against connection-reuse efficiency.

## Bedrock Cross-Region Inference

Distributes workloads across AWS regions during service interruptions, or when quotas/peak usage
restrict a specific region.

- **Watch out**: Organizations **Service Control Policies (SCPs)** can block regions on you and
  silently break cross-region inference — a classic "why isn't this working" root cause. Make sure
  your SCP allows every region you're enabling, or leave the region unspecified.
- **Inference profiles**:
  - **Geographic**: selects the optimal region *within your geography* — useful for data-residency
    requirements. Standard pricing.
  - **Global**: selects the optimal region across all commercial AWS regions — maximizes throughput,
    **~10% cost savings**, priced based on where the call originated. You don't have to enable these
    regions in your account.
- Data is encrypted in transit and logged in CloudTrail regardless of profile type.
- **Does not work together with Provisioned Throughput.**
