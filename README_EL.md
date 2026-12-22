# ARTEX-InsBhrs

Το ARTEX-InsBhrs είναι μια κονσόλα αυτόνομου penetration testing που καθοδηγείται από το δικό σας LLM. Του δίνετε στόχο και σαφή όρια, και αναλαμβάνει τη δύσκολη ενδιάμεση δουλειά: σχεδιασμό, εκτέλεση πραγματικών εργαλείων, συλλογή αποδεικτικών στοιχείων και σύνταξη αναφοράς με βάση όσα πράγματι επιβεβαιώθηκαν.

Το κρίσιμο σημείο είναι ότι δεν δουλεύει «στα τυφλά». Βλέπετε ζωντανά τι συμβαίνει από το web console, η κίνηση καταγράφεται και τα ευρήματα συνδέονται με αποδείξεις, όχι με αόριστους ισχυρισμούς.

- **Κονσόλα (UI + REST API + live events):** `http://localhost:8787`
- **Γλώσσες διεπαφής:** Αγγλικά (προεπιλογή) και Ελληνικά από τον επιλογέα γλώσσας (πάνω μπάρα, οθόνη σύνδεσης ή *System → Settings → Search & interface*)
- **Proxy καταγραφής κίνησης:** `127.0.0.1:8788`
- **Αποθήκευση:** PostgreSQL για το control plane, SQLite + blob tree για την καταγεγραμμένη κίνηση
- **Απαιτείται LLM:** `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY` ή οποιοδήποτε OpenAI-compatible endpoint από το UI

