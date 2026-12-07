# Domain 2 — Managing Data for Generative AI

## Structured data

- Bedrock generally expects JSON request payloads (the native structure for most models).
- SageMaker endpoints expect whatever format the deployed model needs — typically JSON for LLMs, but
  CSV or other formats for classical ML. **SageMaker does not format input for you** — your
  application/endpoint is responsible for that.

## Unstructured text

Raw text loses structure (headings, sections, tables). GenAI performs better with structure
preserved. Technique: convert unstructured text to HTML (or similar) to retain structural cues before
chunking. Useful for OCR/PDF text specifically. Tools: pandoc, Amazon Textract, Amazon Comprehend, an
ingestion pipeline on **AWS Glue**, or — the newer, easier path — **Bedrock Data Automation (BDA)**.

**Divider strings**: when chunking for a vector store, inserting explicit divider strings (e.g.
`<SECTION_BREAK:...>`) at structural boundaries improves chunk quality. Can be done with a Lambda
preprocessor in a Knowledge Base, or as a Glue ETL step.

**Conversation formatting**: Bedrock's Converse API requires JSON with `role` (who's talking) and
`content` per message, matching a standard chat-turn structure.

## Amazon Comprehend

Fully managed, serverless NLP: language detection, key phrase extraction, sentiment, tokenization/
POS, automatic topic organization.

- **Custom Classification**: organize documents into your own categories (e.g., customer email
  routing). Supports text, PDF, Word, images. Real-time (single doc, sync) or Async (batch).
- **Named Entity Recognition (NER)**: extracts general-purpose entities (people, places, orgs,
  dates).
- **Custom Entity Recognition**: trainable for business-specific terms (policy numbers, escalation
  phrases), real-time or async.
- **Comprehend + Lambda for data quality**: a Lambda can call Comprehend before data hits Bedrock to
  redact PII, extract entities, detect language, or classify content — e.g., cleaning transcripts
  before they enter a Knowledge Base, or pre-screening user-generated content before it reaches an
  agent.
- **Amazon Comprehend Medical**: HIPAA-eligible variant, pre-trained for health data (prescriptions,
  procedures, diagnoses, PHI). Separate `DetectPHI` API (vs `DetectEntities`). Supports medical
  ontology search. Integrates with VPC Endpoints/PrivateLink for security.

## Amazon Transcribe

Automatic Speech Recognition (ASR): speech → text, with automatic PII redaction and automatic
language identification for multilingual audio.

- **Custom Vocabularies**: add domain-specific words/phrases/jargon/brand names, with pronunciation
  hints.
- **Custom Language Models**: train on your own domain-specific text for better contextual accuracy.
  Use **both** together for best accuracy.
- **Toxicity Detection**: ML-powered, uses tone/pitch + text cues to flag sexual harassment, hate
  speech, threats, abuse, profanity, insult, graphic content.

## AWS Glue

Serverless schema discovery, ETL, and job orchestration (trigger-driven, scheduled, or on-demand),
fully managed.

- **Glue Crawler / Data Catalog**: scans S3 (or RDS/Redshift/DynamoDB/most SQL DBs), infers schema,
  populates the **Data Catalog** (table definitions only — raw data stays in S3). Once cataloged,
  treat unstructured data as structured via Redshift Spectrum, Athena, EMR, QuickSight.
- **S3 partitioning**: think ahead about query patterns. Query mostly by time range? Organize as
  `yyyy/mm/dd/device`. Query mostly by device? Organize as `device/yyyy/mm/dd`.
- **Glue Studio**: visual ETL editor, DAG-based complex workflows, sources include S3/Kinesis/Kafka/
  JDBC.
- **Glue Data Quality**: rules created manually or auto-recommended, uses **DQDL** (Data Quality
  Definition Language); results can fail the job or just report to CloudWatch.

## SageMaker Data Wrangler

Visual data-prep interface inside SageMaker Studio: import, visualize, transform (300+ built-in
transforms, or bring your own pandas/PySpark/PySpark SQL), "Quick Model" to sanity-check a model fast.

Notable capabilities: image transforms (resize/enhance/corrupt), data balancing (random
oversampling/undersampling, **SMOTE**), missing-data imputation, outlier handling, dimensionality
reduction (PCA).

Sources: S3, Athena, Redshift, Lake Formation, SageMaker Feature Store/Processing/Pipelines, JDBC
(Databricks, SaaS).

Troubleshooting gotcha: "instance type not available" errors usually mean you need a **Service
Quotas** increase for SageMaker Studio KernelGateway Apps on `ml.m5.4xlarge`.

## Vector storage — the full comparison

