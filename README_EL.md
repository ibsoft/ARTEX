# ARTEX-InsBhrs

**Μια κονσόλα αυτόνομης διείσδυσης σε συστήματα, οδηγούμενη από LLM.**

Το ARTEX-InsBhrs σχεδιάζει μια επιχείρηση, εξερευνά τον στόχο, επαληθεύει όσα βρίσκει και γράφει την αναφορά — με το δικό σας LLM endpoint, μέσα σε ένα απομονωμένο sandbox, με όλη την εκτέλεση ελέγξιμη από την web κονσόλα.

- **Κονσόλα**: `http://localhost:8787` (το UI, το REST API και η ροή συμβάντων σερβίρονται από την ίδια μόνη θύρα).
- **Διαμεσολαβητής καταγραφής κίνησης**: `127.0.0.1:8788`.
- **Αποθήκευση**: PostgreSQL για το επίπεδο ελέγχου, SQLite + δέντρο blob για την καταγεγραμμένη κίνηση, PostgreSQL για τα δεδομένα της πλευράς του στόχου.
- **Απαιτεί LLM**: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` ή `GEMINI_API_KEY` (ή οποιοδήποτε endpoint συμβατό με OpenAI, ρυθμισμένο από το UI).

> Το αποθετήριο αυτό είναι fork του [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX) και διατηρεί το αρχικό ιστορικό commits και την αναφορά στο upstream. Δείτε την [Άδεια χρήσης και αποποίηση](#15-άδεια-χρήσης-και-αποποίηση).
>
> **English version:** [README.md](README.md)

# ARTEX-InsBhrs — Τι κάνει

> Η ενότητα αυτή περιγράφει τι κάνει πραγματικά η πλατφόρμα. Το υπόλοιπο έγγραφο είναι ο οδηγός δημιουργίας και εγκατάστασης.

**Το ARTEX-InsBhrs είναι μια αυτόνομη πλατφόρμα διείσδυσης σε συστήματα, οδηγούμενη από LLM.** Του δίνετε έναν στόχο και ένα όριο εξουσιοδότησης· σχεδιάζει την επιχείρηση, οδηγεί πραγματικά εργαλεία εναντίον του στόχου, αποδεικνύει όσα βρήκε και σας παραδίδει ένα επαληθευμένο report — ενώ παρακολουθείτε κάθε βήμα ή λείπετε εντελώς.

Στον πυρήνα της υπάρχει ένας **κύκλος κλειστού βρόχου ανάμεσα σε έναν planner και σε ένα σύνολο workers**, θεμελιωμένος σε **δύο γράφους** που κρατούν τι είναι οι στόχοι και πόσο έχουν δοκιμαστεί.

### 1. Μετατρέπει έναν στόχο σε υπο-στόχους και σε εύρος δοκιμής

Ο ρόλος `goals` διαβάζει την περιγραφή της επιχείρησης και τη διασπά σε αρκετούς **ανεξάρτητους, επαληθεύσιμους υπο-στόχους** — όχι σε βήματα επίθεσης. Εξάγει επίσης τους *περιορισμούς λειτουργιών* (`set_constraints`: τι επιτρέπεται και τι απαγορεύεται) και το αρχικό **εύρος δοκιμής**, ώστε η μεταγενέστερη εξερεύνηση να μην αποκλίνει πέρα από το εγκεκριμένο όριο.

### 2. Σχεδιάζει και εξερευνά σε κλειστό βρόχο

Η μηχανή είναι **οδηγούμενη από γεγονότα**. Μια αλλαγή στον γράφο ξυπνά τον planner· ο planner διαβάζει την τρέχουσα κατάσταση και στέλνει **0..N προθέσεις** στο frontier· ένας worker διεκδικεί **ακριβώς μία** πρόθεση, την εκτελεί με πραγματικά εργαλεία, γράφει πίσω ό,τι έμαθε και σταματά. Η εγγραφή ξυπνά ξανά τον planner. Ο βρόχος τελειώνει όταν ο στόχος αποδειχθεί, όχι όταν εξαντληθεί το budget.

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

Επειδή ο planner ξυπνά πολλές φορές αλλά **κάθε ξύπνημα είναι μια νέα συνεδρία**, κρατά ένα **planning todolist ανά εργασία** που επιβιώνει ανάμεσα στα ξυπνήματα. Αυτό είναι που του επιτρέπει να διασχίσει με τη σωστή σειρά μια **πολυβήμη αλυσίδα εκμετάλλευσης** — εύρεση ενός injection point, λήψη διαπιστευτηρίων, lateral movement, privilege escalation — αντί να ανοίγει όλη την αλυσίδα παράλληλα και να χαθεί.

### 3. Σκέφτεται πάνω σε δύο γράφους

| Γράφος | Εύρος | Κόμβοι | Τι απαντά |
| --- | --- | --- | --- |
| **Γράφος εξερεύνησης** | Ανά εργασία | `goal`, `intent`, `fact`, `finding`, `hint` | *Από ποια γεγονότα προήλθε κάθε κατεύθυνση και τι παρήγαγε;* |
| **Γράφος περιουσιακών στοιχείων** | Καθολικός, κοινός | `root_domain`, `subdomain`, `ip`, `service`, `app`, `endpoint` | *Ποιοι είναι οι στόχοι και σε ποιον ανήκουν;* |

Οι δύο συνδέονται μέσω των **αγκύρων** (`exploration_anchors`): κάθε πρόθεση, γεγονός και εύρημα συνδέονται με τα συγκεκριμένα περιουσιακά στοιχεία στα οποία αφορούν. Έτσι γίνεται δυνατή η **κάλυψη δοκιμών των περιουσιακών στοιχείων** και το **γράφος κάλυψης**: μπορείτε να δείτε τα περιουσιακά στοιχεία στα οποία επιτίθεται μια κατεύθυνση εξερεύνησης, και αντίστροφα από ένα περιουσιακό στοιχείο να δείτε ποιες προθέσεις το δοκίμασαν σε αυτή την εργασία και τι προέκυψε. Η ιεραρχία των περιουσιακών στοιχείων και τα κλειδιά αφαίρεσης διπλολογιών υπολογίζονται από το πρόγραμμα· οι πράκτορες καταθέτουν μόνο ακατέργαστες πληροφορίες.

### 4. Εκτελεί πραγματικά εργαλεία, μέσα σε πραγματικό όριο απομόνωσης

Οι workers δεν προσομοιώνουν τίποτα. Εκτελούν **Bash**, **HTTP εργαλεία** και το **toolchain του Kali** εναντίον του στόχου — και τα εκτελούν μέσα σε ένα **container sandbox με non-root** (προαιρετικά με απομόνωση σε επίπεδο kernel με gVisor), με όρια μνήμης και διεργασιών μέσω cgroup και `no-new-privileges`. Ο διαμεσολαβητής καταγραφής κάνει **MITM στην κίνηση με CA**, ώστε κάθε αίτημα και απόκριση να καταγράφεται και να είναι απολογίσιμη· το διαφανές gateway δρομολογεί επιπλέον όλη την ακατέργαστη TCP/UDP/DNS κίνηση του sandbox.

### 5. Αποδεικνύει όσα βρήκε

Ένα εύρημα δεν είναι ισχυρισμός, είναι **μια εγγραφή με απόδειξη**: η έξοδος της εντολής και η ακριβής κίνηση που το υποστηρίζει, δεμένη στο εύρημα με το `bind_finding_traffic`. Η απόδειξη φέρει **έκδοση**, οπότε ένα report δεν μπορεί να ζήσει σιωπηλά πέρα από την κίνηση στην οποία βασίστηκε.

Ένας ξεχωριστός ρόλος **retest** επανεκτελεί την επαλήθευση από τη σελίδα του ευρήματος και αποθηκεύει ανεξάρτητο συμπέρασμα, ώστε το «διορθώθηκε όντως;» να απαντάται με έναν νέο έλεγχο και όχι με ελπίδα.

### 6. Μετατρέπει τον θόρυβο σε ένα report

Ο Reporter αποφασίζει — με τη βοήθεια της AI, βασιζόμενος στον στόχο, στις παραμέτρους της διεπαφής, στο όριο δικαιωμάτων, στην κρίζουσα αιτία και στα αποδεικτικά στοιχεία της επαλήθευσης — αν αρκετές εγγραφές περιγράφουν **το ίδιο πραγματικό ελάττωμα**. Το ίδιο όνομα ή η ίδια κατηγορία δεν αρκούν ποτέ από μόνες τους. Οι αρχικές εκθέσεις **δεν ανοημεύονται ποτέ**· μια συγχώνευση μπορεί να αναιρεθεί και ένας φάκελος διαλύεται όταν πέσει κάτω από δύο μέλη.

### 7. Σας κρατά στο βρόχο — και συνεχίζει όταν λείπετε

- Η **πύλη έγκρισης** παρεμβαίνει τις επικίνδυνες κλήσεις και ζητά απόφαση ανθρώπου, με όλες τις λεπτομέρειες της κλήσης ένα κλικ μακριά.
- Μπορείτε να **κατευθύνετε έναν ενεργό worker** (`steer_work`: «σταμάτα αυτή την κατεύθυνση, εστίασε σε αυτή») ή να τον σταματήσετε (`kill_work`), και να αφήσετε μια **στρατηγική υπόδειξη** που ο planner διαβάζει στον επόμενο γύρο του.
- Οι **προγραμματισμένες εκτελέσεις** τρέχουν την πλατφόρμα χωρίς επιτήρηση.
- Οι **ειδοποιήσεις** στέλνονται σε έξι τύπους καναλιών (DingTalk, Feishu, WeCom, Telegram, e-mail, webhook) όταν επιβεβαιώνεται ένα εύρημα ή αλλάζει μια κατάσταση.
- Ένα **MCP endpoint** επιτρέπει σε εξωτερικούς πράκτορες να βλέπουν τις εργασίες και τα ευρήματα και να δημιουργούν ή να ελέγχουν δική τους εργασία.

### Οι ρόλοι που το κάνουν

| Ρόλος | Τι αναλαμβάνει |
| --- | --- |
| `goals` | Διασπά τον στόχο σε υπο-στόχους· εξάγει τους περιορισμούς και το εύρος |
| `planner` | Ο μοναδικός παραγωγός προθέσεων· διαβάζει την κατάσταση και αποφασίζει τι παραμένει ανεξερεύνητο |
| `worker` | Διεκδικεί μία πρόθεση, την εκτελεί με πραγματικά εργαλεία, γράφει τα αποτελέσματα πίσω, σταματά |
| `mainagent` | Η διεπαφή με τον χρήστη: μετατρέπει την πρόθεση του χειριστή σε υπόδειξη ή σε πρόθεση υψηλής προτεραιότητας |
| `auto` | Λειτουργίες πλατφόρμας: διαχειρίζεται εργασίες και περιουσιακά στοιχεία, δημιουργεί και τροποποιεί skills, εργαλεία και MCP servers |
| `asset_mapper` | Μόνο ανάγνωση: χαρτογραφεί τις σχέσεις μεταξύ δημόσιων, ορίου και εσωτερικών περιουσιακών στοιχείων από πραγματικά δεδομένα |
| `pentest` | Ο solo πράκτορας: reconnaissance → attack surface → exploitation → verification → wrap-up, μόνος του |
| `reporter` | Συγχωνεύει τα διπλότυπα ευρήματα και γράφει το αναλυτικό report σε Markdown |
| `retester` | Επανελέγχει ένα εύρημα από τη σελίδα του ευρήματος και αποθηκεύει ανεξάρτητο συμπέρασμα |

---

## Πίνακας περιεχομένων

1. [Προαπαιτήσεις](#1-προαπαιτήσεις)
2. [Γρήγορη εκκίνηση](#2-γρήγορη-εκκίνηση)
3. [Εγκατάσταση](#3-εγκατάσταση)
4. [Δημιουργία](#4-δημιουργία)
5. [Διαμόρφωση](#5-διαμόρφωση)
6. [Αναβάθμιση](#6-αναβάθμιση)
7. [Αντίγραφο ασφαλείας και επαναφορά](#7-αντίγραφο-ασφαλείας-και-επαναφορά)
8. [Εκτέλεση ως υπηρεσία](#8-εκτέλεση-ως-υπηρεσία)
9. [Αντίστροφος διαμεσολαβητής (HTTPS)](#9-αντίστροφος-διαμεσολαβητής-https)
10. [HTTP Basic Auth](#10-http-basic-auth)
11. [Διακομιστής MCP](#11-διακομιστής-mcp)
12. [Ανάπτυξη](#12-ανάπτυξη)
13. [Αντιμετώπιση προβλημάτων](#13-αντιμετώπιση-προβλημάτων)
14. [Σημειώσεις ασφαλείας](#14-σημειώσεις-ασφαλείας)
15. [Άδεια χρήσης και αποποίηση](#15-άδεια-χρήσης-και-αποποίηση)

---

## 1. Προαπαιτήσεις

### Ανάπτυξη με Docker (συνιστώμενη)

| Προαπαίτηση | Έκδοση | Σημειώσεις |
| --- | --- | --- |
| Docker Engine | 24+ | Με το plugin Compose v2 (`docker compose version`) |
| Docker Compose | v2 | Το `docker-compose.yml` χρησιμοποιεί το σχήμα v2 |
| Μνήμη host | 4 GiB+ | Μόνο το επίπεδο ελέγχου έχει προεπιλογή 4 GiB |
| Θύρες host | `8787`, `8788` | UI/API και διαμεσολαβητής καταγραφής κίνησης |
| PostgreSQL | 16 | Ξεκινά αυτόματα από το Compose |
| `x86_64` ή `arm64` | — | Linux, macOS (Docker Desktop) και Windows (WSL2) |

Όλα τα υπόλοιπα — η εικόνα του sandbox, η εικόνα του διαφανούς gateway και η αλυσίδα εργαλείων πάνω σε Kali — τραβιούνται αυτόματα.

### Τοπική ανάπτυξη (χωρίς Docker)

| Προαπαίτηση | Έκδοση | Σημειώσεις |
| --- | --- | --- |
| Go | 1.26.10+ | Το `go.mod` καρφιτώνει την έκδοση του toolchain |
| Node.js | 22+ | Χρειάζεται μόνο για τη δημιουργία του frontend· δεν χρειάζεται για την εκτέλεση ενός έτοιμου binary |
| PostgreSQL | 14+ | Το επίπεδο ελέγχου απαιτεί PostgreSQL· μόνη SQLite δεν αρκεί |
| `git`, `curl`, `unzip`/`tar` | — | Για τα script εγκατάστασης και ενημέρωσης |
| Υποστηριζόμενη αλυσίδα εργαλείων στόχου | — | `nmap`, `curl`, `python3`, … για να τα οδηγούν οι πράκτορες |

---

## 2. Γρήγορη εκκίνηση

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
./install.sh --docker --yes
```

