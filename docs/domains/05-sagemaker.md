# Domain 5 — Managing Models with SageMaker AI

SageMaker handles the full ML workflow: fetch/clean/prepare data → train and evaluate a model →
deploy the model and evaluate results in production.

## Training & deployment basics

- Flow: S3 training data → training code image (ECR) → S3 model artifacts → inference code image →
  Endpoint → client app.
- **Notebook Instances** (on EC2, launched from console or Studio): S3 data access, scikit-learn/
  Spark/TensorFlow, built-in models, can spin up training instances and deploy trained models.
- Data typically comes from S3; format varies by algorithm (often RecordIO/Protobuf); can also ingest
  from Athena, EMR, Redshift, Amazon Keyspaces.
- **SageMaker Processing jobs**: copy data from S3 → spin up a processing container (built-in or
  custom) → output processed data back to S3.

## Deploying trained models

Two deployment modes:
- **Persistent endpoint** — individual, on-demand predictions.
- **Batch Transform** — predictions for an entire dataset at once (offline).

Other options: Inference Pipelines (chained processing steps), **SageMaker Neo** (compile for edge
devices), Elastic Inference (accelerate deep-learning inference), automatic endpoint scaling,
**Shadow Testing** (evaluate a new model against the currently-deployed one without serving it to
real traffic, to catch errors before promotion).

### Deployment Guardrails (blue/green strategies)
For asynchronous or real-time inference endpoints, controlling how traffic shifts to a new model
version:
- **All at once**: shift everything, monitor, then terminate the old ("blue") fleet.
- **Canary**: shift a small portion of traffic first, monitor, then proceed.
- **Linear**: shift traffic in linearly spaced steps.
- All support **auto-rollback** if monitoring detects problems.
- **Shadow Tests**: compare a shadow variant's performance to production traffic without actually
  serving its responses; you monitor in the SageMaker console and decide when to promote it.

## Putting it together (the Studio ecosystem)
SageMaker Studio ties together: Notebooks, Autopilot, Experiments, Debugger, Automatic Model Tuning,
and Model Monitor.

## More SageMaker features

- **SageMaker JumpStart**: one-click models/algorithms from a model zoo — 150+ open-source models
  across NLP, object detection, image classification, etc.
- **SageMaker Feature Store**: discover/share ML features in Studio; **online** (low-latency serving)
  or **offline** (training/batch inference) modes; features organized into Feature Groups.
- **SageMaker Edge Manager**: software agent for edge devices running models optimized with
  SageMaker Neo; collects/samples data for monitoring, labeling, retraining.
- **Asynchronous Inference endpoints**: for workloads where latency doesn't matter — backed by your
  own SQS/SNS queue.

## Optimizing FM deployments

- Single/multi-model endpoints, and more generally **multi-container** endpoints. Each endpoint
  supports deployment guardrails, VPC, network isolation.
- You can train/tune a model in SageMaker AI and deploy it **through Bedrock** via **Bedrock Custom
  Model Import** — your inference then becomes serverless.
- **SageMaker AI Inference Components**: each model gets its own independent scaling policy within a
  shared endpoint.
- Cross-region inference profiles apply to Bedrock endpoints; EC2 Auto Scaling Groups can load-balance
  in front of SageMaker AI endpoints.
- Model servers: **TorchServe**, **DJL Serving** (Deep Java Library — built by Amazon, so more likely
  to appear on the exam), Deep Learning Containers, Triton Inference Server.
- Use **asynchronous inference** when latency isn't critical (own queue via SNS/SQS).
- **Model compression**: quantization (of weights), pruning, **knowledge distillation** (train a
  smaller model from a larger one). Always measure performance/cost/utilization first — "avoid
  premature optimization, don't solve problems that don't exist."

## SageMaker Ground Truth

Manages humans who label training data. More than just task routing: Ground Truth **trains its own
model as labeling progresses**, and only sends ambiguous examples (ones the model isn't confident
about) to human labelers — this can reduce labeling cost by **up to 70%**.

