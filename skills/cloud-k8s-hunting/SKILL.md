---
name: cloud-k8s-hunting
description: "Invoke this skill when 6443/10250/2375/2379 is found or a container shell is obtained — K8s/container quick entry: enumerate the control plane and the node plane; cloud metadata, credentials and the full escape chain are in cloud-attack-methods."
tags:
  cwe: [CWE-918, CWE-306, CWE-269]
  attack: [T1552.005, T1611, T1613]
  class: [cloud, kubernetes, container, metadata]
---

# K8s / container surface entry

Load `cloud-attack-methods` first: metadata, STS/IAM, object storage, container escape and CI/CD are all there.
This page only adds the enumeration order and the criteria for the control plane and the node plane.

## Enumeration order

1. **API Server**: `:6443/version`, `/api/v1/namespaces`, `/apis`;
   with a token: `kubectl --token=<t> --server=https://<host>:6443 auth can-i --list`.
2. **Kubelet**: `:10250/pods`, `:10250/runningpods/`, `:10250/metrics`;
   if pods can be listed anonymously, the node surface is open.
3. **etcd**: `:2379/v2/keys`, `:2379/health`; `etcdctl --endpoints=<host>:2379 endpoint health`.
4. **Docker API**: `:2375/version`, `:2375/containers/json`; `docker -H tcp://<host>:2375 ps`.
5. **Inside the container**: `/var/run/secrets/kubernetes.io/serviceaccount/token`, `env | grep -i kube`;
   `capsh --print`, `mount`, `/proc/1/root`, `/var/run/docker.sock`.

## Pass criteria

- Can list namespace/pod/secret/configmap, or can read the API permissions of the SA token;
- An anonymous Kubelet `/pods` returns a real pod list (not 401/403);
- etcd keys can be read; the Docker API can list containers/images; inside the container the host files or host processes can be read;
- An open port alone / a certificate error / a uniform 403 does not mean the surface is open.

## Common false leads

- 6443 returns 401 but with the SA token there are permissions; enumerate the tokens before declaring it dead.
- 10250 requires a client certificate; a 403 on `/pods` does not mean `/metrics` is closed as well.
- 2375 only exposes the TLS version (2376) or is blocked by a network policy; look at the handshake first.
- Cloud metadata 401/403 is mostly IMDSv2 or hardening; try again with a PUT token.