Ανοίξτε το **http://localhost:8787**. Η πρώτη επίσκεψη ανακατευθύνει στο `/setup`, όπου ορίζετε τον κωδικό του διαχειριστή.

Το `install.sh` παράγει μόνο του τα `POSTGRES_PASSWORD`, `ARTEX_INSBHRS_GATEWAY_TOKEN` και `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` και συμπληρώνει το `ARTEX_INSBHRS_HOST_DATA_DIR`.

---

## 3. Εγκατάσταση

Υπάρχουν πέντε επιλογές. **Η επιλογή 1 (το script εγκατάστασης) είναι η συνιστώμενη διαδρομή για τους περισσότερους**· η επιλογή 2 είναι το ίδιο σύνθετο μέτωπο, οι επιλογές 3–5 είναι για απομονωμένα περιβάλλοντα, για CI και για όσους θέλουν να ελέγχουν τη δημιουργία.

### 3.1 Επιλογή 1 — Script εγκατάστασης με ένα κλικ

```bash
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
./install.sh
```

Το script εντοπίζει το Docker (και προσφέρει να το εγκαταστήσει σε Linux) και έπειτα ρωτά ποιον τρόπο ανάπτυξης θέλετε:

- **① Ανάπτυξη με Docker** (συνιστώμενη) — σηκώνει το `docker-compose.yml`: `postgres` + `docker-socket-proxy` + `postgres-roles` + `artex-insbhrs-perms` + `artex-insbhrs` + `artex-insbhrs-gateway`, συν τα δίκτυα `artex-insbhrs-internal` και `artex-insbhrs-sandbox`. Τα container του sandbox δημιουργούνται δυναμικά ως non-root container πάνω στη γέφυρα του sandbox.
- **② Τοπική δημιουργία** — επιλέγετε τη βάση (σύνδεση σε υπάρχουσα ή εκκίνηση μίας με Docker), δημιουργείτε το `config.json`, μεταφράζετε το μοναδικό binary με ενσωματωμένο το frontend και το ξεκινάτε.

#### Επιλογές του script εγκατάστασης

| Επιλογή | Περιγραφή |
| --- | --- |
| `--docker` | Ανάπτυξη με Docker Compose (παρακάμπτει τη διαδραστική ερώτηση) |
| `--local` | Δημιουργία και εκτέλεση τοπικά με Go (παρακάμπτει τη διαδραστική ερώτηση) |
| `--tag <TAG>` | Ετικέτα της εικόνας-στόχου, π.χ. `v0.3.34` ή `latest` |
| `--skip-pull` | Να μην τραβηθούν εικόνες (χρήση τοπικά built) |
| `-y`, `--yes` | Μη διαδραστική λειτουργία· χρήση των προεπιλογών απαντήσεων |
| `-h`, `--help` | Εμφάνιση της βοήθειας |

