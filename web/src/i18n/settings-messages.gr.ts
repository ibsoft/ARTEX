// Settings display text only. API values, prompts and model output remain unchanged.
//
// Greek translations for settings-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const settingsMessagesGr = {
  "settings.workerConfigLoadFailed": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων. Ανανεώστε πριν αποθηκεύσετε τη διαμόρφωση των Worker.", // Settings could not be loaded. Refresh before saving the Worker configuration.
  "settings.choosePoolProfile": "Επιλέξτε ένα προφίλ LLM για κάθε σύνολο μοντέλων", // Select an LLM profile for every model pool
  "settings.positivePoolWorkers": "Κάθε σύνολο μοντέλων πρέπει να έχει θετικό ακέραιο αριθμό Worker", // Each model pool must have a positive whole number of Workers
  "settings.workerLimit": "Ο συνολικός αριθμός των Worker δεν μπορεί να ξεπερνά τους 50", // The total number of Workers cannot exceed 50
  "settings.duplicatePoolProfile": "Κάθε προφίλ LLM μπορεί να επιλεγεί μόνο μία φορά", // Each LLM profile can only be selected once
  "settings.workerPoolsSaved": "Τα σύνολα μοντέλων αποθηκεύτηκαν· οι εργασίες που ακολουθούν την καθολική διαμόρφωση ενημερώθηκαν αμέσως", // Model pools saved; tasks following the global configuration have been updated live
  "settings.saveFailed": "Δεν ήταν δυνατή η αποθήκευση: {{message}}", // Could not save: {{message}}
  "settings.positiveConcurrency": "Ο ταυτοχρονισμός πρέπει να είναι θετικός ακέραιος αριθμός", // Concurrency must be a positive whole number
  "settings.workersSaved": "Ο αριθμός των Worker αποθηκεύτηκε· οι εργασίες που ακολουθούν την καθολική διαμόρφωση ενημερώθηκαν αμέσως", // Worker count saved; tasks following the global configuration have been updated live
  "settings.saveFailedPrefix": "Δεν ήταν δυνατή η αποθήκευση: ", // Could not save: 
  "settings.pythonSaved": "Οι ρυθμίσεις του διερμηνέα Python αποθηκεύτηκαν", // Python interpreter settings saved
  "settings.workerConfigLocked": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων. Η διαμόρφωση των Worker είναι κλειδωμένη για την προστασία των συνόλων μοντέλων στον διακομιστή.", // Settings could not be loaded. Worker configuration is locked to protect the model pools on the server.
  "settings.screenshotsEnabled": "Ενεργοποιήθηκε το εργαλείο στιγμιότυπων προγράμματος περιήγησης", // Browser screenshot tool enabled
  "settings.screenshotsDisabled": "Απενεργοποιήθηκε το εργαλείο στιγμιότυπων προγράμματος περιήγησης", // Browser screenshot tool disabled
  "settings.timestampsEnabled": "Ενεργοποιήθηκαν οι χρονικές σημάνσεις στα στιγμιότυπα οθόνης", // Screenshot timestamps enabled
  "settings.timestampsDisabled": "Απενεργοποιήθηκαν οι χρονικές σημάνσεις στα στιγμιότυπα οθόνης", // Screenshot timestamps disabled
  "settings.opsecEnabled": "Ενεργοποιήθηκαν οι κατευθυντήριες οδηγίες OPSEC", // OPSEC guidelines enabled
  "settings.opsecDisabled": "Απενεργοποιήθηκαν οι κατευθυντήριες οδηγίες OPSEC", // OPSEC guidelines disabled
  "settings.category.system": "Σύστημα και λογαριασμός", // System and account
  "settings.category.systemHint": "Έκδοση, σύνδεση και βασικές ρυθμίσεις", // Version, sign-in and basic settings
  "settings.category.traffic": "Κίνηση και ασφάλεια", // Traffic and security
  "settings.category.trafficHint": "Κίνηση, proxy, στιγμιότυπα οθόνης και OPSEC", // Traffic, proxies, screenshots and OPSEC
  "settings.category.agent": "Συμπεριφορά των Agent", // Agent behavior
  "settings.category.agentHint": "Περιορισμοί, πληροφορίες και αυτοματοποίηση", // Constraints, intelligence and automation
  "settings.category.network": "Δίκτυο και εργαλεία", // Network and tools
  "settings.category.networkHint": "Αναζήτηση, scripts και ταυτοχρονισμός", // Search, scripts and concurrency
  "settings.category.chat": "Συνομιλία και διεπαφή", // Chat and interface
  "settings.category.chatHint": "Προτιμήσεις εισαγωγής και αλληλεπίδρασης", // Input and interaction preferences
  "settings.trafficBindingEnabled": "Ενεργοποιήθηκε η αυτόματη σύνδεση κίνησης", // Automatic traffic binding enabled
  "settings.trafficBindingDisabled": "Απενεργοποιήθηκε η αυτόματη σύνδεση κίνησης", // Automatic traffic binding disabled
  "settings.noaEnabled": "Ενεργοποιήθηκε η συμπύκνωση περιεχομένου noa· ισχύει για τις εκτελέσεις που ξεκινούν αργότερα", // noa context compaction enabled; applies to runs started afterward
  "settings.noaDisabled": "Απενεργοποιήθηκε η συμπύκνωση περιεχομένου noa· αποκαταστάθηκε η ενσωματωμένη συμπύκνωση", // noa context compaction disabled; built-in compaction restored
  "settings.webSearchSaved": "Οι ρυθμίσεις αναζήτησης στον web αποθηκεύτηκαν", // Web search settings saved
  "settings.braveKeySaved": "Το κλειδί API του Brave αποθηκεύτηκε", // Brave API key saved
  "settings.tavilyKeySaved": "Το κλειδί API του Tavily αποθηκεύτηκε", // Tavily API key saved
  "settings.deepSeekKeySaved": "Το κλειδί API του DeepSeek Search αποθηκεύτηκε", // DeepSeek Search API key saved
  "settings.searchProxySaved": "Το εξερχόμενο proxy αποθηκεύτηκε", // Outbound proxy saved
  "settings.searchProxyCleared": "Καθαρίστηκε το εξερχόμενο proxy· χρησιμοποιείται απευθείας σύνδεση", // Outbound proxy cleared; using a direct connection
  "settings.poolOverridesProxy": "Όταν το σύνολο proxy έχει καταχωρίσεις, αυτό το πεδίο εμφανίζει μόνο το ενεργό proxy. Επεξεργαστείτε ή αλλάξτε proxy στο σύνολο.", // When the proxy pool has entries, this field only shows the active proxy. Edit or switch proxies in the pool.
  "settings.globalProxySaved": "Το καθολικό proxy αποθηκεύτηκε", // Global proxy saved
  "settings.globalProxyCleared": "Καθαρίστηκε το καθολικό proxy· χρησιμοποιείται απευθείας σύνδεση", // Global proxy cleared; using a direct connection
  "settings.importLineError": "Γραμμή {{line}}: {{message}}", // Line {{line}}: {{message}}
  "settings.proxyPoolImported": "Το σύνολο proxy εισήχθη", // Proxy pool imported
  "settings.importFailedPrefix": "Δεν ήταν δυνατή η εισαγωγή: ", // Could not import: 
  "settings.invalidRotationInterval": "Το διάστημα εναλλαγής πρέπει να είναι ακέραιος αριθμός τουλάχιστον 3 δευτερολέπτων", // The rotation interval must be a whole number of at least 3 seconds
  "settings.rotationSaved": "Οι ρυθμίσεις εναλλαγής του συνόλου proxy αποθηκεύτηκαν", // Proxy pool rotation settings saved
  "settings.allProxiesTested": "Ολοκληρώθηκαν όλοι οι έλεγχοι των proxy", // All proxy tests completed
  "settings.probeFailedPrefix": "Η δοκιμή απέτυχε: ", // Probe failed: 
  "settings.updateFailedPrefix": "Η ενημέρωση απέτυχε: ", // Update failed: 
  "settings.deleteFailedPrefix": "Δεν ήταν δυνατή η διαγραφή: ", // Could not delete: 
  "settings.reconnectSaved": "Οι ρυθμίσεις επανασύνδεσης proxy αποθηκεύτηκαν", // Proxy reconnection settings saved
  "settings.probeServiceSaved": "Η υπηρεσία δοκιμής IP αποθηκεύτηκε", // IP probe service saved
  "settings.probeServiceReset": "Αποκαταστάθηκε η προεπιλεγμένη υπηρεσία δοκιμής IP", // Default IP probe service restored
  "settings.probeServiceSaveFailed": "Δεν ήταν δυνατή η αποθήκευση της υπηρεσίας δοκιμής IP: {{message}}", // Could not save IP probe service: {{message}}
  "settings.egressResult": "Εξερχόμενη IP: {{ip}}", // Outbound IP: {{ip}}
  "settings.probeSucceeded": "Η δοκιμή ολοκληρώθηκε επιτυχώς", // Probe successful
  "settings.egressFailed": "Η δοκιμή της εξερχόμενης IP απέτυχε", // Outbound IP probe failed
  "settings.egressShown": "Η εξερχόμενη IP εμφανίζεται πλέον στην κεφαλίδα", // Outbound IP is now shown in the header
  "settings.egressHidden": "Η εξερχόμενη IP είναι πλέον κρυφή από την κεφαλίδα", // Outbound IP is now hidden from the header
  "settings.egressVisibilityFailed": "Δεν ήταν δυνατή η αποθήκευση της προτίμησης IP στην κεφαλίδα: ", // Could not save header IP preference: 
  "settings.searchTestSucceeded": "Η δοκιμή αναζήτησης πέρασε · το {{backend}} επέστρεψε {{count}} αποτελέσματα", // Search test passed · {{backend}} returned {{count}} results
  "settings.searchTestFailedPrefix": "Η δοκιμή αναζήτησης απέτυχε: ", // Search test failed: 
  "settings.unknownError": "Άγνωστο σφάλμα", // Unknown error
  "settings.credentialsSaved": "Οι ρυθμίσεις επεξεργασίας διαπιστευτηρίων αποθηκεύτηκαν", // Credential processing settings saved
  "settings.title": "Ρυθμίσεις συστήματος", // System settings
  "settings.subtitle": "Καθολικοί έλεγχοι χρόνου εκτέλεσης", // Global runtime controls
  "settings.searchPlaceholder": "Αναζητήστε ρυθμίσεις, π.χ. στιγμιότυπα οθόνης, OPSEC, proxy, κίνηση", // Search settings, e.g. screenshots, OPSEC, proxies, traffic
  "settings.searchLabel": "Αναζήτηση στις ρυθμίσεις συστήματος", // Search system settings
  "settings.directory": "Κατάλογος ρυθμίσεων", // Settings directory
  "settings.categoriesLabel": "Κατηγορίες ρυθμίσεων συστήματος", // System settings categories
  "settings.searchResults": "Αποτελέσματα αναζήτησης", // Search results
  "settings.matchingSettings": "Ρυθμίσεις που αντιστοιχούν στο “{{query}}”", // Settings matching “{{query}}”
  "settings.clearSearch": "Καθαρισμός αναζήτησης", // Clear search
  "settings.keywords.update": "update version upgrade ενημέρωση έκδοση αναβάθμιση", // update version upgrade
  "settings.keywords.backup": "backup restore migrate migration export import data αντίγραφο επαναφορά μεταφορά εξαγωγή εισαγωγή δεδομένα", // backup restore migrate migration export import data
  "settings.backup.title": "Αντίγραφο ασφαλείας και μετεγκατάσταση", // Backup and migration
  "settings.backup.help": "Εξάγετε όλα τα δεδομένα (βάση δεδομένων, χώρους εργασίας εργασιών, συνεδρίες, κίνηση, αποδεικτικά, πακέτα αρχείου, πιστοποιητικό MITM και δεξιότητες) σε ένα αρχείο και, στη συνέχεια, επαναφέρετέ το σε άλλον υπολογιστή για μετεγκατάσταση.", // Export all data (database, task workspaces, sessions, traffic, evidence, archive packages, MITM certificate and skills) in one file, then restore it on another machine to migrate.
  "settings.backup.download": "Λήψη αντιγράφου ασφαλείας", // Download backup
  "settings.backup.downloadStarted": "Το αντίγραφο ασφαλείας δημιουργείται και θα ληφθεί απευθείας. Οι μεγάλες εγκαταστάσεις απαιτούν λίγο χρόνο.", // The backup is being generated and will download directly. Large installations take a while.
  "settings.backup.downloadFailedPrefix": "Δεν ήταν δυνατή η λήψη του αντιγράφου ασφαλείας: ", // Could not download backup: 
  "settings.backup.restore": "Επαναφορά από αντίγραφο ασφαλείας", // Restore from backup
  "settings.backup.uploading": "Μεταφόρτωση και επαλήθευση του αντιγράφου ασφαλείας…", // Uploading and verifying the backup…
  "settings.backup.restoreFailedPrefix": "Η επαναφορά απέτυχε: ", // Restore failed: 
  "settings.backup.confirmTitle": "Να αντικατασταθούν όλα τα τρέχοντα δεδομένα με αυτό το αντίγραφο ασφαλείας;", // Replace all current data with this backup?
  "settings.backup.confirmBody": "Οι εργασίες, οι πόροι, τα ευρήματα, οι ρυθμίσεις, τα αρχεία και η κίνηση αυτής της εγκατάστασης θα αντικατασταθούν από το περιεχόμενο του “{{name}}”. Δεν είναι δυνατή η ανάκληση. Μετά την επαλήθευση της μεταφόρτωσης, το ARTEX-InsBhrs επανεκκινείται και διακόπτει τις εργασίες που εκτελούνται αυτήν τη στιγμή· οι εργασίες του αντιγράφου που δεν ολοκληρώθηκαν ξεκινούν σε παύση αντί να συνεχίσουν αυτόματα. Λήψτε πρώτα ένα αντίγραφο ασφαλείας των τρεχουσών δεδομένων.", // Tasks, assets, findings, settings, files and traffic on this instance will be replaced by the contents of “{{name}}”. This cannot be undone. After the upload is verified, ARTEX-InsBhrs restarts and stops tasks currently running here; any unfinished tasks from the backup start paused rather than resuming automatically. Download a backup of the current data first.
  "settings.backup.cancel": "Ακύρωση", // Cancel
  "settings.backup.confirm": "Αντικατάσταση και επανεκκίνηση", // Replace and restart
  "settings.backup.restarting": "Το αντίγραφο ασφαλείας επαληθεύτηκε. Επανεκκίνηση για την επαναφορά των δεδομένων. Παρακαλούμε περιμένετε· η σελίδα θα ανανεωθεί αυτόματα…", // Backup verified. Restarting to restore data. Please wait; the page will reload automatically…
  "settings.backup.restoreTimeout": "Λήξη χρόνου αναμονής για την επανεκκίνηση της υπηρεσίας (ένα μεγάλο αντίγραφο ασφαλείας ενδέχεται να επαναφέρεται ακόμη στον διακομιστή). Ελέγξτε τα αρχεία καταγραφής του backend, ανανεώστε αργότερα ή βεβαιωθείτε ότι το ARTEX-InsBhrs ξεκίνησε με start.sh / start.bat.", // Timed out waiting for the service to restart (a large backup may still be restoring on the server). Check the backend logs, refresh later, or confirm ARTEX-InsBhrs was started with start.sh / start.bat.
  "settings.backup.lastRestoreOk": "Έγινε επαναφορά από αντίγραφο ασφαλείας στις {{time}} (έκδοση αντιγράφου {{version}}).", // Restored from a backup at {{time}} (backup version {{version}}).
  "settings.backup.lastRestoreFailed": "Η τελευταία επαναφορά απέτυχε: {{message}}", // The last restore failed: {{message}}
  "settings.backup.pending": "Ένα αντίγραφο ασφαλείας που έχει μεταφορτωθεί θα επαναφέρεται στην επόμενη επανεκκίνηση.", // An uploaded backup will be restored at the next restart.
  "settings.backup.note": "Παύση ή ολοκλήρωση των ενεργών και των υπό αναμονή εργασιών πριν από τη λήψη αντιγράφου ασφαλείας. Η επαναφορά απαιτεί την ίδια ή νεότερη έκδοση του ARTEX-InsBhrs. Ο κωδικός πρόσβασης σύνδεσης, η Basic Auth και οι ρυθμίσεις LLM μετακινούνται μαζί με τη βάση δεδομένων, οπότε συνδεθείτε αργότερα με τον κωδικό πρόσβασης της αρχικής εγκατάστασης. Οι δεξιότητες που υπάρχουν ήδη στο νέο υπολογιστή κρατούν το τοπικό αντίγραφο.", // Pause or finish active and queued tasks before downloading a backup. Restoring requires the same or a newer ARTEX-InsBhrs version. The sign-in password, Basic Auth and LLM settings move with the database, so sign in with the original instance's password afterwards. Skills that already exist on the new machine keep the local copy.
  "settings.keywords.basicAuth": "basic auth authentication sign-in login username password βασική ταυτοποίηση έλεγχος πρόσβασης σύνδεση χρήστης κωδικός", // basic auth authentication sign-in login username password
  "settings.keywords.mcpServer": "mcp server access token agent orchestration external bot audit allowlist whitelist source ip διακομιστής διακριτικό πρόσβασης εξωτερικός πράκτορας έλεγχος λίστα επιτρεπόμενων πηγή", // mcp server access token agent orchestration external bot audit allowlist whitelist source ip
  "settings.keywords.sandbox": "sandbox container isolation docker image memory cpu pids lifecycle stop prune δοχείο απομόνωση εικόνα μνήμη κύκλος ζωής διακοπή", // sandbox container isolation docker image memory cpu pids lifecycle stop prune
  "settings.proxyMovedDesc": "Το καθολικό proxy εξαγωγής, η εναλλαγή του συνόλου proxy, η μαύρη λίστα εξαγωγής και ο έλεγχος αποκλεισμών μετακινήθηκαν στη ειδική σελίδα Proxy & Egress.", // Global egress proxy, proxy pool rotation, egress blacklist and block audit have moved to the dedicated Proxy & Egress page.
  "settings.openProxyPage": "Άνοιγμα Proxy & Egress", // Open Proxy & Egress
  "settings.trafficCapture": "Καταγραφή κίνησης", // Traffic capture
  "settings.trafficCaptureHelp": "Όταν είναι ενεργοποιημένη, όλη η κίνηση HTTP των Agent καταγράφεται μέσω του proxy καταγραφής. Τα Agent λαμβάνουν τα εργαλεία traffic_search / traffic_get και τις ρυθμίσεις proxy, συμπεριλαμβανομένων των οδηγιών για το proxy.", // When enabled, all Agent HTTP traffic is recorded through the capture proxy. Agents receive traffic_search / traffic_get tools and proxy settings, including proxy instructions.
  "settings.trafficCaptureOffStart": "Όταν είναι απενεργοποιημένη (η προεπιλογή), δεν καταγράφεται κίνηση. Τα Agent ", // When disabled (the default), no traffic is recorded. Agents 
  "settings.willNot": "δεν", // do not
  "settings.trafficCaptureOffMiddle": " λαμβάνουν ρυθμίσεις proxy ή εργαλεία κίνησης, ούτε τις οδηγίες τους ", // receive proxy settings or traffic tools, and their instructions 
  "settings.doNotContain": "δεν περιλαμβάνουν", // exclude
  "settings.trafficCaptureOffEnd": " πληροφορίες για το proxy. Η αλλαγή αυτής της ρύθμισης ανακατασκευάζει αμέσως τα Agent.", // proxy information. Changing this setting immediately rebuilds the Agents.
  "settings.captureOn": "Ενεργοποιημένη · Καταγραφή κίνησης και παροχή ρυθμίσεων proxy", // Enabled · Recording traffic and providing proxy settings
  "settings.captureOff": "Απενεργοποιημένη · Χωρίς καταγραφή ή ρυθμίσεις proxy", // Disabled · No recording or proxy settings
  "settings.trafficBinding": "Αυτόματη σύνδεση κίνησης από τα Agent", // Automatic Agent traffic binding
  "settings.trafficBindingHelp": "Ενεργοποιημένη από προεπιλογή. Όταν αποθηκεύεται ένα εύρημα, το Agent αναφοράς εξετάζει τις υπάρχουσες αιτήσεις και απαντήσεις HTTP και συνδέει την κίνηση που ταιριάζει πριν γράψει την αναφορά. ", // Enabled by default. When a finding is saved, the report Agent reviews existing HTTP requests and responses and links matching traffic before writing the report. 
  "settings.trafficBindingCost": "Η εξέταση των πακέτων και οι πρόσθετες κλήσεις εργαλείων καταναλώνουν επιπλέον token.", // Reviewing packets and making extra tool calls uses additional tokens.
  "settings.trafficBindingDetails": "Οι αναφορές μπορούν να υποβληθούν και για TCP, για αιτήσεις που δεν καταγράφηκαν ή για κίνηση χωρίς αντιστοίχιση. Η ρύθμιση αυτή δεν επηρεάζει την καταγραφή κίνησης, τη χειροκίνητη σύνδεση ούτε την προβολή αποθηκευμένων αποδεικτικών. Ισχύει στον επόμενο κύκλο των Agent· η απενεργοποίησή της απορρίπτει αμέσως τις νέες αυτόματες συνδέσεις.", // Reports can still be submitted for TCP, uncaptured requests or unmatched traffic. This setting does not affect traffic capture, manual binding or viewing saved evidence. It applies on the next Agent turn; disabling it immediately rejects new automatic bindings.
  "settings.bindingOn": "Ενεργοποιημένη · Χρησιμοποιεί επιπλέον token", // Enabled · Uses additional tokens
  "settings.bindingOff": "Απενεργοποιημένη · Η χειροκίνητη σύνδεση παραμένει διαθέσιμη", // Disabled · Manual binding remains available
  "settings.browserSecurity": "Ασφάλεια προγράμματος περιήγησης και αναφοράς", // Browser and report security
  "settings.browserSecurityHelp": "Διαχειρίστε τα στιγμιότυπα οθόνης των αναφορών, τις χρονικές σημάνσεις και τις κατευθυντήριες οδηγίες OPSEC για τις αλληλεπιδράσεις με τους στόχους. Οι αλλαγές επηρεάζουν μόνο τις μελλοντικές εκτελέσεις των Agent.", // Manage report screenshots, timestamps and OPSEC guidelines for target interactions. Changes only affect subsequent Agent runs.
  "settings.browserScreenshots": "Στιγμιότυπα προγράμματος περιήγησης", // Browser screenshots
  "settings.browserScreenshotsHelp": "Το Agent αναφοράς μπορεί να χρησιμοποιεί το MCP του προγράμματος περιήγησης για να αποθηκεύσει στιγμιότυπα των βημάτων αναπαραγωγής.", // The report Agent can use the browser MCP to save screenshots of reproduction steps.
  "settings.screenshotTimestamp": "Χρονική σήμανση στιγμιότυπου οθόνης", // Screenshot timestamp
  "settings.screenshotTimestampHelp": "Εμφανίζει την ημερομηνία και την ώρα στην πάνω δεξιά γωνία των στιγμιότυπων οθόνης χωρίς να τροποποιεί το αρχικό αρχείο.", // Show the date and time in the top-right corner of screenshots without modifying the original file.
  "settings.opsec": "Κατευθυντήριες οδηγίες OPSEC", // OPSEC guidelines
  "settings.opsecHelp": "Απαιτεί από τα Agent εκτέλεσης να επαναχρησιμοποιούν χαρακτηριστικά κίνησης και προγράμματος περιήγησης, να μειώνουν τον θόρυβο των αιτήσεων και να σέβονται τις ρυθμίσεις proxy της πλατφόρμας και το εγκεκριμένο εύρος.", // Require execution Agents to reuse traffic and browser characteristics, reduce request noise, and respect platform proxy settings and authorized scope.
  "settings.globalProxy": "Καθολικό proxy", // Global proxy
  "settings.globalProxyHelp": "Ορίστε ένα κοινό εξερχόμενο proxy για την κίνηση των Agent προς τους στόχους. Αφήστε το κενό για απευθείας σύνδεση. Τα proxy της αναζήτησης στον web και των LLM ρυθμίζονται ξεχωριστά.", // Set a shared outbound proxy for Agent traffic to targets. Leave blank for a direct connection. Web search and LLM proxies are configured separately.
  "settings.proxyAddress": "Διεύθυνση proxy", // Proxy address
  "settings.globalProxyPlaceholder": "socks5://user:pass@host:1080 ή http://host:port (κενό = απευθείας)", // socks5://user:pass@host:1080 or http://host:port (blank = direct)
  "settings.save": "Αποθήκευση", // Save
  "settings.testing": "Έλεγχος…", // Testing…
  "settings.testProxy": "Έλεγχος proxy", // Test proxy
  "settings.proxyConfigured": "Ρυθμισμένο · Όλη η κίνηση προς τους στόχους χρησιμοποιεί αυτό το proxy", // Configured · All target traffic uses this proxy
  "settings.proxyUnconfigured": "Μη ρυθμισμένο · Η κίνηση προς τους στόχους συνδέεται απευθείας", // Not configured · Target traffic connects directly
  "settings.howProxyWorks": "Πώς λειτουργεί το proxy", // How the proxy works
  "settings.howProxyWorksHelp": "Με την καταγραφή κίνησης ενεργοποιημένη, αυτό το proxy βρίσκεται πριν από το proxy καταγραφής. Διαφορετικά, παρέχεται στις αιτήσεις bash / WebFetch των Agent. Υποστηρίζονται HTTP, HTTPS και SOCKS5, με προαιρετικά διαπιστευτήρια. Όταν η καταγραφή είναι απενεργοποιημένη, τα εργαλεία γραμμής εντολών πρέπει να υποστηρίζουν την ALL_PROXY για να χρησιμοποιήσουν SOCKS5· εργαλεία όπως το Python urllib ενδέχεται να μην την υποστηρίζουν. Ενεργοποιήστε την καταγραφή κίνησης για να αποφύγετε αυτόν τον περιορισμό.", // With traffic capture enabled, this proxy is upstream of the capture proxy. Otherwise, it is provided to Agent bash / WebFetch requests. HTTP, HTTPS and SOCKS5 are supported, with optional credentials. When capture is disabled, command-line tools must support ALL_PROXY to use SOCKS5; tools such as Python urllib may not support it. Enable traffic capture to avoid this limitation.
  "settings.reconnection": "Επανασύνδεση μετά από αποτυχία", // Reconnection after failure
  "settings.reconnectionHelp": "Οι εργασίες που τέθηκαν σε παύση από αποτυχία proxy επαναλαμβάνονται σύμφωνα με αυτήν την πολιτική. Μόλις εξαντληθούν όλες οι προσπάθειες, οι εργασίες παραμένουν σε παύση και μπορούν να συνεχιστούν χειροκίνητα.", // Tasks paused by a proxy failure retry according to this policy. After all attempts are exhausted, tasks remain paused and can be resumed manually.
  "settings.reconnectAttempts": "Μέγιστες προσπάθειες επανασύνδεσης", // Maximum reconnection attempts
  "settings.reconnectInterval": "Διάστημα επανασύνδεσης (δευτερόλεπτα)", // Reconnection interval (seconds)
  "settings.savePolicy": "Αποθήκευση πολιτικής", // Save policy
  "settings.showEgress": "Εμφάνιση της εξερχόμενης IP στην κεφαλίδα", // Show outbound IP in the header
  "settings.showEgressHelp": "Εμφανίζει την άμεση IP και την IP του καθολικού proxy, με δοκιμή μέσω του αποθηκευμένου καθολικού proxy.", // Show the direct IP and global proxy IP, probing through the saved global proxy.
  "settings.egressTestDetails": "Σχετικά με τις δοκιμές εξερχόμενης IP", // About outbound IP tests
  "settings.egressTestHelp": "Οι δοκιμές επικοινωνούν με μια υπηρεσία επανάληψης IP. Χωρίς προσαρμοσμένη URL, χρησιμοποιείται πρώτα το api.ipify.org και, αν αποτύχει, το ifconfig.me. Όταν έχει οριστεί προσαρμοσμένη URL, χρησιμοποιείται μόνο αυτή η υπηρεσία. Συγκρίνετε την άμεση IP με την IP του proxy για να επιβεβαιώσετε ότι το proxy λειτουργεί. Μπορείτε να δοκιμάσετε μια URL που έχει αλλάξει πριν την αποθηκεύσετε.", // Tests contact an IP echo service. Without a custom URL, api.ipify.org is used first, then ifconfig.me if it fails. When a custom URL is set, only that service is used. Compare the direct and proxy IPs to confirm the proxy is working. You can test a changed URL before saving it.
  "settings.customProbe": "Προσαρμοσμένη υπηρεσία δοκιμής IP (προαιρετικό)", // Custom IP probe service (optional)
  "settings.probeUrl": "URL υπηρεσίας δοκιμής IP", // IP probe service URL
  "settings.probePlaceholder": "Κενό = προεπιλεγμένη υπηρεσία· για ιδιωτικό δίκτυο: http://<private-IP>:<port>/", // Blank = default service; for a private network: http://<private-IP>:<port>/
  "settings.saving": "Αποθήκευση…", // Saving…
  "settings.saveProbe": "Αποθήκευση υπηρεσίας δοκιμής", // Save probe service
  "settings.probePersistenceHelp": "Μετά την αποθήκευση, αυτή η υπηρεσία χρησιμοποιείται για τις IP στην κεφαλίδα, τους ελέγχους proxy, τους ελέγχους υγείας και την αυτόματη επανασύνδεση, ακόμη και μετά από ανανέωση ή επανεκκίνηση. Καθαρίστε την URL και αποθηκεύστε για να αποκατασταθεί η προεπιλεγμένη υπηρεσία.", // After saving, this service is used for header IPs, proxy tests, health checks and automatic reconnection, including after a refresh or restart. Clear the URL and save to restore the default service.
  "settings.probeResponseStart": "Μια προσαρμοσμένη υπηρεσία δοκιμής πρέπει να επιστρέφει IP ή JSON σε μορφή απλού κειμένου ", // A custom probe service must return a plain-text IP or JSON in the form 
  "settings.probeResponseEnd": ". Αν οι δημόσιες υπηρεσίες δεν είναι προσβάσιμες ή αν ο υπολογιστής και το proxy του ιδιωτικού δικτύου έχουν την ίδια δημόσια IP, χρησιμοποιήστε μια υπηρεσία δοκιμής για ιδιωτικό δίκτυο. Διαφορετικές IP για το ① και το ② επιβεβαιώνουν ότι η κίνηση χρησιμοποιεί το proxy του ιδιωτικού δικτύου.", // . If public services are unreachable, or the computer and private-network proxy share the same public IP, use a private-network probe service. Different IPs for ① and ② confirm that traffic uses the private-network proxy.
  "settings.directProbeHint": "Συνδέεται χωρίς proxy, για σύγκριση με το ②", // Connects without a proxy, for comparison with ②
  "settings.captureProbeHint": "Πραγματική διεύθυνση δοκιμής: {{path}} (προωθείται μέσω της καταγραφής κίνησης)", // Actual probe address: {{path}} (forwarded through traffic capture)
  "settings.proxyProbeHint": "Συνδέεται μέσω αυτού του proxy· δεν χρειάζεται να αποθηκεύσετε πρώτα", // Connects through this proxy; no need to save first
  "settings.outboundIpHint": "Η εξερχόμενη IP που εμφανίζεται δημόσια και επιστρέφεται από την υπηρεσία δοκιμής", // The public-facing outbound IP returned by the probe service
  "settings.latencyHint": "Ο πλήρης χρόνος διαδρομής από το ARTEX-InsBhrs έως την απόκριση, συμπεριλαμβανομένου του κόμβου proxy όταν χρησιμοποιείται", // Full round-trip time from ARTEX-InsBhrs to the response, including the proxy hop when used
  "settings.viaPrefix": " · μέσω ", //  · via 
  "settings.proxyPool": "Σύνολο proxy", // Proxy pool
  "settings.currentProxyPrefix": "Τρέχον: ", // Current: 
  "settings.selectedProxy": "Επιλεγμένο proxy", // Selected proxy
  "settings.direct": "Απευθείας", // Direct
  "settings.testAll": "Έλεγχος όλων", // Test all
  "settings.importProxies": "Μαζική εισαγωγή proxy", // Import proxies in bulk
  "settings.importPlaceholder": "Ένα proxy ανά γραμμή: URL|name|notes", // One proxy per line: URL|name|notes
  "settings.import": "Εισαγωγή", // Import
  "settings.proxyCredentialsHidden": "Τα διαπιστευτήρια κρύβονται όταν εμφανίζονται οι διευθύνσεις proxy.", // Credentials are hidden when proxy addresses are displayed.
  "settings.emptyProxyPool": "Δεν υπάρχουν proxy στο σύνολο.", // No proxies in the pool.
  "settings.enableProxy": "Ενεργοποίηση proxy", // Enable proxy
  "settings.testOutboundIp": "Έλεγχος εξερχόμενης IP", // Test outbound IP
  "settings.probeFailed": "Η δοκιμή απέτυχε", // Probe failed
  "settings.notTested": "Μη δοκιμασμένο", // Not tested
  "settings.disabled": "Απενεργοποιημένο", // Disabled
  "settings.healthy": "Υγιές", // Healthy
  "settings.coolingDown": "Σε αναμονή ψύξης", // Cooling down
  "settings.pendingCheck": "Αναμονή ελέγχου", // Awaiting check
  "settings.activeProxy": "Ενεργό", // Active
  "settings.noLatency": "Δεν υπάρχουν δεδομένα καθυστέρησης", // No latency data
  "settings.test": "Έλεγχος", // Test
  "settings.delete": "Διαγραφή", // Delete
  "settings.rotationHealth": "Εναλλαγή και έλεγχοι υγείας", // Rotation and health checks
  "settings.rotationHealthHelp": "Ρυθμίστε τις συνθήκες εναλλαγής proxy και τη συχνότητα των ελέγχων υγείας.", // Configure proxy rotation conditions and health check frequency.
  "settings.timedRotation": "Προγραμματισμένη εναλλαγή", // Scheduled rotation
  "settings.failureRotation": "Εναλλαγή σε περίπτωση αποτυχίας", // Rotate on failure
  "settings.rotationOrder": "Σειρά εναλλαγής", // Rotation order
  "settings.sequential": "Διαδοχική", // Sequential
  "settings.random": "Τυχαία", // Random
  "settings.rotationInterval": "Διάστημα εναλλαγής (δευτερόλεπτα, ≥3)", // Rotation interval (seconds, ≥3)
  "settings.failureThreshold": "Όριο συνεχόμενων αποτυχιών", // Consecutive failure threshold
  "settings.cooldown": "Διάστημα ψύξης μετά από αποτυχία (δευτερόλεπτα)", // Failure cooldown (seconds)
  "settings.healthInterval": "Διάστημα ελέγχου υγείας (δευτερόλεπτα)", // Health check interval (seconds)
  "settings.saveRotation": "Αποθήκευση πολιτικής εναλλαγής", // Save rotation policy
  "settings.constraintInjection": "Εισαγωγή περιορισμών επιχείρησης", // Operation constraint injection
  "settings.constraintHelpStart": "Όταν είναι ενεργοποιημένη, οι ", // When enabled, each task’s 
  "settings.constraints": "περιορισμοί λειτουργίας κάθε εργασίας", // operation constraints
  "settings.constraintHelpMiddle": " (καταχωρίσεις allow/deny που συντηρούνται στην επισκόπηση της εργασίας) προστίθενται στις σχετικές οδηγίες των Agent για να καθορίσουν τα όρια της εξερεύνησης, όπως “μόνο η τρέχουσα θύρα” ή “χωρίς brute force”.", // (allow/deny entries maintained in the task overview) are added to the relevant Agent instructions to define exploration boundaries, such as “current port only” or “no brute force”.
  "settings.constraintTargetsStart": "Εφαρμόστε ανεξάρτητα τους περιορισμούς στο ", // Apply constraints independently to the 
  "settings.planner": "planner", // planner
  "settings.and": " και ", // and 
  "settings.worker": "worker", // worker
  "settings.constraintTargetsEnd": ". Και τα δύο είναι ενεργοποιημένα από προεπιλογή. Οι αλλαγές ισχύουν στον επόμενο κύκλο χωρίς ανακατασκευή των Agent. Ένα απενεργοποιημένο Agent δεν λαμβάνει πλέον τους περιορισμούς.", // . Both are enabled by default. Changes take effect on the next turn without rebuilding Agents. A disabled Agent no longer receives the constraints.
  "settings.injectPlanner": "Εφαρμογή στο planner", // Apply to planner
  "settings.enabledSuffix": " · Ενεργοποιημένο", //  · Enabled
  "settings.disabledSuffix": " · Απενεργοποιημένο", //  · Disabled
  "settings.injectWorker": "Εφαρμογή στον worker", // Apply to worker
  "settings.experimental": "Πειραματικές δυνατότητες", // Experimental features
  "settings.experimentalHelp": "Δυνατότητες που βρίσκονται ακόμη υπό αξιολόγηση, απενεργοποιημένες από προεπιλογή. Ενδέχεται να αλλάξουν τη συμπεριφορά των Agent ή να επηρεάσουν τη σταθερότητα. Ενεργοποιήστε τες μόνο αφού κατανοήσετε τις επιπτώσεις.", // Features still under evaluation, disabled by default. They may change Agent behavior or affect stability. Enable them only after understanding the effects.
  "settings.noa": "συμπύκνωση περιεχομένου noa", // noa context compaction
  "settings.noaHelpStart": ": Επιτρέπει στο μοντέλο να συμπυκνώνει το εκτενές ιστορικό συνομιλίας (norma v0.4.0). Όταν είναι ενεργοποιημένη, τέσσερα είδη Agent (", // : Let the model compact long conversation history (norma v0.4.0). When enabled, four types of Agent (
  "settings.noaAgentTypes": "planner / worker / κύριο Agent / συνομιλία", // planner / worker / main Agent / chat
  "settings.noaHelpEnd": ") χρησιμοποιούν τη διαχείριση περιεχομένου noa αντί για την ενσωματωμένη συμπύκνωση. Το αρχικό περιεχόμενο αρχειοθετείται στον κατάλογο εργασίας της εργασίας για αναφορά. Οι αλλαγές ισχύουν για εκτελέσεις που ξεκινούν αργότερα χωρίς ανακατασκευή των Agent. Η απενεργοποίηση αυτής αποκαθιστά αμέσως την ενσωματωμένη συμπύκνωση.", // ) use noa context management instead of built-in compaction. Original content is archived in the task working directory for reference. Changes apply to runs started afterward without rebuilding Agents. Disabling this immediately restores built-in compaction.
  "settings.autoTitles": "Αυτόματοι τίτλοι", // Automatic titles
  "settings.autoTitlesHelp": "Δημιουργία σύντομων ονομάτων για τις εργασίες που δημιουργούν τα Agent και τίτλων μετά το πρώτο μήνυμα συνομιλίας. Αυτά τα διακόπτες είναι ανεξάρτητα και απενεργοποιημένα από προεπιλογή.", // Generate short names for Agent-created tasks and titles after the first chat message. These switches are independent and disabled by default.
  "settings.taskNames": "Ονόματα εργασιών", // Task names
  "settings.taskNamesHelp": "Δημιουργία ονόματος όταν ένα Agent δημιουργεί εργασία. Σε περίπτωση αποτυχίας, η εργασία παραμένει χωρίς όνομα.", // Generate a name when an Agent creates a task. On failure, keep the unnamed task.
  "settings.chatTitles": "Τίτλοι συνομιλιών", // Conversation titles
  "settings.chatTitlesHelp": "Δημιουργία τίτλου μετά το πρώτο μήνυμα. Πρώτα εμφανίζεται ένα συνοπτικό μήνυμα και διατηρείται αν αποτύχει η δημιουργία τίτλου.", // Generate a title after the first message. A shortened message is shown first and kept if title generation fails.
  "settings.intelligence": "Πληροφορίες εργασιών", // Task intelligence
  "settings.intelligenceHelp": "Αυτόματη εγγραφή διαπιστευτηρίων, ενδείξεων και ευαίσθητων δεδομένων που εντοπίζονται κατά τη διάρκεια μιας εργασίας, μαζί με τα αποδεικτικά προέλευσης.", // Automatically record credentials, leads and sensitive data found during a task, along with source evidence.
  "settings.autoRecord": "Αυτόματη εγγραφή από τα Agent", // Automatic Agent recording
  "settings.autoRecordHelp": "Ενεργοποιημένη από προεπιλογή. Η αναφορά διαπιστευτηρίων, ενδείξεων και ευαίσθητων δεδομένων καταναλώνει επιπλέον token οδηγιών και αναφοράς των Agent. Αυτό καταγράφει μόνο δεδομένα· δεν ξεκινά την επεξεργασία διαπιστευτηρίων. Η απενεργοποίησή της απενεργοποιεί επίσης τη σύνδεση Agent και κίνησης παρακάτω. Οι υπάρχουσες πληροφορίες και τα επεξεργασμένα αποτελέσματα παραμένουν διαθέσιμα.", // Enabled by default. Reporting credentials, leads and sensitive data uses additional Agent instruction and reporting tokens. This only records data; it does not start credential processing. Disabling it also disables the Agent and traffic binding below. Existing intelligence and processed results remain available.
  "settings.autoRecordEnabled": "Ενεργοποιήθηκε η αυτόματη εγγραφή πληροφοριών", // Automatic intelligence recording enabled
  "settings.autoRecordDisabled": "Απενεργοποιήθηκε η αυτόματη εγγραφή πληροφοριών", // Automatic intelligence recording disabled
  "settings.credentialAgent": "Agent επεξεργασίας διαπιστευτηρίων", // Credential processing Agent
  "settings.credentialAgentHelp": "Απενεργοποιημένο από προεπιλογή. Οργανώστε τα υπάρχοντα και τα νέα διαπιστευτήρια, χωρίζοντας και επισημαίνοντας ονόματα χρήστη, κωδικούς πρόσβασης, token και cookies, χωρίς να αλλάξετε την αρχική αναφορά ή την κατάσταση επαλήθευσης. Το πολύπλοκο κείμενο χρησιμοποιεί επιπλέον token μοντέλου· το JSON που αναλύεται όχι. Ενεργοποιήστε πρώτα την αυτόματη εγγραφή παραπάνω. Ρυθμίστε το μοντέλο στα Agents → Επεξεργασία διαπιστευτηρίων.", // Disabled by default. Organize existing and new credentials, separating and highlighting usernames, passwords, tokens and cookies without changing the original report or verification status. Complex text uses extra model tokens; parseable JSON does not. Enable automatic recording above first. Configure the model under Agents → Credential processing.
  "settings.bindTraffic": "Σύνδεση κίνησης", // Bind traffic
  "settings.bindTrafficHelp": "Απενεργοποιημένη από προεπιλογή και διαθέσιμη μόνο όταν το Agent είναι ενεργοποιημένο. Αντιστοιχίστε πόρους και διαπιστευτήρια με την καταγραφήμενη κίνηση, συνδέστε πραγματικές αιτήσεις ή απαντήσεις και αποθηκεύστε τα αντίστοιχα αποσπάσματα. Αυτό δεν συνδέεται στο λογαριασμό και δεν θεωρεί την αντίστοιχη κίνηση ως επιτυχημένη επαλήθευση. Η απενεργοποίηση του Agent απενεργοποιεί και αυτό· οι υπάρχουσες συνδέσεις παραμένουν.", // Disabled by default and available only when the Agent is enabled. Match assets and credentials to captured traffic, link real requests or responses, and save matching excerpts. This does not sign in or treat matching traffic as successful verification. Disabling the Agent also disables this; existing bindings remain.
  "settings.webSearch": "Αναζήτηση στον web", // Web search
  "settings.searchOn": "Ενεργοποιημένη · Μπορεί να ενεργοποιηθεί ξεχωριστά στις ρυθμίσεις των Agent", // Enabled · Can be enabled individually in Agent settings
  "settings.searchOff": "Απενεργοποιημένη · Η αναζήτηση στον web δεν είναι διαθέσιμη σε κανένα Agent", // Disabled · Web search is unavailable to all Agents
  "settings.searchProvider": "Πάροχος αναζήτησης", // Search provider
  "settings.chooseProvider": "Επιλέξτε πάροχο", // Select provider
  "settings.duckDuckGo": "DuckDuckGo (ddgs · δωρεάν, χωρίς κλειδί)", // DuckDuckGo (ddgs · free, no key)
  "settings.braveOption": "Brave (δωρεάν επίπεδο · απαιτείται κλειδί)", // Brave (free tier · key required)
  "settings.tavilyOption": "Tavily (απαιτείται κλειδί)", // Tavily (key required)
  "settings.deepSeekOption": "DeepSeek (επίσημο)", // DeepSeek (official)
  "settings.deepSeekSearch": "Αναζήτηση στον web με το DeepSeek", // DeepSeek web search
  "settings.deepSeekHelp": "Χρησιμοποιήστε το ξεχωριστό Search / Fetch API του DeepSeek για την αναζήτηση και την εξαγωγή σελίδων. Το μοντέλο του τρέχοντος Agent δημιουργεί τα ερωτήματα και οργανώνει τα αποτελέσματα.", // Use the separate DeepSeek Search / Fetch API for search and page extraction. The current Agent’s model generates queries and organizes results.
  "settings.deepSeekNetworkHelp": "Το ARTEX-InsBhrs στέλνει αιτήσεις στο DeepSeek από τον διακομιστή, χρησιμοποιώντας το ξεχωριστό εξερχόμενο proxy παραπάνω, εφόσον έχει ρυθμιστεί. Τα κλειδιά API αποθηκεύονται στον διακομιστή και δεν εμφανίζονται ποτέ.", // ARTEX-InsBhrs sends requests to DeepSeek from the server, using the separate outbound proxy above if configured. API keys are stored on the server and never shown.
  "settings.keyConfiguredPlaceholder": "Ρυθμισμένο (αφήστε το κενό για να διατηρηθεί)", // Configured (leave blank to keep)
  "settings.keyConfigured": "Το κλειδί API είναι ρυθμισμένο", // API key configured
  "settings.configured": "Ρυθμισμένο", // Configured
  "settings.braveKeyPlaceholder": "Εισαγάγετε το κλειδί API του Brave", // Enter Brave API key
  "settings.braveMissingKey": "Το Brave είναι επιλεγμένο αλλά δεν έχει ρυθμιστεί κλειδί. Το εργαλείο αναζήτησης παραμένει απενεργοποιημένο μέχρι να αποθηκευτεί κλειδί.", // Brave is selected but no key is configured. The search tool stays disabled until a key is saved.
  "settings.braveQuota": "Το δωρεάν επίπεδο παρέχει περίπου 2.000 αιτήσεις ανά μήνα. Αποκτήστε κλειδί στο https://brave.com/search/api/.", // The free tier provides approximately 2,000 requests per month. Get a key at https://brave.com/search/api/.
  "settings.tavilyKeyPlaceholder": "Εισαγάγετε το κλειδί API του Tavily (tvly-…)", // Enter Tavily API key (tvly-…)
  "settings.tavilyMissingKey": "Το Tavily είναι επιλεγμένο αλλά δεν έχει ρυθμιστεί κλειδί. Το εργαλείο αναζήτησης παραμένει απενεργοποιημένο μέχρι να αποθηκευτεί κλειδί.", // Tavily is selected but no key is configured. The search tool stays disabled until a key is saved.
  "settings.tavilySignup": "Εγγραφή στο https://tavily.com για λήψη κλειδιού API.", // Register at https://tavily.com to get an API key.
  "settings.outboundProxy": "Εξερχόμενο proxy (προαιρετικό)", // Outbound proxy (optional)
  "settings.proxyPlaceholder": "http://host:port ή socks5://host:port (κενό = απευθείας)", // http://host:port or socks5://host:port (blank = direct)
  "settings.searchProxyHelp": "Ένα ξεχωριστό εξερχόμενο proxy για τα endpoints αναζήτησης (VPN/SOCKS κ.λπ.), ανεξάρτητο από το proxy καταγραφής MITM. Χρησιμοποιήστε το όταν οι υπηρεσίες αναζήτησης δεν είναι προσβάσιμες με άλλον τρόπο.", // A separate outbound proxy for search endpoints (VPN/SOCKS, etc.), independent of the MITM capture proxy. Use it when search services are otherwise unreachable.
  "settings.searchTestHelp": "Αναζητήστε για “test” με τον τρέχοντα πάροχο, το proxy και το κλειδί για να επαληθεύσετε τη διαμόρφωση.", // Search for “test” with the current provider, proxy and key to verify the configuration.
  "settings.testSearch": "Δοκιμή αναζήτησης", // Test search
  "settings.python": "Προσαρμοσμένα scripts · Διερμηνέας Python", // Custom scripts · Python interpreter
  "settings.custom": "Προσαρμοσμένα ", // Custom 
  "settings.pythonHelp": " εργαλεία χρησιμοποιούν αυτόν τον διερμηνέα για να εκτελούν Python. Το ARTEX-InsBhrs τον εντοπίζει κατά την εκκίνηση, προτιμώντας το python3. Εισαγάγετε απόλυτη διαδρομή για εικονικό περιβάλλον ή για συγκεκριμένη έκδοση, ή αφήστε το κενό για αυτόματη ανίχνευση κατά την εκτέλεση.", // tools use this interpreter to run Python. ARTEX-InsBhrs detects it at startup, preferring python3. Enter an absolute path for a virtual environment or specific version, or leave blank for automatic detection at runtime.
  "settings.pythonPlaceholder": "/usr/bin/python3 (κενό = αυτόματη ανίχνευση)", // /usr/bin/python3 (blank = automatic detection)
  "settings.detectAgain": "Ανίχνευση ξανά", // Detect again
  "settings.workers": "Ταυτοχρονισμός · Αριθμός Worker", // Concurrency · Worker count
  "settings.workersHelpStart": "Ο αριθμός των Worker που εκτελούνται ταυτοχρόνως ανά εργασία (προεπιλογή: 3). Περισσότεροι Worker σημαίνουν περισσότερες παράλληλες δοκιμές και υψηλότερη χρήση. Οι αλλαγές ", // The number of Workers running concurrently per task (default: 3). More Workers mean more parallel probes and higher usage. Changes 
  "settings.workersLiveUpdate": "ισχύουν αμέσως για τις εργασίες που ακολουθούν την καθολική διαμόρφωση (worker_count = 0)", // apply immediately to tasks following the global configuration (worker_count = 0)
  "settings.workersDrainHelp": "· οι αντικαταστάσεις ανά εργασία παραμένουν αμετάβλητες. Η αύξηση ξεκινά νέους κύκλους Worker· η μείωση επιτρέπει στις ενεργές προθέσεις να ολοκληρωθούν πριν τη λήξη των κύκλων, χωρίς βιασύνη ακύρωση. Οι πραγματικοί αριθμοί μπορεί να ξεπερνούν προσωρινά τον στόχο.", // ; per-task overrides are unchanged. Scaling up starts new Worker loops; scaling down lets running intents finish before loops exit, without force-cancelling them. Actual counts may temporarily exceed target.
  "settings.workerPools": "Σύνολα μοντέλων", // Model pools
  "settings.addPool": "Προσθήκη συνόλου μοντέλων", // Add model pool
  "settings.unavailableProfile": "Το προφίλ #{{id}} διεγράφη ή δεν είναι διαθέσιμο", // Profile #{{id}} deleted or unavailable
  "settings.chooseProfile": "Επιλέξτε προφίλ LLM", // Select LLM profile
  "settings.profilePrefix": "Προφίλ #", // Profile #
  "settings.profileUnavailableSuffix": " διεγράφη ή δεν είναι διαθέσιμο", //  deleted or unavailable
  "settings.poolConcurrencyHelp": "Όταν έχουν ρυθμιστεί σύνολα μοντέλων, οι αριθμοί Worker τους καθορίζουν τον ταυτοχρονισμό.", // When model pools are configured, their Worker counts determine concurrency.
  "settings.workerConfigLockedHelp": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων. Η διαμόρφωση των Worker είναι κλειδωμένη μέχρι να γίνει επιτυχής ανανέωση.", // Settings could not be loaded. Worker configuration is locked until a successful refresh.
  "settings.chatSendShortcut": "Συντόμευση αποστολής στη συνομιλία", // Chat send shortcut
  "settings.chatSendShortcutHelp": "Κοινή για τη σελίδα συνομιλίας και το κύριο πεδίο εισαγωγής των Agent στις λεπτομέρειες εργασίας. Οι αλλαγές ισχύουν αμέσως, χωρίς ανάγκη αποθήκευσης.", // Shared by the chat page and main Agent input in task details. Changes take effect immediately, with no need to save.
  "settings.preferenceScopeStart": "Αυτή η προτίμηση ", // This preference is 
  "settings.browserOnly": "αποθηκεύεται μόνο σε αυτό το πρόγραμμα περιήγησης", // stored only in this browser
  "settings.language": "Γλώσσα διεπαφής", // Interface language
  "settings.languageHelp": "Η κονσόλα είναι στα Αγγλικά από προεπιλογή· τα Ελληνικά είναι η δεύτερη γλώσσα. Οι αλλαγές ισχύουν αμέσως.", // The console is English by default; Greek is the second locale. Changes take effect immediately.
  "settings.preferenceScopeEnd": " και δεν συγχρονίζεται με τον λογαριασμό σας. Ορίστε την ξανά μετά την αλλαγή προγράμματος περιήγησης ή την εκκαθάριση των δεδομένων ιστότοπου.", //  and is not synced with your account. Set it again after switching browsers or clearing site data.
  "settings.sendMode": "Λειτουργία αποστολής", // Send mode
  "settings.readFailed": "Δεν ήταν δυνατή η φόρτωση: {{message}}", // Could not load: {{message}}
  "settings.basicAuthEnabled": "Ενεργοποιήθηκε η HTTP Basic Auth· αυτό το πρόγραμμα περιήγησης διατηρεί την πρόσβαση", // HTTP Basic Auth enabled; this browser retains access
  "settings.basicAuthDisabled": "Απενεργοποιήθηκε η HTTP Basic Auth", // HTTP Basic Auth disabled
  "settings.basicAuthHelp": "Όταν είναι ενεργοποιημένη, οι επισκέπτες πρέπει να περνούν το εγγενές αίτημα διαπιστευτηρίων του προγράμματος περιήγησης πριν φτάσουν στη σελίδα σύνδεσης του ARTEX-InsBhrs. Απενεργοποιημένη από προεπιλογή. Οι αποθηκευμένες αλλαγές ισχύουν αμέσως.", // When enabled, visitors must pass the browser’s native credential prompt before reaching the ARTEX-InsBhrs sign-in page. Disabled by default. Saved changes take effect immediately.
  "settings.enableBasicAuth": "Ενεργοποίηση ταυτοποίησης πρόσβασης", // Enable access authentication
  "settings.basicAuthUsername": "Όνομα χρήστη ταυτοποίησης", // Authentication username
  "settings.basicAuthUsernamePlaceholder": "Ξεχωριστό από τον λογαριασμό σύνδεσης του ARTEX-InsBhrs", // Separate from your ARTEX-InsBhrs sign-in account
  "settings.basicAuthUsernameHelp": "Δεν μπορεί να περιέχει άνω-κάτω τελεία. Μέγιστο 128 byte.", // Cannot contain a colon. Maximum 128 bytes.
  "settings.basicAuthPassword": "Κωδικός πρόσβασης ταυτοποίησης", // Authentication password
  "settings.keepPassword": "Ήδη ορισμένος· αφήστε το κενό για να διατηρηθεί", // Already set; leave blank to keep
  "settings.basicAuthPasswordPlaceholder": "Τουλάχιστον 8 χαρακτήρες, το πολύ 72 byte", // At least 8 characters, at most 72 bytes
  "settings.basicAuthPasswordHelp": "Ξεχωριστός από τον κωδικό πρόσβασης του ARTEX-InsBhrs. Χρησιμοποιήστε HTTPS για δημόσια πρόσβαση.", // Separate from your ARTEX-InsBhrs password. Use HTTPS for public access.
  "settings.basicAuthSessionHelp": "Η αποθήκευση δεν διακόπτει την πρόσβαση σε αυτό το πρόγραμμα περιήγησης. Χρησιμοποιήστε ιδιωτικό παράθυρο για να ελέγξετε το αίτημα διαπιστευτηρίων· τα προγράμματα περιήγησης ενδέχεται να αποθηκεύουν διαπιστευτήρια. Η απενεργοποίηση της ταυτοποίησης διατηρεί τα διαπιστευτήρια για μελλοντική χρήση.", // Saving does not interrupt access in this browser. Use a private window to check the credential prompt; browsers may cache credentials. Disabling authentication keeps the credentials for future use.
  "settings.basicAuthMcpNote": "Το endpoint /mcp του διακομιστή MCP δεν καλύπτεται από αυτό το μέτρο και δεν μπορεί να ανοίξει με αυτά τα διαπιστευτήρια: δέχεται μόνο access token.", // The MCP server endpoint /mcp is not covered by this gate and cannot be opened with these credentials: it accepts access tokens only.
  "settings.saveBasicAuth": "Αποθήκευση ταυτοποίησης πρόσβασης", // Save access authentication
  "settings.mcpServer.title": "Διακομιστής MCP", // MCP server
  "settings.mcpServer.help": "Όταν είναι ενεργοποιημένος, εξωτερικά agent μπορούν να συνδεθούν στο ARTEX-InsBhrs μέσω MCP για να δουν εργασίες και ευρήματα, να δημιουργήσουν εργασίες και να τις παύσουν ή να τις συνεχίσουν. Απενεργοποιημένος από προεπιλογή. Η δημιουργία εργασίας ξεκινά πραγματικές δοκιμές έναντι ενός στόχου, οπότε δώστε token μόνο σε agent που εμπιστεύεστε.", // When enabled, external agents can connect to ARTEX-InsBhrs over MCP to view tasks and findings, create tasks, and pause or resume them. Disabled by default. Creating a task starts real testing against a target, so give tokens only to agents you trust.
  "settings.mcpServer.enable": "Ενεργοποίηση διακομιστή MCP", // Enable MCP server
  "settings.mcpServer.enabled": "Ο διακομιστής MCP ενεργοποιήθηκε", // MCP server enabled
  "settings.mcpServer.disabled": "Ο διακομιστής MCP απενεργοποιήθηκε", // MCP server disabled
  "settings.mcpServer.endpoint": "Endpoint", // Endpoint
  "settings.mcpServer.endpointHelp": "Η μεταφορά είναι Streamable HTTP. Εισαγάγετε αυτή την URL στο agent σας και ορίστε την κεφαλίδα Authorization: Bearer <access token>.", // Transport is Streamable HTTP. Enter this URL in your agent and set the header Authorization: Bearer <access token>.
  "settings.mcpServer.noBasicAuth": "Δεν μπορεί να χρησιμοποιηθεί η HTTP Basic Auth: το /mcp δεν βρίσκεται πίσω από το μέτρο Basic Auth και δεν δέχεται διαπιστευτήρια Basic ούτε τον κωδικό πρόσβασης του ARTEX-InsBhrs. Τα access token είναι ο μόνος τρόπος εισόδου.", // HTTP Basic Auth cannot be used: /mcp is not behind the Basic Auth gate and does not accept Basic credentials or your ARTEX-InsBhrs password. Access tokens are the only way in.
  "settings.mcpServer.basicAuthOn": "Η HTTP Basic Auth είναι ενεργοποιημένη αυτήν τη στιγμή· το /mcp παραμένει προσβάσιμο μόνο με access token.", // HTTP Basic Auth is currently enabled; /mcp remains reachable with an access token alone.
  "settings.mcpServer.allowlist": "Λίστα επιτρεπόμενων πηγών", // Source allowlist
  "settings.mcpServer.allowlistHelp": "Μόνο αυτές οι διευθύνσεις πηγής επιτρέπεται να καλούν το /mcp. Μία IP ή CIDR ανά γραμμή (για παράδειγμα 203.0.113.7 ή 10.0.0.0/8). Αφήστε το κενό για κανέναν περιορισμό πηγής. Η λίστα επιτρεπόμενων πηγών ελέγχεται πριν από το token: μια πηγή που δεν περιέχεται απορρίπτεται (403) ακόμη και με έγκυρο token.", // Only these source addresses may call /mcp. One IP or CIDR per line (for example 203.0.113.7 or 10.0.0.0/8). Leave empty for no source restriction. The allowlist is checked before the token: a source that is not listed is rejected (403) even with a valid token.
  "settings.mcpServer.allowlistPlaceholder": "Κενό = κανένας περιορισμός πηγής", // Empty = no source restriction
  "settings.mcpServer.trustedProxies": "Αξιόπιστα proxy", // Trusted proxies
  "settings.mcpServer.trustedProxiesHelp": "Αν το ARTEX-InsBhrs εκτελείται πίσω από reverse proxy (nginx και παρόμοια), καταχωρίστε εδώ τις διευθύνσεις των proxy, μία IP ή CIDR ανά γραμμή· οι αιτήσεις από αυτές χρησιμοποιούν τη διεύθυνση του X-Forwarded-For ως πηγή. Αν αφηθεί κενό, χρησιμοποιείται πάντα η διεύθυνση της απευθείας σύνδεσης, οπότε κάθε αίτημα που έρχεται μέσω proxy φαίνεται να προέρχεται από το ίδιο το proxy. Μην καταχωρίζετε ποτέ διευθύνσεις που δεν ελέγχετε, αλλιώς ο κάτοχός τους μπορεί να πλαστογραφήσει την πηγή.", // If ARTEX-InsBhrs runs behind a reverse proxy (nginx and the like), list the proxy addresses here, one IP or CIDR per line; requests from them use the address in X-Forwarded-For as the source. Left empty, the direct connection address is always used, so every request arriving through a proxy appears to come from the proxy itself. Never list addresses you do not control, or their owner can forge the source.
  "settings.mcpServer.trustedProxiesPlaceholder": "Αφήστε το κενό αν δεν υπάρχει reverse proxy", // Leave empty without a reverse proxy
  "settings.mcpServer.clientIp": "Η τρέχουσα διεύθυνση πηγής σας όπως τη βλέπει ο διακομιστής: {{ip}}", // Your current source address as the server sees it: {{ip}}
  "settings.mcpServer.saveAllowlist": "Αποθήκευση λίστας επιτρεπόμενων πηγών", // Save source allowlist
  "settings.mcpServer.allowlistSaved": "Η λίστα επιτρεπόμενων πηγών αποθηκεύτηκε", // Source allowlist saved
  "settings.mcpServer.copy": "Αντιγραφή", // Copy
  "settings.mcpServer.copied": "Αντιγράφηκε", // Copied
  "settings.mcpServer.tokens": "Access token", // Access tokens
  "settings.mcpServer.newToken": "Νέο token", // New token
  "settings.mcpServer.noTokens": "Δεν υπάρχουν ακόμη access token", // No access tokens yet
  "settings.mcpServer.status.active": "Ενεργό", // Active
  "settings.mcpServer.status.revoked": "Ανακλημένο", // Revoked
  "settings.mcpServer.status.expired": "Ληγμένο", // Expired
  "settings.mcpServer.scope.read": "Ανάγνωση", // Read
  "settings.mcpServer.scope.taskCreate": "Δημιουργία εργασιών", // Create tasks
  "settings.mcpServer.scope.taskControl": "Έλεγχος εργασιών", // Control tasks
  "settings.mcpServer.scopeHelp.read": "Προβολή εργασιών, προόδου, ευρημάτων, εταιρειών, κατηγοριών και προφίλ μοντέλων", // View tasks, progress, findings, companies, categories and model profiles
  "settings.mcpServer.scopeHelp.taskCreate": "Δημιουργία και εκκίνηση εργασιών", // Create and start tasks
  "settings.mcpServer.scopeHelp.taskControl": "Παύση και συνέχιση εργασιών, καθώς και προσθήκη υποδείξεων σε αυτές", // Pause and resume tasks, and add hints to them
  "settings.mcpServer.allCompanies": "Όλες οι εταιρείες", // All companies
  "settings.mcpServer.companyCount": "Περιορισμένο σε {{n}} εταιρείες", // Restricted to {{n}} companies
  "settings.mcpServer.lastUsed": "Τελευταία χρήση: {{time}}", // Last used: {{time}}
  "settings.mcpServer.neverUsed": "Δεν χρησιμοποιήθηκε ποτέ", // Never used
  "settings.mcpServer.expires": "Λήγει: {{time}}", // Expires: {{time}}
  "settings.mcpServer.neverExpires": "Δεν λήγει ποτέ", // Never expires
  "settings.mcpServer.limits": "Όριο ανοικτών εργασιών {{active}} · όριο εργασιών ανά ώρα {{hourly}}", // Unfinished task limit {{active}} · tasks per hour limit {{hourly}}
  "settings.mcpServer.unlimited": "κανένα", // none
  "settings.mcpServer.revoke": "Ανάκληση", // Revoke
  "settings.mcpServer.revoked": "Το token ανακλήθηκε", // Token revoked
  "settings.mcpServer.revokeConfirm": "Ανάκληση του token “{{name}}”; τα Agent που το χρησιμοποιούν χάνουν αμέσως την πρόσβαση και δεν είναι δυνατή η επαναφορά του.", // Revoke token “{{name}}”? Agents using it lose access immediately and it cannot be restored.
  "settings.mcpServer.delete": "Διαγραφή", // Delete
  "settings.mcpServer.deleted": "Το token διαγράφηκε", // Token deleted
  "settings.mcpServer.deleteConfirm": "Διαγραφή του token “{{name}}”; τα αρχεία ελέγχου του διατηρούνται.", // Delete token “{{name}}”? Its audit records are kept.
  "settings.mcpServer.cancel": "Ακύρωση", // Cancel
  "settings.mcpServer.createTitle": "Νέο access token", // New access token
  "settings.mcpServer.createHelp": "Το token εμφανίζεται μόνο μία φορά μετά τη δημιουργία του. Αποθηκεύστε το αμέσως.", // The token is shown only once after creation. Save it right away.
  "settings.mcpServer.name": "Όνομα", // Name
  "settings.mcpServer.namePlaceholder": "Για παράδειγμα: ο προσωπικός μου βοηθός", // For example: my personal assistant
  "settings.mcpServer.scopes": "Δικαιώματα", // Permissions
  "settings.mcpServer.companies": "Περιορισμός σε εταιρείες", // Restrict to companies
  "settings.mcpServer.companiesHelp": "Αφήστε όλα τα πλαίσια μη επιλεγμένα για κανέναν περιορισμό. Διαφορετικά, το token μπορεί να δημιουργεί εργασίες μόνο σε αυτές τις εταιρείες (και μόνο για στόχους στο εύρος τους) και να βλέπει και να ελέγχει μόνο τις εργασίες τους.", // Leave all unchecked for no restriction. Otherwise the token can create tasks only under these companies (and only for targets in their scope), and can see and control only their tasks.
  "settings.mcpServer.noCompanies": "Δεν υπάρχουν ακόμη εταιρείες", // No companies yet
  "settings.mcpServer.expiry": "Ισχύει για (ημέρες)", // Valid for (days)
  "settings.mcpServer.expiryHelp": "0 = δεν λήγει ποτέ", // 0 = never expires
  "settings.mcpServer.maxActive": "Όριο ανοικτών εργασιών", // Unfinished task limit
  "settings.mcpServer.maxActiveHelp": "Μέγιστος αριθμός ανοικτών εργασιών που δημιουργούνται από αυτό το token, συμπεριλαμβανομένων όσων είναι σε παύση και σε αναμονή. 0 = χωρίς όριο", // Maximum number of unfinished tasks created by this token, including paused and queued ones. 0 = no limit
  "settings.mcpServer.maxHourly": "Όριο εργασιών ανά ώρα", // Tasks per hour limit
  "settings.mcpServer.maxHourlyHelp": "0 = χωρίς όριο", // 0 = no limit
  "settings.mcpServer.create": "Δημιουργία", // Create
  "settings.mcpServer.creating": "Δημιουργία…", // Creating…
  "settings.mcpServer.createdTitle": "Το token δημιουργήθηκε", // Token created
  "settings.mcpServer.createdHelp": "Αυτή είναι η μόνη φορά που εμφανίζεται ολόκληρο το token. Δεν είναι δυνατή η εκ νέου προβολή του μετά το κλείσιμο· αν χαθεί, ανακαλέστε το και δημιουργήστε νέο.", // This is the only time the full token is shown. It cannot be viewed again after closing; if lost, revoke it and create a new one.
  "settings.mcpServer.done": "Το έχω αποθηκεύσει", // I have saved it
  "settings.mcpServer.audit": "Έλεγχος κλήσεων", // Call audit
  "settings.mcpServer.auditHelp": "Οι 50 πιο πρόσφατες κλήσεις εργαλείων", // Most recent 50 tool calls
  "settings.mcpServer.noAudit": "Δεν έχει καταγραφεί ακόμη καμία κλήση", // No calls recorded yet
  "settings.mcpServer.auditOk": "OK", // OK
  "settings.mcpServer.auditFailed": "Απέτυχε", // Failed
  "settings.mcpServer.refresh": "Ανανέωση", // Refresh
  "settings.reload": "Επαναφόρτωση", // Reload
  "settings.updateNetworkLoadFailedPrefix": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων δικτύου ενημέρωσης: ", // Could not load update network settings: 
  "settings.updateCheckFailedPrefix": "Δεν ήταν δυνατός ο έλεγχος για ενημερώσεις: ", // Could not check for updates: 
  "settings.newVersion": "Η έκδοση {{version}} είναι διαθέσιμη", // Version {{version}} is available
  "settings.upToDate": "Χρησιμοποιείτε την πιο πρόσφατη έκδοση", // You are using the latest version
  "settings.updateNetworkSaved": "Οι ρυθμίσεις δικτύου ενημέρωσης αποθηκεύτηκαν", // Update network settings saved
  "settings.updatedVersion": "Ενημερώθηκε στην έκδοση {{version}}. Επαναφόρτωση της σελίδας…", // Updated to {{version}}. Reloading the page…
  "settings.restartTimeout": "Λήξη χρόνου αναμονής για την επανεκκίνηση της υπηρεσίας. Ελέγξτε τα αρχεία καταγραφής του backend και βεβαιωθείτε ότι το ARTEX-InsBhrs ξεκίνησε με start.sh / start.bat.", // Timed out waiting for the service to restart. Check the backend logs and confirm ARTEX-InsBhrs was started with start.sh / start.bat.
  "settings.confirmUpdateVersion": "Ενημέρωση στην έκδοση {{version}};", // Update to {{version}}?
  "settings.updateInterruptWarning": "Η εφαρμογή θα επανεκκινηθεί και οι εργασίες που εκτελούνται θα διακοπούν.", // The application will restart and running tasks will be interrupted.
  "settings.standaloneToSandboxTitle": "Standalone → Sandbox", // Standalone → Sandbox
  "settings.standaloneToSandboxWarning": "Αυτή η αναβάθμιση μετατρέπει την έκδοση Standalone σε έκδοση Sandbox. Δεν είναι δυνατή η επαναφορά της αργότερα, αλλά βελτιώνει σημαντικά την ασφάλεια.", // This upgrade migrates from Standalone edition to Sandbox edition. It cannot be rolled back afterwards, but significantly improves security.
  "settings.confirmUpgradeAction": "Επιβεβαίωση αναβάθμισης", // Confirm upgrade
  "settings.dockerUpdateWarning": "Σημείωση: Οι ενημερώσεις Docker μέσα στην εφαρμογή αντικαθιστούν μόνο το δυαδικό ελέγχου του artex-insbhrs και δεν ενημερώνουν το docker-socket-proxy, το artex-insbhrs-gateway, το artex-insbhrs-sandbox ή τους κανόνες πυράνιας του host. Για πλήρη αναβάθμιση χρησιμοποιήστε το ./update.sh.", // Note: In-app Docker updates replace only the artex-insbhrs control-plane binary and do not update docker-socket-proxy, artex-insbhrs-gateway, artex-insbhrs-sandbox, or host firewall rules. Use ./update.sh for a full upgrade.
  "settings.dockerRollbackWarning": "\n\nΣημείωση: Η επαναφορά Docker μέσα στην εφαρμογή επαναφέρει μόνο το δυαδικό ελέγχου του artex-insbhrs, όχι το docker-socket-proxy, το artex-insbhrs-gateway ή το artex-insbhrs-sandbox. Για πλήρη επαναφορά εκτελέστε το ./update.sh --rollback.", // \n\nNote: In-app Docker rollback reverts only the artex-insbhrs control-plane binary, not docker-socket-proxy, artex-insbhrs-gateway, or artex-insbhrs-sandbox. Run ./update.sh --rollback for a full rollback.
  "settings.preparing": "Προετοιμασία…", // Preparing…
  "settings.updateStartFailedPrefix": "Δεν ήταν δυνατή η έναρξη της ενημέρωσης: ", // Could not start update: 
  "settings.confirmRollback": "Επαναφορά στην προηγούμενη έκδοση;\n\nΗ εφαρμογή θα επανεκκινηθεί και οι εργασίες που εκτελούνται θα διακοπούν.\nΣημείωση: Το σχήμα της βάσης δεδομένων δεν θα επαναφέρεται. Η παλιά έκδοση ενδέχεται να μην αναγνωρίζει δεδομένα που έγραψε η νέα έκδοση.", // Roll back to the previous version?\n\nThe application will restart and running tasks will be interrupted.\nNote: The database schema will not be rolled back. The old version may not recognize data written by the new version.
  "settings.rollingBack": "Επιστροφή στην προηγούμενη έκδοση. Επανεκκίνηση…", // Switched to the previous version. Restarting…
  "settings.rollbackFailedPrefix": "Η επαναφορά απέτυχε: ", // Rollback failed: 
  "settings.versionUpdates": "Έκδοση και ενημερώσεις", // Version and updates
  "settings.versionUpdatesHelp": "Ελέγξτε το GitHub για νέες εκδόσεις και εγκαταστήστε ενημερώσεις. Οι ενημερώσεις επανεκκινούν την εφαρμογή και διακόπτουν τις εργασίες που εκτελούνται.", // Check GitHub for new releases and install updates. Updates restart the application and interrupt running tasks.
  "settings.updateProxy": "Proxy ενημέρωσης (προαιρετικό)", // Update proxy (optional)
  "settings.updateProxyHelp": "Ένα ξεχωριστό εξερχόμενο proxy για τους ελέγχους έκδοσης και τις λήψεις ενημερώσεων, με υποστήριξη HTTP / HTTPS / SOCKS5. Καθαρίστε και αποθηκεύστε για απευθείας σύνδεση. Τα proxy των εργασιών, της αναζήτησης στον web και των LLM δεν επηρεάζονται.", // A separate outbound proxy for version checks and update downloads, supporting HTTP / HTTPS / SOCKS5. Clear and save for a direct connection. Task, web search and LLM proxies are unaffected.
  "settings.unsavedUpdateNetwork": "Μη αποθηκευμένες αλλαγές. Η αποθήκευση θα ελέγχει αυτόματα για ενημερώσεις.", // Unsaved changes. Saving will automatically check for updates.
  "settings.currentVersion": "Τρέχουσα έκδοση", // Current version
  "settings.standalone": "Standalone", // Standalone
  "settings.latestVersion": "Πιο πρόσφατη έκδοση", // Latest version
  "settings.changelog": "Αρχείο αλλαγών", // Changelog
  "settings.githubUnavailablePrefix": "Δεν είναι δυνατή η σύνδεση στο GitHub: ", // Unable to connect to GitHub: 
  "settings.retryUpdateNetwork": "Ρυθμίστε ένα proxy ενημέρωσης ή μεταβείτε σε απευθείας σύνδεση και δοκιμάστε ξανά.", // Configure an update proxy or switch to a direct connection and try again.
  "settings.missingPackageStart": " δεν παρέχει πακέτο για ", //  does not provide a package for 
  "settings.missingPackageMiddle": " (λείπει ", //  (missing 
  "settings.missingPackageEnd": "). Οι αυτόματες ενημερώσεις δεν είναι διαθέσιμες.", // ). Automatic updates are unavailable.
  "settings.downloadStart": "Το ARTEX-InsBhrs θα κατεβάσει ", // ARTEX-InsBhrs will download 
  "settings.downloadEnd": ", θα επαληθεύσει το SHA256 και θα εκτελέσει έναν έλεγχο καλής λειτουργίας πριν αντικαταστήσει το πρόγραμμα. Η τρέχουσα έκδοση διατηρείται αν αποτύχει οποιοδήποτε βήμα.", // , verify SHA256 and run a smoke test before replacing the program. The current version is kept if any step fails.
  "settings.upToDateDetail": "Χρησιμοποιείτε την πιο πρόσφατη έκδοση.", // You are using the latest version.
  "settings.dockerUpdateHelpStart": "Στο Docker, η ενημέρωση/επαναφορά μέσα στην εφαρμογή επηρεάζει μόνο το δυαδικό ελέγχου του artex-insbhrs, όχι το docker-socket-proxy, το artex-insbhrs-gateway, το artex-insbhrs-sandbox ή τους κανόνες πυράνιας του host. Για πλήρη αναβάθμιση, εκτελέστε το ", // In Docker, in-app update/rollback affects only the artex-insbhrs control-plane binary, not docker-socket-proxy, artex-insbhrs-gateway, artex-insbhrs-sandbox, or host firewall rules. For a full upgrade, run 
  "settings.dockerUpdateHelpMiddle": "και για πλήρη επαναφορά εκτελέστε το ", // , and for a full rollback run 
  "settings.dockerUpdateHelpEnd": ".", // .
  "settings.dockerHostUpgradeTitle": "Πλήρης αναβάθμιση (εκτελείται στον κατάλογο εγκατάστασης του host)", // Full upgrade (run in host deployment directory)
  "settings.dockerHostUpgradeBadge": "Συνιστώμενο", // Recommended
  "settings.dockerHostUpgradeIntro": "Για εγκαταστάσεις Docker, εκτελέστε την εντολή παρακάτω στον Docker host σας, μέσα στον κατάλογο εγκατάστασης, για να ενημερώσετε μαζί το artex-insbhrs, το docker-socket-proxy, το artex-insbhrs-gateway, το artex-insbhrs-sandbox και τους κανόνες πυράνιας του host. Μην την εκτελείτε μέσα σε ενεργό container με το docker exec.", // For Docker deployments, run the command below on your Docker host in the deployment directory to update artex-insbhrs, docker-socket-proxy, artex-insbhrs-gateway, artex-insbhrs-sandbox, and host firewall rules together. Do not run it inside a running container via docker exec.
  "settings.dockerHostDeployDirLabel": "Κατάλογος εκτέλεσης (host)", // Run directory (host)
  "settings.dockerHostDeployDirGeneric": "Ο κατάλογος εγκατάστασης του host σας που περιέχει το update.sh και το docker-compose.yml", // Your host deployment directory containing update.sh and docker-compose.yml
  "settings.dockerHostCommandLabel": "Εντολή αναβάθμισης στον host", // Host upgrade command
  "settings.dockerHostCommandChecking": "Έλεγχος του GitHub για την πιο πρόσφατη επίσημη έκδοση. Η εντολή αναβάθμισης στον host με --tag θα εμφανιστεί μόλις εντοπιστεί η έκδοση…", // Checking GitHub for the latest official release. The host upgrade command with --tag will appear once the version is detected…
  "settings.dockerHostCommandPending": "Η έκδοση της πιο πρόσφατης επίσημης κυκλοφορίας δεν είναι ακόμη διαθέσιμη, οπότε δεν εμφανίζεται εντολή αναβάθμισης προς αντιγραφή. Ελέγξτε το δίκτυο ή το proxy ενημέρωσης και κάντε κλικ στο Έλεγχος για ενημερώσεις.", // The latest official release version is not available yet, so no copyable upgrade command is shown. Check your network or update proxy and click Check for updates.
  "settings.dockerHostCommandOnlyHint": "Η εντολή αυτή εκτελεί μόνο την αναβάθμιση του ARTEX-InsBhrs (τα αμετάβλητα image digest παραλείπονται αυτόματα). Για απομόνωση ασφαλείας, η κονσόλα web δεν εκτελεί ποτέ αυθαίρετες εντολές shell του host· κάντε κλικ παρακάτω για να αντιγράψετε την εντολή και εκτελέστε την στον κατάλογο εγκατάστασης του host.", // This command only runs the ARTEX-InsBhrs upgrade (unchanged image digests are skipped automatically). For security isolation, the web console never runs arbitrary host shell commands; click below to copy this command and run it in your host deployment directory.
  "settings.dockerHostPinnedTagWarning": "Το .env σας καθηλώνει το ARTEX_INSBHRS_TAG={{tag}}, οπότε το --tag {{target}} προστίθεται αυτόματα. Η εκτέλεση του ./update.sh --upgrade χωρίς --tag παραμένει στο {{tag}} αντί να μεταβεί στην νεότερη έκδοση.", // Your .env pins ARTEX_INSBHRS_TAG={{tag}}, so --tag {{target}} is added automatically. Running ./update.sh --upgrade without --tag stays on {{tag}} instead of moving to the newer release.
  "settings.dockerHostProxyHelp": "Χρησιμοποιεί από προεπιλογή το αποθηκευμένο proxy ενημέρωσης και μπορεί να επεξεργαστεί εδώ. Ένα έγκυρο proxy προστίθεται αυτόματα στην εντολή αναβάθμισης παρακάτω, ώστε να την αντιγράψετε και να την εκτελέσετε· κάντε κλικ στην Αποθήκευση για να το χρησιμοποιήσετε και στους ελέγχους έκδοσης.", // Uses your saved update proxy by default and can be edited right here. A valid proxy is automatically included in the upgrade command below so you can paste and run it; click Save to reuse it for version checks too.
  "settings.dockerHostProxyInvalid": "Μη έγκυρη URL proxy. Χρησιμοποιήστε http://, https://, socks5:// ή socks5h:// με έγκυρο host και προαιρετική θύρα (ή αφήστε το κενό για απευθείας σύνδεση).", // Invalid proxy URL. Use http://, https://, socks5://, or socks5h:// with a valid host and optional port (or leave empty for direct connection).
  "settings.copyHostUpgradeCommand": "Αντιγραφή εντολής αναβάθμισης", // Copy upgrade command
  "settings.runHostUpgradeCommand": "Αντιγραφή για εκτέλεση στον host", // Copy to run on host
  "settings.hostUpgradeCommandCopied": "Αντιγράφηκε", // Copied
  "settings.hostUpgradeCommandCopiedWithDir": "Η εντολή αναβάθμισης αντιγράφηκε. Επικολλήστε την και εκτελέστε την στον host, στον κατάλογο {{dir}} (όχι μέσα στο container).", // Upgrade command copied. Paste and run it on the host in {{dir}} (not inside the container).
  "settings.hostUpgradeCommandCopiedGeneric": "Η εντολή αναβάθμισης αντιγράφηκε. Επικολλήστε την και εκτελέστε την στον κατάλογο εγκατάστασης του host σας που περιέχει το update.sh και το docker-compose.yml (όχι μέσα στο container).", // Upgrade command copied. Paste and run it in your host deployment directory containing update.sh and docker-compose.yml (not inside the container).
  "settings.hostUpgradeCopyFailed": "Η αντιγραφή απέτυχε. Επιλέξτε και αντιγράψτε χειροκίνητα την εντολή παραπάνω.", // Copy failed. Please select and copy the command above manually.
  "settings.dockerBinaryOnlyTitle": "Μόνο το δυαδικό ελέγχου (δευτερεύον)", // Control-plane binary only (secondary)
  "settings.dockerBinaryOnlyUpdateTo": "Ενημέρωση μόνο του δυαδικού στην έκδοση {{version}}", // Update binary only to {{version}}
  "settings.dockerBinaryOnlyUpdateNow": "Ενημέρωση μόνο του δυαδικού", // Update binary only
  "settings.restarting": "Επανεκκίνηση και εφαρμογή της νέας έκδοσης. Παρακαλούμε περιμένετε· η σελίδα θα ανανεωθεί αυτόματα…", // Restarting and applying the new version. Please wait; the page will reload automatically…
  "settings.checkUpdates": "Έλεγχος για ενημερώσεις", // Check for updates
  "settings.updateTo": "Ενημέρωση στην έκδοση {{version}}", // Update to {{version}}
  "settings.updateNow": "Ενημέρωση τώρα", // Update now
  "settings.rollback": "Επαναφορά στην προηγούμενη έκδοση", // Roll back to previous version
  "settings.restartScriptHelpStart": "Οι ενημερώσεις με ένα κλικ απαιτούν ένα script επιτήρησης για την επανεκκίνηση του ARTEX-InsBhrs. Ξεκινήστε το ARTEX-InsBhrs χρησιμοποιώντας ", // One-click updates require a supervisor script to restart ARTEX-InsBhrs. Start ARTEX-InsBhrs using 
  "settings.restartScriptHelpMiddle": " (Windows: ", //  (Windows: 
  "settings.restartScriptHelpEnd": "). Εάν εκτελείτε απευθείας το δυαδικό artex-insbhrs, δεν θα επανεκκινηθεί αυτόματα μετά την έξοδό του.", // ). If you run the artex-insbhrs binary directly, it will not restart automatically after exiting.
  "settings.keywords.trafficCapture": "traffic capture recording proxy HTTP κίνηση σύλληψη καταγραφή", // traffic capture recording proxy HTTP
  "settings.keywords.trafficBinding": "Agent automatic traffic binding packets report evidence αυτόματη σύνδεση κίνησης πακέτα αναφορά απόδειξη", // Agent automatic traffic binding packets report evidence
  "settings.keywords.browserSecurity": "screenshots browser report timestamp OPSEC headers proxy TLS traffic στιγμιότυπα περιηγητή αναφορά χρονική σήμανση κεφαλίδες", // screenshots browser report timestamp OPSEC headers proxy TLS traffic
  "settings.keywords.globalProxy": "global proxy outbound IP egress SOCKS5 HTTP HTTPS pool rotation health check reconnection καθολικό εξαγωγή εξερχόμενη σύνολο εναλλαγή υγεία επανασύνδεση", // global proxy outbound IP egress SOCKS5 HTTP HTTPS pool rotation health check reconnection
  "settings.keywords.constraints": "operation constraints allow deny planner worker brute force περιορισμοί λειτουργίας επιτρέπω απαγορεύω επίθεση", // operation constraints allow deny planner worker brute force
  "settings.keywords.noa": "experimental noa compaction context compression πειραματικό συμπίεση περιεχομένου", // experimental noa compaction context compression
  "settings.keywords.autoTitles": "automatic titles task names conversations chat αυτόματοι τίτλοι ονόματα εργασιών συνομιλίες συνομιλία", // automatic titles task names conversations chat
  "settings.keywords.intelligence": "task intelligence credentials leads sensitive data πληροφορίες διαπιστευτήρια ενδείξεις ευαίσθητα δεδομένα", // task intelligence credentials leads sensitive data
  "settings.keywords.webSearch": "web search Brave Tavily DuckDuckGo DeepSeek web_search αναζήτηση ιστού", // web search Brave Tavily DuckDuckGo DeepSeek web_search
  "settings.keywords.python": "Python interpreter custom scripts script διερμηνευτής σενάρια", // Python interpreter custom scripts script
  "settings.keywords.workers": "Worker concurrency model pools parallel ταυτοχρονισμός σύνολα μοντέλων παράλληλα", // Worker concurrency model pools parallel
  "settings.keywords.chatSend": "chat input send shortcut keyboard Enter Shift Ctrl συνομιλία εισαγωγή αποστολή συντόμευση πληκτρολόγιο", // chat input send shortcut keyboard Enter Shift Ctrl
  "settings.keywords.language": "language locale greek english interface translation γλώσσα διεθνής ελληνικά αγγλικά μετάφραση διεπαφή", // language locale greek english interface translation
  "settings.failureCount": "{{count}} αποτυχίες", // {{count}} failures
  "settings.failureCount_one": "{{count}} αποτυχία", // {{count}} failure
  "settings.failureCount_other": "{{count}} αποτυχίες", // {{count}} failures
  "settings.switchHistory": "Πρόσφατες εναλλαγές ({{count}})", // Recent switches ({{count}})
  "settings.workerTotal": "Σύνολο: {{count}} συνεδρίες Worker", // Total: {{count}} Worker sessions
  "settings.workerTotal_one": "Σύνολο: {{count}} συνεδρία Worker", // Total: {{count}} Worker session
  "settings.workerTotal_other": "Σύνολο: {{count}} συνεδρίες Worker", // Total: {{count}} Worker sessions
  "settings.sendMode.enter": "Enter για αποστολή, Shift+Enter για νέα γραμμή", // Enter to send, Shift+Enter for a new line
  "settings.sendMode.ctrl-enter": "Ctrl+Enter για αποστολή, Enter για νέα γραμμή", // Ctrl+Enter to send, Enter for a new line
  "settings.webSearchOverview": "Αυτός είναι ο κύριος διακόπτης και η διαμόρφωση παρόχου για την αναζήτηση στον web. Μόλις ενεργοποιηθεί, μπορείτε να ενεργοποιήσετε το web_search στις ρυθμίσεις κάθε Agent. Επιστρέφει τίτλους, συνδέσμους και περιλήψεις· το WebFetch ανακτά το περιεχόμενο των σελίδων. Η αναζήτηση στον web είναι ανεξάρτητη από την καταγραφή κίνησης και δεν χρησιμοποιεί το proxy καταγραφής.", // This is the master switch and provider configuration for web search. Once enabled, you can turn on web_search in each Agent’s settings. It returns titles, links and summaries; WebFetch retrieves page content. Web search is independent of traffic capture and does not use the capture proxy.
  "settings.searchProviderHelp": "Επιλέξτε DuckDuckGo (ddgs, χωρίς κλειδί), Brave (δωρεάν επίπεδο, απαιτείται κλειδί API του Brave), Tavily (απαιτείται κλειδί API του Tavily) ή DeepSeek (απαιτείται ξεχωριστό κλειδί Search API). Όταν ο κύριος διακόπτης είναι κλειστός, η αναζήτηση στον web δεν είναι διαθέσιμη σε κανένα Agent.", // Choose DuckDuckGo (ddgs, no key required), Brave (free tier, Brave API key required), Tavily (Tavily API key required), or DeepSeek (a separate Search API key is required). When the master switch is off, web search is unavailable to all Agents.
  "settings.updateNetworkLoadFailed": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων δικτύου ενημέρωσης: {{message}}", // Could not load update network settings: {{message}}
  "settings.nonReleaseVersion": "Η έκδοση {{version}} δεν είναι επίσημη κυκλοφορία. Οι ενημερώσεις με ένα κλικ είναι απενεργοποιημένες.", // Version {{version}} is not an official release. One-click updates are disabled.
  "settings.progress.idle": "Προετοιμασία…", // Preparing…
  "settings.progress.downloading": "Λήψη της ενημέρωσης…", // Downloading update…
  "settings.progress.verifying": "Επαλήθευση SHA256…", // Verifying SHA256…
  "settings.progress.extracting": "Εξαγωγή και εκτέλεση ελέγχου καλής λειτουργίας…", // Extracting and running a smoke test…
  "settings.progress.staged": "Η νέα έκδοση είναι έτοιμη. Επανεκκίνηση…", // The new version is ready. Restarting…
  "settings.progress.failed": "Η ενημέρωση απέτυχε", // Update failed
  "settings.directIp": "Άμεση IP", // Direct IP
  "settings.globalProxyIp": "IP καθολικού proxy", // Global proxy IP
  "settings.probingIp": "Δοκιμή της εξερχόμενης IP…", // Probing outbound IP…
  "settings.noEgressResults": "Δεν υπάρχουν ακόμη αποτελέσματα εξερχόμενης IP", // No outbound IP results yet
  "settings.refreshEgress": "Ανανέωση εξερχόμενης IP", // Refresh outbound IP
  "settings.hideEgress": "Απόκρυψη εξερχόμενης IP", // Hide outbound IP
  "settings.noProbeResult": "Δεν επιστράφηκε αποτέλεσμα", // No result returned
  "settings.notConfigured": "Μη ρυθμισμένο", // Not configured
  "settings.connected": "Συνδεδεμένο", // Connected
  "settings.egressCheck.direct": "① Άμεση εξερχόμενη IP", // ① Direct outbound IP
  "settings.egressCheck.global": "② Εξερχόμενη IP του καθολικού proxy", // ② Global proxy outbound IP
  "settings.noGlobalProxy": "Δεν έχει ρυθμιστεί καθολικό proxy", // No global proxy configured
  "settings.category.maintenance": "Σύστημα & συντήρηση", // System & maintenance
  "settings.category.maintenanceHint": "Ενημερώσεις και αντίγραφα ασφαλείας", // Updates and backups
  "settings.category.security": "Ασφάλεια & πρόσβαση", // Security & access
  "settings.category.securityHint": "Ταυτοποίηση και εξωτερικό MCP", // Auth and external MCP
  "settings.category.runtime": "Sandbox & χρόνος εκτέλεσης", // Sandbox & runtime
  "settings.category.runtimeHint": "Containers, workers και Python", // Containers, workers and Python
  "settings.category.preferences": "Αναζήτηση & διεπαφή", // Search & interface
  "settings.category.preferencesHint": "Αναζήτηση στον web και συντομεύσεις", // Web search and shortcuts
  "settings.searchCount": "{{count}} αντιστοιχίσεις", // {{count}} matched
  "settings.searchNoResults": "Δεν βρέθηκαν ρυθμίσεις που ταιριάζουν", // No matching settings found
  "settings.searchNoResultsHint": "Δοκιμάστε λέξεις-κλειδιά όπως sandbox, proxy, στιγμιότυπο, workers ή MCP.", // Try keywords such as sandbox, proxy, screenshot, workers, or MCP.
  "settings.status.on": "Ενεργό", // On
  "settings.status.off": "Ανενεργό", // Off
  "settings.overview.capture": "Καταγραφή", // Capture
  "settings.overview.opsec": "OPSEC", // OPSEC
  "settings.overview.search": "Αναζήτηση", // Search
  "settings.overview.workers": "Workers", // Workers
  "settings.trafficRecordingTitle": "Καταγραφή κίνησης & αυτόματη σύνδεση", // Traffic capture & auto-binding
  "settings.trafficRecordingHelp": "Ελέγξτε την καταγραφή της κίνησης HTTP από τα Agent και την αυτόματη σύνδεση αποδεικτικών κίνησης για τα ευρήματα.", // Control Agent HTTP traffic recording and automatic traffic evidence binding for findings.
  "settings.storeErrorTrafficHint": "Η κίνηση σφαλμάτων σύνδεσης και DNS απορρίπτεται από προεπιλογή· ενεργοποιήστε την ανά πάσα στιγμή στο Proxy & Egress ή στην Κίνηση.", // Connection and DNS error traffic is dropped by default; enable it anytime in Proxy & Egress or Traffic.
  "settings.automationTitle": "Αυτοματοποίηση & πειραματικά", // Automation & experimental
  "settings.automationHelp": "Διαχειρίστε την αυτόματη ονοματολογία εργασιών/συνομιλιών και την πειραματική συμπύκνωση περιεχομένου.", // Manage automatic naming for tasks/chats and experimental context compaction.
  "settings.experimentalBadge": "Πειραματικό", // Experimental
  "settings.localScopeBadge": "Μόνο πρόγραμμα περιήγησης", // Browser only
} satisfies Record<string, string>;