Picking the right vector store is one of the most exam-tested decisions in this domain.

| Store | Best for | Key limits / numbers |
|---|---|---|
| **OpenSearch Serverless** | Default dev backend for Bedrock KBs | Billed in **OCUs** (Opensearch Compute Units); minimum 2 indexing + 2 search OCUs always running. "Serverless" ≠ scale-to-zero — shut down dev instances or you keep paying. |
| **OpenSearch managed (provisioned)** | Full control, hybrid search, exact k-NN | 3 dedicated master nodes recommended (avoids split-brain). Storage sizing: `source_data * (1 + replicas) * 1.45`. Shard sizing: larger (30–50GB) for pure semantic search (fewer cross-shard hops), smaller (10–30GB) for hybrid search. |
| **Amazon S3 Vectors** | Massive, infrequently-queried vector sets; ~90% cheaper | Latency 100ms–1s (not low-latency). Strongly consistent (new data immediately visible). Max 10,000 indices/bucket, 2B vectors/index. Batch puts: 500/API call, up to ~2,500 vectors/sec with concurrency. Hundreds of queries/sec per index before 429s. Bridging to OpenSearch **copies** data — you pay for both stores if not careful. |
| **Amazon Aurora (pgvector)** | Small/medium RAG mixed with structured data + complex SQL filtering | Supports cosine/L2/inner-product distance; IVF-based similarity search; co-locates structured + vector data. |
| **DynamoDB vector indexes** | Agent memory/chat history already in DynamoDB, serverless low-latency | **On-demand capacity mode only.** `SearchVectors` API = ANN (approximate). **Read-only** via that API — no Query/Scan/PartiQL/DAX/fine-grained access control on it. 16MB response cap, no pagination. Inline filters are equality-only. Up to **5 vector indexes per table**. Distance metrics: COSINE/EUCLIDEAN/DOT_PRODUCT (cosine = safe default for text). Billed per byte (1KB min) for index writes/searches, on top of normal table charges. |
| **RDS (general)** | Vector store that just points to large unstructured blobs in S3 | Common pattern: RDS holds structured "pointer" rows, S3 holds the actual content the pointer refers to. |

**OpenSearch vector engines**: FAISS, NMSLIB, Lucene. Exact k-NN is slow. Approximate Nearest
Neighbor (ANN): **HNSW** (Hierarchical Navigable Small World — fast, high-quality, RAM-heavy; tuning
knobs: `M` = edges/node — higher means denser graph/higher recall/more memory; `ef_construction` =
build-time accuracy — higher means more accurate graph, slower indexing; `ef_search` = query-time
thoroughness — higher means higher recall, slower search) or **IVF** (Inverted File — better at huge
scale, trades recall for speed/memory). Compression: binary vectors (32x smaller than float32), FP16
scalar quantization.

**Multi-index / hierarchical indices**: different document types or corpora get their own index
(tunable embedding model, shard size, tuning per corpus); needs query routing (even an FM can route to
the right index). A top-level summary index can route into detail-level indices.

**Neural plugin** (OpenSearch): integrates your embedding model into an OpenSearch ingest pipeline —
"neural queries" accept text and generate embeddings under the hood. An alternative to the built-in
Bedrock KB + OpenSearch Serverless integration, letting OpenSearch call your Bedrock model directly
for embeddings during search/ingestion.

**Vector store maintenance**: EventBridge-scheduled rebuilds; AWS Batch can queue a job that creates
new embeddings, builds a new vector DB, validates it, then swaps old→new.

## Amazon RDS

Managed relational DB (Postgres, MySQL, MariaDB, Oracle, SQL Server, DB2, Aurora). Advantages over
self-managed EC2: automated provisioning/patching, continuous backups + point-in-time restore, read
replicas, Multi-AZ DR, scheduled maintenance windows, vertical + horizontal scaling, EBS-backed
storage. You cannot SSH into RDS instances.

**Storage autoscaling**: triggers when free storage < 10% of allocated **and** that low-storage state
persists ≥5 minutes **and** ≥6 hours have passed since the last storage modification. You set a
Maximum Storage Threshold.

## Amazon Aurora

AWS-proprietary (not open source), Postgres- and MySQL-compatible (your existing drivers work
unmodified). Claims **5x** MySQL-on-RDS performance, **3x** Postgres-on-RDS performance.

- Storage auto-grows in 10GB increments up to **256 TB**.
- Up to **15 read replicas**, sub-10ms replication lag.
- **6 copies of data across 3 AZs**: 4/6 copies needed for writes, 3/6 needed for reads. Self-healing
  peer-to-peer replication; storage striped across hundreds of volumes.
