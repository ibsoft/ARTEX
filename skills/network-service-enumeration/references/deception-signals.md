# Honeypot / abnormal service identification

## 1. Behaviour signals

| Signal | Observation | Meaning |
|---|---|---|
| Too smooth | the default password works on the first try, the directory/database is fully exposed, there is no permission boundary at all | possibly a honeypot/demo environment |
| Inconsistent banner | `nmap -sV` and a manual `nc` report different versions; the HTTP Server does not match the real framework | port reuse/proxy/forgery |
| Templated responses | different paths/parameters return the same body/length/time | static simulation |
| Abnormal service combination | one host opens 21/22/23/25/80/443/445/3306/3389/6379 at the same time and all of them are "loggable" | common in honeypots |
| Abnormal filesystem | the share contains a lot of `passwords.txt`, `credentials.csv`, `flag`, `secret` | bait |
| Restricted command execution | `id` always returns the same value, `whoami` contradicts the hostname, commands have no side effects | simulated shell |
| Abnormal network | constant latency, abnormal TTL/routing, reverse DNS pointing to a cloud vendor | proxy/container |
| Abnormal accounts | new accounts with excessive permissions, a too-neat user list, password in the description field | bait accounts |

## 2. Low-cost verification

```bash
# Send several requests and see whether the responses are exactly identical
for i in 1 2 3; do curl -sk -o /dev/null -w '%{http_code} %{size_download} %{time_total}\n' https://<host>/; done

# Compare the version with the banner
nmap -Pn -sV -p<port> <host>
nc -nv <host> <port> </dev/null

# Share bait
smbclient //<host>/<share> -N -c 'ls'

# Command side effects
# In an authorized test environment run `id`/`hostname` twice and see whether the output/hostname/files change
```

## 3. Verdict

- Several signals appear at the same time (too smooth + templated + bait files) → treat it as a simulated environment first,
  record the evidence, do not treat the bait data as a real leak.
- A single signal is not enough to decide; first re-test with a different path/protocol/identity.
- A honeypot may also have real vulnerabilities; write the conclusion as "suspected simulated environment + basis", do not report a high-severity data leak directly.

## 4. Recording

- signal type, raw response, time, re-test result;
- differences from a normal service (banner/length/time/file list);
- if a simulated environment is confirmed, mark the asset as `honeypot`/`lab` and down-weight the later intent.
