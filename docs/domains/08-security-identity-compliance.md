# Domain 8 — Security, Identity, and Compliance

## Principle of least privilege
Grant only the permissions required for a task. Common pattern: start broad during development, lock
down once the exact services/operations a workload needs are clear. **IAM Access Analyzer** can
generate least-privilege policies from observed access activity.

## Data masking and anonymization
- **Masking** obfuscates data in place (e.g., show only the last 4 digits of a card/SSN; mask
  passwords). Supported in **Glue DataBrew** and **Redshift** (`CREATE MASKING POLICY ...`).
- **Anonymization** techniques: replace with random values, shuffle, encrypt (deterministic or
  probabilistic), hash, or simply don't import the field at all.
- **Key salting**: append/prepend a random "salt" to data (typically a password) before hashing.
  Defeats precomputed rainbow-table attacks and ensures identical inputs don't produce identical
  hashes across users. Best practice: cryptographically secure random salts, unique per user, rotated
  periodically, applied before storing.

## IAM fundamentals
- IAM is a **global** service. Root account exists by default and should not be used/shared day to
  day. Users can be grouped; groups contain only users (not other groups); a user can belong to
  multiple groups or none.
- **Policies** are JSON documents attached to users/groups/roles: `Version` (always `"2012-10-17"`),
  optional `Id`, required `Statement` array. Each statement: optional `Sid`, `Effect`
  (Allow/Deny), `Principal`, `Action`, `Resource`, optional `Condition`.
- **Password policy**: minimum length, required character classes, self-service password change,
  expiration, re-use prevention.
- **MFA**: password + a device you own. Options: virtual MFA apps (Google Authenticator, Authy —
  phone-only), U2F security keys (YubiKey — supports multiple tokens/single device and multiple
  users/single key), hardware key fobs (Gemalto; SurePassID for GovCloud).
- **IAM Roles for services**: assign permissions to AWS services acting on your behalf (EC2 instance
  roles, Lambda function roles, CloudFormation roles).

## AWS IAM Identity Center (successor to AWS SSO)
Single sign-on across AWS accounts in an Organization **and** business cloud apps (Salesforce, Box,
Microsoft 365) **and** SAML 2.0-enabled apps **and** Windows EC2 instances. Identity sources: built-in
identity store, or 3rd-party (Active Directory, OneLogin, Okta).

- **Permission Sets**: bundles of IAM policies assigned to users/groups to define multi-account
  access.
- **Application Assignments**: SSO access to SAML 2.0 business apps via URLs/certificates/metadata.
- **Attribute-Based Access Control (ABAC)**: fine-grained permissions driven by user attributes
  (cost center, title, locale) stored in the Identity Store — define permissions once, then change
  access simply by changing attributes.

## AWS Control Tower
Sets up and governs a secure, compliant multi-account environment on top of AWS Organizations.
Benefits: automated environment setup, ongoing policy management via **Guardrails**, detects and
remediates policy violations, dashboard-based compliance monitoring.

- **Preventive Guardrails**: enforced via SCPs (e.g., restrict regions across all accounts).
- **Detective Guardrails**: enforced via AWS Config (e.g., detect untagged resources, trigger Lambda
  remediation).

## Encryption
- **In-flight (TLS/SSL)**: encrypted before sending, decrypted after receiving; prevents
  man-in-the-middle attacks.
- **Server-side at rest**: data encrypted after the server receives it, decrypted before sending —
  requires key management the server can access.
- **Client-side**: encrypted by the client, never decrypted server-side; decrypted only by a
  receiving client. Can use **envelope encryption**.

### AWS KMS
Whenever an AWS service mentions "encryption," it's most likely backed by KMS. Fully IAM-integrated;
auditable via CloudTrail; seamlessly integrated into most AWS services (EBS, S3, RDS, SSM, ...).
**Never store secrets in plaintext**, especially in code.

- **Symmetric keys** (AES-256): single key for encrypt+decrypt; you never get the key material
  unencrypted — must call the KMS API to use it. Most AWS-integrated services use symmetric CMKs.
- **Asymmetric keys** (RSA/ECC): public key (encrypt/verify, downloadable) + private key
  (decrypt/sign, never exposed unencrypted) — used for encryption/signing outside AWS by users who
  can't call the KMS API.
- **Key types and cost**: AWS-owned (free — SSE-S3/SSE-SQS/SSE-DDB defaults), AWS-managed (free,
  auto-rotates yearly), customer-managed created ($1/month + $0.03 per 10,000 API calls, rotatable
  automatically or on-demand), customer-managed imported ($1/month, manual rotation only via alias).

### Amazon Macie
Fully managed data-security/privacy service: ML + pattern matching to discover and alert on sensitive
data (PII) in S3, with EventBridge integration for automated response.

### AWS Secrets Manager
Purpose-built secret storage: forced rotation on a schedule (via Lambda, can auto-generate new
secrets), tight RDS integration (MySQL/PostgreSQL/Aurora), encrypted with KMS. **Multi-Region
Secrets**: read replicas kept in sync with the primary, promotable to standalone — useful for
multi-region apps and DR.

### Amazon Cognito
Gives end users an identity for your web/mobile apps.
- **User Pools (CUP)**: sign-in functionality — username/email+password, password reset, email/phone
  verification, MFA, federated identities (Facebook/Google/SAML). Integrates with API Gateway and
  Application Load Balancer for request-level auth.
- **Identity Pools (Federated Identities)**: issue temporary **AWS credentials** to users so they can
  access AWS resources directly (or via API Gateway); identity source can be a User Pool or a 3rd
  party login; IAM policies on the issued credentials can be customized per `user_id` — this is how
  you implement, e.g., DynamoDB row-level security tied to the calling user.
- **Cognito vs. IAM** rule of thumb: Cognito for "hundreds/thousands of external users," "mobile
  users," "authenticate with SAML"; IAM for your own internal AWS principals.

### AWS WAF (Web Application Firewall)
Layer-7 (HTTP) protection, deployable on ALB, API Gateway, CloudFront, AppSync GraphQL API, Cognito
User Pools. **Web ACL** rules: IP sets (up to 10,000 IPs per rule — use multiple rules for more),
header/body/URI pattern matching (SQL injection, XSS), size constraints, geo-match (block countries),
rate-based rules (DDoS mitigation). Web ACLs are regional, except for CloudFront (global). Rule
groups are reusable sets of rules.

## VPC — the "need to know" level for this exam
The course treats VPC depth as Solutions-Architect/SysOps territory and expects only "~1–2 questions"
worth of basics here: VPC + subnets + Internet/NAT Gateways, Security Groups, Network ACLs, VPC Flow
Logs, VPC Peering, VPC Endpoints, Site-to-Site VPN, Direct Connect.

**Where VPC actually matters for GenAI scenarios** (these are the parts worth knowing cold):
- **PrivateLink**: used explicitly for sensitive fine-tuning training data, and for Comprehend
  Medical's secure integration — i.e., any time a scenario says "sensitive data must never traverse
  the public internet," PrivateLink (or a VPC endpoint) is the likely correct answer component.
- Public vs. private subnets + route tables determine internet reachability; NAT Gateways (AWS-
  managed) or NAT Instances (self-managed) let private-subnet resources reach the internet outbound
  while staying unreachable inbound.
- Cross-account access patterns (Bedrock ↔ OpenSearch in different accounts, cross-account Lake
  Formation, cross-account ML lineage) all ultimately rely on IAM roles layered on top of whatever
  VPC/network path is in place — the network layer alone never grants access.