```bash
./install.sh --docker --yes                              # πλήρως μη διαδραστική
./install.sh --docker --tag v0.3.34 --yes                # συγκεκριμένη ετικέτα εικόνας
./install.sh --local                                      # δημιουργία από πηγαίο κώδικα
ARTEX_INSBHRS_SKIP_PULL=1 ./install.sh --docker --yes    # τοπικές εικόνες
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

#### Υπηρεσίες του Compose

| Υπηρεσία | Εικόνα | Ρόλος |
| --- | --- | --- |
| `postgres` | `postgres:16-alpine` | Βάση του επιπέδου ελέγχου, εκτεθειμένη στη θύρα `5432` |
| `postgres-roles` | `postgres:16-alpine` | Δημιουργεί τον μη υπερχρήστη λογαριασμό της εφαρμογής και μεταφέρει σε αυτόν την κυριότητα των πινάκων |
| `docker-socket-proxy` | `tecnativa/docker-socket-proxy` | Διαμεσολαβητής socket που εκθέτει μόνο τα endpoints read-only που χρειάζεται η πλατφόρμα |
| `artex-insbhrs-perms` | εικόνα επιπέδου ελέγχου | Υπηρεσία μίας εκτέλεσης που διορθώνει την κυριότητα του mounted καταλόγου δεδομένων |
| `artex-insbhrs` | `ibsoft/artex-insbhrs:<tag>` | Η κονσόλα, το API και ο διαμεσολαβητής καταγραφής |
| `artex-insbhrs-gateway` | `ibsoft/artex-insbhrs-gateway:<tag>` | Διαφανές gateway TUN/netstack για την ακατέργαστη κίνηση του sandbox |

Δίκτυα: `artex-insbhrs-internal` (το εσωτερικό δίκτυο σταθερής ονομασίας που ταξινομείται πάντα πρώτο, ώστε το Docker να δημοσιεύει τα `8787`/`8788` στο επίπεδο ελέγχου και όχι στη γέφυρα του sandbox) και `artex-insbhrs-sandbox` (η γέφυρα του sandbox). Volumes: `pgdata` (ο κατάλογος δεδομένων της PostgreSQL).

Δημοσιευμένες θύρες: `8787:8787` (κονσόλα + API) και `8788:8788` (διαμεσολαβητής καταγραφής).

> **Οι εικόνες πρέπει να υπάρχουν στο δικό σας namespace του Docker Hub.** Οι προεπιλογές παραπάνω δείχνουν στο `ibsoft/…` — το namespace από το οποίο δημοσιεύεται αυτό το αποθετήριο. Μέχρι να σπρωχθούν οι εικόνες (το pipeline των εκδόσεων το κάνει αυτό, χρησιμοποιώντας τη μεταβλητή Actions `ARTEX_INSBHRS_DOCKER_IMAGE` ως `<dockerhub-user>/<image>`), είτε δημοσιεύστε τις με αυτά τα ονόματα είτε αντικαταστήστε τις τρεις μεταβλητές στο `.env` με το namespace που χρησιμοποιείτε. Τα τρία ονόματα εικόνων είναι ανεξάρτητα: το επίπεδο ελέγχου, το gateway και το sandbox είναι ξεχωριστά repositories.

#### Συνηθισμένες εντολές Compose

```bash
docker compose up -d                       # εκκίνηση
docker compose logs -f artex-insbhrs       # παρακολούθηση των logs
docker compose restart artex-insbhrs       # επανεκκίνηση του επιπέδου ελέγχου
docker compose down                         # διακοπή (κρατά το volume pgdata)
docker compose down -v                      # διακοπή και διαγραφή του volume της βάσης
docker compose pull && docker compose up -d # νέες εικόνες και αναδημιουργία
```

#### Αναφορά `.env`

Τα ονόματα `ARTEX_INSBHRS_*` είναι τα τωρινά ονόματα των ρυθμίσεων της πλατφόρμας· δείτε τη [Διαμόρφωση](#5-διαμόρφωση) για τον πλήρη κατάλογο.

| Μεταβλητή | Προεπιλογή | Περιγραφή |
| --- | --- | --- |
| `ARTEX_INSBHRS_IMAGE` | `ibsoft/artex-insbhrs` | Εικόνα του επιπέδου ελέγχου |
| `ARTEX_INSBHRS_TAG` | `latest` | Ετικέτα της εικόνας του επιπέδου ελέγχου |
| `ARTEX_INSBHRS_GATEWAY_IMAGE` | `ibsoft/artex-insbhrs-gateway` | Εικόνα του διαφανούς gateway |
| `ARTEX_INSBHRS_SANDBOX_IMAGE` | `ibsoft/artex-insbhrs-sandbox:latest` | Εικόνα των εργασιών στο sandbox |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `artex-insbhrs` / — / `artex-insbhrs` | Ο υπερχρήστης της PostgreSQL |
| `ARTEX_INSBHRS_PG_APP_USER` | `artex_insbhrs_app` | Μη υπερχρήστης λογαριασμός με τον οποίο συνδέεται το επίπεδο ελέγχου· **πρέπει να διαφέρει από τον `POSTGRES_USER`** |
| `ARTEX_INSBHRS_PG_APP_PASSWORD` | *(παράγεται)* | Κωδικός του λογαριασμού της εφαρμογής |
| `ARTEX_INSBHRS_RUN_AS` | `1000:1000` | UID:GID εκτέλεσης του container του επιπέδου ελέγχου |
| `ARTEX_INSBHRS_SANDBOX_USER` | `1000:1000` | UID:GID των container του sandbox· πρέπει να ταιριάζει με το `ARTEX_INSBHRS_RUN_AS` |
| `ARTEX_INSBHRS_HOST_DATA_DIR` | — | **Απαιτείται**: απόλυτη διαδρομή στον host του καταλόγου `./data` |
| `ARTEX_INSBHRS_GATEWAY_TOKEN` | *(παράγεται)* | Κοινό μυστικό μεταξύ επιπέδου ελέγχου και gateway |
| `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` | *(παράγεται)* | Κοινό μυστικό μεταξύ επιπέδου ελέγχου και socket proxy |
| `ARTEX_INSBHRS_MEMORY_LIMIT` | `4g` | `mem_limit` **και** `memswap_limit` του επιπέδου ελέγχου |
| `ARTEX_INSBHRS_PIDS_LIMIT` | `512` | Όριο διεργασιών/threads του επιπέδου ελέγχου |
| `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` | `2048` | Όριο μνήμης ανά εργαλείο Bash/εντολή/script (`0` το απενεργοποιεί) |
| `ARTEX_INSBHRS_TOOL_TIMEOUT_S` | `120` | Προεπιλογή timeout για εργαλεία Bash/εντολές/scripts |
| `ARTEX_INSBHRS_TOOL_PIDS_LIMIT` | `256` | Όριο διεργασιών ανά εντολή (`0` το απενεργοποιεί) |
| `ARTEX_INSBHRS_SANDBOX_MODE` | `docker` | `docker` ή `local` (για host χωρίς Docker) |
| `ARTEX_INSBHRS_SANDBOX_NETWORK` | `artex-insbhrs-sandbox` | Γέφυρα του sandbox· πρέπει να ταξινομείται **μετά** το `artex-insbhrs-internal` |
| `ARTEX_INSBHRS_SANDBOX_RUNTIME` | *(κενό)* | Κενό = `runc`· `runsc` για απομόνωση σε επίπεδο kernel με gVisor |
| `ARTEX_INSBHRS_SANDBOX_MEMORY_MB` | `2048` | Όριο μνήμης ανά container sandbox |
| `ARTEX_INSBHRS_SANDBOX_CPUS` | `2` | Όριο CPU ανά container sandbox |
| `ARTEX_INSBHRS_SANDBOX_PIDS_LIMIT` | `256` | Όριο διεργασιών ανά container sandbox |
| `ARTEX_INSBHRS_SANDBOX_SHM_MB` | `512` | Μέγεθος `/dev/shm` ανά container sandbox |
| `ARTEX_INSBHRS_SANDBOX_AUTO_STOP` | `true` | Αυτόματο τερματισμό αδρανών container sandbox |
| `ARTEX_INSBHRS_SANDBOX_SESSION_IDLE_MIN` | `20` | Λεπτά αδράνειας πριν τον τερματισμό ενός container sandbox |
| `ARTEX_INSBHRS_SANDBOX_ALLOW_NET_RAW` | `true` | Επιτρέπει σε `nmap`/`nping`/`ping` μέσα στο sandbox να κάνουν probes SYN/UDP/ICMP |
| `ARTEX_INSBHRS_SANDBOX_TRANSPARENT` | `true` | Διοχετεύει όλη την ακατέργαστη κίνηση TCP/UDP/DNS του sandbox μέσω του gateway |
| `ARTEX_INSBHRS_SANDBOX_DNS` | *(κενό)* | Επιβάλλει το DNS του sandbox· κενό χρησιμοποιεί τη IP της γέφυρας |
| `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE` | `false` | Αποκλείει και τις ιδιωτικές περιοχές στον διαμεσολαβητή (κρατήστε `false` για εσωτερικό penetration testing) |
| `ARTEX_INSBHRS_PROXY_PROTECT_IPS` | *(κενό)* | LAN IP του host των οποίων οι `8787`/`8788` απορρίπτονται |
| `ARTEX_INSBHRS_HTTP_USER_AGENT` | *(κενό)* | Σταθερό HTTP User-Agent· κενό επιλέγει τυχαία δείγμα browser |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | *(κενό)* | Διαπιστευτήρια LLM· μπορούν να οριστούν και από το UI |
| `ARTEX_INSBHRS_LLM_PROVIDER` / `_MODEL` / `_BASE_URL` / `_PROXY` | *(κενό)* | Προεπιλογές LLM |

#### Προστασία μνήμης και διεργασιών

- Το container `artex-insbhrs` έχει προεπιλογή **4 GiB μνήμης και 512 διεργασίες/threads**, με το swap του container απενεργοποιημένο· η PostgreSQL δεν δεσμεύεται από αυτά τα όρια. Σε VPS 4 GiB / 8 GiB, χαμηλώστε το `ARTEX_INSBHRS_MEMORY_LIMIT` ώστε να αφήσετε χώρο στον host και στη βάση. Μετά την επεξεργασία του `.env` εκτελέστε `docker compose up -d artex-insbhrs` — μια απλή ενημέρωση του binary δεν αλλάζει τα όρια του container.
- Τα foreground/background Bash, οι custom εντολές και τα Python scripts έχουν προεπιλογή **2048 MiB** και **timeout 120 δευτερολέπτων**. Ένα ρητό `timeout_ms` περιορίζεται στα 600 δευτερόλεπτα. Ρυθμίστε τα με `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` και `ARTEX_INSBHRS_TOOL_TIMEOUT_S`.
- Η επιβολή χρησιμοποιεί Linux **cgroup v2** με δυνατότητα παραχώρησης (delegation)· όπου το cgroup δεν είναι εγγράψιμο (συνηθισμένο Docker), λειτουργεί ως εναλλακτική η δειγματοληψία RSS + swap του δέντρου διεργασιών. Η δειγματοληψία δεν αποτελεί σκληρό όριο, οπότε κάποιες αιχμές πιάνονται μόνο από το όριο του container. Τα Windows δεν υποστηρίζουν δειγματοληψία μνήμης ανά εντολή.
- Το log εκκίνησης και το πεδίο `limits` του `GET /api/system/metrics` αναφέρουν τα όρια των εργαλείων και τον τρόπο επιβολής.

### 3.3 Επιλογή 3 — Έτοιμα binary

Κατεβάστε το αρχείο της πλατφόρμας σας από τη σελίδα [Releases](https://github.com/ibsoft/ARTEX/releases), επαληθεύστε το με το `SHA256SUMS` και αποσυμπιέστε το. Θα πάρετε το `artex-insbhrs` + `start.sh` (`start.bat` στα Windows) + `skills/` + `config.example.json`.

| Πλατφόρμα | Αρχείο |
| --- | --- |
| Linux x86_64 | `linux-amd64` |
| Linux ARM64 (συμπεριλαμβανομένου Kali ARM64) | `linux-arm64` |
| macOS x86_64 | `darwin-amd64` |
| macOS Apple Silicon | `darwin-arm64` |
| Windows x86_64 | `windows-amd64` |

```bash
unzip artex-insbhrs-<version>-linux-amd64.zip
cd artex-insbhrs-<version>-linux-amd64
cp config.example.json config.json    # συμπληρώστε τη σύνδεση της βάσης
./start.sh                            # → http://localhost:8787
```

> **Χρησιμοποιήστε το `start.sh` / `start.bat`, όχι το binary απευθείας.** Το script επιβλεπτή εξετάζει τον κωδικό εξόδου αφού τερματίσει το πρόγραμμα και αποφασίζει αν πρέπει να το ξεκινήσει ξανά: `0` = ο χρήστης το σταμάτησε, `75` = το πρόγραμμα ζήτησε επανεκκίνηση (η διεπαφή ενεργοποίησε one-click update ή rollback) → επανεκκίνηση αμέσως, οτιδήποτε άλλο = κράσιμο → επανεκκίνηση με backoff 1→2→4…60 δευτερόλεπτα. Η [one-click ενημέρωση μέσα στην εφαρμογή](#6-αναβάθμιση) εξαρτάται από αυτό: ο νέο binary αντικαθίσταται και ξεκινά ξανά από τον επιβλεπτή. Ο έλεγχος και η αντικατάσταση ζουν στο Go (το πακέτο `selfupdate`) και γίνονται κατά την εκκίνηση, οπότε το script δεν χρειάζεται ποτέ να αγγίξει ένα binary.
>
> Background daemon: `nohup ./start.sh >artex-insbhrs.log 2>&1 &`.

### 3.4 Επιλογή 4 — Δημιουργία ενός μοναδικού binary από τον πηγαίο κώδικα

```bash
# 1) Εξαγωγή του στατικού frontend
cd web && npm ci && npm run build:static && cd ..

# 2) Δημιουργία του καταλόγου ενσωμάτωσης και αντιγραφή των αρχείων σε αυτόν
mkdir -p server/webui/dist
cp -r web/out/. server/webui/dist

# 3) Δημιουργία του binary (μόνο το -tags embedui ενσωματώνει το frontend)
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs

