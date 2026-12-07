# Architecture Pattern Candidates

These are the recurring architecture shapes that show up across the course material, each with
rough capacity/cost/trade-off framing. Used to seed the app's Pattern Library.

## 1. RAG ingestion + serving pipeline
**Shape**: S3 (raw docs) → Glue or Bedrock Data Automation (structure extraction) → chunking
strategy choice → embedding model → vector store choice → Bedrock Knowledge Base →
Converse/RetrieveAndGenerate → Guardrails → response.

- **Capacity axis**: OpenSearch OCUs / shard count, or S3 Vectors index count (max 10,000/bucket, 2B
  vectors/index).
- **Cost axis**: storage class choice, embedding dimensionality, whether a reranker model is used.
- **Trade-off axis**: latency vs. cost vs. hybrid-search richness (see [domain 2](./domains/02-managing-data.md)
  vector-store comparison).

## 2. Agentic single-agent + tools
**Shape**: Strands or Bedrock Agent + Action Groups (Lambda tools) + Knowledge Base ("agentic RAG")
+ Guardrails + AgentCore Memory.

- **Trade-off**: once an agent accumulates too many tools or its prompt logic gets too conditionally
  complex, split into a multi-agent pattern instead of continuing to grow one agent.

## 3. Multi-agent orchestrator/worker
**Shape**: router or orchestrator (Strands / Agent Squad / Step Functions) + parallel worker LLMs +
synthesizer; AgentCore Gateway for external tool access at scale; AgentCore Policy (Cedar) for
tool-call guardrails.

- **Capacity axis**: number of concurrent worker agents, Gateway tool-call throughput.
- **Cost axis**: N× model invocations for N workers — only justified when decomposition genuinely
  reduces total work or improves quality enough to offset it.

## 4. Real-time low-latency inference
**Shape**: Provisioned Throughput (or latency-optimized Converse calls) + semantic/prompt caching +
CloudFront edge caching + cross-region inference profile.

- **Cost axis**: rises with Provisioned Throughput commitment level.
- **Trade-off**: PT suits sustained, predictable high volume; on-demand + caching suits bursty
  traffic. PT and cross-region inference profiles are **mutually exclusive**.

## 5. Batch/offline bulk processing
**Shape**: Bedrock Batch Inference, prompts submitted via S3, responses retrieved via S3.

- **Cost axis**: cheapest per-token option available when responses aren't needed immediately.
- **Trade-off**: no interactivity — wrong choice the moment a human is waiting synchronously on the
  answer.

## 6. Edge/IoT inference
**Shape**: SageMaker Neo-compiled model → IoT Greengrass (true edge) or a Neo HTTPS endpoint on a
matched instance family.

- **Trade-off**: necessary for offline/low-connectivity/ultra-low-latency-at-the-edge requirements;
  overkill otherwise.

## 7. Compliance-sensitive enterprise assistant
**Shape**: Amazon Q Business + IAM Identity Center (permission-aware answers) + Admin Controls
(topic/word guardrails) + data connectors.

- **Trade-off**: avoids hand-building RAG + authorization from scratch for an internal
  knowledge-worker assistant. **Caveat**: AWS GovCloud (US) only supports classic QuickSight BI — no
  Amazon Q/Quick AI features there, which rules this pattern out for GovCloud-constrained scenarios.

## 8. Model customization pipeline
**Shape**: SageMaker training/fine-tuning (or LoRA) → Model Registry (approval gate) → Bedrock Custom
Model Import for serverless serving → Provisioned Throughput (**required** for customized models) →
Model Monitor + Clarify for drift/bias.

## 9. Cost-optimized tiered routing
**Shape**: Intelligent Prompt Routing / a router agent scoring query complexity → small/medium/large
model tiers → token-efficiency techniques (pruning, caching, maxTokens) layered on top.

- **Cost axis**: biggest lever available for mixed-complexity workloads where most queries don't
  need the flagship model.

## 10. Governed multi-tenant data platform
**Shape**: Lake Formation (row/column/cell-level Data Filters) + Glue Data Catalog + CloudTrail audit
+ KMS customer-managed keys.

- **Underlies**: any scenario with multi-team or regulatory data-isolation constraints sitting
  beneath a GenAI application — the GenAI layer is often the easy part; the governed-data layer is
  where the actual architecture decision lives.
