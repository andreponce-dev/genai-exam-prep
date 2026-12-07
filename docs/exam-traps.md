# Exam Traps — "Looks Right But Isn't"

Specific facts worth building wrong-but-plausible distractor options around in exam-mode scenarios.

1. **Bedrock Agents Classic is being deprecated** for new builds in favor of AgentCore. A new agentic
   system design that reaches for "classic" Bedrock Agents (instead of AgentCore/Strands) is usually
   the wrong answer — unless the scenario is specifically about migrating an existing classic agent.
2. **OpenSearch Serverless does not mean scale-to-zero.** It still bills for its minimum OCUs even
   when idle. An answer that assumes "serverless = free when idle" to justify a cost optimization is
   a trap.
3. **Cross-Region Inference can be silently blocked by Organizations SCPs** restricting allowed
   regions. This is a classic root-cause for "why isn't this working" troubleshooting scenarios.
4. **DynamoDB vector indexes are read-only via `SearchVectors`.** You cannot combine them with Query/
   Scan/PartiQL/DAX/fine-grained access control in the same design — an answer that promises all of
   that plus vector search on one DynamoDB table is wrong.
5. **S3 Vectors bridging to OpenSearch copies data** — you pay for both stores if not careful. Also,
   S3 Vectors has real latency (100ms–1s), so it's not a drop-in replacement for low-latency serving.
   The nuanced correct framing is "90% cheaper, but still needs OpenSearch for performance-critical
   queries" — not "just use S3 Vectors for everything because it's cheaper."
6. **Provisioned Throughput does not work together with Cross-Region Inference profiles.** A design
   combining both is self-contradictory.
7. **Quick Automate is Enterprise-plan-only**, and **Amazon Quick/Q in AWS GovCloud (US) supports
   only classic QuickSight BI — no AI features at all.** Any design proposing agentic BI/automation
   features in GovCloud is wrong.
8. **A fine-tuned/customized model requires Provisioned Throughput** — it cannot be served on
   standard on-demand/serverless Bedrock pricing. A cost-optimization answer that fine-tunes a model
   and then claims on-demand pricing is internally inconsistent.
9. **Agent Squad ≠ Strands.** Agent Squad routes across many agents; Strands is the single-agent
   tool-use loop framework. Describing Strands as "a multi-agent routing framework" (or vice versa)
   is a common wrong-answer pattern.
10. **Semantic caching similarity-threshold mis-tuning** is a classic "answer looks plausible but is
    silently wrong" failure mode — a threshold set too loose returns stale/irrelevant cached answers
    that still "look" like valid responses. Worth testing explicitly in open-mode grading rubrics.
11. **Quick Research/Flows/Automate require specific plan tiers** and most of Quick's ~50
    integrations support **actions only** — the knowledge-base-capable connector list is much
    shorter. An architecture assuming any connector can serve as a knowledge base is wrong.
12. **Sharing a Quick Space does not automatically grant access to its linked assets** — a design
    relying on space-sharing alone for access control is incomplete.
13. **LLM-as-judge evaluation assumes a trusted judge model.** If the judge shares the same blind
    spots/biases as the model being evaluated, the evaluation is not actually validating what it
    claims to.
14. **ROUGE is recall-oriented, BLEU is precision-oriented** — swapping which one you'd use for
    "does the summary cover everything important" (ROUGE) vs. "is the translation faithful word-for-
    word" (BLEU) is a common mix-up.
15. **DAX solves hot-key read problems, not write throttling** — a design using DAX to fix a
    `ProvisionedThroughputExceededException` on writes is solving the wrong problem; writes need
    better key distribution or provisioned WCU increases.
16. **On-demand DynamoDB capacity is ~2.5x more expensive than provisioned** — not a free lunch; it
    trades cost for not having to capacity-plan, appropriate only for genuinely unpredictable
    workloads.