# 4) Εκτέλεση
./start.sh
```

Αν δεν χρειάζεστε το ενσωματωμένο UI (π.χ. κατά την ανάπτυξη του frontend) μπορείτε να παραλείψετε τα βήματα 1–2 και να δημιουργήσετε χωρίς tag:

```bash
CGO_ENABLED=0 go build -o artex-insbhrs ./cmd/artex-insbhrs
```

Η δημιουργία χρειάζεται ένα PostgreSQL DSN· είτε κάντε export το `ARTEX_INSBHRS_PG_DSN` είτε παρέχετε ένα `config.json` (δείτε [Διαμόρφωση](#5-διαμόρφωση)).

### 3.5 Επιλογή 5 — Τοπική ανάπτυξη χωρίς Docker

```bash
# 1) PostgreSQL
docker run -d --name artex-insbhrs-pg -p 5432:5432 \
  -e POSTGRES_USER=artex-insbhrs -e POSTGRES_PASSWORD=yourpass \
  -e POSTGRES_DB=artex-insbhrs postgres:16-alpine

# 2) Διαμόρφωση
cp config.example.json config.json
$EDITOR config.json      # ορίστε host/port/user/password/dbname της βάσης

# 3) Δημιουργία και εκτέλεση
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs
./start.sh
```

Με `ARTEX_INSBHRS_SANDBOX_MODE=local` τα εργαλεία εκτελούνται απευθείας στον host αντί για μέσα σε container sandbox. Είναι βολικό, αλλά εγκαταλείπει το όριο απομόνωσης — χρησιμοποιήστε το μόνο σε μηχάνημα που δεν σας ενδιαφέρει.

### 3.6 Windows

```bat
git clone https://github.com/ibsoft/ARTEX.git ARTEX-InsBhrs
cd ARTEX-InsBhrs
start.bat
```

Το `start.bat` είναι το αντίστοιχο του `start.sh` στον ρόλο επιβλεπτή· δέχεται τις ίδιες παραμέτρους και τις προωθεί αυτούσιες στο `artex-insbhrs`. Στα Windows (WSL2) συνιστάται η ανάπτυξη με Docker.

### 3.7 Επαναφορά του κωδικού του διαχειριστή

Το όνομα χρήστη σύνδεσης είναι πάντα `ARTEX-InsBhrs` (τα κεφαλαία παίζουν ρόλο)· ο κωδικός αποθηκεύεται ως bcrypt hash στη ρύθμιση `auth.password_hash`.

```bash
./reset-password.sh                       # τοπικό psql, διαδραστικό
./reset-password.sh -p 'NewPass!'         # με ρητό νέο κωδικό
./reset-password.sh --dsn postgres://u:p@h:5432/artex-insbhrs
./reset-password.sh -H 127.0.0.1 -P 5433 -U artex-insbhrs -W pass -d artex-insbhrs
./reset-password.sh -m docker             # εκτέλεση του psql μέσα στο container της postgres
./reset-password.sh -m docker -c pg-container --exec docker
```

| Παράμετρος | Περιγραφή |
| --- | --- |
| `-m`, `--mode` | `local` (προεπιλογή) ή `docker` |
| `-H`, `--host` | Host της βάσης |
| `-P`, `--port` | Θύρα της βάσης |
| `-U`, `--user` | Χρήστης της βάσης |
| `-W`, `--db-password` | Κωδικός της βάσης |
| `-d`, `--dbname` | Όνομα της βάσης |
| `-c`, `--container` | Όνομα container (λειτουργία docker) |
| `--exec` | `docker` ή `podman` |
| `--dsn` | Πλήρες DSN (παρακαμπτει τα επιμέρους πεδία) |
| `-p`, `--new-password` | Ο νέος κωδικός |
| `-y`, `--yes` | Μη διαδραστική λειτουργία |

---

## 4. Δημιουργία

### 4.1 `build.sh` — το εργαλείο δημιουργίας εκδόσεων

Το `build.sh` δημιουργεί το frontend, το ενσωματώνει, κάνει cross-compile το binary και πακετάρει τα αρχεία των εκδόσεων.

```bash
./build.sh                          # δημιουργία για το τρέχον OS/ARCH
./build.sh --target linux/amd64     # δημιουργία για έναν στόχο
./build.sh --release                # δημιουργία και πακετάρισμα όλων των υποστηριζόμενων στόχων
./build.sh --help
```

| Επιλογή | Περιγραφή |
| --- | --- |
| `--release` | Δημιουργία των στόχων amd64/arm64 για Linux, macOS και Windows και δημιουργία των zip αρχείων |
| `--target OS/ARCH` | Δημιουργία ενός στόχου, π.χ. `windows/amd64` |
| `--upx` | Απαιτεί συμπίεση UPX (μπορεί να μη λειτουργεί σε ορισμένα Linux kernels ή περιβάλλοντα virtualization) |
| `--no-compress` | Παράλειψη UPX· μόνο stripping του Go linker και συμπίεση zip |
| `--help` | Εμφάνιση της βοήθειας |

| Μεταβλητή περιβάλλοντος | Προεπιλογή | Περιγραφή |
| --- | --- | --- |
| `ARTEX_INSBHRS_TARGET_OS` | τρέχον | Target OS σε λειτουργία ενός στόχου |
| `ARTEX_INSBHRS_TARGET_ARCH` | τρέχον | Αρχιτεκτονική target σε λειτουργία ενός στόχου |
| `ARTEX_INSBHRS_TARGETS` | `linux/amd64,linux/arm64,darwin/amd64,darwin/arm64,windows/amd64` | Λίστα στόχων με διαχωριστικά κόμματα σε λειτουργία πολλών στόχων |
| `ARTEX_INSBHRS_BUILD_VERSION` | `v0.3.3` | Έκδοση που ενσωματώνεται στο binary και στο όνομα του αρχείου |
| `ARTEX_INSBHRS_OUTPUT` | — | Ρητή διαδρομή binary σε λειτουργία ενός στόχου |
| `ARTEX_INSBHRS_OUTPUT_DIR` | `dist` | Κατάλογος για τις προεπιλεγμένες διαδρομές των binary |
| `ARTEX_INSBHRS_PACKAGE` | `0` | Το `1` δημιουργεί ένα zip ανά στόχο |
| `ARTEX_INSBHRS_PACKAGE_DIR` | `dist` | Κατάλογος για τα αρχεία των εκδόσεων |
| `ARTEX_INSBHRS_COMPRESS` | `off` | Λειτουργία UPX: `off`, `auto` ή `required` |
| `ARTEX_INSBHRS_UPX_ARGS` | `--best --lzma` | Παράμετροι που περνούνται στο UPX |
| `ARTEX_INSBHRS_SKIP_FRONTEND` | `0` | Επαναχρήση του `server/webui/dist` (για CI builds) |
| `ARTEX_INSBHRS_SKIP_NPM_CI` | `0` | Παράλειψη του `npm ci` κατά την αναδημιουργία του frontend |
| `ARTEX_INSBHRS_GOSUMDB` | `sum.golang.org` | Βάση δεδομένων checksums του Go |

```bash
# Κάθε υποστηριζόμενος στόχος
./build.sh --release
# Έξοδος: dist/artex-insbhrs-<version>-linux-amd64.zip, …-darwin-arm64.zip, …-windows-amd64.zip

# Προσαρμοσμένο σύνολο στόχων
ARTEX_INSBHRS_TARGETS=linux/amd64,windows/amd64 ./build.sh --release

# Ένας στόχος με συμπίεση UPX
./build.sh --target linux/amd64 --upx
```

### 4.2 Δημιουργία του frontend

```bash
cd web
npm ci
npm run build:static     # στατικό export στο web/out
```

| Script | Περιγραφή |
| --- | --- |
| `npm run dev` | Διακομιστής ανάπτυξης με hot reload, με proxy του `/api` στο Go backend στη `:8787` |
| `npm run build` | Στάνταρδο Next.js build |
| `npm run build:static` | Στατικό export (`NEXT_EXPORT=1`) στο `web/out` — αυτό αποστέλλεται με το ενσωματωμένο binary |
| `npm run lint` / `npm run check` | Biome lint / check |
| `npm run test:i18n` | Τα test suites της τοπικοποίησης |

### 4.3 Επαναλήψιμες δημιουργίες

Το Next.js παράγει τυχαίο `BUILD_ID` σε κάθε build και τον γράφει στο `index.html`, στο RSC payload και σε 300+ άλλα τεχνημποιήματα, οπότε δύο build του ίδιου πηγαίου κώδικα παράγουν διαφορετικά binary. Η προεπιλογή `BUILD_ID` είναι το σύντομο hash της τρέχουσας commit: η αναδημιουργία της ίδιας commit είναι byte-for-byte ταυτόσημη και δύο διαφορετικές commit δεν μοιράζονται ποτέ τον ίδιο κατάλογο τεχνημποιημάτων.

```bash
# Ρητή αντικατάσταση (μόνο γράμματα, ψηφία, τελεία, κάτω-καί-_ και παύλα)
ARTEX_INSBHRS_BUILD_ID=my-build-1 npm run build:static
```

Ένα αρχείο πηγαίου κώδικα χωρίς `.git` επιστρέφει στο `artex-insbhrs`.

### 4.4 Go toolchain

```bash
go build ./...          # μεταγλώττιση όλων των πακέτων
go vet ./...            # στατικοί έλεγχοι
go test ./...           # ολόκληρο test suite
```

Το `go test ./server/...` χρειάζεται έναν προσβάσιμο PostgreSQL· χωρίς `ARTEX_INSBHRS_PG_DSN` αυτά τα test αποτυγχάνουν με `no database configuration found` — πρόκειται για περιορισμό του περιβάλλοντος, όχι για σφάλμα κώδικα.

### 4.5 Η εικόνα του sandbox και το toolchain της

Η εικόνα του sandbox των workers (`Dockerfile.sandbox`) περιέχει το toolchain που καλούν τα skills με το όνομά τους, ώστε ο πράκτορας να μπορεί να εκτελέσει την τεκμηριωμένη εντολή αντί να διαπιστώνει ότι λείπει το binary.

```bash
docker build -f Dockerfile.sandbox -t ibsoft/artex-insbhrs-sandbox:latest .
```

| Αρχείο | Τι κάνει |
| --- | --- |
| `Dockerfile.sandbox` | Η εικόνα: τα βασικά πακέτα, οι εξαρτήσεις pip και gem, ο browser και το toolchain |
| `scripts/sandbox-toolchain.sh` | Εγκαθιστά και κλειδώνει τα release binaries, τα Go εργαλεία και τα εργαλεία από source tree· γράφει τις επιλυμένες εκδόσεις στο `/opt/artex-tools/VERSIONS.txt` |
| `scripts/verify-sandbox-tools.sh` | Εκτελεί κάθε εργαλείο μέσα στην εικόνα και αναφέρει αυτά που λείπουν |

Μέσα στην εικόνα:

| Διαδρομή | Περιεχόμενο |
| --- | --- |
| `/opt/artex-tools/VERSIONS.txt` | Η επιλυμένη έκδοση κάθε εγκατεστημένου εργαλείου |
| `/opt/artex-tools/MISSING.txt` | Τα εργαλεία που δεν εγκαταστάθηκαν (κενό όταν όλα πέτυχαν) |
| `/opt/artex-tools/UNAVAILABLE.txt` | Τα εργαλεία που δεν μπορούν να αποκτηθούν από έναν build host, με τον λόγο |
| `/opt/artex-tools/SKILLS.txt` | Η έκδοση του skill set που επαληθεύτηκε το toolchain |
| `/opt/nuclei-templates` | Το προσαρμοσμένο offline σύνολο templates του nuclei (`NUCLEI_TEMPLATES_DIR`) |

Ένα download που αποτυγχάνει δεν σπάει το build: το εργαλείο καταγράφεται στο `MISSING.txt` και το build συνεχίζεται.

| Build argument / μεταβλητή | Προεπιλογή | Περιγραφή |
| --- | --- | --- |
| `SANDBOX_TOOLCHAIN_STRICT` | `0` | Με `1` ένα εργαλείο που λείπει κάνει το build να αποτύχει |
| `SANDBOX_TOOLCHAIN_GHIDRA` | `0` | Με `1` μπαίνει στην εικόνα ο headless αναλυτής Ghidra (περίπου 400 MB) |

#### Πώς προστίθεται ένα εργαλείο

1. Προσθέστε το κλειδωμένο release asset στο `RELEASE_TOOLS` του `scripts/sandbox-toolchain.sh`. Η μορφή είναι `repo|tag|asset|binary`:

   ```bash
   owner/repo|v1.2.3|asset_linux_amd64.zip|binary-name
   ```

   Ένα Go εργαλείο που δεν δημοσιεύει release binary μπαίνει στο `GO_TOOLS` ως `module@version|binary-name`· ένα εργαλείο που έρχεται από source tree εγκαθίσταται στο μπλοκ κάτω από `# --- the tools that are installed from a source tree ---`. Σε κάθε περίπτωση το binary πρέπει να καταλήξει στο `/usr/local/bin`, γιατί αυτό είναι το `PATH` του μη-root χρήστη του sandbox.
