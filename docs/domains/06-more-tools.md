# Domain 6 — More Tools for Building AI Applications

This domain covers the general-purpose AWS integration services that show up constantly as the
"glue" around Bedrock/SageMaker/agent systems. The course treats these at an overview level — the
exam cares about **how they plug into GenAI systems**, not their general AWS fundamentals (which are
covered at Associate level elsewhere).

## AWS Lambda
The default compute for tool execution: Bedrock Action Groups invoke Lambda functions as agent tools;
Lambda preprocessors reformat data before/after inference (token-level redaction, HTML→divider-string
conversion for chunking); Lambda triggers Knowledge Base re-ingestion on S3 changes
(`StartIngestionJobEvent`); Lambda powers "rate my response" human-feedback capture; Lambda can
auto-initialize SageMaker endpoints on demand. Deploying your own lightweight/stateless MCP server is
a natural Lambda use case.

## Amazon API Gateway
Fronts REST/HTTP APIs for GenAI apps: pairs with Cognito for auth, with WAF for L7 protection, with
CloudFront for edge caching of deterministic/fingerprinted GenAI responses, and can expose MCP
endpoints directly.

## AWS AppConfig
Feature-flag and dynamic configuration management — useful for toggling model versions, guardrail
configs, or routing rules without redeploying code.

## AWS Step Functions
Orchestrates multi-step workflows as state machines. GenAI-relevant uses seen across the course:
parallel multi-agent fan-out (an alternative to agent-framework-native parallelization), synthetic
end-to-end user-workflow testing (paired with CloudWatch Synthetics canaries + EventBridge + Lambda),
and general "roll your own" AI-output-validation pipelines when Bedrock Evaluations isn't a fit.

## Amazon EventBridge
Event bus for loose coupling. GenAI-relevant uses: scheduling periodic Knowledge Base/vector-store
sync jobs; triggering AWS Batch jobs to rebuild vector indices (create → validate → swap); emitting
CloudTrail Insights anomaly events; general "keep your vector store up to date" automation backbone.

## Amazon SQS
Simple queueing. Used to back **asynchronous inference endpoints** in SageMaker (results delivered
via your own queue) and as the backbone of event-driven architectures that need loose coupling
between a GenAI front end and slower downstream processing.

## DevOps tools: CodeBuild, CodeDeploy, CodePipeline
- **CodeBuild** powers the `agentcore` CLI's managed build/deploy flow for AgentCore agents.
- **CodePipeline** is the natural fit for automating SageMaker Model Registry approval→promotion
  workflows (CI/CD for ML).
- **CodeDeploy** handles application-level deployment orchestration (e.g., blue/green app deploys
  alongside SageMaker's own deployment guardrails).

## AWS AppSync
Managed GraphQL API layer; supports WAF protection; a reasonable choice when a GenAI app's frontend
needs flexible, client-driven querying over multiple backend data sources (vector store metadata,
operational DB, etc.) rather than fixed REST endpoints.

## AWS Outposts / AWS Wavelength
Extend AWS infrastructure on-premises (Outposts) or to telco 5G edge locations (Wavelength) — relevant
when a scenario has strict data-residency, ultra-low-latency, or regulatory constraints that rule out
standard AWS regions (e.g., edge inference requirements, government/defense GenAI deployments).

## AWS Amplify
Full-stack app framework (frontend hosting + backend provisioning) — a fast path for building the
client application in front of a Bedrock/Agent backend without hand-rolling infrastructure, especially
for smaller teams or MVP-stage GenAI products.

## How these typically compose in a GenAI architecture
A common shape seen repeatedly across the course's diagrams: **API Gateway (+ Cognito + WAF) → Lambda
→ Bedrock (Converse/Agent/Knowledge Base)**, with **EventBridge** driving background sync/maintenance
jobs, **Step Functions** orchestrating anything multi-stage or requiring human-in-the-loop gates, and
**SQS** decoupling anything that doesn't need an immediate response.