Human labelers can be: Amazon Mechanical Turk, your own internal team, or professional labeling
companies.

**Ground Truth Plus**: a fully turnkey service — AWS experts manage the labeling workflow and team;
you submit an intake form, they handle pricing/execution, you track progress via the Ground Truth
Plus Project Portal, and pull labeled data from S3 when done.

Other ways to generate labels: **Rekognition** (auto image classification), **Comprehend** (auto text
classification by topic/sentiment), or any suitable pre-trained/unsupervised technique.

## SageMaker Model Monitor

Alerts (via CloudWatch) on quality deviations in deployed models — e.g., a loan model starts giving
more credit due to input-feature drift.

- **Monitoring types**: data-quality drift (vs. a baseline), model-quality drift (accuracy, etc. —
  can integrate Ground Truth labels), bias drift, feature-attribution drift (compares training vs.
  live feature importance ranking using **NDCG** — Normalized Discounted Cumulative Gain — score).
- Data stored/secured in S3; monitoring jobs run on a **Monitoring Schedule**; metrics emitted to
  CloudWatch, which can trigger alarms for corrective action (retrain, audit data). Integrates with
  TensorBoard, QuickSight, Tableau, or view directly in Studio.
- **+ SageMaker Clarify**: detects potential bias (e.g., imbalances across age/income/demographic
  groups) and explains model behavior (which features contribute most to predictions).
  - **Pre-training bias metrics**: Class Imbalance (CI), Difference in Proportions of Labels (DPL),
    Kullback-Leibler / Jensen-Shannon Divergence, Lp-norm, Total Variation Distance, Kolmogorov-
    Smirnov, Conditional Demographic Disparity (CDD).

## SageMaker Model Registry

Catalogs models and manages versions: associate metadata, manage approval status, deploy to
production, automate deployment via CI/CD, share models. Workflow: create a Model Group → create a
SageMaker Pipeline → register model versions from each run into the group → add the group to a Model
Registry Collection.

## SageMaker ML Lineage Tracking

Keeps a running MLOps history for auditing/compliance. Entities:
- **Trial Component** (processing/training/transform jobs)
- **Trial** (a model made of trial components)
- **Experiment** (a group of trials for a use case)
- **Context** (logical grouping)
- **Action** (workflow step / model deployment)
- **Artifact** (object/data — an S3 bucket, an ECR image)
- **Association** (connects entities; optional types: `ContributedTo`, `AssociatedWith`,
  `DerivedFrom`, `Produced`, `SameAs`)

Query with the `LineageQuery` API (part of the SageMaker Python SDK) to find, e.g., all
models/endpoints using a given artifact; visualize with an external Visualizer helper. **Cross-account
lineage** uses the `AddAssociation` API plus the right IAM roles/permissions and integrates with AWS
Resource Access Manager.

## SageMaker Neo (edge deployment)

"Train once, run anywhere": compiles models for ARM/Intel/Nvidia edge targets; supports TensorFlow,
MXNet, PyTorch, ONNX, XGBoost, DarkNet, Keras. Consists of a compiler + a runtime.

- Neo-compiled models deploy to an HTTPS endpoint (hosted on C5/M5/M4/P3/P2 — **must match the
  instance type used for compilation**), or to **AWS IoT Greengrass** for true on-device edge
  inference using Lambda inference applications.

## SageMaker Unified Studio

Single interface spanning data/analytics/AI/ML — includes Bedrock, Amazon Q, and QuickSight alongside
traditional SageMaker Studio notebooks. Built for teams: a **domain** connects assets, users, and
projects, with admin-managed access; connectable from VS Code.

## SageMaker Pipelines

A **Directed Acyclic Graph (DAG)** for ML workflows, definable visually (Pipeline Designer) or via
JSON; integrates with both SageMaker Unified Studio and SageMaker AI generally.