2. Προσθέστε το εργαλείο και τον έλεγχό του στο `scripts/verify-sandbox-tools.sh`. Ο έλεγχος είναι η παράμετρος με την οποία το εργαλείο εκτυπώνει την έκδοσή του:

   ```bash
   binary-name|--version
   ```

3. Χτίστε ξανά την εικόνα και τρέξτε τον έλεγχο:

   ```bash
   docker build -f Dockerfile.sandbox -t artex-sandbox:check .
   docker run --rm -v "$PWD/scripts/verify-sandbox-tools.sh:/verify.sh:ro" \
     artex-sandbox:check bash /verify.sh
   ```

4. Καλέστε το εργαλείο με το ίδιο όνομα στο skill που το χρησιμοποιεί, ώστε ο πράκτορας να μην χρειάζεται να μαντέψει το όνομα του binary.

### 4.6 Το σχήμα των release και των tag

| Όνομα | Σχήμα | Παράδειγμα | Σκοπός |
| --- | --- | --- | --- |
| Release tag | `v0.3.x` | `v0.3.44` | Ένα δημοσιευμένο release. Τα αρχεία και οι τρεις εικόνες φέρουν αυτό το tag. |
| Branch ανάπτυξης | `v_3.0.x` | `v_3.0.52` | Η γραμμή από την οποία κόβεται το επόμενο release. |

Τα αρχεία του release ονομάζονται `artex-insbhrs-<version>-<os>-<arch>.zip` — **χωρίς** το `v` του tag (`artex-insbhrs-0.3.44-linux-amd64.zip`). Οι τρεις εικόνες είναι `ibsoft/artex-insbhrs`, `ibsoft/artex-insbhrs-gateway` και `ibsoft/artex-insbhrs-sandbox`, με tag το release (`v0.3.44`).

```bash
# 1. Η καταχώρηση στο changelog: νοημέτο "## [0.3.44] - <ημερομηνία>" στο CHANGELOG.md

# 2. Το commit και το tag
git commit -am "release: v0.3.44"
git tag -a v0.3.44 -m "v0.3.44"
git push origin v_3.0.52 v0.3.44

# 3. Τα αρχεία και το checksum (η έκδοση προέρχεται από το tag)
ARTEX_INSBHRS_BUILD_VERSION=0.3.44 ./build.sh --release
#    → dist/artex-insbhrs-0.3.44-<os>-<arch>.zip και dist/SHA256SUMS

# 4. Οι τρεις εικόνες
docker build -t ibsoft/artex-insbhrs:v0.3.44 .
docker build -f Dockerfile.gateway -t ibsoft/artex-insbhrs-gateway:v0.3.44 .
docker build -f Dockerfile.sandbox -t ibsoft/artex-insbhrs-sandbox:v0.3.44 .
docker push ibsoft/artex-insbhrs:v0.3.44
docker push ibsoft/artex-insbhrs-gateway:v0.3.44
docker push ibsoft/artex-insbhrs-sandbox:v0.3.44

# 5. Τα assets του release
gh release create v0.3.44 dist/artex-insbhrs-0.3.44-*.zip dist/SHA256SUMS
```

> Η ενημέρωση μέσα στην εφαρμογή αναζητά το asset με το όνομα `artex-insbhrs-<version>-<os>-<arch>.zip`, και το αρχείο του release πρέπει να περιέχει τον κατάλογο `skills/` — η εικόνα του sandbox δεν αρκεί από μόνη της.

---

## 5. Διαμόρφωση

### 5.1 `config.json`

Αντιγράψτε το `config.example.json` ως `config.json` στη ρίζα του έργου ή δείξτε το `ARTEX_INSBHRS_CONFIG` σε άλλη διαδρομή. Το αρχείο περιέχει μόνο τη σύνδεση της βάσης και τον κατάλογο των skills — όλα τα υπόλοιπα είναι μεταβλητές περιβάλλοντος ή ρυθμίσεις στο UI.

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

Ή χρησιμοποιήστε ένα ενιαίο DSN αντί των επιμέρους πεδίων:

```json
{
  "database": {
    "dsn": "postgres://user:pass@db.example.com:5432/artex-insbhrs?sslmode=require"
  }
}
```

Προτεραιότητα: μεταβλητή περιβάλλοντος `ARTEX_INSBHRS_PG_DSN` → η καταχώριση `database` του `config.json`. Τα επιμέρους πεδία αγνοούνται όταν το `dsn` δεν είναι κενό.

### 5.2 Μεταβλητές περιβάλλοντος

| Μεταβλητή | Περιγραφή |
| --- | --- |
| `ARTEX_INSBHRS_CONFIG` | Διαδρομή του αρχείου διαμόρφωσης (προεπιλογή `config.json`) |
| `ARTEX_INSBHRS_PG_DSN` | PostgreSQL DSN· παρακαμπτει το `config.json` |
| `ARTEX_INSBHRS_SKILL_DIR` | Ρίζα των skills· παρακαμπτει το `config.json` |
| `ARTEX_INSBHRS_HOST_DATA_DIR` | Απόλυτη διαδρομή στον host του καταλόγου δεδομένων (Docker) |
| `ARTEX_INSBHRS_SANDBOX_MODE` | `docker` ή `local` |
| `ARTEX_INSBHRS_SANDBOX_NETWORK` / `_IMAGE` / `_RUNTIME` / `_DNS` | Γέφυρα, εικόνα, runtime και DNS του sandbox |
| `ARTEX_INSBHRS_SANDBOX_USER` | UID:GID των container του sandbox |
| `ARTEX_INSBHRS_SANDBOX_ALLOW_NET_RAW` | Επιτρέπει ακατέργαστα probes SYN/UDP/ICMP μέσα στο sandbox |
| `ARTEX_INSBHRS_SANDBOX_TRANSPARENT` | Δρομολόγηση της ακατέργαστης κίνησης του sandbox μέσω του gateway |
| `ARTEX_INSBHRS_SANDBOX_MEMORY_MB` / `_CPUS` / `_PIDS_LIMIT` / `_SHM_MB` | Όρια ανά container sandbox |
| `ARTEX_INSBHRS_SANDBOX_AUTO_STOP` / `_SESSION_IDLE_MIN` | Πολιτική τερματισμού αδρανών |
| `ARTEX_INSBHRS_MEMORY_LIMIT` / `_PIDS_LIMIT` | Όρια του container του επιπέδου ελέγχου |
| `ARTEX_INSBHRS_TOOL_MEMORY_LIMIT_MB` / `_TOOL_TIMEOUT_S` / `_TOOL_PIDS_LIMIT` | Όρια εργαλείων ανά εντολή |
| `ARTEX_INSBHRS_TOOL_CGROUP_PARENT` | Γονικό cgroup για τις παραχωρημένες υποομάδες εργαλείων |
| `ARTEX_INSBHRS_GATEWAY_TOKEN` | Κοινό μυστικό με το διαφανές gateway |
| `ARTEX_INSBHRS_DOCKER_PROXY_TOKEN` | Κοινό μυστικό με τον socket proxy |
| `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE` | Αποκλεισμός ιδιωτικών περιοχών στον διαμεσολαβητή καταγραφής |
| `ARTEX_INSBHRS_PROXY_PROTECT_IPS` | LAN διευθύνσεις των οποίων οι θύρες του proxy απορρίπτονται |
| `ARTEX_INSBHRS_HTTP_USER_AGENT` | Σταθερό HTTP User-Agent |
| `ARTEX_INSBHRS_LLM_PROVIDER` / `_MODEL` / `_BASE_URL` / `_PROXY` | Προεπιλογές LLM |
| `ARTEX_INSBHRS_TAG` / `_RELEASE` / `_BUILD_VERSION` / `_BUILD_ID` | Μεταδεδομένα έκδοσης και build |
| `ARTEX_INSBHRS_SKIP_PULL` / `_SKIP_FRONTEND` / `_SKIP_NPM_CI` / `_SKIP_GIT_PULL` | Διακόπτες build και ανάπτυξης |
| `ARTEX_INSBHRS_NONINTERACTIVE` | Ποτέ ερώτηση (χρησιμοποιείται από την παράμετρο `-y` των script) |
| `ARTEX_INSBHRS_LANG` | `en` ή `zh` — η γλώσσα της εξόδου των shell script |
| `ARTEX_INSBHRS_API` | `http://localhost:8787` — το Go backend στο οποίο κάνει proxy το frontend **ανάπτυξης** το `/api` |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | Διαπιστευτήρια LLM |
| `NEXT_PUBLIC_SSE_BASE` | Μόνο κατά το build: διαφορετική origin για τη ροή συμβάντων |

### 5.3 Παράμετροι γραμμής εντολής