> Αυτό το αποθετήριο είναι fork του [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX) και διατηρεί το αρχικό ιστορικό commits και την αναφορά στο upstream project. Δείτε [Άδεια & Αποποίηση ευθύνης](#15-άδεια--αποποίηση-ευθύνης).
>
> **English version:** [README.md](README.md)
>
> **Αναλυτικό εγχειρίδιο PDF:** [ARTEX_Instructions.pdf](ARTEX_Instructions.pdf)

# ARTEX-InsBhrs — Τι κάνει

> Αυτή η ενότητα εξηγεί πώς συμπεριφέρεται η πλατφόρμα στην πράξη. Το υπόλοιπο έγγραφο είναι οδηγός εγκατάστασης, ρύθμισης και λειτουργίας.

**Με απλά λόγια:** το ARTEX-InsBhrs είναι μια πλατφόρμα penetration testing με LLM. Περιγράφετε τον στόχο και τα όρια εξουσιοδότησης. Το ARTEX σπάει τη δουλειά σε βήματα, τρέχει πραγματικά εργαλεία πάνω στον στόχο, επιβεβαιώνει όσα βρίσκει και σας δίνει αναφορά που μπορείτε να ελέγξετε.

Ο πυρήνας του είναι ένας κλειστός βρόχος ανάμεσα σε planner και workers, με βάση δύο γράφους: έναν για την ίδια την εξερεύνηση και έναν για τα assets που ελέγχονται.

### 1. Μετατρέπει τον στόχο σε υποστόχους και πεδίο ελέγχου

Ο ρόλος `goals` διαβάζει την περιγραφή της αποστολής και τη σπάει σε **ανεξάρτητους, επαληθεύσιμους υποστόχους** — όχι απλώς σε βήματα επίθεσης. Παράλληλα εξάγει περιορισμούς λειτουργίας (`set_constraints`: τι επιτρέπεται και τι απαγορεύεται) και το αρχικό **test scope**, ώστε η εξερεύνηση να μη βγει εκτός ορίων.

### 2. Σχεδιάζει και εξερευνά σε κλειστό βρόχο

Το σύστημα είναι **event-driven**. Όταν αλλάζει ο γράφος, ο planner ξυπνά, διαβάζει την τρέχουσα κατάσταση και στέλνει **0..N intents** στο frontier. Ένας worker παίρνει **ακριβώς ένα** intent, εκτελεί πραγματικά εργαλεία, γράφει πίσω όσα έμαθε και σταματά. Αυτό το write-back ξυπνά ξανά τον planner.

Ο βρόχος τελειώνει όταν ο στόχος *αποδειχθεί*, όχι όταν απλώς τελειώσει ο χρόνος.

```mermaid
sequenceDiagram
  autonumber
  participant EV as Graph change (debounced)
  participant P as Planner
  participant FR as Frontier (intent queue)
  participant W as Worker
  participant PX as Recording proxy
  participant DB as Both graphs + activity log

  EV-->>P: Wake up
  P->>DB: Read the state (overview, coverage, scope)
  P->>FR: Dispatch 0..N intents
  Note over P,FR: Most wake-ups dispatch 0 — no new direction means the end
  W->>FR: Claim one intent
  W->>DB: Load the raw assets of the intent as its starting point
  W->>PX: Run real tools (Bash / HTTP / Kali)
  PX-->>W: Responses, fully captured and CA-verified
  W->>DB: Write back fact / asset / finding + one activity per step
  DB-->>EV: The graph changed
  EV-->>P: Wake up again (closed loop)
```

Κάθε ξύπνημα του planner είναι νέο session. Για αυτό κρατά **planning todolist ανά task** που επιβιώνει ανάμεσα στα wake-ups. Έτσι μπορεί να ακολουθήσει αλυσίδα πολλών βημάτων με σωστή σειρά (εύρεση injection point, απόκτηση credentials, lateral movement, privilege escalation), αντί να ανοίγει τα πάντα παράλληλα και να χάνει το νόημα.

### 3. Σκέφτεται πάνω σε δύο γράφους

| Γράφος | Εύρος | Κόμβοι | Τι σας δείχνει |
| --- | --- | --- | --- |
| **Exploration graph** | Ανά task | `goal`, `intent`, `fact`, `finding`, `hint` | *Ποια κατεύθυνση προήλθε από ποια στοιχεία και τι παρήγαγε;* |
| **Asset graph** | Global, κοινόχρηστο | `root_domain`, `subdomain`, `ip`, `service`, `app`, `endpoint` | *Ποιοι είναι οι στόχοι και πώς σχετίζονται;* |

Οι δύο γράφοι συνδέονται με **anchors** (`exploration_anchors`). Κάθε intent, fact και finding συνδέεται με τα συγκεκριμένα assets που αφορά. Έτσι φαίνεται η κάλυψη: τι έχει ελεγχθεί σε κάθε asset και από ποιο μονοπάτι εξερεύνησης προέκυψε ένα εύρημα.

Η ιεραρχία assets και τα deduplication keys υπολογίζονται από το πρόγραμμα· οι agents δίνουν raw πληροφορία.

### 4. Τρέχει πραγματικά εργαλεία, με πραγματικό όριο απομόνωσης

Οι workers δεν προσομοιώνουν ενέργειες. Τρέχουν **Bash**, **HTTP tools** και το **Kali toolchain** πάνω στον στόχο. Σε Docker mode αυτό γίνεται μέσα σε **non-root sandbox container** (προαιρετικά με gVisor), με cgroup memory/process caps και `no-new-privileges`.

Το recording proxy κάνει **MITM της κίνησης με CA**, ώστε requests και responses να καταγράφονται και να αποδίδονται σωστά. Το transparent gateway διοχετεύει το raw TCP/UDP/DNS traffic του sandbox.

### 5. Αποδεικνύει όσα βρήκε

Ένα finding δεν είναι απλός ισχυρισμός. Είναι **εγγραφή με αποδείξεις**: output εντολών και η ακριβής κίνηση που το υποστηρίζει, δεμένα στο finding με `bind_finding_traffic`. Τα evidence έχουν **version**, ώστε μια αναφορά να μην μπορεί να «ζήσει» σιωπηλά πέρα από την κίνηση που τη στηρίζει.

Ο ρόλος **retest** μπορεί να ξανατρέξει την επαλήθευση από τη σελίδα του finding και να αποθηκεύσει ανεξάρτητο συμπέρασμα. Έτσι το «διορθώθηκε;» απαντιέται με νέο έλεγχο.

### 6. Συγχωνεύει τον θόρυβο σε μία καθαρή αναφορά

Πριν γραφτεί η αναφορά, ο ρόλος `report` συγχωνεύει findings που μοιράζονται το **ίδιο asset και την ίδια κλάση ευπάθειας**. Κρατά τα ισχυρότερα αποδεικτικά στοιχεία και πετά τα αδύναμα διπλότυπα.

### 7. Σας κρατά μέσα στο loop — και συνεχίζει όταν λείπετε

Το web console δείχνει όλη την εικόνα: exploration graph, asset graph, coverage graph, καταγεγραμμένη κίνηση, logs και live κατάσταση κάθε task/worker. Μπορείτε να δημιουργείτε tasks, να τα κάνετε pause/resume, να δίνετε hints και να παρακολουθείτε την πρόοδο.

Το chat mode (`/chat`) είναι για άμεση αλληλεπίδραση. Το task mode είναι αυτόνομο: συνεχίζει αφού φύγετε και ζητά input μόνο όταν πραγματικά το χρειάζεται.

### Οι ρόλοι

Κάθε ρόλος είναι **ρυθμιζόμενος**: όνομα, prompt, MCP servers, skills και LLM profile. Οι ενσωματωμένοι ρόλοι:

| Ρόλος | Τύπος | Τι κάνει |
| --- | --- | --- |
| `goals` | stage | Σπάει τον στόχο σε υποστόχους και αρχικό test scope |
| `planner` | stage | Διαβάζει την κατάσταση και στέλνει 0..N intents |
| `worker` | stage | Παίρνει ένα intent και το εκτελεί με πραγματικά εργαλεία |
| `verifier` | stage | Επιβεβαιώνει ανεξάρτητα ένα υποψήφιο finding |
| `report` | stage | Συγχωνεύει διπλότυπα και γράφει την αναφορά |
| `scoper` | stage | Φιλτράρει και ιεραρχεί τα in-scope assets |
| `chat` | chat | Συνομιλιακή λειτουργία (`/chat`) |
| `assistant` | service | Read-only Q&A πάνω στο task ή την κίνηση |
| `retest` | service | Επαναέλεγχος ευρήματος κατ' απαίτηση |
| `title` | service | Ονοματοδοσία νέων συνομιλιών task |

## Περιεχόμενα

1. [Απαιτήσεις](#1-απαιτήσεις)
2. [Γρήγορη εκκίνηση](#2-γρήγορη-εκκίνηση)
3. [Εγκατάσταση](#3-εγκατάσταση)
4. [Build](#4-build)
5. [Ρύθμιση](#5-ρύθμιση)
6. [Αναβάθμιση](#6-αναβάθμιση)
7. [Backup & restore](#7-backup--restore)
8. [Εκτέλεση ως υπηρεσία](#8-εκτέλεση-ως-υπηρεσία)
9. [Reverse proxy (HTTPS)](#9-reverse-proxy-https)
10. [HTTP Basic Auth](#10-http-basic-auth)
11. [MCP server](#11-mcp-server)
12. [Development](#12-development)
13. [Αντιμετώπιση προβλημάτων](#13-αντιμετώπιση-προβλημάτων)
14. [Σημειώσεις ασφάλειας](#14-σημειώσεις-ασφάλειας)
15. [Άδεια & Αποποίηση ευθύνης](#15-άδεια--αποποίηση-ευθύνης)

---
## 1. Απαιτήσεις

### Docker deployment (προτείνεται)

| Απαίτηση | Έκδοση | Σημειώσεις |
| --- | --- | --- |
| Docker Engine | 24+ | Με Compose v2 plugin (`docker compose version`) |
| Docker Compose | v2 | Το `docker-compose.yml` χρησιμοποιεί schema v2 |
| Μνήμη host | 4 GiB+ | Το control plane μόνο του έχει προεπιλεγμένο cap 4 GiB |
| Θύρες host | `8787`, `8788` | UI/API και traffic recording proxy |
| PostgreSQL | 16 | Ξεκινά αυτόματα από το Compose |
| `x86_64` ή `arm64` | — | Linux, macOS (Docker Desktop) και Windows (WSL2) |

Όλα τα υπόλοιπα (sandbox image, gateway image, εργαλεία του toolchain) κατεβαίνουν αυτόματα.

### Τοπικό deployment (χωρίς Docker)

| Απαίτηση | Έκδοση | Σημειώσεις |
| --- | --- | --- |
| Go | 1.26.10+ | Η έκδοση ορίζεται στο `go.mod` |
| Node.js | 22+ | Μόνο για build του frontend· όχι απαραίτητο για release binary |
| PostgreSQL | 14+ | Το control plane απαιτεί PostgreSQL (το SQLite μόνο του δεν αρκεί) |
| `git`, `curl`, `unzip`/`tar` | — | Για τα scripts εγκατάστασης/αναβάθμισης |
| Toolchain στόχου | — | `nmap`, `curl`, `python3` κλπ. αν τρέχετε εργαλεία στον host |

---

## 2. Γρήγορη εκκίνηση

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
./install.sh --docker --yes
```

Ανοίξτε **http://localhost:8787**. Στην πρώτη επίσκεψη θα μεταφερθείτε στο `/setup` για να ορίσετε τον κωδικό διαχειριστή.

Το `install.sh` παράγει αυτόματα `POSTGRES_PASSWORD`, `ARTEX_INSBHRS_GATEWAY_TOKEN` και `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN`, και συμπληρώνει το `ARTEX_INSBHRS_HOST_DATA_DIR`.

---

## 3. Εγκατάσταση

Υπάρχουν πέντε τρόποι εγκατάστασης. Για τους περισσότερους χρήστες, η **Επιλογή 1** είναι η σωστή.

### 3.1 Επιλογή 1 — Script αυτόματης εγκατάστασης

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
./install.sh
```

Το script εντοπίζει το Docker (και σε Linux μπορεί να προτείνει εγκατάσταση) και ρωτά πώς θέλετε να γίνει το deploy:

- **① Docker deployment** (προτείνεται) — σηκώνει το `docker-compose.yml`: `postgres` + `docker-socket-proxy` + `postgres-roles` + `artex-insbhrs-perms` + `artex-insbhrs` + `artex-insbhrs-gateway`, μαζί με τα δίκτυα `artex-insbhrs-internal` και `artex-insbhrs-sandbox`.
- **② Local build** — επιλέγετε βάση (υπάρχουσα ή νέα μέσω Docker), δημιουργεί `config.json`, κάνει build το binary με ενσωματωμένο frontend και το εκκινεί.

#### Επιλογές script

| Επιλογή | Περιγραφή |
| --- | --- |
| `--docker` | Deploy με Docker Compose (χωρίς ερώτηση) |
| `--local` | Build και εκτέλεση τοπικά με Go |
| `--tag <TAG>` | Tag image, π.χ. `v0.3.34` ή `latest` |
| `--skip-pull` | Χωρίς pull images (χρήση τοπικών) |
| `-y`, `--yes` | Μη διαδραστική λειτουργία |
| `-h`, `--help` | Βοήθεια |

```bash
./install.sh --docker --yes
./install.sh --docker --tag v0.3.34 --yes
./install.sh --local
ARTEX_INSBHRS_SKIP_PULL=1 ./install.sh --docker --yes
```

### 3.2 Επιλογή 2 — Docker Compose (χειροκίνητα)

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
cp .env.example .env
$EDITOR .env          # ορίστε POSTGRES_PASSWORD, ARTEX_INSBHRS_HOST_DATA_DIR, ARTEX_INSBHRS_GATEWAY_TOKEN
docker compose up -d
docker compose logs -f artex-insbhrs
# → http://localhost:8787
```

#### Υπηρεσίες Compose

| Υπηρεσία | Image | Ρόλος |
| --- | --- | --- |
| `postgres` | `postgres:16-alpine` | Βάση control plane, δημοσιεύεται στο `5432` |
| `postgres-roles` | `postgres:16-alpine` | Δημιουργεί non-superuser app account και μεταφέρει ownership |
| `docker-socket-proxy` | `tecnativa/docker-socket-proxy` | Εκθέτει μόνο τα read-only Docker endpoints που χρειάζεται η πλατφόρμα |
| `artex-insbhrs-perms` | control-plane image | One-shot ρύθμιση δικαιωμάτων στο data directory |
| `artex-insbhrs` | `ibsoft/artex-insbhrs:<tag>` | Κονσόλα, API και recording proxy |
| `artex-insbhrs-gateway` | `ibsoft/artex-insbhrs-gateway:<tag>` | TUN/netstack transparent gateway για raw sandbox traffic |

Δίκτυα: `artex-insbhrs-internal` και `artex-insbhrs-sandbox`. Volume: `pgdata`.
Θύρες: `8787:8787` (console + API) και `8788:8788` (recording proxy).

> **Τα images πρέπει να υπάρχουν στο Docker Hub namespace που χρησιμοποιείτε.** Τα defaults δείχνουν στο `ibsoft/…`. Αν δεν είναι δημοσιευμένα εκεί, αλλάξτε τα `ARTEX_INSBHRS_IMAGE`, `ARTEX_INSBHRS_GATEWAY_IMAGE`, `ARTEX_INSBHRS_SANDBOX_IMAGE` στο `.env`.

#### Βασικές εντολές Compose

```bash
docker compose up -d
docker compose logs -f artex-insbhrs
docker compose restart artex-insbhrs
docker compose down
docker compose down -v
docker compose pull && docker compose up -d
```

#### Σημαντικές μεταβλητές `.env`

| Μεταβλητή | Default | Περιγραφή |
| --- | --- | --- |
| `ARTEX_INSBHRS_IMAGE` | `ibsoft/artex-insbhrs` | Control-plane image |
| `ARTEX_INSBHRS_TAG` | `latest` | Tag του control-plane image |
| `ARTEX_INSBHRS_GATEWAY_IMAGE` | `ibsoft/artex-insbhrs-gateway` | Gateway image |
| `ARTEX_INSBHRS_SANDBOX_IMAGE` | `ibsoft/artex-insbhrs-sandbox:latest` | Sandbox image |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `artex-insbhrs` / — / `artex-insbhrs` | Superuser PostgreSQL |
| `ARTEX_INSBHRS_PG_APP_USER` | `artex_insbhrs_app` | Non-superuser app account (**πρέπει να διαφέρει από `POSTGRES_USER`**) |
| `ARTEX_INSBHRS_HOST_DATA_DIR` | — | **Απαραίτητο**: absolute host path του `./data` |
| `ARTEX_INSBHRS_GATEWAY_TOKEN` | *(generated)* | Shared secret control plane/gateway |
| `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` | *(generated)* | Shared secret control plane/socket proxy |
| `ARTEX_INSBHRS_MEMORY_LIMIT` | `4g` | Memory limit control plane |
| `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` | `2048` | Memory cap ανά tool/command |
| `ARTEX_INSBHRS_TOOL_TIMEOUT_S` | `120` | Default timeout tool |
| `ARTEX_INSBHRS_SANDBOX_MODE` | `docker` | `docker` ή `local` |
| `ARTEX_INSBHRS_SANDBOX_RUNTIME` | *(empty)* | Κενό = `runc`, `runsc` για gVisor |
| `ARTEX_INSBHRS_SANDBOX_MEMORY_MB` / `_CPUS` / `_PIDS_LIMIT` / `_SHM_MB` | `2048` / `2` / `256` / `512` | Όρια ανά sandbox container |
| `ARTEX_INSBHRS_SANDBOX_AUTO_STOP` | `true` | Αυτόματο stop αδρανών sandbox |
| `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE` | `false` | Block private ranges στο recording proxy (κρατήστε `false` για internal testing) |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | *(empty)* | LLM credentials (μπορούν και από UI) |

### 3.3 Επιλογή 3 — Prebuilt binaries

Κατεβάστε το αρχείο για την πλατφόρμα σας από τα [Releases](https://github.com/ibsoft/ARTEX/releases), επαληθεύστε το με `SHA256SUMS` και αποσυμπιέστε το.

| Πλατφόρμα | Asset |
| --- | --- |
| Linux x86_64 | `linux-amd64` |
| Linux ARM64 | `linux-arm64` |
| macOS x86_64 | `darwin-amd64` |
| macOS Apple Silicon | `darwin-arm64` |
| Windows x86_64 | `windows-amd64` |

```bash
unzip artex-insbhrs-<version>-linux-amd64.zip
cd artex-insbhrs-<version>-linux-amd64
cp config.example.json config.json    # συμπληρώστε τη σύνδεση βάσης
./start.sh                            # → http://localhost:8787
```

> **Χρησιμοποιήστε `start.sh` / `start.bat`, όχι απευθείας το binary.** Ο supervisor κάνει restart όταν ζητηθεί update/rollback (exit 75) και εφαρμόζει backoff σε crash. Το one-click in-app update βασίζεται σε αυτόν.

### 3.4 Επιλογή 4 — Build από source

```bash
# 1) Export του static frontend
cd web && npm ci && npm run build:static && cd ..

# 2) Αντιγραφή assets για embed
mkdir -p server/webui/dist
cp -r web/out/. server/webui/dist

# 3) Build binary (μόνο με -tags embedui ενσωματώνεται το frontend)
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs

# 4) Εκκίνηση
./start.sh
```

Χωρίς embedded UI (π.χ. για frontend development):

```bash
CGO_ENABLED=0 go build -o artex-insbhrs ./cmd/artex-insbhrs
```

### 3.5 Επιλογή 5 — Τοπικό deployment χωρίς Docker

```bash
# 1) PostgreSQL
docker run -d --name artex-insbhrs-pg -p 5432:5432 \
  -e POSTGRES_USER=artex-insbhrs -e POSTGRES_PASSWORD=yourpass \
  -e POSTGRES_DB=artex-insbhrs postgres:16-alpine

# 2) Ρύθμιση
cp config.example.json config.json
$EDITOR config.json

# 3) Build και εκκίνηση
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs
./start.sh
```

Με `ARTEX_INSBHRS_SANDBOX_MODE=local` τα εργαλεία τρέχουν απευθείας στον host (χωρίς sandbox isolation). Χρησιμοποιήστε το μόνο σε disposable μηχάνημα. Αναλυτικός οδηγός εγκατάστασης χωρίς Docker σε Kali/Linux (PostgreSQL, Go, Node, εργαλεία host, έλεγχος, troubleshooting): [docs/LOCAL_INSTALL.md](docs/LOCAL_INSTALL.md).

### 3.6 Windows

```bat
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
start.bat
```

Το `start.bat` είναι ο αντίστοιχος supervisor. Σε Windows προτείνεται Docker deployment (WSL2).

### 3.7 Επαναφορά κωδικού διαχειριστή

Το όνομα χρήστη είναι πάντα `artex-insbhrs`. Ο κωδικός αποθηκεύεται ως bcrypt hash στο setting `auth.password_hash`.

```bash
./reset-password.sh
./reset-password.sh -p 'NewPass!'
./reset-password.sh --dsn postgres://u:p@h:5432/artex-insbhrs
./reset-password.sh -m docker -c pg-container --exec docker
```

---
## 4. Build

### 4.1 `build.sh` — release builder

```bash
./build.sh                          # build για το τρέχον OS/ARCH
./build.sh --target linux/amd64     # build για ένα target
./build.sh --release                # build/package για όλα τα υποστηριζόμενα targets
./build.sh --help
```

Παραδείγματα:

```bash
./build.sh --release
./build.sh --release --target linux/amd64,linux/arm64
./build.sh --target linux/amd64 --upx
```

### 4.2 Build frontend

```bash
cd web
npm ci
npm run build:static
```

Το `npm run dev` ξεκινά dev server στο `http://localhost:3000` και κάνει proxy το `/api` στο `http://localhost:8787` (ρυθμιζόμενο με `ARTEX_INSBHRS_API`).

### 4.3 Sandbox image

Το sandbox βασίζεται σε Debian Bookworm (non-root `sandbox` user, UID 1000), περιλαμβάνει τα εργαλεία που χρειάζονται τα bundled skills (μέσω `scripts/sandbox-toolchain.sh`) και έναν μόνιμο Chromium browser για το Playwright. Οι εκδόσεις των εργαλείων καταγράφονται στο `/opt/artex-tools/VERSIONS.txt` και οι εξαιρέσεις πλατφόρμας (Windows/macOS/εμπορικά εργαλεία) στο `/opt/artex-tools/UNAVAILABLE.txt`.

```bash
docker build -f Dockerfile.sandbox -t ibsoft/artex-insbhrs-sandbox:latest .

# Αυστηρή λειτουργία: αποτυχία build αν αποτύχει κάποια «καρφωμένη» λήψη
docker build -f Dockerfile.sandbox --build-arg SANDBOX_TOOLCHAIN_STRICT=1 \
  -t ibsoft/artex-insbhrs-sandbox:latest .

# Προαιρετικό μεγάλο εργαλείο (Ghidra ~400 MB)
docker build -f Dockerfile.sandbox --build-arg SANDBOX_TOOLCHAIN_GHIDRA=1 \
  -t ibsoft/artex-insbhrs-sandbox:latest .

# Κατάλογος εργαλείων και εξαιρέσεων μέσα στο image
docker run --rm --entrypoint cat ibsoft/artex-insbhrs-sandbox:latest \
  /opt/artex-tools/VERSIONS.txt /opt/artex-tools/UNAVAILABLE.txt
```

Για να προσθέσετε εργαλείο: προσθέστε ένα APT package στο `Dockerfile.sandbox` (με symlink στο `/usr/local/bin` αν βρίσκεται στο `/usr/sbin`), ή ένα pinned binary/script στο `scripts/sandbox-toolchain.sh`· για Python εργαλεία που συγκρούονται με τις «καρφωμένες» εκδόσεις `impacket`/`certipy-ad`, χρησιμοποιήστε ξεχωριστό venv. Στη συνέχεια κάντε rebuild/push και ανανεώστε το `ARTEX_INSBHRS_SANDBOX_IMAGE`.

---

## 5. Ρύθμιση

### 5.1 `config.json`

Το `config.json` κρατά μόνο σύνδεση βάσης και `skill_dir`. Τα υπόλοιπα ρυθμίζονται από env vars ή από το UI.

```json
{
  "database": {
    "host": "127.0.0.1",
    "port": 5432,
    "user": "artex-insbhrs",
    "password": "yourpass",
    "dbname": "artex-insbhrs",
    "sslmode": "disable"
  },
  "skill_dir": "/opt/artex-insbhrs/skills"
}
```

Εναλλακτικά με DSN:

```json
{
  "database": {
    "dsn": "postgres://user:pass@db.example.com:5432/artex-insbhrs?sslmode=require"
  }
}
```

Προτεραιότητα: `ARTEX_INSBHRS_PG_DSN` → `config.json`.

### 5.2 Βασικές μεταβλητές περιβάλλοντος

| Μεταβλητή | Περιγραφή |
| --- | --- |
| `ARTEX_INSBHRS_CONFIG` | Path του config (default `config.json`) |
| `ARTEX_INSBHRS_PG_DSN` | PostgreSQL DSN (override `config.json`) |
| `ARTEX_INSBHRS_SKILL_DIR` | Root των skills |
| `ARTEX_INSBHRS_HOST_DATA_DIR` | Absolute host path του data dir (Docker) |
| `ARTEX_INSBHRS_SANDBOX_MODE` | `docker` ή `local` |
| `ARTEX_INSBHRS_SANDBOX_IMAGE` / `_NETWORK` / `_RUNTIME` / `_DNS` | Ρυθμίσεις sandbox |
| `ARTEX_INSBHRS_SANDBOX_MEMORY_MB` / `_CPUS` / `_PIDS_LIMIT` / `_SHM_MB` | Όρια sandbox |
| `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` / `_TOOL_TIMEOUT_S` / `_TOOL_PIDS_LIMIT` | Όρια εργαλείων |
| `ARTEX_INSBHRS_GATEWAY_TOKEN` / `_DOCKER_PROXY_TOKEN` | Shared secrets |
| `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE` | Block private ranges στο recording proxy |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | LLM credentials |

### 5.3 Flags γραμμής εντολών

Το `start.sh` περνά τα ορίσματα στο binary.

| Flag | Default | Περιγραφή |
| --- | --- | --- |
| `-addr` | `:8787` | Διεύθυνση ακρόασης UI/API/SSE |
| `-data` | `data/` δίπλα στο executable | Data directory |
| `-proxy` | `127.0.0.1:8788` | Recording proxy (κενό = απενεργοποίηση) |

```bash
./start.sh -addr :9000 -proxy :9001
```

### 5.4 Ρυθμίσεις από το UI

| Σελίδα | Τι ρυθμίζει |
| --- | --- |
| **System & Account** | Λογαριασμός διαχειριστή, MCP server, HTTP Basic Auth |
| **LLM** | Providers, models, API keys, retry/backoff |
| **Agents** | Built-in/custom agents, prompts, tools, triggers |
| **Sandbox** | Isolation mode, image, runtime, όρια |
| **Proxy** | Egress proxy pool, rotation, health checks |
| **Network** | Recording proxy, SSRF protection, egress blacklist |
| **Version & Updates** | Update channel, one-click update, rollback snapshots |
| **Task Intelligence** | Συλλογή credentials/sensitive data για agents |

### 5.5 Γρήγορη ροή χρήσης (user manual)

1. **Σύνδεση** — ανοίξτε `http://localhost:8787`, ολοκληρώστε το `/setup` στην πρώτη εκτέλεση και συνδεθείτε ως `artex-insbhrs`.
2. **Ρύθμιση LLM** — *System → LLM*: ορίστε provider/model/API key (ή OpenAI-compatible endpoint).
3. **Έλεγχος sandbox/ορίων** — δείτε *System → Sandbox* και *System → Settings*.
4. **Δημιουργία task** — *Function → Tasks*: δώστε σαφή στόχο και ξεκάθαρα όρια (τι επιτρέπεται, τι απαγορεύεται, rate limits, χρονικό παράθυρο).
5. **Παρακολούθηση** — από το task detail βλέπετε live events, γράφο, findings και δραστηριότητα workers. Μπορείτε να κάνετε pause/resume ή να δώσετε hint.
6. **Έλεγχος αποδείξεων** — δείτε *Findings*, *Traffic*, *Assets*, *Workspace*. Κάντε retest για νέο ανεξάρτητο συμπέρασμα.
7. **Ασφάλεια πρόσβασης** — πριν εκθέσετε την κονσόλα εκτός localhost, βάλτε HTTPS και HTTP Basic Auth.

Παράδειγμα στόχου:

```text
Target: https://staging.example.com (staging only)
Goal: identify and verify exploitable web vulnerabilities (auth, IDOR, injection, SSRF).
Constraints: no DoS, no social engineering, do not touch production.example.com,
rate limit 2 req/s, test window 09:00-17:00 UTC.
```

---

## 6. Αναβάθμιση

### 6.1 One-click in-app update

Από τη σελίδα **Version & Updates**: έλεγχος release feed, λήψη πακέτου, επαλήθευση `SHA256SUMS`, smoke test (`-h`), stage του `artex-insbhrs.new` και restart μέσω supervisor.

- Ασφαλές σε αποτυχία: αν αποτύχει checksum/smoke test, μένει η τρέχουσα έκδοση.
- Αυτόματο rollback: αν το νέο binary crashάρει 3 φορές στην εκκίνηση, επαναφέρεται το `artex-insbhrs.old`.
- Το schema της βάσης **δεν** γυρίζει πίσω αυτόματα.
- Σε Docker, το in-app update αλλάζει μόνο το control-plane binary (όχι gateway/sandbox images). Για full-stack upgrade χρησιμοποιήστε `./update.sh`.

> Η πηγή update είναι hard-coded στο `ibsoft/ARTEX` για λόγους ασφάλειας. Το one-click update δουλεύει μόνο όταν το `ARTEX_INSBHRS_BUILD_VERSION` αντιστοιχεί σε δημοσιευμένο formal release με σωστά ονόματα assets.

### 6.2 `update.sh`

```bash
./update.sh
./update.sh --upgrade
./update.sh --rollback
./update.sh --rollback <SNAPSHOT_ID>
./update.sh --list-snapshots
./update.sh --local
```

Χρήσιμες επιλογές: `--tag`, `--restore-db`, `--no-db-backup`, `--skip-pull`, `--skip-git-pull`, `-y`.

### 6.3 Docker Compose (χειροκίνητα)

```bash
docker compose pull
docker compose up -d --remove-orphans
```

Το schema εφαρμόζεται idempotently στην εκκίνηση. Κρατήστε backup πριν από upgrade.

### 6.4 Prebuilt binaries

```bash
# Κατεβάστε και επαληθεύστε το νέο αρχείο με SHA256SUMS
unzip artex-insbhrs-<new-version>-linux-amd64.zip
cp -r <extracted-dir>/skills ./ && cp <extracted-dir>/artex-insbhrs ./
./start.sh
```

### 6.5 Από source

```bash
git pull --ff-only
cd web && npm ci && npm run build:static && cd ..
mkdir -p server/webui/dist && cp -r web/out/. server/webui/dist
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs
./start.sh
```

---

## 7. Backup & restore

### 7.1 Από το UI

**System Settings → Backup**: δημιουργεί λήψη (βάση, skills, config) και κάνει restore από προηγούμενο αρχείο. Το archive περιέχει `manifest.json` με έκδοση format και checksums.

### 7.2 Από shell

```bash
# Backup
docker compose exec postgres pg_dump -U artex-insbhrs artex-insbhrs > backup.sql
tar czf data-backup.tar.gz data/ skills/

# Restore
docker compose exec -T postgres psql -U artex-insbhrs -d artex-insbhrs < backup.sql
tar xzf data-backup.tar.gz
docker compose restart artex-insbhrs
```

> Πριν από κάθε upgrade πάρτε backup του PostgreSQL volume και του `./data`. Το one-click rollback δεν επαναφέρει schema.

---

## 8. Εκτέλεση ως υπηρεσία

### 8.1 systemd (local deployment)

```ini
# /etc/systemd/system/artex-insbhrs.service
[Unit]
Description=ARTEX-InsBhrs
After=network-online.target postgresql.service
Wants=network-online.target

[Service]
Type=simple
User=artex-insbhrs
WorkingDirectory=/opt/artex-insbhrs
ExecStart=/opt/artex-insbhrs/start.sh
Environment=ARTEX_INSBHRS_PG_DSN=postgres://artex-insbhrs:yourpass@127.0.0.1:5432/artex-insbhrs?sslmode=disable
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now artex-insbhrs
sudo journalctl -u artex-insbhrs -f
```

### 8.2 Docker

Το `docker-compose.yml` έχει ήδη `restart: unless-stopped`.

---

## 9. Reverse proxy (HTTPS)

Το UI, το API και το SSE σερβίρονται από την ίδια θύρα (`:8787`). Εκθέστε δημόσια μόνο το 443 και κρατήστε το 8787 εσωτερικό.

Το SSE χρειάζεται reverse proxy **χωρίς buffering**.

```nginx
server {
    listen 443 ssl;
    server_name your.domain.com;

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 3600s;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
    }

    location /api/system/backup/ {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 0;
        proxy_request_buffering off;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
    }
}
```

---

## 10. HTTP Basic Auth

Από **System Settings → HTTP Basic Auth** ορίστε user name/password, ενεργοποιήστε την προστασία και αποθηκεύστε. Είναι απενεργοποιημένο by default και εφαρμόζεται άμεσα.

- Password: 8–72 bytes. Το user name δεν πρέπει να περιέχει `:`.
- Προστατεύει UI, static assets και APIs, εκτός του `/mcp` (bypass by design).
- Το `/api/health` απαιτεί Basic Auth όταν είναι ενεργό και επιστρέφει μόνο `{"ok":true}`.
- Αποθηκεύεται μόνο bcrypt hash.
- Για δημόσια έκθεση χρησιμοποιήστε HTTPS.

Απενεργοποίηση έκτακτης ανάγκης (αν ξεχάσετε κωδικό):

```sql
UPDATE settings
SET value = jsonb_set(value::jsonb, '{enabled}', 'false'::jsonb)::text,
    updated_at = now()
WHERE key = 'auth.http_basic';
```

---

## 11. MCP server

Το ARTEX μπορεί να εκθέσει MCP endpoint ώστε εξωτερικοί agents να βλέπουν tasks/findings, να δημιουργούν tasks και να κάνουν pause/resume.

> Η σελίδα **System → MCP** αφορά τους *εξωτερικούς* MCP servers που καλεί το ARTEX. Εδώ περιγράφεται το endpoint που εκθέτει το ίδιο το ARTEX.

### Ενεργοποίηση

1. *System Settings → System & Account → MCP Server* → enable.
2. Δημιουργήστε token με τα απαραίτητα scopes (εμφανίζεται μία φορά).
3. Ρυθμίστε τον agent σας:

| Πεδίο | Τιμή |
| --- | --- |
| URL | `https://<your-address>/mcp` |
| Transport | Streamable HTTP (stateless, `application/json` only) |
| Auth | `Authorization: Bearer artex_insbhrs_mcp_...` |

```bash
curl -s https://artex-insbhrs.example.com/mcp \
  -H 'Authorization: Bearer artex_insbhrs_mcp_xxx' -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

### Scopes

| Scope | Εργαλεία | Περιγραφή |
| --- | --- | --- |
| `read` | `list_tasks`, `get_task`, `get_task_graph`, `list_task_findings`, `list_companies`, `list_task_categories`, `list_llm_profiles` | Ανάγνωση tasks/findings/metadata |
| `task:create` | `spawn_task` | Δημιουργία/εκκίνηση task |
| `task:control` | `pause_task`, `resume_task`, `add_task_hint` | Έλεγχος task |

Δεν εκτίθενται: τροποποίηση custom tools/MCP servers/skills, ανάγνωση/εγγραφή workspace files, LLM keys, system settings.

---

## 12. Development

```bash
# Backend
go run ./cmd/artex-insbhrs

# Frontend dev
cd web
npm ci
npm run dev
# http://localhost:3000 (proxy /api -> http://localhost:8787)
```

Χρήσιμοι έλεγχοι:

```bash
go test ./...
cd web && npm run lint
```

---

## 13. Αντιμετώπιση προβλημάτων

### Γρήγοροι έλεγχοι

```bash
docker compose ps
docker compose logs -f artex-insbhrs
curl -i http://localhost:8787/api/health
docker compose exec postgres pg_isready -U artex-insbhrs -d artex-insbhrs
```

### Συχνά προβλήματα

| Σύμπτωμα | Τι να ελέγξετε |
| --- | --- |
| Δεν ανοίγει η κονσόλα | Θύρα 8787, container status, firewall, logs control plane. |
| Πρόβλημα login/setup | DB initialized; επαναφορά με `./reset-password.sh`. |
| Τα tasks δεν τρέχουν | Ρύθμιση LLM στο *System → LLM*, API key/model, πρόσβαση στον provider. Δείτε *Logs* / *LLM Records*. |
| Αποτυχία sandbox/tools | Socket proxy/gateway, `ARTEX_INSBHRS_SANDBOX_*`, ύπαρξη sandbox image. Σε local mode ελέγξτε τα εργαλεία στον host. |
| Δεν καταγράφεται traffic | Recording proxy ενεργό και η κίνηση να περνά από αυτόν. |
| SSE δεν ενημερώνει πίσω από proxy | Απενεργοποιήστε buffering και αυξήστε read timeout. |
| Δεν υπάρχει in-app update | Φυσιολογικό αν το build δεν είναι published formal release. Κάντε manual upgrade. |
| OOM / killed container | Μειώστε `ARTEX_INSBHRS_MEMORY_LIMIT` ή αυξήστε RAM· ελέγξτε όρια tools/sandbox. |
| Permission errors στο data dir | `ARTEX_INSBHRS_HOST_DATA_DIR`, logs `artex-insbhrs-perms`, σωστό UID/GID. |

---

## 14. Σημειώσεις ασφάλειας

- Χρησιμοποιείτε το ARTEX μόνο σε συστήματα που σας ανήκουν ή για τα οποία έχετε ρητή γραπτή εξουσιοδότηση.
- Κρατήστε την κονσόλα σε αξιόπιστο δίκτυο. Μην εκθέτετε 8787/8788 απευθείας στο Internet.
- Για απομακρυσμένη πρόσβαση χρησιμοποιήστε HTTPS και HTTP Basic Auth (ή ισοδύναμους ελέγχους).
- Προστατέψτε `.env`, `config.json`, backups και MCP tokens.
- Δώστε στα MCP tokens ελάχιστα scopes και χρησιμοποιήστε source allowlists.
- Το sandbox μειώνει τον κίνδυνο αλλά δεν κάνει ασφαλείς τους μη ασφαλείς στόχους. Ελέγξτε scope/constraints πριν ξεκινήσετε task.
- Το recording proxy μπορεί να καταγράψει ευαίσθητα δεδομένα· ασφαλίστε το data directory και τα backups.

---

## 15. Άδεια & Αποποίηση ευθύνης

Το ARTEX-InsBhrs είναι fork του [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX) και διατηρεί το αρχικό ιστορικό commits και την upstream αναφορά.

Διατίθεται υπό την **GNU Affero General Public License v3.0 (AGPL-3.0)**. Δείτε το [LICENSE](LICENSE) για τους πλήρεις όρους.

Το λογισμικό παρέχεται για εξουσιοδοτημένο security testing και έρευνα. Εσείς ευθύνεστε για τη συμμόρφωση με την ισχύουσα νομοθεσία και για την απόκτηση κατάλληλης εξουσιοδότησης πριν από οποιονδήποτε έλεγχο.
