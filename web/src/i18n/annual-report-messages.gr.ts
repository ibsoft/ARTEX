// Greek translations for annual-report-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const annualReportMessagesGr = {
  "annual.topbarButton": "Περίληψη 2026", // 2026 Wrapped
  "annual.topbarTitle": "Άνοιγμα της ετήσιας αναφοράς “Περίληψη 2026” του ARTEX-InsBhrs", // Open 2026 ARTEX-InsBhrs Annual Wrapped Report
  "annual.badge": "{{year}} ΠΕΡΙΛΗΨΗ", // {{year}} WRAPPED
  "annual.countOnlyBadge": "Μόνο μετρήσεις · Μηδενικά ευαίσθητα δεδομένα", // Count-Only · Zero Sensitive Info
  "annual.loading": "Συγκέντρωση της σύνοψής σας για το {{year}}…", // Aggregating your {{year}} recap…
  "annual.loadError": "Η φόρτωση της ετήσιας αναφοράς απέτυχε", // Failed to load annual report
  "annual.emptyTitle": "Δεν έχει καταγραφεί ακόμη δραστηριότητα το {{year}}", // No activity recorded in {{year}} yet
  "annual.emptyDesc": "Εκτελέστε την πρώτη εργασία, συνομιλία ή ανακάλυψη ευρήματος για να ξεκλειδώσετε την ετήσια σύνοψη και τη διαμοιραζόμενη κάρτα σας.", // Run your first task, chat session, or finding discovery to unlock your yearly recap and shareable card.
  "annual.prev": "Πίσω", // Back
  "annual.next": "Επόμενο", // Next
  "annual.start": "Αποκάλυψη {{year}}", // Unwrap {{year}}
  "annual.remindLater": "Υπενθύμιση αργότερα", // Remind me later
  "annual.markSeen": "Τέλος και επισήμανση ως αναγνωσμένο", // Done & Mark Read
  "annual.refresh": "Ανανέωση", // Refresh
  "annual.refreshing": "Ανανέωση…", // Refreshing…
  "annual.close": "Κλείσιμο", // Close

  // Screen titles
  "annual.step.cover": "Εξώφυλλο", // Cover
  "annual.step.findings": "Ευρήματα", // Findings
  "annual.step.streak": "Σειρά", // Streak
  "annual.step.month": "Καλύτερος μήνας", // Best Month
  "annual.step.explore": "Εξερεύνηση", // Exploration
  "annual.step.arsenal": "Οπλοστάσιο AI", // AI Arsenal
  "annual.step.rank": "Κατάταξη & Κατηγορία", // Rank & Class
  "annual.step.share": "Αποθήκευση κάρτας", // Save Card

  // Cover
  "annual.cover.hero": "Το {{year}} μου", // My {{year}}
  "annual.cover.subtitle": "Η σύνοψη επιχειρησιακής δραστηριότητας του {{year}} μου, βασισμένη μόνο σε μετρήσεις, με το ARTEX-InsBhrs (μηδενικούς τομείς, IP, ονόματα εταιρειών ή στοιχεία στόχων).", // Your count-only {{year}} operational recap with ARTEX-InsBhrs (zero domains, IPs, company names, or target details).
  "annual.cover.activeDays": "{{count}} ενεργές ημέρες", // {{count}} active days
  "annual.cover.firstDay": "Πρώτη δραστηριότητα: {{date}}", // First activity: {{date}}
  "annual.cover.heatmapLabel": "Θερμοκάρτι γραφήματος της ετήσιας δραστηριότητας (μόνο ημερήσιοι αριθμοί)", // Yearly activity heatmap (daily counts only)

  // Findings screen
  "annual.findings.eyebrow": "ΤΡΩΤΟΤΗΤΕΣ", // VULNERABILITIES
  "annual.findings.headline": "Συνολικές τρωτότητες που ανακαλύφθηκαν", // Total vulnerabilities discovered
  "annual.findings.critical": "Κρίσιμη", // Critical
  "annual.findings.high": "Υψηλή", // High
  "annual.findings.medium": "Μεσαία", // Medium
  "annual.findings.low": "Χαμηλή", // Low
  "annual.findings.confirmed": "Επιβεβαιωμένα", // Confirmed
  "annual.findings.fixed": "Διορθωμένα", // Fixed
  "annual.findings.retests": "Επανεξετάσεις", // Retests
  "annual.findings.retestFixed": "Επιβεβαιωμένα ως διορθωμένα", // Verified Fixed
  "annual.findings.peakDay": "Ημέρα αιχμής: {{date}} ({{count}})", // Peak day: {{date}} ({{count}})
  "annual.findings.firstDate": "Πρώτο εύρημα: {{date}}", // First finding: {{date}}
  "annual.findings.monthlyBars": "Μηνιαία κατανομή ευρημάτων (Ιαν–Δεκ)", // Monthly findings distribution (Jan–Dec)

  // Streak screen
  "annual.streak.eyebrow": "ΜΕΓΙΣΤΗ ΣΕΙΡΑ", // LONGEST STREAK
  "annual.streak.daysUnit": "ημέρες στη σειρά", // days in a row
  "annual.streak.range": "Σειρά: {{start}} έως {{end}}", // Run: {{start}} to {{end}}
  "annual.streak.bestWeekday": "Ημέρα αιχμής", // Peak Weekday
  "annual.streak.peakHour": "Ώρα αιχμής", // Peak Hour
  "annual.streak.activeDays": "Ενεργές ημέρες", // Active Days
  "annual.streak.weekdayOps": "{{count}} ενέργειες", // {{count}} actions

  // Best month screen
  "annual.month.eyebrow": "ΠΙΟ ΠΑΡΑΓΩΓΙΚΟΣ ΜΗΝΑΣ", // MOST PRODUCTIVE MONTH
  "annual.month.totalOps": "{{count}} ενέργειες συνολικά αυτόν τον μήνα", // {{count}} total actions in this month
  "annual.month.findings": "Ευρήματα", // Findings
  "annual.month.tasks": "Εργασίες", // Tasks
  "annual.month.chats": "Συνομιλίες", // Conversations
  "annual.month.trend": "Τάση συνδυασμένης δραστηριότητας 12 μηνών", // 12-month combined activity trend

  // Exploration screen
  "annual.explore.eyebrow": "ΕΞΕΡΕΥΝΗΣΗ & ΚΑΛΥΨΗ", // EXPLORATION & COVERAGE
  "annual.explore.hoursUnit": "ώρες ενεργής εξερεύνησης", // active exploration hours
  "annual.explore.tasks": "Εργασίες / Ολοκληρωμένες", // Tasks / Completed
  "annual.explore.nodes": "Κόμβοι εξερεύνησης", // Exploration Nodes
  "annual.explore.assets": "Καλυφθέντα περιουσιακά στοιχεία", // Covered Assets
  "annual.explore.schedules": "Προγραμματισμένες εκτελέσεις", // Scheduled Runs
  "annual.explore.assetTypes": "Ανάλυση περιουσιακών στοιχείων ανά τύπο (μόνο μετρήσεις)", // Asset breakdown by type (counts only)

  // Arsenal screen
  "annual.arsenal.eyebrow": "ΟΠΛΟΣΤΑΣΙΟ AI & TOKENS", // AI ARSENAL & TOKENS
  "annual.arsenal.tokensHeadline": "Συνολικά token LLM που καταναλώθηκαν", // Total LLM Tokens Consumed
  "annual.arsenal.cacheHit": "{{rate}}% επιτυχία cache", // {{rate}}% cache hit
  "annual.arsenal.llmCalls": "Κλήσεις LLM", // LLM Calls
  "annual.arsenal.toolCalls": "Κλήσεις εργαλείων", // Tool Calls
  "annual.arsenal.skillCalls": "Εκτελέσεις δεξιοτήτων", // Skill Runs
  "annual.arsenal.conversations": "Συνομιλίες / Γύροι", // Chats / Turns
  "annual.arsenal.sideQuestions": "{{count}} συμπληρωματικές ερωτήσεις", // {{count}} follow-ups
  "annual.arsenal.traffic": "Καταγεγραμμένη κίνηση", // Captured Traffic
  "annual.arsenal.topTools": "Κορυφαία 5 εργαλεία", // Top 5 Tools
  "annual.arsenal.topSkills": "Κορυφαίες 5 δεξιότητες", // Top 5 Skills
  "annual.arsenal.topModels": "Κορυφαία 3 μοντέλα", // Top 3 Models

  // Rank & vuln class screen
  "annual.rank.eyebrow": "Η ΚΑΤΑΤΑΞΗ ΣΑΣ ΤΟ {{year}} & ΟΙ ΚΟΡΥΦΑΙΕΣ ΚΑΤΗΓΟΡΙΕΣ", // YOUR {{year}} RANK & TOP CLASSES
  "annual.rank.vulnClasses": "Κορυφαίες 5 κατηγορίες τρωτοτήτων (μόνο μετρήσεις ανά κατηγορία)", // Top 5 Vulnerability Classes (category counts only)
  "annual.rank.severityShare": "Κατανομή σοβαρότητας", // Severity Distribution
  "annual.rank.noClasses": "Δεν υπάρχει ακόμη ανάλυση ανά κατηγορία τρωτοτήτων", // No vulnerability class breakdown yet

  // Share Studio screen
  "annual.share.eyebrow": "ΣΤΟΥΔΙΟ ΚΑΡΤΑΣ ΔΙΑΜΟΙΡΑΣΗΣ", // SHARE CARD STUDIO
  "annual.share.styleLabel": "Στυλ κάρτας", // Card Style
  "annual.share.skin.pop": "Pop Bento", // Pop Bento
  "annual.share.skin.glass": "Glass OG", // Glass OG
  "annual.share.skin.terminal": "Terminal", // Terminal
  "annual.share.ratio.wide": "Ευρύ 16:9", // Wide 16:9
  "annual.share.ratio.story": "Story 9:16", // Story 9:16
  "annual.share.savePng": "Αποθήκευση PNG HD", // Save HD PNG
  "annual.share.saveMd": "Εξαγωγή Markdown", // Export Markdown
  "annual.share.copyMd": "Αντιγραφή σύνοψης", // Copy Summary
  "annual.share.savedPng": "Το PNG HD αποθηκεύτηκε τοπικά", // HD PNG saved locally
  "annual.share.savedMd": "Η σύνοψη σε Markdown καταβιβάστηκε", // Markdown summary downloaded
  "annual.share.copiedMd": "Η σύνοψη μόνο μετρήσεων αντιγράφηκε", // Count-only summary copied
  "annual.share.copyFailed": "Η αντιγραφή απέτυχε", // Copy failed
  "annual.share.privacyNote": "Αποδίδεται τοπικά στο πρόγραμμα περιήγησής σας, χωρίς καμία εξωτερική μεταφόρτωση και χωρίς τομείς, IP, εταιρείες ή τίτλους.", // Rendered locally in your browser with zero external uploads and zero domains, IPs, companies, or titles.

  // Personas
  "annual.persona.critical_slayer": "Εξουδιαστής κρίσιμων", // Critical Slayer
  "annual.persona.night_hunter": "Νυχτερινός κυνηγός", // Night Hunter
  "annual.persona.iron_streak": "Σιδηρένια σειρά", // Iron Streak
  "annual.persona.cache_master": "Μάστρας cache", // Cache Master
  "annual.persona.deep_explorer": "Βαθύς εξερευνητής", // Deep Explorer
  "annual.persona.arsenal_ace": "Άσος του οπλοστασίου", // Arsenal Ace
  "annual.persona.steady_operator": "Σταθερός χειριστής", // Steady Operator

  // Rank tiers
  "annual.rank.god_mode": "Λειτουργία θεού", // God Mode
  "annual.rank.elite_class": "Ελίτ τάξη", // Elite Class
  "annual.rank.ninja": "Νίντζα", // Ninja
  "annual.rank.specialist": "Ειδικός", // Specialist
  "annual.rank.rookie": "Αρχάριος", // Rookie

  // Asset types
  "annual.assetType.root_domain": "Ριζικός τομέας", // Root Domain
  "annual.assetType.subdomain": "Υποτομέας", // Subdomain
  "annual.assetType.ip": "IP", // IP
  "annual.assetType.service": "Υπηρεσία", // Service
  "annual.assetType.endpoint": "Endpoint", // Endpoint
  "annual.assetType.app": "Εφαρμογή", // App

  // Weekdays (0=Sun..6=Sat)
  "annual.weekday.0": "Κυρ", // Sun
  "annual.weekday.1": "Δευ", // Mon
  "annual.weekday.2": "Τρι", // Tue
  "annual.weekday.3": "Τετ", // Wed
  "annual.weekday.4": "Πεμ", // Thu
  "annual.weekday.5": "Παρ", // Fri
  "annual.weekday.6": "Σαβ", // Sat
} as const satisfies Record<string, string>;