Το `start.sh` προωθεί τις παραμέτρους του αυτούσιες στο binary.

| Παράμετρος | Προεπιλογή | Περιγραφή |
| --- | --- | --- |
| `-addr` | `:8787` | Διεύθυνση ακρόσης HTTP του UI, του API και της ροής συμβάντων |
| `-data` | `data/` δίπλα στο εκτελέσιμο | Κατάλογος δεδομένων για τα καταστήματα SQLite |
| `-proxy` | `127.0.0.1:8788` | Διεύθυνση του διαμεσολαβητή καταγραφής κίνησης· κενό τον απενεργοποιεί |

```bash
./start.sh -addr :9000 -proxy :9001
```

### 5.4 Ρυθμίσεις στο UI

| Σελίδα | Τι ρυθμίζει |
| --- | --- |
| **System & Account** | Λογαριασμός διαχειριστή, διακομιστής MCP, HTTP Basic Auth |
| **LLM** | Πάροχοι, μοντέλα, API keys, πολιτική retry και backoff |
| **Agents** | Ενσωματωμένοι και custom πράκτορες, τα prompts, τα εργαλεία και τα triggers τους |
| **Sandbox** | Λειτουργία απομόνωσης, εικόνα, runtime, όρια ανά container |
| **Proxy** | Δεξαμενή εξόδου proxy, στρατηγική εναλλαγής, έλεγχοι υγείας |
| **Network** | Διαμεσολαβητής καταγραφής, προστασία SSRF, blacklist εξόδου |
| **Version & Updates** | Κανάλι ενημέρωσης, one-click update, στιγμιότυπα επαναφοράς |
| **Task Intelligence** | Συλλογή διαπιστευτηρίων και ευαίσθητων δεδομένων για τους πράκτορες |

Ο αριθμός των ταυτόχρονων work agents ανά εργασία ορίζεται στις **System Settings** (προεπιλογή `3`).

---

## 6. Αναβάθμιση

### 6.1 Επιλογή 1 — One-click ενημέρωση μέσα στην εφαρμογή

Η σελίδα **Version & Updates** ελέγχει το κανάλι εκδόσεων, κατεβάζει το πακέτο της πλατφόρμας, επαληθεύει το `SHA256SUMS`, κάνει smoke test του νέου binary με `-h`, τοποθετεί το `artex-insbhrs.new` και ζητά επανεκκίνηση από τον επιβλεπτή. Η διεπαφή περιμένει τη νέα έκδοση και ανανεώνεται.

- **Ασφαλής σε αποτυχία**: αποτυχία checksum ή smoke test απορρίπτει το τοποθετημένο αρχείο και συνεχίζει να τρέχει η τρέχουσα έκδοση.
- **Αυτόματη επαναφορά**: αν το νέο binary καταρρεύσει 3 φορές συνεχόμενα κατά την εκκίνηση, το προηγούμενο binary (`artex-insbhrs.old`) αποκαθίσταται αυτόματα.
- **Κουμπί επαναφοράς**: το προηγούμενο binary διατηρείται και μπορεί να επαναφερθεί από το UI. Οι αλλαγές στο σχήμα της βάσης **δεν** επαναφέρονται.
- **Docker**: η ενημέρωση μέσα στην εφαρμογή αντικαθιστά μόνο το binary του επιπέδου ελέγχου· δεν ενημερώνει τις εικόνες του gateway ή του sandbox. Η αναδημιουργία των container επαναφέρει την έκδοση της εικόνας — για πλήρη αναβάθμιση ολόκληρου του stack χρησιμοποιήστε το `./update.sh`.

> **Το κανάλι ενημέρωσης είναι σταθερή συντάκτηση κατά το build, όχι ρύθμιση.** Η πηγή των εκδόσεων βρίσκεται στο `selfupdate/github.go`:
>
> ```go
> // Repo is the release source. It is hard-coded instead of being a setting
> // because a configurable update source is a remote code execution channel for
> // anyone who can change the configuration, and a penetration testing
> // platform must not offer that hole.
> const Repo = "ibsoft/ARTEX"
> ```
>
> Ο updater κατεβάζει το `<asset-name>` από την τελευταία επίσημη έκδοση αυτού του αποθετηρίου, όπου το όνομα του asset είναι `artex-insbhrs-<version>-<os>-<arch>.zip` (το ίδιο όνομα που παράγει το `build.sh --release`). Δημοσιεύστε τα αρχεία ακριβώς με αυτά τα ονόματα, αλλιώς η ενημέρωση μέσα στην εφαρμογή δεν βρίσκει asset. Ένα build του οποίου το `ARTEX_INSBHRS_BUILD_VERSION` δεν είναι δημοσιευμένη επίσημη έκδοση απενεργοποιεί εντελώς την one-click ενημέρωση και λειτουργούν μόνο οι χειροκίνητες διαδρομές παρακάτω.

### 6.2 Επιλογή 2 — `update.sh`

```bash
./update.sh                          # διαδραστικό μενού
./update.sh --upgrade                # αναβάθμιση της ανάπτυξης με Docker (δημιουργεί στιγμιότυπο επαναφοράς)
./update.sh --rollback               # επαναφορά στο τελευταίο στιγμιότυπο
./update.sh --rollback <SNAPSHOT_ID>  # επαναφορά σε συγκεκριμένο στιγμιότυπο
./update.sh --list-snapshots         # λίστα των διαθέσιμων στιγμιότυπων
./update.sh --local                  # αναδημιουργία και ενημέρωση τοπικά με Go
```

| Επιλογή | Περιγραφή |
| --- | --- |
| `--tag <TAG>` | Ετικέτα της εικόνας-στόχου, π.χ. `v0.3.34` ή `latest` |
| `--restore-db` | Με το `--rollback`, επαναφέρει και το dump της PostgreSQL του στιγμιότυπου |
| `--no-db-backup` | Παρακάμπτει το `pg_dump` κατά τη δημιουργία στιγμιότυπου |
| `--skip-pull` | Παρακάμπτει το τράβημα των εικόνων Docker |
| `--skip-git-pull` | Παρακάμπτει το `git pull` |
| `-y`, `--yes` | Μη διαδραστική λειτουργία |
| `-h`, `--help` | Εμφάνιση της βοήθειας |

Η αναβάθμιση δημιουργεί ένα στιγμιότυπο (τα IDs των τρεχουσών εικόνων, τα tags και ένα `pg_dump` της βάσης) πριν αλλάξει οτιδήποτε, ώστε η επαναφορά να επαναφέρει την ακριβώς προηγούμενη κατάσταση.

### 6.3 Επιλογή 3 — Docker Compose (χειροκίνητα)

```bash
docker compose pull
docker compose up -d --remove-orphans
```

Το σχήμα εφαρμόζεται αιδιωτικά σε κάθε εκκίνηση (`ADD COLUMN` / `CREATE INDEX IF NOT EXISTS`), οπότε **δεν χρειάζεται χειροκίνητη μετάπτωση**· το volume `pgdata`, τα `./data` και τα `./skills` διατηρούνται στην αναβάθμιση. Παρ' όλο που συνιστάται ακόμα αντίγραφο ασφαλείας των `./data` και της PostgreSQL πριν την αναβάθμιση.

### 6.4 Επιλογή 4 — Έτοιμα binary

```bash
# Κατεβάστε και επαληθεύστε πρώτα το νέο αρχείο με το SHA256SUMS
unzip artex-insbhrs-<new-version>-linux-amd64.zip
cp -r <extracted-dir>/skills ./ && cp <extracted-dir>/artex-insbhrs ./
./start.sh
```

Κρατήστε το `config.json` και το `data/`· η βάση μετακινείται αυτόματα στην επόμενη εκκίνηση.

### 6.5 Επιλογή 5 — Από τον πηγαίο κώδικα

```bash
git pull --ff-only
cd web && npm ci && npm run build:static && cd ..
mkdir -p server/webui/dist && cp -r web/out/. server/webui/dist
CGO_ENABLED=0 go build -tags embedui -o artex-insbhrs ./cmd/artex-insbhrs
./start.sh
```

### 6.6 Μεταφορά υπάρχουσας ανάπτυξης με Docker

```yaml
# docker-compose.override.yml
services:
  artex-insbhrs:
    image: <your-registry>/artex-insbhrs:<tag>
  artex-insbhrs-gateway:
    image: <your-registry>/artex-insbhrs-gateway:<tag>
```

```bash
docker compose up -d --force-recreate
```

Το volume `pgdata` και ο κατάλογος `./data` επαναχρησιμοποιούνται, οπότε οι εργασίες και τα ευρήματα επιβιώνουν τη μεταφορά.

---

## 7. Αντίγραφο ασφαλείας και επαναφορά

### 7.1 Από το UI

Το **System Settings → Backup** δημιουργεί ένα αρχείο λήψης της βάσης, των skills και της διαμόρφωσης, και επαναφέρει ένα αρχείο που κατεβάστηκε νωρίτερα. Το αρχείο περιέχει ένα `manifest.json` με την έκδοση του μορφοτύπου και το checksum κάθε καταχώρισης· μια μη υποστηριζόμενη έκδοση απορρίπτεται με σαφές μήνυμα.

### 7.2 Από το shell

```bash
# Στιγμιότυπο της βάσης και του καταλόγου δεδομένων
docker compose exec postgres pg_dump -U artex-insbhrs artex-insbhrs > backup.sql
tar czf data-backup.tar.gz data/ skills/

# Επαναφορά
docker compose exec -T postgres psql -U artex-insbhrs -d artex-insbhrs < backup.sql
tar xzf data-backup.tar.gz
docker compose restart artex-insbhrs
```

---

## 8. Εκτέλεση ως υπηρεσία

### 8.1 systemd (τοπική ανάπτυξη)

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

Το `docker-compose.yml` δηλώνει ήδη `restart: unless-stopped`· οι υπηρεσίες επανέρχονται αυτόματα μετά από επανεκκίνηση.

---

## 9. Αντίστροφος διαμεσολαβητής (HTTPS)

Το UI και το API/SSE σερβίρονται από την ίδια θύρα (προεπιλογή `:8787`) και η ζωντανή ροή συμβάντων χρησιμοποιεί την **ίδια origin** κατά προεπιλογή, οπότε **δεν χρειάζεται διαμόρφωση του `NEXT_PUBLIC_SSE_BASE`** — εκθέστε μόνο τη θύρα 443 δημόσια και κρατήστε την 8787 στο εσωτερικό δίκτυο.

Επειδή το SSE είναι μια μεγάλης διάρκειας σύνδεση με συνεχείς pushes, ο αντίστροφος διαμεσολαβητής **πρέπει να απενεργοποιήσει το buffering**· διαφορετικά ο browser συνδέεται αλλά δεν λαμβάνει ποτέ τα συμβάντα (η ροή δραστηριότητας περιστρέφεται για πάντα).

