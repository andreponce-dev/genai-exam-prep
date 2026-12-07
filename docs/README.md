# AWS Certified Generative AI Developer – Professional (AIP-C01) — Reference Docs

Source material: the Sundog Education / Stephane Maarek "AWS Certified Generative AI Developer —
Professional" course deck (682-slide PDF), converted to organized Markdown for fast reference while
building and using the practice app in this repo.

This is **reference documentation**, not exam dump content — it explains services, APIs, numbers,
and trade-offs so that scenarios in the app can be grounded in real exam-relevant facts.

## How this is organized

- [`exam-overview.md`](./exam-overview.md) — exam logistics, target candidate, certification path,
  and the domain taxonomy used throughout this app.
- [`domains/`](./domains/README.md) — one file per course domain, each covering the services,
  decision criteria, and numbers an exam question in that domain would expect you to know.
- [`architecture-patterns.md`](./architecture-patterns.md) — recurring architecture patterns
  (RAG pipeline, multi-agent orchestration, cost-tiered routing, etc.) with capacity/cost/trade-off
  notes, used to seed the app's pattern library.
- [`exam-traps.md`](./exam-traps.md) — specific "looks right but isn't" facts worth building
  distractor answer options around.

## Domain index

| # | Domain | File |
|---|---|---|
| 1 | Generative AI Fundamentals and Bedrock | [domains/01-fundamentals-and-bedrock.md](./domains/01-fundamentals-and-bedrock.md) |
| 2 | Managing Data for Generative AI | [domains/02-managing-data.md](./domains/02-managing-data.md) |
| 3 | Agentic AI | [domains/03-agentic-ai.md](./domains/03-agentic-ai.md) |
| 4 | Operational Efficiency and Optimization | [domains/04-operational-efficiency.md](./domains/04-operational-efficiency.md) |
| 5 | Managing Models with SageMaker AI | [domains/05-sagemaker.md](./domains/05-sagemaker.md) |
| 6 | More Tools for Building AI Applications | [domains/06-more-tools.md](./domains/06-more-tools.md) |
| 7 | Governance and QA | [domains/07-governance-qa.md](./domains/07-governance-qa.md) |
| 8 | Security, Identity, and Compliance | [domains/08-security-identity-compliance.md](./domains/08-security-identity-compliance.md) |

## Relationship to the app

- `prisma/seed.ts` draws scenario situations, constraints, and rubric facts from these docs.
- The **Service Catalog** feature in the app is a structured, queryable version of the service
  tables in each domain file.
- The **Pattern Library** feature is built from `architecture-patterns.md`.
- `exam-traps.md` is the main source for wrong-but-plausible distractor options in exam mode.

Source attribution: content is derived from a paid course the user owns a personal license to; this
is a private study aid for personal exam prep, not a redistribution of the original PDF.
