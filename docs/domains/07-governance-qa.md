# Domain 7 — Governance and QA

## Bedrock Agents (classic) tracing

Every agent response includes a trace showing its "reasoning": which knowledge bases were hit and
what came back, how action groups were used, error details. Trace types:
- **PreProcessing** — categorizing user input.
- **Orchestration** — calling action groups and knowledge bases.
- **PostProcessing** — collecting the final response.
- **CustomOrchestration** — determining order of actions.
- **RoutingClassifier** — how the request was classified/routed.
- **Failure** — why a step failed.
- **Guardrail** — what guardrails did.

## Foundation model evaluation approaches

| Approach | Strength | Weakness |
|---|---|---|
| **Human evaluation** | Best for UX feel, contextual sensitivity, creativity, handling unexpected/novel problems | Expensive, slow, subjective |
| **Benchmark datasets** | SME-authored prompt/answer sets; measures accuracy, speed/efficiency, scalability, context-retrieval relevance; good for FM "leaderboards" | Only as good as the test data — can be flawed/incomplete |
| **LLM-as-judge** | Scalable, cheap, works well for evaluating smaller/efficiency-focused models | Assumes a "trusted" judge model exists; if judge and candidate share blind spots, scores are misleading |
| **Hybrid** | Comparing human vs. benchmark approaches reveals the limitations of both | More overhead than either alone |

## Classic NLP evaluation metrics

- **ROUGE** — recall-oriented; summarization/translation. Counts overlapping units (words, n-grams,
  sentence fragments) between generated and reference text. **ROUGE-N**: n-gram overlap (ROUGE-1 =
  unigrams, ROUGE-2 = bigrams). **ROUGE-L**: longest common subsequence — good at evaluating
  coherence/narrative order.
- **BLEU** — precision-oriented (vs. ROUGE's recall); machine translation. Compares n-gram precision
  against a human reference, with a **brevity penalty** for overly short output. Limited usefulness
  for assessing fluency/grammar.
- **BERTscore** — uses embedding vectors to compare *semantic* similarity between generated and ideal
  output; far less sensitive to synonyms/paraphrasing than surface n-gram metrics like ROUGE/BLEU.

## Bedrock Model Evaluations

- **Automatic**: built-in task types/datasets/metrics — text generation, summarization, Q&A,
  classification.
- **Human-based**: humans compare two models given your prompt dataset; set up a work team via
  Cognito, SageMaker Ground Truth, or Amazon Augmented AI (A2I).
- **LLM-as-judge**: evaluator model + generator model, many available metrics.
- **RAG evaluation jobs**: "retrieve only" (measures retrieval relevance/coverage) vs. "retrieve and
  generate" (measures full response quality: correctness, completeness, helpfulness, logical
  coherence, etc.). Provide a prompt dataset in S3 as JSON Lines; custom metrics supported via your
  own judge-model prompts.

## Considerations for deployment validation

- **Synthetic user workflows**: unit testing doesn't capture GenAI's non-determinism — simulate
  end-to-end usage before and after deployments. Tools: CloudWatch Synthetics (canaries), Step
  Functions, EventBridge, Lambda; store results in S3/Athena, analyze in QuickSight.
- **AI-specific output validation**: measure hallucination rate, semantic drift, faithfulness,
  compliance — Bedrock Model Evaluations does this out of the box, or roll your own with Lambda +
  Step Functions.
- **Response consistency checking**: can't guarantee identical answers (non-deterministic), but you
  can test that style stays consistent and that answer variability for a fixed test-prompt set stays
  within an accepted range.

## Responsible AI

**Core dimensions**: Fairness, Explainability, Privacy & Security, Safety, Controllability, Veracity &
Robustness, Governance, Transparency.

**AWS tooling map**:
- **Amazon Bedrock** — model evaluation tools.
- **SageMaker Clarify** — bias detection, model evaluation, explainability.
- **SageMaker Model Monitor** — alerts for inaccurate/drifting responses.
- **Amazon Augmented AI (A2I)** — inserts humans into the loop to correct results.
- **SageMaker ML Governance** — Role Manager, Model Cards, Model Dashboard.

## CloudWatch (Logs, Alarms, GenAI-specific use)

- **Logs**: organized into log groups (application) → log streams (instances/files/containers);
  configurable expiration (1 day – 10 years, or never); can export to S3, Kinesis Data
  Streams/Firehose, Lambda, OpenSearch; encrypted by default (optionally with your own KMS key).
- **Logs Insights**: purpose-built query language, auto-discovers fields from JSON log events, can
  query across log groups and accounts — a query engine, not real-time.
- **S3 export**: up to 12 hours lag via `CreateExportTask` — not for real-time needs (use
  Subscriptions instead).
- **Logs Subscriptions**: real-time log delivery to Kinesis Data Streams/Firehose or Lambda, with
  Subscription Filters to control what's delivered.