```nginx
server {
    listen 443 ssl;
    server_name your.domain.com;
    # ssl_certificate / ssl_certificate_key ...

    location / {
        proxy_pass http://127.0.0.1:8787;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Essential for SSE: no buffering, long timeout, HTTP/1.1
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 3600s;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
    }

    # One-click backup / restore: allow large streaming uploads and downloads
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

> Το `NEXT_PUBLIC_SSE_BASE` χρειάζεται μόνο όταν η ροή συμβάντων πρέπει να χρησιμοποιεί διαφορετική origin από τις σελίδες. Παγιδεύεται στο static bundle κατά το build και **δεν έχει κανένα αποτέλεσμα κατά την εκτέλεση του container**.

---

## 10. HTTP Basic Auth

Στις **System Settings → HTTP Basic Auth**, εισάγετε ένα ειδικό όνομα χρήστη και κωδικό, ενεργοποιήστε το **Enable access protection** και πατήστε **Save access protection**. Είναι **απενεργοποιημένο** από προεπιλογή και ισχύει αμέσως, χωρίς επανεκκίνηση.

- Ο κωδικός πρέπει να είναι 8–72 byte· το όνομα χρήστη δεν πρέπει να περιέχει άνω-κάτω τελεία.
- Οι επισκέπτες συμπληρώνουν πρώτα το εγγενές prompt του browser και έπειτα φτάνουν στη σελίδα σύνδεσης του ARTEX-InsBhrs. Οι σελίδες, τα static assets και τα API προστατεύονται όλα — εξαίρεση το `/mcp`, το οποίο δεν περνά από το Basic Auth (δείτε [Διακομιστής MCP](#11-διακομιστής-mcp)).
- Το `GET /api/health` απαιτεί επίσης Basic Auth και επιστρέφει `401` όταν δεν είναι αυθεντικοποιημένο· αφού περάσει επιστρέφει μόνο `{"ok":true}`, χωρίς να εκθέτει ούτε το όνομα της εφαρμογής ούτε την έκδοση. Η έκδοση δίνεται από το `/api/version`, που απαιτεί το JWT του διαχειριστή.
- Το cookie επιβεβαίωσης είναι HttpOnly, ισχύει 12 ώρες και είναι συμβατό με το υπάρχον JWT και το SSE. Η αποθήκευση της διαμόρφωσης ακυρώνει τα cookies επιβεβαίωσης των άλλων browser.
- Το realm μιας μη αυθεντικοποιημένης αίτησης είναι το γενικό `Restricted`.
- Χρησιμοποιήστε HTTPS σε οποιαδήποτε δημόσια ανάπτυξη.

Αν ξεχάσετε τον κωδικό, απενεργοποιήστε την προστασία απευθείας στη βάση και επανεκκινήστε:

```sql
UPDATE settings
SET value = jsonb_set(value::jsonb, '{enabled}', 'false'::jsonb)::text,
    updated_at = now()
WHERE key = 'auth.http_basic';
```

---

## 11. Διακομιστής MCP

Το ARTEX-InsBhrs μπορεί να εκθέτει ένα MCP endpoint ώστε εξωτερικοί πράκτορες (προσωπικοί βοηθοί, bots, …) να επιθεωρούν τις εργασίες και τα ευρήματα, να δημιουργούν εργασίες και να κάνουν pause ή resume.

> Η σελίδα **System → MCP** διαχειρίζεται τους *εξωτερικούς* MCP servers που καλούν οι δικοί τους πράκτορες· αυτή η ενότητα περιγράφει το endpoint που *εκθέτει* το ARTEX-InsBhrs.

### Ενεργοποίηση και σύνδεση

1. Ενεργοποιήστε τον διακόπτη στις **System Settings → System & Account → MCP Server**. Είναι απενεργοποιημένος από προεπιλογή· όσο είναι κλειστός, το `/mcp` επιστρέφει 404.
2. Στο ίδιο σημείο, πατήστε «new token» και επιλέξτε τα δικαιώματα. Το token εμφανίζεται μόνο μία φορά.
3. Διαμορφώστε το στον πράκτορά σας:

| Πεδίο | Τιμή |
| --- | --- |
| URL | `https://<your-address>/mcp` |
| Μεταφορά | Streamable HTTP (stateless, μόνο `application/json`, χωρίς SSE, χωρίς stdio) |
| Auth | Header `Authorization: Bearer artex_insbhrs_mcp_...` |

```bash
curl -s https://artex-insbhrs.example.com/mcp \
  -H 'Authorization: Bearer artex_insbhrs_mcp_xxx' -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

### Δικαιώματα

| Scope | Εργαλεία | Περιγραφή |
| --- | --- | --- |
| `read` | `list_tasks` | Λίστα εργασιών, με φίλτρα `company_id`, `category_id`, `status` |
| `read` | `get_task` | Κατάσταση, χρόνος εκτέλεσης, ολοκληρωμένοι στόχοι και ευρήματα μίας εργασίας |
| `read` | `get_task_graph` | Η εικόνα του exploration graph της εργασίας |
| `read` | `list_task_findings` | Τα επιβεβαιωμένα ευρήματα της εργασίας |
| `read` | `list_companies` / `list_task_categories` / `list_llm_profiles` | Οι εταιρείες, οι κατηγορίες και οι διαμορφώσεις μοντέλων που είναι διαθέσιμες κατά τη δημιουργία εργασίας |
| `task:create` | `spawn_task` | Δημιουργία και εκκίνηση εργασίας |
| `task:control` | `pause_task` / `resume_task` / `add_task_hint` | Παύση, συνέχιση ή υπόδειξη σε εργασία |

Ποτέ δεν εκτίθενται: δημιουργία ή τροποποίηση custom tools, MCP servers και skills, ανάγνωση ή εγγραφή αρχείων του workspace, τα κλειδιά LLM και οι ρυθμίσεις του συστήματος.

### Λίστα επιτρεπόμενων πηγών και έλεγχος

Η **λίστα επιτρεπόμενων πηγών** της κάρτας MCP Server δέχεται μία IP ή CIDR ανά γραμμή· όταν είναι κενή δεν περιορίζεται η πηγή. Ο έλεγχος γίνεται **πριν** από το token. Πίσω από αντίστροφο διαμεσολαβητή, ορίστε τη διεύθυνση του proxy στις **trusted proxies**, ώστε να χρησιμοποιείται η πραγματική πηγή από το `X-Forwarded-For`.

Κάθε κλήση καταγράφεται — το token, το εργαλείο, τα ορίσματα, το αποτέλεσμα, την πηγή και τον χρόνο, συμπεριλαμβανομένων των κλήσεων που απορρίφθηκαν λόγω έλλειψης δικαιωμάτων — στο **Call Audit** της σελίδας ρυθμίσεων (οι 20.000 πιο πρόσφατες εγγραφές).

---

## 12. Ανάπτυξη

### 12.1 Τοπική εκτέλεση

```bash
# Terminal 1 — το backend
CGO_ENABLED=0 go run ./cmd/artex-insbhrs -addr :8787 -proxy 127.0.0.1:8788

