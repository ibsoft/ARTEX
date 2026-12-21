// Greek translations for notify-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const notifyMessagesGr: Record<string, string> = {
  "notify.nameRequired": "Συμπληρώστε ένα όνομα καναλιού", // Enter a channel name
  "notify.saved": "Αποθηκεύτηκε", // Saved
  "notify.added": "Το κανάλι προστέθηκε", // Channel added
  "notify.enabled": "Οι ειδοποιήσεις ενεργοποιήθηκαν", // Notifications enabled
  "notify.paused": "Οι ειδοποιήσεις τέθηκαν σε παύση", // Notifications paused
  "notify.title": "Ειδοποιήσεις", // Notifications
  "notify.description": "Στείλτε ευρήματα στο DingTalk, στο Feishu, στο WeCom και σε άλλα κανάλια. Ορίστε τον χρόνο παράδοσης και τα φίλτρα για κάθε κανάλι.", // Send findings to DingTalk, Feishu, WeCom and other channels. Set delivery timing and filters for each channel.
  "notify.masterSwitch": "Γενικός διακόπτης", // Master switch
  "notify.masterSwitchLabel": "Ενεργοποίηση ειδοποιήσεων", // Enable notifications
  "notify.channels": "Κανάλια", // Channels
  "notify.enabledTotal": "Ενεργά / σύνολο", // Enabled / total
  "notify.sentToday": "Παραδόθηκαν σήμερα", // Delivered today
  "notify.pending": "Σε αναμονή", // Pending
  "notify.failed": "Απέτυχαν", // Failed
  "notify.oldestBacklog": "Παλαιότερη σε αναμονή", // Oldest pending
  "notify.backlogWarning": "Η παράδοση ενδέχεται να έχει διακοπεί", // Delivery may be stalled
  "notify.globalSettings": "Καθολικές ρυθμίσεις", // Global settings
  "notify.baseUrl": "URL κονσόλας", // Console URL
  "notify.baseUrlHelp": "Η διεύθυνση που χρησιμοποιείται από τα κουμπιά «Προβολή λεπτομερειών» στα μηνύματα. Αφήστε το κενό για να μην εμφανίζονται τα κουμπιά.", // The address used by “View details” buttons in messages. Leave empty to omit the buttons.
  "notify.digestInterval": "Διάστημα περιλήψεων (λεπτά)", // Digest interval (minutes)
  "notify.digestIntervalHelp": "Ισχύει μόνο για κανάλια σε λειτουργία περιλήψεων.", // Applies only to channels in digest mode.
  "notify.saveGlobal": "Αποθήκευση καθολικών ρυθμίσεων", // Save global settings
  "notify.deliveries": "Ιστορικό παράδοσης", // Delivery history
  "notify.addChannel": "Προσθήκη καναλιού", // Add channel
  "notify.enable": "Ενεργοποίηση", // Enable
  "notify.delete": "Διαγραφή", // Delete
  "notify.digest": "Περίληψη", // Digest
  "notify.realtime": "Σε πραγματικό χρόνο", // Real time
  "notify.disabled": "Απενεργοποιημένο", // Disabled
  "notify.addNotificationChannel": "Προσθήκη καναλιού ειδοποιήσεων", // Add notification channel
  "notify.unlimitedSuffix": " · Χωρίς όριο ρυθμού", //  · No rate limit
  "notify.channelType": "Τύπος καναλιού", // Channel type
  "notify.channelTypeHelp": "Για να χρησιμοποιήσετε διαφορετικό τύπο καναλιού και διαπιστευτήρια, δημιουργήστε νέο κανάλι.", // To use a different channel type and credentials, create a new channel.
  "notify.channelName": "Όνομα καναλιού", // Channel name
  "notify.channelNameExample": "Αντιμετώπιση περιστατικών / Καθημερινές ενημερώσεις", // Incident response / Daily updates
  "notify.missingFields": "Η διαμόρφωση για αυτόν τον τύπο καναλιού δεν είναι διαθέσιμη ακόμη.", // Configuration for this channel type is not available yet.
  "notify.timing": "Χρόνος παράδοσης", // Delivery timing
  "notify.realtimeOption": "Σε πραγματικό χρόνο · Αποστολή κάθε ευρήματος ξεχωριστά", // Real time · Send each finding separately
  "notify.digestOption": "Περίληψη · Συνδυασμός των ευρημάτων σε κάθε διάστημα", // Digest · Combine findings at each interval
  "notify.timingHelp": "Για άμεσες ειδοποιήσεις υψηλής σοβαρότητας και τακτικές περιλήψεις, δημιουργήστε δύο κανάλια: ένα κανάλι σε πραγματικό χρόνο με όριο υψηλής σοβαρότητας και ένα κανάλι περιλήψεων χωρίς όριο σοβαρότητας.", // For immediate high-severity alerts and regular digests, create two channels: one real-time channel with a high-severity threshold and one digest channel with no severity limit.
  "notify.rateLimit": "Όριο ρυθμού (μηνύματα/λεπτό)", // Rate limit (messages/minute)
  "notify.unlimited": "0 = απεριόριστο", // 0 = unlimited
  "notify.rateHelp": "Αφήστε το κενό για να χρησιμοποιηθεί η προεπιλογή του καναλιού ή εισαγάγετε 0 για κανένα όριο. Τα μηνύματα πάνω από το όριο καθυστερούν.", // Leave empty to use the channel default, or enter 0 for no limit. Messages above the limit are delayed.
  "notify.filterRules": "Φίλτρα (αφήστε κενό για κανένα φιλτράρισμα)", // Filters (leave empty for no filtering)
  "notify.minSeverity": "Ελάχιστη σοβαρότητα", // Minimum severity
  "notify.includeTypes": "Τύποι ευρημάτων που περιλαμβάνονται", // Include finding types
  "notify.includeExample": "SQL injection\nCommand execution", // SQL injection Command execution
  "notify.includeHelp": "Μία λέξη-κλειδί ανά γραμμή. Γίνεται αντιστοίχιση υποσυμβολών χωρίς εξαιτικότητα πεζών και κεφαλαίων. Αφήστε το κενό για όλους τους τύπους.", // One keyword per line. Matches substrings without case sensitivity. Leave empty for all types.
  "notify.excludeTypes": "Τύποι ευρημάτων που εξαιρούνται", // Exclude finding types
  "notify.excludeExample": "Information disclosure", // Information disclosure
  "notify.excludeHelp": "Οι εξαιρέσεις έχουν προτεραιότητα όταν ταιριάζουν και τα δύο φίλτρα.", // Exclusions take priority when both filters match.
  "notify.taskIds": "Περιορισμός στα ID εργασιών", // Restrict to task IDs
  "notify.assetIds": "Περιορισμός στα ID περιουσιακών στοιχείων", // Restrict to asset IDs
  "notify.idsHelp": "Αφήστε κενά τα ID εργασιών και περιουσιακών στοιχείων για κανένα περιορισμό. Διαφορετικά, τα ευρήματα πρέπει να ταιριάζουν με τα συγκεκριμένα ID.", // Leave task and asset IDs empty for no restriction. Otherwise, findings must match the specified IDs.
  "notify.statusChangesLabel": "Λήψη αλλαγών κατάστασης", // Receive status changes
  "notify.statusChangesHelp": "Ειδοποιείστε και όταν αλλάζει η κατάσταση επίλυσης ενός ευρήματος (μόνο σε λειτουργία πραγματικού χρόνου)", // Also notify when a finding’s resolution status changes (real-time mode only)
  "notify.enableChannel": "Ενεργοποίηση αυτού του καναλιού", // Enable this channel
  "notify.save": "Αποθήκευση", // Save
  "notify.add": "Προσθήκη", // Add
  "notify.test": "Αποστολή μηνύματος δοκιμής", // Send test message
  "notify.withStatusChanges": "Περιλαμβάνει αλλαγές κατάστασης", // Includes status changes
  "notify.allFindings": "Όλα τα ευρήματα", // All findings
  "notify.kinds.dingtalk": "DingTalk", // DingTalk
  "notify.kinds.feishu": "Feishu", // Feishu
  "notify.kinds.wecom": "WeCom", // WeCom
  "notify.kinds.webhook": "Γενικό webhook", // Generic webhook
  "notify.kinds.email": "Email", // Email
  "notify.fields.webhook": "URL webhook", // Webhook URL
  "notify.fields.signingSecret": "Κλειδί υπογραφής", // Signing secret
  "notify.fields.dingtalkSecretHelp": "Συμπληρώστε το όταν το bot χρησιμοποιεί ασφάλεια υπογραφής. Αφήστε το κενό για προσαρμοσμένες λέξεις-κλειδιά ή όταν δεν υπάρχει ρύθμιση ασφαλείας.", // Enter when the bot uses signing security. Leave empty for custom keywords or no security setting.
  "notify.fields.verificationSecret": "Κλειδί επαλήθευσης υπογραφής", // Signature verification secret
  "notify.fields.feishuSecretHelp": "Συμπληρώστε το όταν η επαλήθευση υπογραφής είναι ενεργοποιημένη για το bot· διαφορετικά αφήστε το κενό.", // Enter when signature verification is enabled for the bot; otherwise leave empty.
  "notify.fields.targetUrl": "URL στόχου", // Target URL
  "notify.fields.method": "Μέθοδος αιτήματος", // Request method
  "notify.fields.post": "POST (με σώμα)", // POST (with body)
  "notify.fields.put": "PUT (με σώμα)", // PUT (with body)
  "notify.fields.patch": "PATCH (με σώμα)", // PATCH (with body)
  "notify.fields.get": "GET (χωρίς σώμα)", // GET (without body)
  "notify.fields.headers": "Προσαρμοσμένες κεφαλίδες", // Custom headers
  "notify.fields.headersHelp": "Μία εγγραφή KEY=VALUE ανά γραμμή, για παράδειγμα Authorization=Bearer xxx", // One KEY=VALUE per line, for example Authorization=Bearer xxx
  "notify.fields.bodyTemplate": "Πρότυπο σώματος", // Body template
  "notify.fields.apiUrl": "URL API", // API URL
  "notify.fields.apiUrlHelp": "Αφήστε το κενό για να χρησιμοποιηθεί το επίσημο API ή εισαγάγετε προσαρμοσμένη διεύθυνση proxy του Bot API.", // Leave empty to use the official API, or enter a custom Bot API proxy URL.
  "notify.fields.smtpHost": "Διακομιστής SMTP", // SMTP server
  "notify.fields.port": "Θύρα", // Port
  "notify.fields.portHelp": "Η θύρα 587 χρησιμοποιεί STARTTLS· ενεργοποιήστε το implicit TLS για τη θύρα 465.", // Port 587 uses STARTTLS; enable implicit TLS for port 465.
  "notify.fields.username": "Όνομα χρήστη", // Username
  "notify.fields.password": "Κωδικός πρόσβασης / κωδικός εφαρμογής", // Password / app password
  "notify.fields.from": "Αποστολέας", // Sender
  "notify.fields.to": "Παραλήπτες", // Recipients
  "notify.fields.toHelp": "Χωρίστε τις πολλαπλές διευθύνσεις με κόμματα", // Separate multiple addresses with commas
  "notify.fields.tls": "Implicit TLS", // Implicit TLS
  "notify.fields.tlsHelp": "Ενεργοποιήστε το για τη θύρα 465· αφήστε το απενεργοποιημένο για τη θύρα 587 (το STARTTLS είναι αυτόματο).", // Enable for port 465; keep disabled for port 587 (STARTTLS is automatic).
  "notify.severity.any": "Οποιαδήποτε σοβαρότητα", // Any severity
  "notify.severity.low": "Χαμηλή και πάνω", // Low and above
  "notify.severity.medium": "Μεσαία και πάνω", // Medium and above
  "notify.severity.high": "Υψηλή και πάνω", // High and above
  "notify.severity.critical": "Μόνο κρίσιμη", // Critical only
  "notify.requeued": "Επαναφορά σε αναμονή", // Queued again
  "notify.allChannels": "Όλα τα κανάλια", // All channels
  "notify.allStates": "Όλες οι καταστάσεις", // All statuses
  "notify.refresh": "Ανανέωση", // Refresh
  "notify.time": "Ώρα", // Time
  "notify.finding": "Εύρημα", // Finding
  "notify.status": "Κατάσταση", // Status
  "notify.attempts": "Προσπάθειες", // Attempts
  "notify.error": "Σφάλμα", // Error
  "notify.loading": "Φόρτωση…", // Loading…
  "notify.emptyDeliveries": "Δεν υπάρχουν ακόμη καταγραφές παράδοσης", // No delivery records yet
  "notify.untitled": "(Χωρίς τίτλο)", // (Untitled)
  "notify.statusChanged": "Η κατάσταση άλλαξε", // Status changed
  "notify.retry": "Επανάληψη", // Retry
  "notify.previous": "Προηγούμενη σελίδα", // Previous page
  "notify.next": "Επόμενη σελίδα", // Next page
  "notify.loadMetaFailed": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων ειδοποιήσεων: {{message}}", // Could not load notification settings: {{message}}
  "notify.loadChannelsFailed": "Δεν ήταν δυνατή η φόρτωση των καναλιών: {{message}}", // Could not load channels: {{message}}
  "notify.saveFailed": "Δεν ήταν δυνατή η αποθήκευση: {{message}}", // Could not save: {{message}}
  "notify.testFailed": "Η δοκιμή απέτυχε: {{message}}", // Test failed: {{message}}
  "notify.deleteFailed": "Δεν ήταν δυνατή η διαγραφή: {{message}}", // Could not delete: {{message}}
  "notify.actionFailed": "Η ενέργεια απέτυχε: {{message}}", // Operation failed: {{message}}
  "notify.loadDeliveriesFailed": "Δεν ήταν δυνατή η φόρτωση του ιστορικού παράδοσης: {{message}}", // Could not load delivery history: {{message}}
  "notify.retryFailed": "Δεν ήταν δυνατή η επανάληψη της παράδοσης: {{message}}", // Could not retry delivery: {{message}}
  "notify.testSent": "Το μήνυμα δοκιμής στάλθηκε ({{latency}} ms). Ελέγξτε τον παραλήπτη για να επιβεβαιώσετε την παράδοση.", // Test message sent ({{latency}} ms). Check the destination to confirm delivery.
  "notify.deletedChannel": "Διαγράφηκε: {{name}}", // Deleted: {{name}}
  "notify.defaultRate_one": " · Προεπιλογή ορίου ρυθμού: {{count}} μήνυμα/λεπτό", //  · Default rate limit: {{count}} message/minute
  "notify.defaultRate_other": " · Προεπιλογή ορίου ρυθμού: {{count}} μηνύματα/λεπτό", //  · Default rate limit: {{count}} messages/minute
  "notify.maskedHint": "Αποθηκεύτηκε{{tail}} · Εισαγάγετε νέα τιμή για αντικατάσταση ή καθαρίστε την για αφαίρεση", // Saved{{tail}} · Enter a new value to replace it, or clear it to remove it
  "notify.maskedTail": " (λήγει σε {{tail}})", //  (ending in {{tail}})
  "notify.includeWords_one": "Ο τύπος ταιριάζει με {{count}} λέξη-κλειδί", // Type matches {{count}} keyword
  "notify.includeWords_other": "Ο τύπος ταιριάζει με {{count}} λέξεις-κλειδιά", // Type matches {{count}} keywords
  "notify.excludeWords_one": "Εξαιρεί {{count}} λέξη-κλειδί", // Excludes {{count}} keyword
  "notify.excludeWords_other": "Εξαιρεί {{count}} λέξεις-κλειδιά", // Excludes {{count}} keywords
  "notify.tasks_one": "{{count}} εργασία", // {{count}} task
  "notify.tasks_other": "{{count}} εργασίες", // {{count}} tasks
  "notify.assets_one": "{{count}} περιουσιακό στοιχείο", // {{count}} asset
  "notify.assets_other": "{{count}} περιουσιακά στοιχεία", // {{count}} assets
  "notify.total_one": "{{count}} καταγραφή", // {{count}} record
  "notify.total_other": "{{count}} καταγραφές", // {{count}} records
  "notify.seconds_one": "{{count}} δευτερόλεπτο", // {{count}} second
  "notify.seconds_other": "{{count}} δευτερόλεπτα", // {{count}} seconds
  "notify.minutes_one": "{{count}} λεπτό", // {{count}} minute
  "notify.minutes_other": "{{count}} λεπτά", // {{count}} minutes
  "notify.hours_one": "{{count}} ώρα", // {{count}} hour
  "notify.hours_other": "{{count}} ώρες", // {{count}} hours
  "notify.fields.bodyTemplateHelp": "Αφήστε το κενό για να χρησιμοποιηθεί το προεπιλογέμενο πρότυπο. Μεταβλητές: {{variables}}, καθώς και {{fields}} εντός του range .Items. Εισαγάγετε συμβολοσειρές με {{jsonExample}} αντί για {{rawExample}} ώστε τα εισαγωγικά στους τίτλους να μην προκαλούν σφάλμα στο JSON.", // Leave empty to use the default template. Variables: {{variables}}, plus {{fields}} within range .Items. Insert strings using {{jsonExample}} instead of {{rawExample}} so quotes in titles do not break JSON.
  "notify.runtime.invalidKind": "Μη έγκυρος τύπος καναλιού", // Invalid channel type
  "notify.runtime.nameMissing": "Το όνομα καναλιού είναι υποχρεωτικό", // Channel name is required
  "notify.runtime.emptyName": "Το όνομα καναλιού είναι υποχρεωτικό", // Channel name is required
  "notify.runtime.notFound": "Το κανάλι ειδοποιήσεων δεν βρέθηκε", // Notification channel not found
  "notify.runtime.invalidChannelId": "Μη έγκυρο ID καναλιού", // Invalid channel ID
  "notify.runtime.invalidDeliveryId": "Μη έγκυρο ID παράδοσης", // Invalid delivery ID
  "notify.runtime.invalidMode": "Μη έγκυρος τρόπος παράδοσης. Επιλέξτε realtime ή digest", // Invalid delivery mode. Choose realtime or digest
  "notify.runtime.negativeRate": "Το όριο ρυθμού δεν μπορεί να είναι αρνητικό", // Rate limit cannot be negative
  "notify.runtime.invalidMeta": "Οι ρυθμίσεις ειδοποιήσεων είναι ελλιπείς. Ανανεώστε και δοκιμάστε ξανά.", // Notification settings are incomplete. Refresh and try again.
  "notify.runtime.demoTest": "Η λειτουργία επίδειξης δεν στέλνει ειδοποιήσεις. Δοκιμάστε αυτό το κανάλι σε εγκατεστημένη εγκατάσταση.", // Demo mode does not send notifications. Test this channel in a deployed instance.
  "notify.runtime.demoRecord": "Δεν υπάρχει αντίστοιχη καταγραφή ειδοποίησης στη λειτουργία επίδειξης", // No matching notification record in demo mode
  "notify.runtime.webhookRequired": "Το URL του webhook είναι υποχρεωτικό", // Webhook URL is required
  "notify.runtime.smtpRequired": "Ο διακομιστής SMTP είναι υποχρεωτικός", // SMTP server is required
  "notify.runtime.smtpPort": "Η θύρα SMTP πρέπει να είναι μεταξύ 1 και 65535", // SMTP port must be between 1 and 65535
  "notify.runtime.senderRequired": "Η διεύθυνση του αποστολέα είναι υποχρεωτική", // Sender address is required
  "notify.runtime.recipientRequired": "Απαιτείται τουλάχιστον ένας παραλήπτης", // At least one recipient is required
  "notify.runtime.botTokenRequired": "Το token του bot είναι υποχρεωτικό", // Bot token is required
  "notify.runtime.chatIdRequired": "Το ID συνομιλίας είναι υποχρεωτικό", // Chat ID is required
  "notify.runtime.targetRequired": "Το URL στόχου είναι υποχρεωτικό", // Target URL is required
  "notify.runtime.invalidTemplateJson": "Το αποδοθέν πρότυπο σώματος δεν είναι έγκυρο JSON", // The rendered body template is not valid JSON
  "notify.runtime.hostRequired": "Το όνομα κόμβου είναι υποχρεωτικό", // Hostname is required
  "notify.runtime.redirectLimit": "Πάρα πολλές ανακατεθύνσεις", // Too many redirects
  "notify.runtime.kindOptions": "Μη έγκυρος τύπος καναλιού. Επιλέξτε: {{detail}}", // Invalid channel type. Choose: {{detail}}
  "notify.runtime.webhookInvalid": "Μη έγκυρο URL webhook: {{detail}}", // Invalid webhook URL: {{detail}}
  "notify.runtime.apiInvalid": "Μη έγκυρο URL API: {{detail}}", // Invalid API URL: {{detail}}
  "notify.runtime.targetInvalid": "Μη έγκυρο URL στόχου: {{detail}}", // Invalid target URL: {{detail}}
  "notify.runtime.templateSyntax": "Σφάλμα σύνταξης του προτύπου σώματος: {{detail}}", // Body template syntax error: {{detail}}
  "notify.runtime.templateRender": "Δεν ήταν δυνατή η απόδοση του προτύπου σώματος: {{detail}}", // Could not render body template: {{detail}}
  "notify.runtime.requestJson": "Το σώμα του αιτήματος δεν είναι έγκυρο JSON: {{detail}}", // Request body is not valid JSON: {{detail}}
};
