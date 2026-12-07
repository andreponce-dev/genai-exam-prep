import type { ScenarioRaw } from "./scenarios";

export const SCENARIOS: ScenarioRaw[] = [
  // ───────────────────────── governance-qa ─────────────────────────
  {
    slug: "bedrock-agent-trace-failure-diagnosis",
    title: "Diagnosing Why an Agent Skips a Knowledge Base",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "governance-qa",
    situation:
      "A customer-support agent built on Bedrock Agents sometimes answers from general knowledge instead of pulling the correct passage from its attached knowledge base, even though the right document is present and properly indexed.",
    constraints:
      "You need to confirm whether the knowledge base was even queried for the failing turns, and if so, what came back, before touching the prompt or the index.",
    question:
      "Which part of the agent's trace should you inspect first to see whether the knowledge base was called and what it returned?",
    referenceSolution:
      "Inspect the Orchestration trace. It records every action-group and knowledge-base call the agent made during that turn along with the raw results, which is exactly what's needed to tell whether retrieval happened at all and what came back before touching prompts or indexing.",
    rubricNotes:
      "Full credit for identifying the Orchestration trace and explaining it shows action group/knowledge base calls and their results. Partial credit for correctly ruling out other trace types without naming Orchestration.",
    tags: ["agent-tracing", "model-evaluation"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Check the PreProcessing trace, since it shows how the user's input was categorized.",
        isCorrect: false,
        rubric: "PreProcessing only shows input categorization, not whether the knowledge base was queried or what it returned.",
      },
      {
        label: "B",
        text: "Check the Orchestration trace, which records action-group and knowledge-base calls along with what came back.",
        isCorrect: true,
        rubric: "Correct — Orchestration is the trace type that logs knowledge-base and action-group calls and their results.",
      },
      {
        label: "C",
        text: "Check the PostProcessing trace, since it shows how the final response was assembled.",
        isCorrect: false,
        rubric: "PostProcessing only covers assembly of the final answer after retrieval already happened, not the retrieval call itself.",
      },
      {
        label: "D",
        text: "Check the Guardrail trace, since it shows what content was blocked or modified.",
        isCorrect: false,
        rubric: "Guardrail traces cover content filtering, not knowledge-base retrieval behavior.",
      },
    ],
  },
  {
    slug: "evaluation-approach-small-efficiency-model",
    title: "Choosing an Evaluation Approach for a Cost-Optimized Routing Model",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "governance-qa",
    situation:
      "A cost-optimized tiered-routing system sends simple requests to a small, efficiency-focused model and only escalates hard requests to a larger one. The team needs an ongoing, automated way to evaluate the small model's output quality as traffic patterns shift.",
    constraints:
      "The evaluation needs to run continuously at production scale without a human review queue, and needs to work well specifically for a smaller, efficiency-tuned model rather than a flagship one.",
    question:
      "Which evaluation approach best fits this ongoing, automated, small-model evaluation need?",
    referenceSolution:
      "LLM-as-judge evaluation is scalable and cheap enough to run continuously in production, and it specifically works well for evaluating smaller, efficiency-focused models — matching both the automation requirement and the model tier in play here.",
    rubricNotes:
      "Full credit for LLM-as-judge with the reasoning about scalability and fit for smaller models. Partial credit for mentioning hybrid without recognizing the overhead problem it introduces.",
    tags: ["model-evaluation", "cost-optimization"],
    services: [],
    patterns: ["cost-optimized-tiered-routing"],
    options: [
      {
        label: "A",
        text: "Human evaluation on every production response.",
        isCorrect: false,
        rubric: "Human evaluation is expensive and slow — it doesn't scale to continuous, automated production traffic.",
      },
      {
        label: "B",
        text: "A one-time benchmark dataset run at launch and never repeated.",
        isCorrect: false,
        rubric: "A single benchmark run doesn't provide the ongoing evaluation the team needs as traffic patterns shift.",
      },
      {
        label: "C",
        text: "LLM-as-judge evaluation running continuously against sampled production traffic.",
        isCorrect: true,
        rubric: "Correct — scalable, cheap, and specifically well-suited to evaluating smaller, efficiency-focused models.",
      },
      {
        label: "D",
        text: "A hybrid of human review and benchmark datasets for every request.",
        isCorrect: false,
        rubric: "Hybrid evaluation adds more overhead than either approach alone, which works against the continuous, automated requirement.",
      },
    ],
  },
  {
    slug: "rag-evaluation-job-type-choice",
    title: "Isolating a RAG Chatbot's Retrieval Problem",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "governance-qa",
    situation:
      "Users complain a RAG chatbot built on a Bedrock Knowledge Base gives poor answers. The team isn't sure if the problem is that retrieval is pulling the wrong passages, or that the model is generating poorly from correct passages.",
    constraints:
      "They want to isolate the retrieval step specifically, before deciding whether to change the index, the chunking strategy, or the generation prompt.",
    question:
      "Which Bedrock Model Evaluations RAG evaluation job type should they run first to isolate the problem?",
    referenceSolution:
      "A \"retrieve only\" RAG evaluation job measures retrieval relevance and coverage in isolation from generation, which is exactly what's needed to determine whether the index/chunking or the generation step is at fault before changing anything.",
    rubricNotes:
      "Full credit for 'retrieve only' with the isolation reasoning. Partial credit for naming the right Bedrock feature without distinguishing it from retrieve-and-generate.",
    tags: ["rag", "model-evaluation"],
    services: ["bedrock-knowledge-bases"],
    patterns: ["rag-ingestion-pipeline"],
    options: [
      {
        label: "A",
        text: "A \"retrieve only\" RAG evaluation job, to measure retrieval relevance and coverage in isolation.",
        isCorrect: true,
        rubric: "Correct — retrieve-only evaluation isolates retrieval quality from generation quality, which is exactly the diagnostic needed.",
      },
      {
        label: "B",
        text: "A \"retrieve and generate\" RAG evaluation job, since it covers the full pipeline end to end.",
        isCorrect: false,
        rubric: "Retrieve-and-generate conflates retrieval and generation quality, which is the opposite of isolating the problem.",
      },
      {
        label: "C",
        text: "A BLEU score comparison against a reference answer set.",
        isCorrect: false,
        rubric: "BLEU is a machine-translation precision metric; it doesn't isolate retrieval relevance at all.",
      },
      {
        label: "D",
        text: "A full human evaluation panel reviewing transcripts end to end.",
        isCorrect: false,
        rubric: "Human evaluation of full transcripts is slow and still conflates retrieval with generation quality.",
      },
    ],
  },
  {
    slug: "synthetic-workflow-deployment-validation",
    title: "Validating a GenAI Release Before Rollout",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "governance-qa",
    situation:
      "A team wants automated validation of their GenAI application's behavior immediately before and after every deployment, without waiting for real users to notice a regression.",
    constraints:
      "Unit tests alone don't capture the non-deterministic nature of GenAI output, so the validation needs to simulate realistic end-to-end usage and store results for later analysis.",
    question:
      "What should they build to validate deployments this way?",
    referenceSolution:
      "Synthetic user workflows driven by CloudWatch Synthetics canaries (orchestrated with Step Functions/EventBridge/Lambda as needed) simulate end-to-end usage before and after deployments, with results stored in S3/Athena and analyzed in QuickSight — covering the non-determinism gap that unit tests miss.",
    rubricNotes:
      "Full credit for CloudWatch Synthetics-based synthetic workflows with the non-determinism reasoning. Partial credit for mentioning only unit tests or only manual QA as insufficient without naming the synthetic workflow alternative.",
    tags: ["responsible-ai", "model-evaluation"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Expand the unit test suite to cover more input combinations.",
        isCorrect: false,
        rubric: "Unit testing doesn't capture GenAI's non-determinism, no matter how many combinations are added.",
      },
      {
        label: "B",
        text: "Require a manual QA pass by a human before every deployment.",
        isCorrect: false,
        rubric: "Manual QA doesn't scale as an automated, repeatable pre/post-deployment check.",
      },
      {
        label: "C",
        text: "Run CloudWatch Synthetics canaries simulating end-to-end user workflows before and after deployment, storing results in S3/Athena.",
        isCorrect: true,
        rubric: "Correct — this is the purpose-built pattern for simulating realistic usage to validate deployments of non-deterministic systems.",
      },
      {
        label: "D",
        text: "Rely on CloudTrail logs to confirm the deployment succeeded.",
        isCorrect: false,
        rubric: "CloudTrail confirms API calls happened, not whether the deployed application behaves correctly.",
      },
    ],
  },
  {
    slug: "hallucination-drift-monitoring-pipeline",
    title: "Catching Hallucination Drift After a Model Swap",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "governance-qa",
    situation:
      "After switching the underlying foundation model behind a document Q&A assistant, leadership wants ongoing measurement of hallucination rate, semantic drift, and faithfulness — not just a one-time accuracy check at launch.",
    constraints:
      "The measurement needs to keep running as usage patterns evolve after the swap, catching drift that a single pre-launch benchmark would miss.",
    question:
      "What should they put in place for this ongoing output-quality monitoring?",
    referenceSolution:
      "AI-specific output validation — measuring hallucination rate, semantic drift, faithfulness, and compliance on an ongoing basis — using Bedrock Model Evaluations out of the box or a custom Lambda + Step Functions pipeline, rather than a one-time pre-launch benchmark.",
    rubricNotes:
      "Full credit for naming ongoing hallucination/drift/faithfulness monitoring via Bedrock Model Evaluations or an equivalent custom pipeline. Partial credit for naming only one of the metric dimensions.",
    tags: ["model-evaluation", "responsible-ai"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Rely on customer support tickets to surface quality regressions after the swap.",
        isCorrect: false,
        rubric: "This is purely reactive and only catches problems users already noticed and reported.",
      },
      {
        label: "B",
        text: "Run a single benchmark comparison between the old and new model before launch and consider it done.",
        isCorrect: false,
        rubric: "A one-time pre-launch benchmark can't catch drift that emerges as usage patterns evolve afterward.",
      },
      {
        label: "C",
        text: "Set up ongoing hallucination-rate, semantic-drift, and faithfulness monitoring using Bedrock Model Evaluations or a custom Lambda/Step Functions pipeline.",
        isCorrect: true,
        rubric: "Correct — this directly targets continuous AI-specific output validation rather than a one-time check.",
      },
      {
        label: "D",
        text: "Use CloudWatch RUM to track the assistant's real-user load times.",
        isCorrect: false,
        rubric: "CloudWatch RUM measures client-side performance (load times, errors), not output quality or hallucination.",
      },
    ],
  },
  {
    slug: "response-consistency-range-testing",
    title: "Setting Expectations for Answer Variability",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "governance-qa",
    situation:
      "Stakeholders are concerned that submitting the same prompt twice to the assistant sometimes produces slightly different wording in the answer, and want this treated as a defect to fix.",
    constraints:
      "The underlying model is inherently non-deterministic, so identical responses can't be guaranteed on every run.",
    question:
      "How should the team respond to this concern?",
    referenceSolution:
      "Explain that identical responses can't be guaranteed because GenAI output is non-deterministic, and instead test a fixed set of prompts to confirm that style stays consistent and that answer variability stays within an accepted range — not that answers are byte-for-byte identical.",
    rubricNotes:
      "Full credit for explaining non-determinism and proposing a fixed-prompt variability-range test. Partial credit for mentioning non-determinism without proposing a concrete testing approach.",
    tags: ["model-evaluation"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Set the model's sampling so that every response is byte-for-byte identical across runs, treating anything else as a bug.",
        isCorrect: false,
        rubric: "Perfect determinism isn't a realistic or necessary target, and treating all variation as a bug misunderstands the technology.",
      },
      {
        label: "B",
        text: "Explain that exact repeatability isn't guaranteed, and instead test a fixed prompt set to confirm style consistency and variability within an accepted range.",
        isCorrect: true,
        rubric: "Correct — this matches the realistic approach of testing consistency and bounded variability rather than exact repeatability.",
      },
      {
        label: "C",
        text: "Only test each prompt once per release, since repeated testing just reveals expected noise.",
        isCorrect: false,
        rubric: "Testing only once doesn't establish whether variability is within an acceptable range at all.",
      },
      {
        label: "D",
        text: "Compare every new response only to the ROUGE score of the previous release's response.",
        isCorrect: false,
        rubric: "ROUGE is an overlap metric for summarization/translation tasks, not a general tool for measuring response consistency across runs.",
      },
    ],
  },
  {
    slug: "a2i-human-in-the-loop-review",
    title: "Catching Low-Confidence Clinical Summaries",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "governance-qa",
    situation:
      "A GenAI pipeline drafts clinical visit summaries. Policy requires that a human reviewer validate or correct any summary the model is less confident about before it reaches a clinician, at production scale.",
    constraints:
      "They want this routed into an existing human-review workflow rather than building ticketing and assignment logic from scratch.",
    question:
      "Which AWS service is purpose-built for inserting this kind of human review loop into a GenAI pipeline?",
    referenceSolution:
      "Amazon Augmented AI (A2I) is purpose-built for inserting human reviewers into the loop to validate or correct GenAI/ML outputs at scale, which avoids building custom ticketing and assignment logic.",
    rubricNotes:
      "Full credit for A2I and the reasoning about avoiding a custom-built review workflow. No credit for SageMaker Ground Truth, which is for training-data labeling, not inline production review.",
    tags: ["responsible-ai"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "SageMaker Ground Truth, to route low-confidence summaries to labelers.",
        isCorrect: false,
        rubric: "Ground Truth is for labeling training datasets, not reviewing live production outputs before they reach a user.",
      },
      {
        label: "B",
        text: "SageMaker Clarify, to flag summaries with detected bias.",
        isCorrect: false,
        rubric: "Clarify addresses bias detection and explainability, not a human-in-the-loop review workflow.",
      },
      {
        label: "C",
        text: "Amazon Augmented AI (A2I), to route low-confidence outputs to a human review workflow.",
        isCorrect: true,
        rubric: "Correct — A2I is purpose-built for inserting humans into the loop to review and correct GenAI/ML outputs.",
      },
      {
        label: "D",
        text: "Build a custom review queue backed by SQS and a Lambda assignment function.",
        isCorrect: false,
        rubric: "This reinvents A2I's functionality from scratch instead of using the purpose-built managed service.",
      },
    ],
  },
  {
    slug: "cloudwatch-log-export-real-time-requirement",
    title: "Streaming Prompt Logs to a SIEM in Near Real Time",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "governance-qa",
    situation:
      "The security team wants prompt and response logs from the GenAI application delivered to their external SIEM within seconds of being written, not hours later.",
    constraints:
      "Logs currently live in CloudWatch Logs; whatever mechanism is chosen needs to meet the near-real-time delivery requirement.",
    question:
      "Which CloudWatch Logs delivery mechanism should they use?",
    referenceSolution:
      "CloudWatch Logs Subscriptions deliver log events in real time to a destination like Kinesis Data Streams/Firehose or Lambda, using Subscription Filters to control what's delivered — the S3 export path has up to 12 hours of lag and doesn't meet a near-real-time requirement.",
    rubricNotes:
      "Full credit for Logs Subscriptions with the reasoning that export tasks lag up to 12 hours. Partial credit for naming Kinesis/Lambda as a destination without naming Subscriptions as the mechanism.",
    tags: ["compliance-governance"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Schedule CreateExportTask jobs to push logs to S3 every hour.",
        isCorrect: false,
        rubric: "S3 export via CreateExportTask can lag up to 12 hours — it doesn't meet a near-real-time requirement.",
      },
      {
        label: "B",
        text: "Set up CloudWatch Logs Subscriptions with a Subscription Filter delivering to Kinesis Data Streams or Lambda.",
        isCorrect: true,
        rubric: "Correct — Subscriptions are the real-time delivery mechanism, unlike the lagged S3 export path.",
      },
      {
        label: "C",
        text: "Run scheduled CloudWatch Logs Insights queries every few minutes and forward the results.",
        isCorrect: false,
        rubric: "Logs Insights is a query engine for ad-hoc analysis, not a real-time push delivery mechanism.",
      },
      {
        label: "D",
        text: "Reduce the log group's retention period so logs are processed sooner.",
        isCorrect: false,
        rubric: "Retention period controls how long logs are kept, not how quickly they're delivered elsewhere.",
      },
    ],
  },
  {
    slug: "composite-alarms-noise-reduction",
    title: "Too Many Pages for a Single Flaky Condition",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "governance-qa",
    situation:
      "On-call engineers are getting paged three separate times whenever the GenAI service degrades, because latency, error-rate, and token-burst alarms almost always fire together for the same underlying incident.",
    constraints:
      "The team still wants to be paged when the underlying problem actually occurs — they just want to stop the alert fatigue from redundant pages.",
    question:
      "What should they set up to reduce this alarm noise without losing signal?",
    referenceSolution:
      "A Composite Alarm combining the individual latency, error-rate, and token-burst alarms with AND/OR logic triggers a single notification for the combined condition instead of three separate pages, while still preserving the underlying signal.",
    rubricNotes:
      "Full credit for Composite Alarms with the AND/OR combination reasoning. No credit for approaches that reduce signal (deleting alarms, raising thresholds) rather than consolidating notification.",
    tags: ["compliance-governance"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Delete two of the three alarms and keep only one.",
        isCorrect: false,
        rubric: "This loses real signal rather than consolidating redundant notifications.",
      },
      {
        label: "B",
        text: "Raise every alarm's threshold so they fire less often.",
        isCorrect: false,
        rubric: "Raising thresholds risks masking genuine incidents rather than fixing the redundant-notification problem.",
      },
      {
        label: "C",
        text: "Combine the three alarms into a Composite Alarm using AND/OR logic to generate one notification per incident.",
        isCorrect: true,
        rubric: "Correct — this is exactly what Composite Alarms are for: reducing alarm noise while preserving signal.",
      },
      {
        label: "D",
        text: "Manually move all three alarms into the INSUFFICIENT_DATA state during business hours.",
        isCorrect: false,
        rubric: "This isn't a real alarm-management technique and would blind the team to genuine incidents during that window.",
      },
    ],
  },
  {
    slug: "mobile-genai-app-performance-monitoring",
    title: "Measuring Real-World Latency for a Mobile GenAI Assistant",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "governance-qa",
    situation:
      "A GenAI-powered mobile app's product team wants to know the actual load times, launch times, and errors experienced by real users in the field, correlated with backend request traces.",
    constraints:
      "Synthetic tests alone don't reflect real device/network conditions, so the team wants data from actual user sessions.",
    question:
      "Which service should they use to capture this real-user mobile performance data?",
    referenceSolution:
      "CloudWatch RUM (Real User Monitoring) is built for exactly this — capturing page/launch load times, errors, and client-side performance from real user sessions — and it integrates with Application Signals and X-Ray traces to correlate with backend behavior.",
    rubricNotes:
      "Full credit for CloudWatch RUM with the real-user-session reasoning. Partial credit if X-Ray is named as a complement but RUM is still identified as the primary tool.",
    tags: ["compliance-governance"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "CloudWatch Logs Insights queries against backend application logs.",
        isCorrect: false,
        rubric: "Backend logs don't capture client-side load times or errors experienced by real mobile users.",
      },
      {
        label: "B",
        text: "CloudWatch RUM, integrated with X-Ray traces to correlate client and backend performance.",
        isCorrect: true,
        rubric: "Correct — RUM is purpose-built for capturing real user session performance data, especially for mobile apps.",
      },
      {
        label: "C",
        text: "Scheduled synthetic canaries simulating typical user sessions.",
        isCorrect: false,
        rubric: "Synthetic canaries simulate usage; they don't reflect actual real-world device and network conditions experienced by real users.",
      },
      {
        label: "D",
        text: "AWS CloudTrail, to track API activity associated with the app.",
        isCorrect: false,
        rubric: "CloudTrail is an API audit trail, not a client-side user-experience monitoring tool.",
      },
    ],
  },
  {
    slug: "xray-pipeline-bottleneck-tracing",
    title: "Finding the Slow Hop in a Multi-Service GenAI Pipeline",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "governance-qa",
    situation:
      "A request pipeline of Lambda to API Gateway to Bedrock to a downstream enrichment service is intermittently slow. Each service's individual CloudWatch logs look fine in isolation, but nobody can tell which hop is actually responsible.",
    constraints:
      "They need to see the full request path end to end across all four services, not just logs from each service separately.",
    question:
      "What should they add to find which hop is the bottleneck?",
    referenceSolution:
      "AWS X-Ray distributed tracing, using segments and subsegments across the whole pipeline (enabled via the X-Ray SDK and, for Lambda, Active Tracing), gives an end-to-end service map that pinpoints which hop is responsible — something isolated per-service CloudWatch logs can't show.",
    rubricNotes:
      "Full credit for X-Ray with the end-to-end tracing/service-map reasoning. No credit for approaches that only look at one service in isolation.",
    tags: ["compliance-governance"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Increase the CloudWatch log retention period on each individual service.",
        isCorrect: false,
        rubric: "Longer retention doesn't reveal cross-service latency — it just keeps the same isolated logs around longer.",
      },
      {
        label: "B",
        text: "Enable AWS X-Ray distributed tracing across the pipeline to build an end-to-end service map.",
        isCorrect: true,
        rubric: "Correct — X-Ray traces the full request path across services via segments/subsegments, which is exactly what's needed to find the bottleneck hop.",
      },
      {
        label: "C",
        text: "Increase the Lambda function's memory allocation as a general performance improvement.",
        isCorrect: false,
        rubric: "This is a guess at a fix without first diagnosing which hop is actually slow.",
      },
      {
        label: "D",
        text: "Enable VPC Flow Logs for the subnets involved.",
        isCorrect: false,
        rubric: "VPC Flow Logs capture network-layer traffic metadata, not application-level request tracing across services.",
      },
    ],
  },
  {
    slug: "cloudtrail-data-events-s3-audit-gap",
    title: "A Gap in the S3 Object Audit Trail",
    type: "OPTIMIZE",
    difficulty: "HARD",
    domainSlug: "governance-qa",
    situation:
      "Compliance requires a complete record of every GetObject, PutObject, and DeleteObject call against the S3 bucket holding fine-tuning datasets. CloudTrail is enabled account-wide, but the trail shows nothing for this object-level activity.",
    constraints:
      "CloudTrail is confirmed healthy and actively logging other activity; the gap is specific to this bucket's object-level operations.",
    question:
      "What's the most likely cause, and how should it be fixed?",
    referenceSolution:
      "CloudTrail Data Events — which include S3 object-level activity like GetObject/PutObject/DeleteObject — are not logged by default, unlike Management Events. The fix is to explicitly enable Data Events logging for that bucket, understanding it's higher volume than the default Management Events.",
    rubricNotes:
      "Full credit for identifying that Data Events are off by default and need explicit enabling. No credit for solutions that bypass CloudTrail entirely (losing correlation with other account activity) or that assume CloudTrail is broken.",
    tags: ["compliance-governance", "s3-storage"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Open a support case assuming CloudTrail is malfunctioning, since it's enabled and other activity logs fine.",
        isCorrect: false,
        rubric: "Nothing is broken — this is expected default behavior for Data Events, not a malfunction.",
      },
      {
        label: "B",
        text: "Enable CloudTrail Data Events for the bucket, since S3 object-level activity isn't logged by default.",
        isCorrect: true,
        rubric: "Correct — Data Events (including S3 object-level operations) are off by default and must be explicitly enabled per the doc.",
      },
      {
        label: "C",
        text: "Switch the trail from multi-region to single-region to simplify log delivery.",
        isCorrect: false,
        rubric: "Trail region scope is unrelated to whether S3 object-level Data Events are captured.",
      },
      {
        label: "D",
        text: "Rely solely on S3 server access logs and stop using CloudTrail for this bucket.",
        isCorrect: false,
        rubric: "This loses correlation with the rest of the account's CloudTrail activity and abandons the existing audit infrastructure instead of fixing the gap.",
      },
    ],
  },

  // ─────────────────── security-identity-compliance ───────────────────
  {
    slug: "least-privilege-policy-generation",
    title: "Tightening an Overly Broad Lambda Execution Role",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "security-identity-compliance",
    situation:
      "A Lambda function that invokes Bedrock was given AdministratorAccess during a hackathon prototype. It's now heading to production and security wants the role scoped down to only what it actually uses.",
    constraints:
      "The team doesn't want to guess at required permissions from memory and risk either breaking the function or leaving it still too broad.",
    question:
      "What's the best way to scope this role down accurately?",
    referenceSolution:
      "Use IAM Access Analyzer to generate a least-privilege policy based on the role's observed access activity, rather than guessing at required permissions, keeping AdministratorAccess, or applying reactive deny exceptions.",
    rubricNotes:
      "Full credit for IAM Access Analyzer generating a policy from observed activity. No credit for approaches that keep broad access or rely on manual guessing.",
    tags: ["iam-security"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Manually write a new policy based on the team's best guess of what the function calls.",
        isCorrect: false,
        rubric: "Guessing risks both under- and over-scoping the policy instead of basing it on actual observed usage.",
      },
      {
        label: "B",
        text: "Use IAM Access Analyzer to generate a least-privilege policy from the role's observed access activity.",
        isCorrect: true,
        rubric: "Correct — this is exactly what Access Analyzer's policy generation feature is for.",
      },
      {
        label: "C",
        text: "Keep AdministratorAccess but add a budget alert to catch unexpected costs.",
        isCorrect: false,
        rubric: "A budget alert doesn't address the excessive privilege itself, only a downstream symptom.",
      },
      {
        label: "D",
        text: "Apply a Deny-all SCP to the account and add exceptions as the function breaks in production.",
        isCorrect: false,
        rubric: "Discovering required permissions by breaking production is risky and backwards compared to generating a policy from observed activity first.",
      },
    ],
  },
  {
    slug: "card-number-masking-support-dashboard",
    title: "Showing Agents Only the Last 4 Digits",
    type: "ARCHITECTURE",
    difficulty: "EASY",
    domainSlug: "security-identity-compliance",
    situation:
      "A support dashboard summarizes customer records using a GenAI pipeline. Support agents should see card numbers with only the last 4 digits visible, while the full number remains in the underlying record for other authorized processes.",
    constraints:
      "The last 4 digits specifically must remain visible and correct in the dashboard view — the field can't simply be removed or irreversibly hashed.",
    question:
      "Which data-protection technique fits this requirement?",
    referenceSolution:
      "Masking — such as a Glue DataBrew masking transform or a Redshift CREATE MASKING POLICY — obfuscates the data in place (showing only the last 4 digits) while the underlying full value remains available to other authorized processes, unlike anonymization or field removal which destroy the recoverable value.",
    rubricNotes:
      "Full credit for masking with the in-place/partial-visibility reasoning. No credit for anonymization or field removal, which can't preserve a partial visible value.",
    tags: ["compliance-governance"],
    services: ["aws-glue"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Masking (e.g., a Glue DataBrew masking transform) to show only the last 4 digits while keeping the full value in the underlying record.",
        isCorrect: true,
        rubric: "Correct — masking obfuscates data in place while preserving an underlying recoverable value, matching the last-4-digits requirement.",
      },
      {
        label: "B",
        text: "Anonymize the field by hashing it before it reaches the dashboard.",
        isCorrect: false,
        rubric: "Hashing is one-way and would make it impossible to recover and display the real last 4 digits.",
      },
      {
        label: "C",
        text: "Drop the card number field entirely during ingestion.",
        isCorrect: false,
        rubric: "This removes even the last 4 digits that agents are supposed to see, failing the requirement.",
      },
      {
        label: "D",
        text: "Encrypt the field client-side and decrypt it in the UI for every agent viewing the dashboard.",
        isCorrect: false,
        rubric: "This exposes the full card number to every agent instead of limiting visibility to the last 4 digits.",
      },
    ],
  },
  {
    slug: "key-salting-user-password-store",
    title: "Why Two Users With the Same Password Got Different Hashes",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "A security review finds that the current password-hashing scheme produces identical hashes whenever two users happen to choose the same password, which makes the stored hashes easier to attack with a precomputed rainbow table.",
    constraints:
      "The fix needs to make identical passwords produce different stored hashes across users, without weakening the hashing itself.",
    question:
      "What should be added to the hashing scheme to fix this?",
    referenceSolution:
      "Apply a cryptographically secure, per-user random salt to each password before hashing, rotated periodically. This defeats precomputed rainbow-table attacks and ensures identical inputs don't produce identical hashes across different users.",
    rubricNotes:
      "Full credit for random, per-user salting applied before hashing. No credit for approaches that weaken hashing or use a predictable value as the salt.",
    tags: ["iam-security"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Switch to a faster hash function to reduce server load.",
        isCorrect: false,
        rubric: "A faster hash function makes brute-force attacks easier, the opposite of what's needed, and doesn't address the shared-hash problem.",
      },
      {
        label: "B",
        text: "Apply a cryptographically secure, random per-user salt before hashing.",
        isCorrect: true,
        rubric: "Correct — a unique random salt per user ensures identical passwords don't produce identical hashes and defeats rainbow-table attacks.",
      },
      {
        label: "C",
        text: "Store passwords with reversible encryption instead of hashing them.",
        isCorrect: false,
        rubric: "Reversible encryption is a weaker practice than salted hashing for password storage.",
      },
      {
        label: "D",
        text: "Use each user's username as the salt value.",
        isCorrect: false,
        rubric: "A username is predictable and not random, so it doesn't provide real protection against rainbow-table attacks.",
      },
    ],
  },
  {
    slug: "mfa-method-choice-regulated-workforce",
    title: "Choosing an MFA Method for a GovCloud Admin Team",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "Administrators managing the Bedrock environment in AWS GovCloud need a hardware-based MFA method. Organizational policy disallows phone-based authenticator apps for this team.",
    constraints:
      "The chosen method needs to be one that's specifically supported for the GovCloud environment these admins operate in.",
    question:
      "Which MFA option fits both the hardware requirement and the GovCloud environment?",
    referenceSolution:
      "A hardware key fob such as SurePassID, which is specifically supported for GovCloud, satisfies both the hardware-based requirement and the environment-specific constraint — unlike phone-based virtual MFA apps, which are explicitly disallowed here.",
    rubricNotes:
      "Full credit for naming a hardware key fob appropriate for GovCloud. Partial credit for any hardware-based MFA option with reasoning that rules out phone-based apps.",
    tags: ["iam-security"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "A virtual MFA app such as Google Authenticator.",
        isCorrect: false,
        rubric: "Virtual MFA apps are phone-based, which policy explicitly disallows for this team.",
      },
      {
        label: "B",
        text: "SMS-based one-time passcodes sent to each admin's phone.",
        isCorrect: false,
        rubric: "This is both phone-based (disallowed) and not one of IAM's supported MFA device types.",
      },
      {
        label: "C",
        text: "A hardware key fob, such as SurePassID, supported for the GovCloud environment.",
        isCorrect: true,
        rubric: "Correct — hardware key fobs meet the hardware requirement, and this option is specifically called out as supported for GovCloud.",
      },
      {
        label: "D",
        text: "No MFA, relying on a strong password policy alone.",
        isCorrect: false,
        rubric: "This doesn't meet the explicit hardware-based MFA requirement at all.",
      },
    ],
  },
  {
    slug: "iam-role-vs-user-credentials-ec2-agent",
    title: "An Agent Worker Hard-Codes AWS Keys",
    type: "OPTIMIZE",
    difficulty: "EASY",
    domainSlug: "security-identity-compliance",
    situation:
      "An EC2-hosted agent worker process currently reads long-lived IAM user access keys from a config file on disk to call Bedrock.",
    constraints:
      "Security wants to remove the need to manage and store any long-lived credentials for this worker entirely.",
    question:
      "What's the best fix?",
    referenceSolution:
      "Attach an IAM role to the EC2 instance instead of using stored IAM user access keys. This removes the need for any long-lived stored credentials entirely, since the instance role provides temporary, automatically rotated credentials.",
    rubricNotes:
      "Full credit for EC2 instance IAM role replacing stored credentials. No credit for approaches that keep long-lived credentials around in any form, including rotation scripts or relocating them.",
    tags: ["iam-security"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Rotate the IAM user's access keys automatically every week via a script.",
        isCorrect: false,
        rubric: "This still involves managing long-lived secrets on a schedule rather than eliminating the need for them.",
      },
      {
        label: "B",
        text: "Move the access keys into environment variables instead of a config file.",
        isCorrect: false,
        rubric: "This just relocates the same long-lived credentials rather than eliminating the hard-coded-credential anti-pattern.",
      },
      {
        label: "C",
        text: "Encrypt the config file containing the access keys with KMS.",
        isCorrect: false,
        rubric: "This protects the file at rest but keeps the underlying long-lived-credential anti-pattern in place.",
      },
      {
        label: "D",
        text: "Attach an IAM role to the EC2 instance so it gets temporary credentials automatically.",
        isCorrect: true,
        rubric: "Correct — an instance role eliminates the need to store or manage any long-lived credentials at all.",
      },
    ],
  },
  {
    slug: "sso-saml-business-app-access",
    title: "One Login for AWS Accounts and Salesforce",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "A company wants employees to use a single sign-on experience across multiple AWS accounts in their Organization as well as several SAML 2.0 business apps, including Salesforce.",
    constraints:
      "The solution needs to cover both multi-account AWS access and SAML-based business application access from one identity source.",
    question:
      "What should they set up?",
    referenceSolution:
      "AWS IAM Identity Center, using Permission Sets to define multi-account AWS access and Application Assignments to provide SSO access to the SAML 2.0 business apps like Salesforce — all from one identity source.",
    rubricNotes:
      "Full credit for IAM Identity Center with both Permission Sets and Application Assignments named. Partial credit for naming Identity Center without covering both the AWS-account and SAML-app halves.",
    tags: ["iam-security"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Create matching IAM users manually in every AWS account the employees need.",
        isCorrect: false,
        rubric: "This defeats the purpose of single sign-on and becomes unmanageable across accounts, and doesn't address the SAML business apps at all.",
      },
      {
        label: "B",
        text: "Use Amazon Cognito User Pools for employee sign-in across both AWS accounts and business apps.",
        isCorrect: false,
        rubric: "Cognito is intended for external/customer-facing app users, not centralized SSO across an organization's own AWS accounts.",
      },
      {
        label: "C",
        text: "Set up AWS IAM Identity Center with Permission Sets for AWS account access and Application Assignments for the SAML business apps.",
        isCorrect: true,
        rubric: "Correct — Identity Center is purpose-built for SSO across both AWS accounts (via Permission Sets) and SAML 2.0 business apps (via Application Assignments).",
      },
      {
        label: "D",
        text: "Rely on AWS Organizations SCPs to manage who can sign in.",
        isCorrect: false,
        rubric: "SCPs restrict what permissions are available; they don't provide a sign-on mechanism at all.",
      },
    ],
  },
  {
    slug: "abac-cost-center-permissions",
    title: "Permissions That Follow the Org Chart Automatically",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "security-identity-compliance",
    situation:
      "Access to specific GenAI projects should automatically track an employee's cost center and title, both of which change frequently as people move teams. Security wants to avoid rewriting IAM policies every time someone's attributes change.",
    constraints:
      "The number of cost-center/title combinations is large and keeps growing, so a policy-per-combination approach isn't sustainable.",
    question:
      "What access-control approach fits this requirement?",
    referenceSolution:
      "Attribute-Based Access Control (ABAC) in IAM Identity Center, keyed on Identity Store attributes like cost center and title, grants fine-grained permissions that update automatically when a user's attributes change — avoiding the combinatorial explosion of a policy per combination.",
    rubricNotes:
      "Full credit for ABAC via Identity Center attributes with the automatic-update reasoning. No credit for approaches that still require manual policy maintenance per combination.",
    tags: ["iam-security"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Write a dedicated Permission Set for every cost-center-and-title combination.",
        isCorrect: false,
        rubric: "This doesn't scale as combinations grow and still requires manual updates whenever an employee's attributes change.",
      },
      {
        label: "B",
        text: "Hard-code a cost-center-to-permission mapping inside a custom Lambda authorizer.",
        isCorrect: false,
        rubric: "This duplicates identity logic outside the directory's source of truth and still needs manual updates as attributes change.",
      },
      {
        label: "C",
        text: "Use Attribute-Based Access Control (ABAC) in IAM Identity Center, driven by cost center and title attributes in the Identity Store.",
        isCorrect: true,
        rubric: "Correct — ABAC grants permissions based on directory attributes, so access updates automatically as those attributes change, without rewriting policies.",
      },
      {
        label: "D",
        text: "Tag resources with cost center values but leave IAM policies untouched.",
        isCorrect: false,
        rubric: "Tags alone don't enforce access — they need to be referenced by ABAC-aware policies to actually control permissions.",
      },
    ],
  },
  {
    slug: "control-tower-guardrail-type-choice",
    title: "Blocking vs. Flagging a Region Restriction",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "An organization wants two things from AWS Control Tower: new GenAI workloads must never be able to launch outside two approved regions, and separately, they want to be notified if someone tags a resource incorrectly after it's created.",
    constraints:
      "The region restriction needs to be an actual hard block, not just a report; the tagging check only needs to detect and notify after the fact.",
    question:
      "Which Guardrail types should they use for each requirement?",
    referenceSolution:
      "A Preventive Guardrail, enforced via SCPs, for the hard regional block, and a Detective Guardrail, enforced via AWS Config, for detecting incorrect tagging after the fact and triggering a notification or remediation.",
    rubricNotes:
      "Full credit for correctly matching Preventive-SCP to the hard block and Detective-Config to the after-the-fact check. Partial credit for naming the right guardrail types without the SCP/Config mechanism.",
    tags: ["compliance-governance"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Use Detective Guardrails for both requirements.",
        isCorrect: false,
        rubric: "A Detective Guardrail only reports after the fact — it wouldn't actually block workloads from launching outside the approved regions.",
      },
      {
        label: "B",
        text: "Use a Preventive Guardrail (SCP-based) for the region restriction, and a Detective Guardrail (AWS Config-based) for the tagging check.",
        isCorrect: true,
        rubric: "Correct — Preventive Guardrails enforce a hard block via SCPs, while Detective Guardrails use AWS Config to detect issues after creation.",
      },
      {
        label: "C",
        text: "Use Preventive Guardrails for both requirements.",
        isCorrect: false,
        rubric: "A Preventive Guardrail can't retroactively catch a tagging mistake discovered after a resource already exists.",
      },
      {
        label: "D",
        text: "Disable Control Tower and handle both requirements through manual review of new resources.",
        isCorrect: false,
        rubric: "This abandons automated governance entirely and doesn't scale for either requirement.",
      },
    ],
  },
  {
    slug: "encryption-layer-choice-genai-pipeline",
    title: "Which Hop Actually Needs Client-Side Encryption",
    type: "ARCHITECTURE",
    difficulty: "HARD",
    domainSlug: "security-identity-compliance",
    situation:
      "A document moves from a user's browser to S3 and then into a Bedrock ingestion job. Policy states the plaintext document must never be readable by AWS infrastructure itself — only by the originating client and one authorized downstream client.",
    constraints:
      "Standard in-flight and server-side-at-rest encryption options all allow AWS services to access the plaintext at some point during normal operation.",
    question:
      "Which encryption approach satisfies the \"never readable by AWS itself\" requirement?",
    referenceSolution:
      "Client-side encryption, optionally using envelope encryption, applied before the document ever leaves the browser and decrypted only by authorized clients — never server-side. TLS in-flight and SSE-S3/SSE-KMS at-rest encryption both still allow AWS infrastructure to access plaintext at some point, which doesn't satisfy a \"only the client\" requirement.",
    rubricNotes:
      "Full credit for client-side (optionally envelope) encryption with reasoning that AWS-visible encryption layers don't satisfy the constraint. No credit for options relying on server-side encryption alone.",
    tags: ["iam-security"],
    services: ["aws-kms"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "TLS in-flight encryption combined with SSE-S3 at rest.",
        isCorrect: false,
        rubric: "Both of these still allow AWS infrastructure to access the plaintext at some point, which doesn't meet the \"never readable by AWS\" requirement.",
      },
      {
        label: "B",
        text: "SSE-KMS with a customer-managed key.",
        isCorrect: false,
        rubric: "AWS services can still use a customer-managed KMS key via the KMS API during normal operation, so this doesn't satisfy \"only the client\" can read the plaintext.",
      },
      {
        label: "C",
        text: "Client-side encryption, applied before upload and decrypted only by authorized clients.",
        isCorrect: true,
        rubric: "Correct — client-side encryption means AWS infrastructure never has access to the plaintext at any point, satisfying the policy requirement.",
      },
      {
        label: "D",
        text: "Restrictive S3 bucket policies limiting which principals can call GetObject.",
        isCorrect: false,
        rubric: "Bucket policies control who can call S3 APIs; they don't change what the underlying AWS infrastructure can technically read.",
      },
    ],
  },
  {
    slug: "kms-key-cost-rotation-tradeoff",
    title: "Picking a KMS Key Tier for a High-Volume Workload",
    type: "OPTIMIZE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "A team needs automatic yearly key rotation for a high-volume encryption workload, wants to avoid any extra per-key or per-API-call KMS charges, and doesn't need custom key policies.",
    constraints:
      "The workload makes a very large number of KMS API calls per month, so per-call pricing would add up quickly.",
    question:
      "Which KMS key type fits all of these constraints?",
    referenceSolution:
      "An AWS-managed key is free, auto-rotates yearly, and requires no custom key policy — satisfying the automatic-rotation requirement and the no-extra-charges constraint, unlike customer-managed keys which incur a monthly fee plus per-API-call charges (or require manual rotation, in the imported case).",
    rubricNotes:
      "Full credit for AWS-managed key with cost and rotation reasoning. No credit for customer-managed options, which fail the explicit no-extra-charge constraint.",
    tags: ["iam-security"],
    services: ["aws-kms"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "A customer-managed key you create, relying on its automatic rotation option.",
        isCorrect: false,
        rubric: "Customer-managed created keys cost $1/month plus per-10,000-API-call charges, which fails the \"avoid extra charges\" constraint at high volume.",
      },
      {
        label: "B",
        text: "A customer-managed key you import, rotating it manually on a yearly schedule.",
        isCorrect: false,
        rubric: "Imported keys only support manual rotation via alias, not the automatic yearly rotation required here, and still carry a monthly fee.",
      },
      {
        label: "C",
        text: "An AWS-managed key, which rotates automatically every year at no extra charge.",
        isCorrect: true,
        rubric: "Correct — AWS-managed keys are free, auto-rotate yearly, and need no custom key policy, matching every stated constraint.",
      },
      {
        label: "D",
        text: "An AWS-owned key, configured with a custom key policy for this workload.",
        isCorrect: false,
        rubric: "AWS-owned keys don't expose a key policy a customer can configure or select per use case — they're used transparently as a service default, not a key a team manages this way.",
      },
    ],
  },
  {
    slug: "macie-pii-discovery-s3-ingestion",
    title: "Finding Unexpected PII Before It Reaches the Knowledge Base",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "Before documents are ingested into a Bedrock Knowledge Base, compliance wants the source S3 bucket automatically and continuously scanned for PII that uploaders may have missed, with an automated alert when something is found.",
    constraints:
      "The scanning needs to run continuously against the whole bucket, not just a manual spot-check of a sample of files, and it needs to trigger automated downstream action.",
    question:
      "What should they put in place?",
    referenceSolution:
      "Amazon Macie, continuously scanning the S3 bucket for sensitive data using ML plus pattern matching, with EventBridge integration to trigger an automated alert or remediation workflow when PII is found.",
    rubricNotes:
      "Full credit for Macie with EventBridge-driven automated alerting. No credit for approaches that only check at query/runtime rather than scanning the source bucket, or that rely on manual sampling.",
    tags: ["compliance-governance"],
    services: ["bedrock-guardrails", "amazon-comprehend"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Amazon Macie scanning the bucket continuously, with EventBridge triggering an alert when PII is found.",
        isCorrect: true,
        rubric: "Correct — Macie is purpose-built for continuous ML/pattern-matching PII discovery in S3, with EventBridge integration for automated response.",
      },
      {
        label: "B",
        text: "SageMaker Clarify run against the ingestion pipeline periodically.",
        isCorrect: false,
        rubric: "Clarify addresses bias detection and model explainability, not PII discovery in stored documents.",
      },
      {
        label: "C",
        text: "Run Amazon Comprehend's PII detection manually on a sample of files each week.",
        isCorrect: false,
        rubric: "Manual sampling doesn't continuously cover the whole bucket the way an automated Macie scan does.",
      },
      {
        label: "D",
        text: "Rely on the Bedrock Guardrails PII filter applied at query time.",
        isCorrect: false,
        rubric: "A runtime query-time filter protects model outputs, but doesn't stop raw PII from sitting unscanned in the source S3 bucket before ingestion.",
      },
    ],
  },
  {
    slug: "secrets-manager-multi-region-dr",
    title: "Keeping a Third-Party API Key in Sync Across Regions",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "A GenAI application fails over to a secondary region during disaster-recovery drills. It depends on a third-party embedding-API key, which must be available in the secondary region too and stay in sync with the primary without manual copying.",
    constraints:
      "Any manual copy-paste process for the key is considered a DR risk, since it can drift or be forgotten during an actual failover.",
    question:
      "What should they use to keep the key available and in sync across regions?",
    referenceSolution:
      "AWS Secrets Manager Multi-Region Secrets, which keep a read replica in the secondary region automatically in sync with the primary and can be promoted to standalone during an actual failover — avoiding manual copying.",
    rubricNotes:
      "Full credit for Secrets Manager Multi-Region Secrets with the automatic-sync/promotable reasoning. No credit for approaches requiring manual or scheduled copying.",
    tags: ["iam-security"],
    services: [],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Store the key in a Lambda environment variable in both regions and update both manually when it changes.",
        isCorrect: false,
        rubric: "This requires manual synchronization and is prone to drift exactly during the DR scenario it's meant to support.",
      },
      {
        label: "B",
        text: "Use AWS Secrets Manager Multi-Region Secrets to keep an automatically synced read replica in the secondary region.",
        isCorrect: true,
        rubric: "Correct — Multi-Region Secrets are built exactly for this: automatic sync with the primary and promotion to standalone during failover.",
      },
      {
        label: "C",
        text: "Keep a single-region secret and have the secondary region call across regions to read it at runtime.",
        isCorrect: false,
        rubric: "This adds latency and cross-region coupling, and defeats the isolation a DR failover is supposed to provide.",
      },
      {
        label: "D",
        text: "Store the key in Parameter Store and replicate it with a nightly cron job.",
        isCorrect: false,
        rubric: "A nightly job introduces sync lag and manual pipeline maintenance instead of the automatic replication Secrets Manager provides.",
      },
    ],
  },
  {
    slug: "waf-rate-limiting-bedrock-api",
    title: "Throttling a Flood of Requests Before They Hit Bedrock",
    type: "ARCHITECTURE",
    difficulty: "MEDIUM",
    domainSlug: "security-identity-compliance",
    situation:
      "A public-facing API Gateway in front of a Bedrock-backed chatbot is being hit with a burst of requests from a small set of IP addresses, driving up inference cost. The team wants to stop the burst at the edge before it reaches the application.",
    constraints:
      "The fix needs to block excess requests before they consume Bedrock inference capacity, not just notify someone after the cost has already been incurred.",
    question:
      "What should they put in front of the API to address this?",
    referenceSolution:
      "AWS WAF on API Gateway (or on CloudFront in front of it), using a rate-based rule in a Web ACL, blocks excess requests from the offending IPs at the edge before they ever reach Bedrock — unlike reactive cost alarms or absorbing the burst with more provisioned capacity.",
    rubricNotes:
      "Full credit for WAF with a rate-based rule stopping requests at the edge. No credit for reactive-only approaches (alarms) or approaches that absorb rather than block the burst.",
    tags: ["iam-security"],
    services: ["aws-waf"],
    patterns: [],
    options: [
      {
        label: "A",
        text: "Increase Bedrock provisioned throughput to absorb the burst.",
        isCorrect: false,
        rubric: "This masks the cost problem by paying for more capacity rather than blocking the abusive traffic.",
      },
      {
        label: "B",
        text: "Add a custom rate limiter inside the Lambda application code.",
        isCorrect: false,
        rubric: "This reinvents WAF functionality in application code, and the requests still reach the compute layer before being limited.",
      },
      {
        label: "C",
        text: "Set up AWS WAF with a rate-based rule on the API Gateway (or CloudFront in front of it).",
        isCorrect: true,
        rubric: "Correct — WAF rate-based rules block excess requests from offending IPs at the edge, before they ever reach Bedrock.",
      },
      {
        label: "D",
        text: "Rely on a CloudWatch Alarm to page the on-call engineer when invocation costs spike.",
        isCorrect: false,
        rubric: "An alarm only notifies after cost has already been incurred — it doesn't block the traffic.",
      },
    ],
  },
];