# Terminal 2 — το frontend με hot reload
cd web && npm ci && npm run dev
```

Ο διακομιστής ανάπτυξης κάνει proxy του `/api` στο `127.0.0.1:8787`.

### 12.2 Tests

```bash
go test ./...                       # τα Go suites
cd web && npm run test:i18n         # τα i18n suites
cd web && npx tsc --noEmit --incremental false
cd web && npm run build:static      # το production static export
```

Τα test του πακέτου `server` χρειάζονται έναν προσβάσιμο PostgreSQL (`ARTEX_INSBHRS_PG_DSN`)· χωρίς αυτό αποτυγχάνουν με `no database configuration found`, πρόκειται για περιορισμό του περιβάλλοντος.

### 12.3 Διάταξη

| Κατάλογος | Περιεχόμενο |
| --- | --- |
| `agent/` | Ο runtime των πρακτόρων: τα εργαλεία, τα prompts, ο planner και οι workers |
| `server/` | Το HTTP API, η ροή συμβάντων, το MCP endpoint και η λογική ανάπτυξης |
| `db/` | Το σχήμα της PostgreSQL και το επίπεδο πρόσβασης στα δεδομένα |
| `intercept/` | Η παρακομπή και η ροή εγκρίσεων |
| `notify/` | Τα κανάλια ειδοποιήσεων και η απόδοση μηνυμάτων |
| `traffic/` | Ο διαμεσολαβητής καταγραφής, το κατάστημα της κίνησης και η διαχείριση των αποδείξεων |
| `internal/` | Το sandbox, ο docker proxy, ο tool guard και τα web fetch helpers |
| `web/` | Η κονσόλα Next.js |
| `skills/` | Τα bundled skills, ένας κατάλογος ανά skill με ένα `SKILL.md` |
| `scripts/` | Τα βοηθητικά script της ανάπτυξης που χρησιμοποιούνται από `install.sh` και `update.sh`, καθώς και το toolchain του sandbox (`sandbox-toolchain.sh`, `verify-sandbox-tools.sh`) |

### 12.4 Τα skills

Ο κατάλογος `skills/` περιέχει τα bundled skills, έναν κατάλογο ανά skill, με ένα `SKILL.md` και τα προαιρετικά αρχεία αναφοράς.

- Το **frontmatter** του `SKILL.md` περιέχει το `name` (υποχρεωτικό), το `description` (υποχρεωτικό) και τα προαιρετικά `license`, `when_to_use`, `mcps` και **`compatibility`**.
- Το πεδίο **`compatibility`** δηλώνει το περιβάλλονο που χρειάζεται η ροή εργασίας. Το container του sandbox είναι Linux, οπότε ένα skill που καλεί `Rubeus.exe`, `SharpHound.exe`, `Certify.exe`, `pe-sieve64.exe`, `winPEASx64.exe`, `PowerUp.ps1`, `Seatbelt.exe`, `PrintSpoofer.exe`, `accesschk.exe` ή το client του WeChat σημειώνεται ως `Windows-only host` ή `Mixed` — στην περίπτωση *Mixed* αναφέρεται το κομμάτι που τρέχει στο sandbox. Η κονσόλα δείχνει το πεδίο στη σελίδα του skill.
- Η **έκδοση** του set βρίσκεται στο `skills/VERSION`· η εικόνα του sandbox την καταγράφει στο `/opt/artex-tools/VERSIONS.txt`, ώστε να είναι ορατή κάθε απόκλιση ανάμεσα στα mounted skills και στο toolchain της εικόνας.
- Οι **οδηγίες** είναι στα αγγλικά. Η έξοδος του AI, τα prompts και η ακατέργαστη έξοδος των εργαλείων μένουν αυτούσιες· μεταφράζεται μόνο το σταθερό κείμενο της διεπαφής.

---

## 13. Αντιμετώπιση προβλημάτων

| Σύμπτωμα | Αιτία και λύση |
| --- | --- |
| Η `8787` δεν αποκρίνεται μετά το `docker compose up -d` | Το container περιμένει την PostgreSQL. Ελέγξτε το `docker compose logs postgres` και βεβαιωθείτε ότι το `POSTGRES_PASSWORD` έχει οριστεί στο `.env`. |
| Η κονσόλα ανοίγει αλλά κάθε εργασία αποτυγχάνει αμέσως | Δεν υπάρχουν διαπιστευτήρια LLM. Ορίστε `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` ή διαμορφώστε τον πάροχο στο **System → LLM**. |
| Σφάλματα `ARTEX_INSBHRS_HOST_DATA_DIR` | Πρέπει να είναι απόλυτη διαδρομή στον host, προς τον κατάλογο `data` του checkout. |
| Τα container του sandbox δεν βλέπουν δίκτυο | Το διαφανές gateway δεν τρέχει. Ελέγξτε το `docker compose logs artex-insbhrs-gateway` και ότι το `ARTEX_INSBHRS_GATEWAY_TOKEN` είναι ίδιο και στις δύο πλευρές. |
| `403` από τον διαμεσολαβητή καταγραφής | Η προστασία SSRF μπλόκαρε τον στόχο. Κρατήστε `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE=false` για εσωτερικό penetration testing. |
| Ο browser συνδέεται αλλά η ροή δραστηριότητας δεν ενημερώνεται | Ο αντίστροφος διαμεσολαβητής κάνει buffering. Βάλτε `proxy_buffering off;` — δείτε [Αντίστροφος διαμεσολαβητής](#9-αντίστροφος-διαμεσολαβητής-https). |
| Η αναβάθμιση δεν ξεκινά το νέο binary | Χρειάζεται το script επιβλεπτή. Εκτελέστε το `start.sh` / `start.bat`, όχι το binary απευθείας. |
| Η one-click ενημέρωση δεν βρίσκει έκδοση | Η πηγή εκδόσεων είναι η σταθερή `Repo` στο `selfupdate/github.go` και το όνομα του asset πρέπει να ταιριάζει με αυτό που δημοσιεύτηκε (`artex-insbhrs-<version>-<os>-<arch>.zip`). Ένα build που δεν είναι δημοσιευμένη επίσημη έκδοση απενεργοποιεί την one-click ενημέρωση. |
| Λείπει ένα εργαλείο μέσα στο sandbox | Ελέγξτε τα `/opt/artex-tools/MISSING.txt` και `/opt/artex-tools/UNAVAILABLE.txt` μέσα στην εικόνα. Ό,τι δεν αναφέρεται εκεί δεν ζητήθηκε ποτέ — προσθέστε το με τον [τρόπο προσθήκης εργαλείου](#45-η-ειόνα-του-sandbox-και-το-toolchain-της). |
| Τα skills δεν φορτώνονται στην κονσόλα | Το frontmatter του `SKILL.md` δεν είναι έγκυρο YAML. Ο parser τότε απορρίπτει σιωπηλά το name και το description του skill. |
| `no database configuration found` στα tests | Δεν έχει οριστεί το `ARTEX_INSBHRS_PG_DSN`. Δείξτε το σε μια PostgreSQL ή παραλείψτε το πακέτο `server`. |
| Η θύρα χρησιμοποιείται ήδη | Αλλάξτε το `-addr` (και αντίστοιχα το `-proxy`) ή τις δημοσιευμένες θύρες στο `docker-compose.yml`. |

---

## 14. Σημειώσεις ασφαλείας

- **Χρησιμοποιήστε HTTPS** σε κάθε ανάπτυξη που είναι προσβάσιμη από το διαδίκτυο: ο κωδικός του διαχειριστή, τα κλειδιά LLM και τα MCP tokens κινούνται σε καθαρό κείμενο μέσω απλού HTTP.
- Το **MCP endpoint παρακάμπτει το HTTP Basic Auth** και δέχεται μόνο access tokens. Περιορίστε το με τη λίστα επιτρεπόμενων πηγών και δώστε token `task:create` μόνο σε πράκτορες που εμπιστεύεστε — η δημιουργία εργασίας εκτελεί πραγματικό έλεγχο.
- Το περιεχόμενο που επιστρέφει το `/mcp` προέρχεται από τον στόχο. Είναι μη εμπιστευτή είσοδος για τον καλώντα πράκτορα και μπορεί να περιέχει prompt injection.
- Ο διαμεσολαβητής καταγραφής αποκλείει από προεπιλογή το loopback, τα cloud metadata και τις διευθύνσεις της ίδιας της πλατφόρμας· το `ARTEX_INSBHRS_PROXY_BLOCK_PRIVATE=true` επεκτείνει αυτό και στις υπόλοιπες ιδιωτικές περιοχές.
- Τα container του sandbox τρέχουν ως non-root με περιορισμένο cgroup, no-new-privileges και καθαρισμένα set bits SUID/SGID. Το `ARTEX_INSBHRS_SANDBOX_ALLOW_NET_RAW` ελέγχει τη δυνατότητα raw socket.
- Το κλειδί υπογραφής JWT δημιουργείται κατά την εκτέλεση στη ρίζα του έργου και δεν γίνεται ποτέ commit.

---

## 15. Άδεια χρήσης και αποποίηση

### Άδεια ανοιχτού κώδικα

Το έργο είναι fork του [Autumn-27/ARTEX](https://github.com/Autumn-27/ARTEX), διατηρεί το αρχικό ιστορικό commits και την αναφορά στα δικαιώματα του upstream, και συντηρείται από την [ChainReactors](https://www.chainreactors.ai). Για προσωπική μάθηση και εκπαιδευτική έρευνα διατίθεται με τη **GNU Affero General Public License v3.0 (AGPL-3.0)**· δείτε το αρχείο [LICENSE](LICENSE) στη ρίζα του αποθετηρίου για τους πλήρεις όρους.

Όποιος επιθυμεί μπορεί ελεύθερα να χρησιμοποιεί, να τροποποιεί και να διανέμει το έργο, αλλά **τα παράγωγα έργα πρέπει επίσης να είναι ανοιχτά κάτω από την AGPL-3.0**. Συγκεκριμένα, **αν τροποποιήσετε το έργο και το διαθέσετε σε χρήστες μέσω δικτύου (π.χ. ως διαδικτυακή υπηρεσία), πρέπει επίσης να δημοσιεύσετε το αντίστοιχο πλήρες πηγαίο κώδικα**.

**Εμπορική χρήση και συνεργασίες**: για χρήση σε εμπορικό ή κλειστό περιβάλλον χωρίς τις υποχρεώσεις AGPL-3.0, επικοινωνήστε με [business@chainreactors.ai](mailto:business@chainreactors.ai) για εμπορική άδεια ή συζήτηση συνεργασίας.

**Δήλωση συνεισφοράς**: με την υποβολή ενός Pull Request συμφωνείτε ότι οι συνεισφορές σας μπορούν να χρησιμοποιηθούν τόσο υπό την AGPL-3.0 όσο και υπό την εμπορική άδεια του έργου.

> ⚠️ **Σημαντική σημείωση**: η ίδια η άδεια ανοιχτού κώδικα δεν περιορίζει τον τομέα χρήσης. Οι «περιορισμοί χρήσης» και η «αποποίηση» παρακάτω είναι πρόσθετες συμφωνίες και επίσημη διακήρυξη των συγγραφέων προς τους χρήστες· πρέπει να τηρείτε αυστηρά.
>
> **Το ARTEX-InsBhrs προορίζεται μόνο για προσωπική μάθηση, μελέτη κώδικα και τοπική τεχνική επαλήθευση, και δεν πρέπει να χρησιμοποιείται για πραγματικές δοκιμές σε οποιοδήποτε διαδικτυακό σύστημα ή ιστοτόπο.**

### Επιτρεπόμενη χρήση

- Μόνο για **ανάγνωση, μάθηση και μελέτη του πηγαίου κώδικα** του έργου και για την επαλήθευση τεχνικών αρχών σε **τοπικά απομονωμένο περιβάλλον**·
- Κατάλληλο για προσωπική μάθηση, ακαδημαϊκή έρευνα, code review και άλλες μη επιθετικές χρήσεις.

### Απαγορευμένη συμπεριφορά

- **Απαγορεύεται ρητά η χρήση του εργαλείου για scan, probe, exploit ή επίθεση σε οποιονδήποτε ιστοτόπο, διαδικτυακή υπηρεσία ή δικτυωμένο σύστημα** (ανεξάρτητα από το αν έχει ληφθεί άδεια ή αν πρόκειται για δικό σας περιουσιακό στοιχείο)·
- Απαγορεύεται ρητά η χρήση του για πραγματικό penetration testing, adversarial exercise ή περιβάλλον production·
- Απαγορεύεται ρητά η χρήση του για παράνομη διείσδυση, κλοπή δεδομένων, ransomware, denial of service ή οποιαδήποτε άλλη καταστροφική ή εγκληματική δράση·
- Απαγορεύεται ρητά η χρήση του κατά παράβαση των νόμων και των κανονισμών της χώρας/περιοχής σας.

### Συμμόρφωση με τη νομοθεσία

Ο χρήστης οφείλει να συμμορφώνεται μόνος του με όλους τους νόμους και τους κανονισμούς της χώρας/περιοχής του σχετικά με την κυβερνοασφάλεια, την προστασία δεδομένων και το ηλεκτρονικό έγκλημα (στην ηπειρωτική Κίνα αυτό περιλαμβάνει, μεταξύ άλλων, τον Νόμο για την Ασφάλεια στον Κυβερνοχώρο, τον Νόμο για την Ασφάλεια Δεδομένων, τον Νόμο για την Προστασία Προσωπικών Δεδομένων και τις σχετικές δικαστικές διερμηνείες). **Όλες οι νομικές ευθύνες και οι συνέπειες που απορρέουν από τη χρήση του εργαλείου βαρύνουν αποκλειστικά τον χρήστη.**

### Αποποίηση

Το έργο παρέχεται «ως έχει», χωρίς οποιαδήποτε ρητή ή σιωπηρή εγγύηση. Οι συγγραφείς και οι συντελεστές δεν ευθύνονται για οποιαδήποτε άμεση ή έμμεση ζημιά, απώλεια δεδομένων, βλάβη του συστήματος ή νομική διαφορά που προκαλείται από τη χρήση του εργαλείου (ανεξάρτητα από το αν ο τρόπος χρήσης είναι ορθός). **Η λήψη, η εγκατάσταση ή η χρήση του έργου σημαίνει ότι έχετε διαβάσει, κατανοήσει και αποδεχτεί όλους τους παραπάνω όρους.**
