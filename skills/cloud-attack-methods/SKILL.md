---
name: cloud-attack-methods
description: Invoke this skill when the target uses cloud services/containers/K8s, when cloud credentials (AK/SK/Token) have been obtained, or when SSRF and metadata services are discovered — cloud metadata abuse, STS/IAM privilege escalation, object storage, K8s escape, CI/CD credential chains.
tags:
  cwe: [CWE-918, CWE-522, CWE-269, CWE-284]
  attack: [T1552.005, T1078.004, T1611, T1195]
  class: [cloud, kubernetes, container, cicd, metadata]
---

# Cloud and container attack methods

## Cloud metadata (the first stop after SSRF/command execution)

- AWS: `http://169.254.169.254/latest/meta-data/iam/security-credentials/` (IMDSv1);
  IMDSv2 needs a PUT to get a token: `TOKEN=$(curl -X PUT -H 'X-aws-ec2-metadata-token-ttl-seconds:21600' http://169.254.169.254/latest/api/token)`;
- Alibaba Cloud: `http://100.100.100.200/latest/meta-data/` (contains ram/security-credentials);
- Tencent Cloud: `http://metadata.tencentyun.com/latest/meta-data/`;
- GCP: `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token` (requires `Metadata-Flavor: Google`);
- Azure: `http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https://management.azure.com/` (requires Metadata: true);
- Once temporary credentials are obtained, immediately check the permissions (`aws sts get-caller-identity`), **read-only verification**, no writes and no deletes.

## Cloud credential abuse (within the authorized scope)

- AWS: after `aws configure`, `aws sts get-caller-identity` → `aws iam list-users/list-attached-user-policies`;
  S3: `aws s3 ls`, `aws s3 cp s3://bucket/file -` (read-only sample);
- Alibaba Cloud: `aliyun sts GetCallerIdentity`, `aliyun oss ls` (use ossutil);
- Direct object storage access: bucket domain + directory listing fingerprint (`?prefix=&max-keys=10`); unauthorized listing/download is L3;
- AK/SK leaked from metadata must be **written into the fact in full** (including the owning account/service), and the source file/interface must be noted.

## Common IAM / STS privilege escalation paths

- `iam:PassRole` + `ec2:RunInstances` (be careful, it may incur cost);
- `iam:CreatePolicyVersion` / `AttachUserPolicy` for self privilege escalation;
- Overly permissive role trust policy (`Principal: *`);
- Misconfigured OIDC federated trust (GitHub Actions → AWS, watch the subject condition).
> Write operations in the cloud are forbidden without exception; at most use `simulate-principal-policy` to verify the permission surface.

## Kubernetes / containers

- Look inside the Pod first: `/var/run/secrets/kubernetes.io/serviceaccount/token`, `env | grep -i kube`;
- Probe the permissions with the token: `kubectl --token=<t> --server=https://kubernetes.default.svc auth can-i --list`;
- Escape surfaces: privileged containers, `hostPath` mounts, `hostPID/hostNetwork`, docker.sock mounts
  (`/var/run/docker.sock` can list the host containers);
- Common credentials inside containers: environment variables, ConfigMap mounts, image layer history (`docker history`);
- Conclusions must carry evidence: screenshots of being able to read host files / the host process list / resources in other namespaces.

## CI/CD and supply chain

- Jenkins: unauthorized `/script`, `/computer/(master)/script`, credential binding (the credentials page);
- GitLab: CI variable leak, unauthorized `/api/v4/projects`, runner token;
- GitHub Actions: `pull_request_target` injection, secrets references inside workflows;
- Dependency poisoning: internal npm/pypi sources, the internal sources pointed to by `.npmrc`/`pip.conf`.

## Boundaries

- No write operation whatsoever on the cloud control plane (do not create resources, change policies or delete data);
- For object storage, take only the smallest sample that proves readability;
- Escape verification on a production cluster stops at "able to read a host file", do not pivot laterally to other tenants.