- **Alarms**: states OK / INSUFFICIENT_DATA / ALARM; high-resolution custom metrics support 10s/30s/
  multiples-of-60s periods. Targets: EC2 actions, Auto Scaling actions, SNS notifications. **Composite
  Alarms** combine multiple alarms with AND/OR to reduce alarm noise.
- **GenAI-specific monitoring**: log prompt inputs and model responses (foundational for prompt
  regression testing); track prompt effectiveness/response quality, latency, error rates, FM
  interaction tracing, business-impact metrics, hallucination rates, anomaly detection (token-burst
  patterns, response drift), Bedrock model invocation logs, cost-anomaly detection.
- **CloudWatch RUM** (Real User Monitoring): mostly for mobile apps — page load times, errors, launch
  times from real user sessions; integrates with Application Signals and X-Ray traces; relevant for
  measuring end-to-end performance of mobile GenAI apps.

## AWS CloudTrail

Governance/compliance/audit history of API calls (console, SDK, CLI, AWS services). **Enabled by
default.** Can log to CloudWatch Logs or S3; a trail can span all regions (default) or one region.
**If a resource mysteriously disappears, check CloudTrail first.**

- **Management Events** (logged by default): security config changes, routing rule changes, logging
  setup — split into Read vs Write events.
- **Data Events** (NOT logged by default, high volume): S3 object-level activity (GetObject/
  DeleteObject/PutObject), Lambda `Invoke` activity.
- **CloudTrail Insights**: detects unusual activity against a learned baseline (inaccurate resource
  provisioning, hitting service limits, IAM action bursts, gaps in maintenance activity) — anomalies
  appear in the console, get written to S3, and generate an EventBridge event for automation.
- **Retention**: 90 days natively in CloudTrail; ship to S3 + query with Athena for longer retention.
- **GenAI relevance**: CloudTrail tracks all Bedrock API calls — an audit trail of which prompt
  resources were used, by whom, and when. This is **frequently a compliance requirement** in
  regulated-industry scenarios.

## AWS X-Ray

Distributed tracing for microservice/multi-service architectures (the GenAI-relevant case: a
Lambda→API Gateway→Bedrock→downstream-service pipeline where plain CloudWatch logs alone can't show
you the whole request path).

- Advantages: troubleshoot bottlenecks, understand service dependencies, pinpoint issues, review
  request behavior, verify SLAs, identify throttling, identify impacted users.
- Compatible with: Lambda, Elastic Beanstalk, ECS, ELB, API Gateway, EC2 (or any app server, even
  on-prem).
- Mechanics: tracing follows a request end-to-end via **segments** (+ subsegments); **annotations**
  add extra searchable info; can trace every request or a sample (rate/percentage). Security: IAM for
  authorization, KMS for encryption at rest.
- Enabling: import the X-Ray SDK in your application code (captures AWS service calls, HTTP(S)
  requests, DB calls, SQS calls); install the X-Ray daemon (or rely on AWS services like Lambda that
  run it for you) — it batches traces to AWS X-Ray roughly every 1 second. Lambda needs the
  `AWSXRayWriteOnlyAccess` policy and Active Tracing enabled.
- The **service map** is computed from all collected segments/traces — graphical enough for
  non-technical stakeholders to help troubleshoot.

## AWS Lake Formation

"Set up a secure data lake in days." Built on top of Glue: loading/monitoring data flows, partition
setup, encryption/key management, transformation jobs, access control, auditing.

- Architecture: S3/RDBMS/NoSQL sources → Lake Formation (crawlers, ETL, data catalog, security,
  ACL, cleaning, Parquet/ORC transforms — basically anything Glue can do) → queried via Athena/
  Redshift/EMR.
- **Pricing**: Lake Formation itself is free; you pay for the underlying services it orchestrates
  (Glue, S3, EMR, Athena, Redshift).
- **Building a data lake**: create an IAM user for the data analyst → Glue connection to sources →
  S3 bucket for the lake → register the S3 path in Lake Formation + grant permissions → create a
  database in the data catalog + grant permissions → use a blueprint (e.g., database snapshot) →
  run the workflow → grant SELECT permissions to consumers (Athena, Redshift Spectrum, etc.).
- **Governed Tables**: ACID transactions across multiple tables, a new S3 table type (the governed
  choice can't be changed afterward), works with streaming (Kinesis) data too, queryable via Athena,
  with automatic storage compaction.
- **Granular access control**: row- and cell-level security, available for both governed and
  standard S3 tables (incurs additional usage-based charges).
- **Data Filters**: column/row/cell-level security applied when granting SELECT — "all columns + row
  filter" = row-level security, "all rows + specific columns" = column-level security, "specific
  columns + specific rows" = cell-level security. Created via console or `CreateDataCellsFilter` API.
- **Cross-account**: recipient must be set up as a data lake administrator; can use AWS Resource
  Access Manager for external-organization accounts; doesn't support manifests in Athena/Redshift
  queries; IAM permissions needed on the KMS key for encrypted catalogs and for creating
  blueprints/workflows.