- Failover for the writer: **<30 seconds**, automated.
- Costs **~20% more** than RDS but is more efficient/available.
- **Backtrack**: restore to any point in time without using backups.
- **As a vector store**: `pgvector` extension adds a vector column type, cosine/L2/inner-product
  distance, IVF-based similarity search, plus SQL vector operators — gives Aurora an edge over
  OpenSearch when you need complex filtering logic alongside vector search. Appropriate for
  small/medium RAG systems with mostly structured data.

## Amazon DynamoDB

Fully managed, multi-AZ NoSQL; no joins, no aggregations (SUM/AVG), scales horizontally to millions
of req/sec and 100s of TB. Max item size **400KB**.

**Primary keys**: Partition Key alone (must be unique, must be high-cardinality for even
distribution) or Partition Key + Sort Key (combination must be unique; data is grouped by partition
key).

**Capacity math** (a recurring calculation-style exam topic):
- **WCU** (Write Capacity Unit) = 1 write/sec for an item up to **1 KB**; larger items round up to the
  next KB multiple. E.g., 10 items/sec at 2KB each = `10 * ceil(2KB/1KB) = 20 WCUs`.
- **RCU** (Read Capacity Unit) = 1 **strongly consistent** read/sec, or 2 **eventually consistent**
  reads/sec, for an item up to **4 KB**; larger items round up to the next 4KB multiple. E.g., 10
  strongly-consistent reads/sec at 6KB (rounds to 8KB) = `10 * (8KB/4KB) = 20 RCUs`.
- **Provisioned mode**: you set RCU/WCU; burst capacity absorbs temporary spikes;
  `ProvisionedThroughputExceededException` when exhausted → exponential backoff.
- **On-demand mode** (default): auto-scales, no capacity planning, ~**2.5x more expensive** than
  provisioned — good for unpredictable/unknown workloads. Billed as RRU/WRU (same concept as RCU/WCU).
- Partition count: `max(ceil(RCUtotal/3000 + WCUtotal/1000), ceil(TotalSize/10GB))`.
- **Throttling** causes: hot keys, hot partitions, oversized items. Fixes: exponential backoff
  (built into the SDK), better key distribution, or **DAX** for read-heavy hot-key problems.

**DAX (DynamoDB Accelerator)**: fully managed in-memory cache, microsecond latency, no app-code
changes needed, default **5-minute TTL**, up to **10 nodes**, multi-AZ (3-node minimum recommended for
production).

**TTL**: free automatic deletion past an expiry timestamp (Unix epoch `Number` attribute); deleted
items still show briefly in reads/scans until actually purged; deletions flow into DynamoDB Streams.

**DynamoDB for GenAI**:
- Serves low-latency operational data directly to a model, or stores chat history ("long-term memory"
  for AI agents, important for chatbot context awareness).
- **Vector indexes** (see comparison table above) enable similarity search on embeddings stored
  alongside your operational data — no separate vector DB, no sync pipeline required.
- **Zero-ETL integration with OpenSearch**: pipe DynamoDB data into OpenSearch to use as a Bedrock
  vector store without building your own ETL.

## S3 storage classes (cost/latency trade-offs for RAG corpora, logs, archives)

| Class | Availability | AZs | Min duration | Notes |
|---|---|---|---|---|
| Standard | 99.99% | ≥3 | none | General purpose, frequent access |
| Intelligent-Tiering | varies | ≥3 | none | Auto-moves objects between tiers (frequent → infrequent at 30 days → archive-instant at 90 days → optional archive/deep-archive 90–700+ days); **no retrieval fees** |
| Standard-IA | 99.9% | ≥3 | 30 days | Disaster recovery, backups |
| One Zone-IA | 99.5% | 1 | 30 days | Recreatable data, secondary backup copies |
| Glacier Instant Retrieval | 99.9% | ≥3 | 90 days | Millisecond retrieval, accessed ~quarterly |
| Glacier Flexible Retrieval | 99.99% | ≥3 | 90 days | Expedited 1–5min / Standard 3–5h / Bulk 5–12h (free) |
| Glacier Deep Archive | 99.99% | ≥3 | 180 days | Standard 12h / Bulk 48h — cheapest, long-term |

All classes: **11 nines (99.999999999%) durability**. Lifecycle Rules automate transitions
(by prefix or tag) and expirations (e.g., delete incomplete multipart uploads, expire old versions).

## AWS Lake Formation

See [domain 7](./07-governance-qa.md#aws-lake-formation) for the full write-up (it's grouped there in
the original course, under governance/security of data lakes) — but it's directly relevant here as
the governance layer sitting on top of the S3/Glue data lake described above.
