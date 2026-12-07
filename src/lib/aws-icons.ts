// Official AWS Architecture "Resource" icons (colored square + white glyph),
// sourced from https://github.com/awslabs/aws-icons-for-plantuml (itself
// generated from AWS's own published icon set: https://aws.amazon.com/architecture/icons/),
// licensed CC BY-ND - used here unmodified, for their intended purpose of
// depicting AWS services in architecture diagrams.
const FILE = (name: string) => `/aws-icons/${name}`;

export const AWS_ICON_FOR_SLUG: Record<string, string> = {
  "bedrock-knowledge-bases": FILE("Bedrock.png"),
  "bedrock-guardrails": FILE("Bedrock.png"),
  "bedrock-agentcore": FILE("BedrockAgentCore.png"),
  "strands-agents": FILE("ArtificialIntelligence.png"),
  "agent-squad": FILE("ArtificialIntelligence.png"),
  "opensearch-serverless": FILE("OpenSearchService.png"),
  "opensearch-managed": FILE("OpenSearchService.png"),
  "s3-vectors": FILE("SimpleStorageServiceS3Vectors.png"),
  "aurora-pgvector": FILE("Aurora.png"),
  "dynamodb-vector-indexes": FILE("DynamoDB.png"),
  dynamodb: FILE("DynamoDB.png"),
  "bedrock-batch-inference": FILE("Bedrock.png"),
  "bedrock-provisioned-throughput": FILE("Bedrock.png"),
  "bedrock-cross-region-inference": FILE("Bedrock.png"),
  "sagemaker-model-monitor": FILE("SageMakerAI.png"),
  "sagemaker-clarify": FILE("SageMakerAI.png"),
  "sagemaker-neo": FILE("SageMakerAI.png"),
  "sagemaker-ground-truth": FILE("SageMakerGroundTruth.png"),
  "amazon-q-business": FILE("Q.png"),
  "amazon-quick": FILE("Q.png"),
  "aws-glue": FILE("Glue.png"),
  "amazon-comprehend": FILE("Comprehend.png"),
  "aws-lake-formation": FILE("LakeFormation.png"),
  "aws-kms": FILE("KeyManagementService.png"),
  "aws-waf": FILE("WAF.png"),
  "amazon-cognito": FILE("Cognito.png"),
  "aws-lambda": FILE("Lambda.png"),
  "api-gateway": FILE("APIGateway.png"),
  "step-functions": FILE("StepFunctions.png"),
  eventbridge: FILE("EventBridge.png"),
  sqs: FILE("SimpleQueueService.png"),
  "aws-appsync": FILE("AppSync.png"),
  // Not in the Service catalog as standalone rows, but referenced as generic
  // flow steps in pattern visualizations.
  "amazon-s3": FILE("SimpleStorageService.png"),
  "iam-identity-center": FILE("IAMIdentityCenter.png"),
  "iot-greengrass": FILE("IoTGreengrass.png"),
  "amazon-cloudfront": FILE("CloudFront.png"),
  sagemaker: FILE("SageMakerAI.png"),
};

export const AWS_ICON_FALLBACK = FILE("ArtificialIntelligence.png");

export function awsIconFor(slug: string): string {
  return AWS_ICON_FOR_SLUG[slug] ?? AWS_ICON_FALLBACK;
}
