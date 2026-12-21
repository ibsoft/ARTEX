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
  "settings.workerLimit": "Ο συνολικός αριθμός των Worker δεν μπορεί να ξεπερνά τις 50", // The total number of Workers cannot exceed 50
  "settings.duplicatePoolProfile": "Κάθε προφίλ LLM μπορεί να επιλεγεί μόνο μία φορά", // Each LLM profile can only be selected once
  "settings.workerPoolsSaved": "Τα σύνολα μοντέλων αποθηκεύτηκαν; οι εργασίες που ακολουθούν την καθολική διαμόρφωση ενημερώθηκαν αμέσως", // Model pools saved; tasks following the global configuration have been updated live
  "settings.saveFailed": "Δεν ήταν δυνατή η αποθήκευση: {{message}}", // Could not save: {{message}}
  "settings.positiveConcurrency": "Ο ταυτοχρονισμός πρέπει να είναι θετικός ακέραιος αριθμός", // Concurrency must be a positive whole number
  "settings.workersSaved": "Ο αριθμός των Worker αποθηκεύτηκε; οι εργασίες που ακολουθούν την καθολική διαμόρφωση ενημερώθηκαν αμέσως", // Worker count saved; tasks following the global configuration have been updated live
  "settings.saveFailedPrefix": "Δεν ήταν δυνατή η αποθήκευση: ", // Could not save: 
  "settings.pythonSaved": "Οι ρυθμίσεις του Python interpreter αποθηκεύτηκαν", // Python interpreter settings saved
  "settings.workerConfigLocked": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων. Η διαμόρφωση των Worker είναι κλειδωμένη για την προστασία των συνόλων μοντέλων στον διακομιστή.", // Settings could not be loaded. Worker configuration is locked to protect the model pools on the server.
  "settings.screenshotsEnabled": "Το εργαλείο στιγμιότυπων προγράμματος περιήγησης ενεργοποιήθηκε", // Browser screenshot tool enabled
  "settings.screenshotsDisabled": "Το εργαλείο στιγμιότυπων προγράμματος περιήγησης απενεργοποιήθηκε", // Browser screenshot tool disabled
  "settings.timestampsEnabled": "Οι χρονικές σημάνσεις στιγμιότυπων ενεργοποιήθηκαν", // Screenshot timestamps enabled
  "settings.timestampsDisabled": "Οι χρονικές σημάνσεις στιγμιότυπων απενεργοποιήθηκαν", // Screenshot timestamps disabled
  "settings.opsecEnabled": "Οι οδηγίες OPSEC ενεργοποιήθηκαν", // OPSEC guidelines enabled
  "settings.opsecDisabled": "Οι οδηγίες OPSEC απενεργοποιήθηκαν", // OPSEC guidelines disabled
  "settings.category.system": "Σύστημα και λογαριασμός", // System and account
  "settings.category.systemHint": "Έκδοση, σύνδεση και βασικές ρυθμίσεις", // Version, sign-in and basic settings
  "settings.category.traffic": "Κίνηση και ασφάλεια", // Traffic and security
  "settings.category.trafficHint": "Κίνηση, proxy, στιγμιότυπα και OPSEC", // Traffic, proxies, screenshots and OPSEC
  "settings.category.agent": "Συμπεριφορά των Agent", // Agent behavior
  "settings.category.agentHint": "Περιορισμοί, νοημοσύνη και αυτοματοποίηση", // Constraints, intelligence and automation
  "settings.category.network": "Δίκτυο και εργαλεία", // Network and tools
  "settings.category.networkHint": "Αναζήτηση, script και ταυτοχρονισμός", // Search, scripts and concurrency
  "settings.category.chat": "Συνομιλία και διεπαφή", // Chat and interface
  "settings.category.chatHint": "Προτιμήσεις εισαγωγής και αλληλεπίδρασης", // Input and interaction preferences
  "settings.trafficBindingEnabled": "Η αυτόματη σύνδεση κίνησης ενεργοποιήθηκε", // Automatic traffic binding enabled
  "settings.trafficBindingDisabled": "Η αυτόματη σύνδεση κίνησης απενεργοποιήθηκε", // Automatic traffic binding disabled
  "settings.noaEnabled": "Ενεργοποιήθηκε η συμπύκνωση πλαισίου noa· ισχύει για τις εκτελέσεις που ξεκινούν αργότερα", // noa context compaction enabled; applies to runs started afterward
  "settings.noaDisabled": "Απενεργοποιήθηκε η συμπύκνωση πλαισίου noa· αποκαταστάθηκε η ενσωματωμένη συμπύκνωση", // noa context compaction disabled; built-in compaction restored
  "settings.webSearchSaved": "Οι ρυθμίσεις αναζήτησης στον web αποθηκεύτηκαν", // Web search settings saved
  "settings.braveKeySaved": "Το κλειδί API του Brave αποθηκεύτηκε", // Brave API key saved
  "settings.tavilyKeySaved": "Το κλειδί API του Tavily αποθηκεύτηκε", // Tavily API key saved
  "settings.deepSeekKeySaved": "Το κλειδί API του DeepSeek Search αποθηκεύτηκε", // DeepSeek Search API key saved
  "settings.searchProxySaved": "Ο proxy εξόδου αποθηκεύτηκε", // Outbound proxy saved
  "settings.searchProxyCleared": "Ο proxy εξόδου καθαρίστηκε· χρησιμοποιείται άμεση σύνδεση", // Outbound proxy cleared; using a direct connection
  "settings.poolOverridesProxy": "Όταν η δεξαμενή proxy έχει καταχωρίσεις, αυτό το πεδίο δείχνει μόνο τον ενεργό proxy. Επεξεργαστείτε ή αλλάξτε proxy μέσα στη δεξαμενή.", // When the proxy pool has entries, this field only shows the active proxy. Edit or switch proxies in the pool.
  "settings.globalProxySaved": "Ο καθολικός proxy αποθηκεύτηκε", // Global proxy saved
  "settings.globalProxyCleared": "Ο καθολικός proxy καθαρίστηκε· χρησιμοποιείται άμεση σύνδεση", // Global proxy cleared; using a direct connection
  "settings.importLineError": "Γραμμή {{line}}: {{message}}", // Line {{line}}: {{message}}
  "settings.proxyPoolImported": "Η δεξαμενή proxy εισήχθη", // Proxy pool imported
  "settings.importFailedPrefix": "Δεν ήταν δυνατή η εισαγωγή: ", // Could not import: 
  "settings.invalidRotationInterval": "Το διάστημα εναλλαγής πρέπει να είναι ακέραιος αριθμός τουλάχιστον 3 δευτερολέπτων", // The rotation interval must be a whole number of at least 3 seconds
  "settings.rotationSaved": "Οι ρυθμίσεις εναλλαγής της δεξαμενής proxy αποθηκεύτηκαν", // Proxy pool rotation settings saved
  "settings.allProxiesTested": "Ολοκληρώθηκαν όλα τα τεστ proxy", // All proxy tests completed
  "settings.probeFailedPrefix": "Η δοκιμή απέτυχε: ", // Probe failed: 
  "settings.updateFailedPrefix": "Η ενημέρωση απέτυχε: ", // Update failed: 
  "settings.deleteFailedPrefix": "Δεν ήταν δυνατή η διαγραφή: ", // Could not delete: 
  "settings.reconnectSaved": "Οι ρυθμίσεις επανασύνδεσης proxy αποθηκεύτηκαν", // Proxy reconnection settings saved
  "settings.probeServiceSaved": "Η υπηρεσία δοκιμής IP αποθηκεύτηκε", // IP probe service saved
  "settings.probeServiceReset": "Η προεπιλεγμένη υπηρεσία δοκιμής IP αποκαταστάθηκε", // Default IP probe service restored
  "settings.probeServiceSaveFailed": "Δεν ήταν δυνατή η αποθήκευση της υπηρεσίας δοκιμής IP: {{message}}", // Could not save IP probe service: {{message}}
  "settings.egressResult": "IP εξόδου: {{ip}}", // Outbound IP: {{ip}}
  "settings.probeSucceeded": "Η δοκιμή πέτυχε", // Probe successful
  "settings.egressFailed": "Η δοκιμή IP εξόδου απέτυχε", // Outbound IP probe failed
  "settings.egressShown": "Η IP εξόδου εμφανίζεται πλέον στην κεφαλίδα", // Outbound IP is now shown in the header
  "settings.egressHidden": "Η IP εξόδου κρύβεται πλέον από την κεφαλίδα", // Outbound IP is now hidden from the header
  "settings.egressVisibilityFailed": "Δεν ήταν δυνατή η αποθήκευση της προτίμησης IP στην κεφαλίδα: ", // Could not save header IP preference: 
  "settings.searchTestSucceeded": "Το τεστ αναζήτησης πέτυχε · το {{backend}} επέστρεψε {{count}} αποτελέσματα", // Search test passed · {{backend}} returned {{count}} results
  "settings.searchTestFailedPrefix": "Το τεστ αναζήτησης απέτυχε: ", // Search test failed: 
  "settings.unknownError": "Άγνωστο σφάλμα", // Unknown error
  "settings.credentialsSaved": "Οι ρυθμίσεις επεξεργασίας διαπιστευτηρίων αποθηκεύτηκαν", // Credential processing settings saved
  "settings.title": "Ρυθμίσεις συστήματος", // System settings
  "settings.subtitle": "Καθολικά χειριστήρια εκτέλεσης", // Global runtime controls
  "settings.searchPlaceholder": "Αναζήτηση ρυθμίσεων, π.χ. στιγμιότυπα, OPSEC, proxy, κίνηση", // Search settings, e.g. screenshots, OPSEC, proxies, traffic
  "settings.searchLabel": "Αναζήτηση ρυθμίσεων συστήματος", // Search system settings
  "settings.directory": "Κατάλογος ρυθμίσεων", // Settings directory
  "settings.categoriesLabel": "Κατηγορίες ρυθμίσεων συστήματος", // System settings categories
  "settings.searchResults": "Αποτελέσματα αναζήτησης", // Search results
  "settings.matchingSettings": "Ρυθμίσεις που ταιριάζουν με «{{query}}»", // Settings matching “{{query}}”
  "settings.clearSearch": "Εκκαθάριση αναζήτησης", // Clear search
  "settings.keywords.update": "update version upgrade ενημέρωση έκδοση αναβάθμιση", // update version upgrade
  "settings.keywords.backup": "backup restore migrate migration export import data αντίγραφο ασφαλείας επαναφορά μεταφορά μετανάστευση εξαγωγή εισαγωγή δεδομένα", // backup restore migrate migration export import data
  "settings.backup.title": "Αντίγραφο ασφαλείας και μεταφορά", // Backup and migration
  "settings.backup.help": "Εξάγετε όλα τα δεδομένα (βάση δεδομένων, χώρους εργασιών, συνεδρίες, κίνηση, αποδείξεις, πακέτα αρχειοθέτησης, πιστοποιητικό MITM και δεξιότητες) σε ένα αρχείο και έπειτα αποκαταστήστε το σε άλλη μηχανή για μεταφορά.", // Export all data (database, task workspaces, sessions, traffic, evidence, archive packages, MITM certificate and skills) in one file, then restore it on another machine to migrate.
  "settings.backup.download": "Λήψη αντιγράφου ασφαλείας", // Download backup
  "settings.backup.downloadStarted": "Το αντίγραφο ασφαλείας δημιουργείται και θα ληφθεί απευθείας. Οι μεγάλες εγκαταστάσεις χρειάζονται λίγη ώρα.", // The backup is being generated and will download directly. Large installations take a while.
  "settings.backup.downloadFailedPrefix": "Δεν ήταν δυνατή η λήψη του αντιγράφου ασφαλείας: ", // Could not download backup: 
  "settings.backup.restore": "Επαναφορά από αντίγραφο ασφαλείας", // Restore from backup
  "settings.backup.uploading": "Μεταφόρτωση και επαλήθευση του αντιγράφου ασφαλείας…", // Uploading and verifying the backup…
  "settings.backup.restoreFailedPrefix": "Η επαναφορά απέτυχε: ", // Restore failed: 
  "settings.backup.confirmTitle": "Αντικατάσταση όλων των τρεχουσών δεδομένων με αυτό το αντίγραφο ασφαλείας;", // Replace all current data with this backup?
  "settings.backup.confirmBody": "Οι εργασίες, τα περιουσιακά στοιχεία, τα ευρήματα, οι ρυθμίσεις, τα αρχεία και η κίνηση αυτής της εγκατάστασης θα αντικατασταθούν από τα περιεχόμενα του «{{name}}». Δεν είναι δυνατή η ανάκληση. Μετά την επαλήθευση της μεταφόρτωσης, το ARTEX-InsBhrs επανεκκινείται και διακόπτει τις εργασίες που εκτελούνται εδώ· οι εργασίες που δεν ολοκληρώθηκαν από το αντίγραφο ξεκινούν σε παύση αντί να συνεχίσουν αυτόματα. Κατεβάστε πρώτα ένα αντίγραφο ασφαλείας των τρεχουσών δεδομένων.", // Tasks, assets, findings, settings, files and traffic on this instance will be replaced by the contents of “{{name}}”. This cannot be undone. After the upload is verified, ARTEX-InsBhrs restarts and stops tasks currently running here; any unfinished tasks from the backup start paused rather than resuming automatically. Download a backup of the current data first.
  "settings.backup.cancel": "Ακύρωση", // Cancel
  "settings.backup.confirm": "Αντικατάσταση και επανεκκίνηση", // Replace and restart
  "settings.backup.restarting": "Το αντίγραφο ασφαλείας επαληθεύτηκε. Επανεκκίνηση για την επαναφορά των δεδομένων. Παρακαλώ περιμένετε· η σελίδα θα ανανεωθεί αυτόματα…", // Backup verified. Restarting to restore data. Please wait; the page will reload automatically…
  "settings.backup.restoreTimeout": "Έληξε το χρονικό όριο αναμονής για την επανεκκίνηση της υπηρεσίας (ένα μεγάλο αντίγραφο ασφαλείας ενδέχεται να επαναφέρεται ακόμη στον διακομιστή). Ελέγξτε τα αρχεία καταγραφής του backend, ανανεώστε αργότερα ή βεβαιωθείτε ότι το ARTEX-InsBhrs ξεκίνησε με το start.sh / start.bat.", // Timed out waiting for the service to restart (a large backup may still be restoring on the server). Check the backend logs, refresh later, or confirm ARTEX-InsBhrs was started with start.sh / start.bat.
  "settings.backup.lastRestoreOk": "Επαναφέρθηκε από αντίγραφο ασφαλείας στις {{time}} (έκδοση αντιγράφου {{version}}).", // Restored from a backup at {{time}} (backup version {{version}}).
  "settings.backup.lastRestoreFailed": "Η τελευταία επαναφορά απέτυχε: {{message}}", // The last restore failed: {{message}}
  "settings.backup.pending": "Το αντίγραφο ασφαλείας που μεταφορτώθηκε θα επαναφέρεται στην επόμενη επανεκκίνηση.", // An uploaded backup will be restored at the next restart.
  "settings.backup.note": "Θέστε σε παύση ή ολοκληρώστε τις ενεργές και τις εκκρεμείς εργασίες πριν κατεβάσετε αντίγραφο ασφαλείας. Η επαναφορά απαιτεί την ίδια ή νεότερη έκδοση του ARTEX-InsBhrs. Ο κωδικός σύνδεσης, το Basic Auth και οι ρυθμίσεις LLM μεταφέρονται μαζί με τη βάση δεδομένων, οπότε συνδεθείτε αργότερα με τον κωδικό της αρχικής εγκατάστασης. Οι δεξιότητες που υπάρχουν ήδη στη νέα μηχανή διατηρούν το τοπικό αντίγραφο.", // Pause or finish active and queued tasks before downloading a backup. Restoring requires the same or a newer ARTEX-InsBhrs version. The sign-in password, Basic Auth and LLM settings move with the database, so sign in with the original instance's password afterwards. Skills that already exist on the new machine keep the local copy.
  "settings.keywords.basicAuth": "basic auth authentication sign-in login username password basic auth ταυτοποίηση σύνδεση όνομα χρήστη κωδικός", // basic auth authentication sign-in login username password
  "settings.keywords.mcpServer": "mcp server access token agent orchestration external bot audit allowlist whitelist source ip διακομιστής access token εξωτερικό έλεγχος λίστα επιτρεπόμενων πηγών", // mcp server access token agent orchestration external bot audit allowlist whitelist source ip
  "settings.keywords.sandbox": "sandbox container isolation docker image memory cpu pids lifecycle stop prune sandbox container απομόνωση εικόνα μνήμη cpu pids κύκλος ζωής διακοπή", // sandbox container isolation docker image memory cpu pids lifecycle stop prune
  "settings.proxyMovedDesc": "Ο καθολικός proxy εξόδου, η εναλλαγή της δεξαμενής proxy, η μαύρη λίστα εξόδου και ο έλεγχος των αποκλεισμένων έχουν μεταφερθεί στην ειδική σελίδα Proxy & Egress.", // Global egress proxy, proxy pool rotation, egress blacklist and block audit have moved to the dedicated Proxy & Egress page.
  "settings.openProxyPage": "Άνοιγμα του Proxy & Egress", // Open Proxy & Egress
  "settings.trafficCapture": "Καταγραφή κίνησης", // Traffic capture
  "settings.trafficCaptureHelp": "Όταν είναι ενεργοποιημένη, όλη η κίνηση HTTP των Agent καταγράφεται μέσω του proxy καταγραφής. Οι Agent λαμβάνουν τα εργαλεία traffic_search / traffic_get και τις ρυθμίσεις proxy, συμπεριλαμβανομένων των οδηγιών για το proxy.", // When enabled, all Agent HTTP traffic is recorded through the capture proxy. Agents receive traffic_search / traffic_get tools and proxy settings, including proxy instructions.
  "settings.trafficCaptureOffStart": "Όταν είναι απενεργοποιημένη (προεπιλογή), δεν καταγράφεται κίνηση. Οι Agent ", // When disabled (the default), no traffic is recorded. Agents 
  "settings.willNot": "δεν", // do not
  "settings.trafficCaptureOffMiddle": " λαμβάνουν ρυθμίσεις proxy ή εργαλεία κίνησης, και οι οδηγίες τους ", // receive proxy settings or traffic tools, and their instructions 
  "settings.doNotContain": "δεν περιλαμβάνουν", // exclude
  "settings.trafficCaptureOffEnd": " πληροφορίες για το proxy. Η αλλαγή αυτής της ρύθμισης ανακατασκευάζει αμέσως τους Agent.", // proxy information. Changing this setting immediately rebuilds the Agents.
  "settings.captureOn": "Ενεργοποιημένη · Καταγραφή κίνησης και παροχή ρυθμίσεων proxy", // Enabled · Recording traffic and providing proxy settings
  "settings.captureOff": "Απενεργοποιημένη · Χωρίς καταγραφή ή ρυθμίσεις proxy", // Disabled · No recording or proxy settings
  "settings.trafficBinding": "Αυτόματη σύνδεση κίνησης των Agent", // Automatic Agent traffic binding
  "settings.trafficBindingHelp": "Ενεργοποιημένη από προεπιλογή. Όταν αποθηκεύεται ένα εύρημα, ο Agent αναφοράς εξετάζει τις υπάρχουσες αιτήσεις και απαντήσεις HTTP και συνδέει την αντίστοιχη κίνηση πριν γράψει την αναφορά. ", // Enabled by default. When a finding is saved, the report Agent reviews existing HTTP requests and responses and links matching traffic before writing the report. 
  "settings.trafficBindingCost": "Η εξέταση πακέτων και οι πρόσθετες κλήσεις εργαλείων καταναλώνουν επιπλέον token.", // Reviewing packets and making extra tool calls uses additional tokens.
  "settings.trafficBindingDetails": "Οι αναφορές μπορούν να υποβληθούν και για TCP, απεξαρμοσμένες αιτήσεις ή κίνηση χωρίς αντιστοιχία. Αυτή η ρύθμιση δεν επηρεάζει την καταγραφή κίνησης, τη χειροκίνητη σύνδεση ή την προβολή αποθηκευμένων αποδείξεων. Ισχύει στον επόμενο κύκλο των Agent· η απενεργοποίησή της απορρίπτει αμέσως τις νέες αυτόματες συνδέσεις.", // Reports can still be submitted for TCP, uncaptured requests or unmatched traffic. This setting does not affect traffic capture, manual binding or viewing saved evidence. It applies on the next Agent turn; disabling it immediately rejects new automatic bindings.
  "settings.bindingOn": "Ενεργοποιημένη · Χρησιμοποιεί πρόσθετα token", // Enabled · Uses additional tokens
  "settings.bindingOff": "Απενεργοποιημένη · Η χειροκίνητη σύνδεση παραμένει διαθέσιμη", // Disabled · Manual binding remains available
  "settings.browserSecurity": "Ασφάλεια προγράμματος περιήγησης και αναφορών", // Browser and report security
  "settings.browserSecurityHelp": "Διαχείριση των στιγμιότυπων αναφοράς, των χρονικών σημάνσεων και των οδηγιών OPSEC για τις αλληλεπιδράσεις με τον στόχο. Οι αλλαγές επηρεάζουν μόνο τις επόμενες εκτελέσεις των Agent.", // Manage report screenshots, timestamps and OPSEC guidelines for target interactions. Changes only affect subsequent Agent runs.
  "settings.browserScreenshots": "Στιγμιότυπα προγράμματος περιήγησης", // Browser screenshots
  "settings.browserScreenshotsHelp": "Ο Agent αναφοράς μπορεί να χρησιμοποιήσει το MCP του προγράμματος περιήγησης για να αποθηκεύσει στιγμιότυπα των βημάτων αναπαραγωγής.", // The report Agent can use the browser MCP to save screenshots of reproduction steps.
  "settings.screenshotTimestamp": "Χρονική σήμανση στιγμιότυπων", // Screenshot timestamp
  "settings.screenshotTimestampHelp": "Εμφάνιση της ημερομηνίας και της ώρας στην επάνω δεξιά γωνία των στιγμιότυπων, χωρίς τροποποίηση του αρχικού αρχείου.", // Show the date and time in the top-right corner of screenshots without modifying the original file.
  "settings.opsec": "Οδηγίες OPSEC", // OPSEC guidelines
  "settings.opsecHelp": "Απαίτηση από τους Agent εκτέλεσης να επαναχρησιμοποιούν χαρακτηριστικά κίνησης και προγράμματος περιήγησης, να μειώνουν τον θόρυβο των αιτήσεων και να σέβονται τις ρυθμίσεις proxy της πλατφόρμας και το εγκεκριμένο πεδίο εφαρμογής.", // Require execution Agents to reuse traffic and browser characteristics, reduce request noise, and respect platform proxy settings and authorized scope.
  "settings.globalProxy": "Καθολικός proxy", // Global proxy
  "settings.globalProxyHelp": "Ορίστε έναν κοινό proxy εξόδου για την κίνηση των Agent προς τους στόχους. Αφήστε το κενό για άμεση σύνδεση. Τα proxy της αναζήτησης στον web και του LLM ρυθμίζονται ξεχωριστά.", // Set a shared outbound proxy for Agent traffic to targets. Leave blank for a direct connection. Web search and LLM proxies are configured separately.
  "settings.proxyAddress": "Διεύθυνση proxy", // Proxy address
  "settings.globalProxyPlaceholder": "socks5://user:pass@host:1080 ή http://host:port (κενό = άμεση σύνδεση)", // socks5://user:pass@host:1080 or http://host:port (blank = direct)
  "settings.save": "Αποθήκευση", // Save
  "settings.testing": "Γίνεται δοκιμή…", // Testing…
  "settings.testProxy": "Δοκιμή proxy", // Test proxy
  "settings.proxyConfigured": "Ρυθμισμένο · Όλη η κίνηση προς τους στόχους χρησιμοποιεί αυτό το proxy", // Configured · All target traffic uses this proxy
  "settings.proxyUnconfigured": "Μη ρυθμισμένο · Η κίνηση προς τους στόχους συνδέεται απευθείας", // Not configured · Target traffic connects directly
  "settings.howProxyWorks": "Πώς λειτουργεί το proxy", // How the proxy works
  "settings.howProxyWorksHelp": "Με την καταγραφή κίνησης ενεργοποιημένη, αυτό το proxy βρίσκεται πριν από το proxy καταγραφής. Διαφορετικά, παρέχεται στα αιτήματα bash / WebFetch των Agent. Υποστηρίζονται HTTP, HTTPS και SOCKS5, με προαιρετικά διαπιστευτήρια. Όταν η καταγραφή είναι απενεργοποιημένη, τα εργαλεία γραμμής εντολών πρέπει να υποστηρίζουν το ALL_PROXY για να χρησιμοποιήσουν SOCKS5· εργαλεία όπως το Python urllib μπορεί να μην το υποστηρίζουν. Ενεργοποιήστε την καταγραφή κίνησης για να αποφύγετε αυτόν τον περιορισμό.", // With traffic capture enabled, this proxy is upstream of the capture proxy. Otherwise, it is provided to Agent bash / WebFetch requests. HTTP, HTTPS and SOCKS5 are supported, with optional credentials. When capture is disabled, command-line tools must support ALL_PROXY to use SOCKS5; tools such as Python urllib may not support it. Enable traffic capture to avoid this limitation.
  "settings.reconnection": "Επανασύνδεση μετά από αποτυχία", // Reconnection after failure
  "settings.reconnectionHelp": "Οι εργασίες που τέθηκαν σε παύση λόγω αποτυχίας proxy επανελέγχονται σύμφωνα με αυτή την πολιτική. Μετά την εξάντληση όλων των προσπαθειών, οι εργασίες παραμένουν σε παύση και μπορούν να συνεχιστούν χειροκίνητα.", // Tasks paused by a proxy failure retry according to this policy. After all attempts are exhausted, tasks remain paused and can be resumed manually.
  "settings.reconnectAttempts": "Μέγιστες προσπάθειες επανασύνδεσης", // Maximum reconnection attempts
  "settings.reconnectInterval": "Διάστημα επανασύνδεσης (δευτερόλεπτα)", // Reconnection interval (seconds)
  "settings.savePolicy": "Αποθήκευση πολιτικής", // Save policy
  "settings.showEgress": "Εμφάνιση IP εξόδου στην κεφαλίδα", // Show outbound IP in the header
  "settings.showEgressHelp": "Εμφάνιση της άμεσης IP και της IP του καθολικού proxy, με δοκιμή μέσω του αποθηκευμένου καθολικού proxy.", // Show the direct IP and global proxy IP, probing through the saved global proxy.
  "settings.egressTestDetails": "Σχετικά με τις δοκιμές IP εξόδου", // About outbound IP tests
  "settings.egressTestHelp": "Οι δοκιμές επικοινωνούν με μια υπηρεσία echo IP. Χωρίς προσαρμοσμένη URL, χρησιμοποιείται πρώτα το api.ipify.org και, αν αποτύχει, το ifconfig.me. Όταν οριστεί προσαρμοσμένη URL, χρησιμοποιείται μόνο αυτή η υπηρεσία. Συγκρίνετε την άμεση IP με την IP του proxy για να επιβεβαιώσετε ότι το proxy λειτουργεί. Μπορείτε να δοκιμάσετε μια αλλαγμένη URL πριν την αποθηκεύσετε.", // Tests contact an IP echo service. Without a custom URL, api.ipify.org is used first, then ifconfig.me if it fails. When a custom URL is set, only that service is used. Compare the direct and proxy IPs to confirm the proxy is working. You can test a changed URL before saving it.
  "settings.customProbe": "Προσαρμοσμένη υπηρεσία δοκιμής IP (προαιρετική)", // Custom IP probe service (optional)
  "settings.probeUrl": "URL υπηρεσίας δοκιμής IP", // IP probe service URL
  "settings.probePlaceholder": "Κενό = προεπιλεγμένη υπηρεσία· για ιδιωτικό δίκτυο: http://<private-IP>:<port>/", // Blank = default service; for a private network: http://<private-IP>:<port>/
  "settings.saving": "Αποθήκευση…", // Saving…
  "settings.saveProbe": "Αποθήκευση υπηρεσίας δοκιμής", // Save probe service
  "settings.probePersistenceHelp": "Μετά την αποθήκευση, αυτή η υπηρεσία χρησιμοποιείται για τις IP της κεφαλίδας, τις δοκιμές proxy, τους ελέγχους υγείας και την αυτόματη επανασύνδεση, ακόμη και μετά από ανανέωση ή επανεκκίνηση. Καθαρίστε την URL και αποθηκεύστε για να αποκατασταθεί η προεπιλεγμένη υπηρεσία.", // After saving, this service is used for header IPs, proxy tests, health checks and automatic reconnection, including after a refresh or restart. Clear the URL and save to restore the default service.
  "settings.probeResponseStart": "Μια προσαρμοσμένη υπηρεσία δοκιμής πρέπει να επιστρέφει μια IP ή JSON σε μορφή απλού κειμένου ", // A custom probe service must return a plain-text IP or JSON in the form 
  "settings.probeResponseEnd": ". Εάν οι δημόσιες υπηρεσίες δεν είναι προσβάσιμες, ή ο υπολογιστής και το proxy ιδιωτικού δικτύου μοιράζονται την ίδια δημόσια IP, χρησιμοποιήστε μια υπηρεσία δοκιμής ιδιωτικού δικτύου. Διαφορετικές IP για τα ① και ② επιβεβαιώνουν ότι η κίνηση χρησιμοποιεί το proxy ιδιωτικού δικτύου.", // . If public services are unreachable, or the computer and private-network proxy share the same public IP, use a private-network probe service. Different IPs for ① and ② confirm that traffic uses the private-network proxy.
  "settings.directProbeHint": "Συνδέεται χωρίς proxy, για σύγκριση με το ②", // Connects without a proxy, for comparison with ②
  "settings.captureProbeHint": "Πραγματική διεύθυνση δοκιμής: {{path}} (προωθείται μέσω της καταγραφής κίνησης)", // Actual probe address: {{path}} (forwarded through traffic capture)
  "settings.proxyProbeHint": "Συνδέεται μέσω αυτού του proxy· δεν χρειάζεται πρώτα αποθήκευση", // Connects through this proxy; no need to save first
  "settings.outboundIpHint": "Η δημόσια IP εξόδου που επιστρέφει η υπηρεσία δοκιμής", // The public-facing outbound IP returned by the probe service
  "settings.latencyHint": "Ο πλήρης χρόνος απόκρισης από το ARTEX-InsBhrs έως την απόκριση, συμπεριλαμβανομένου του κόμβου proxy όταν χρησιμοποιείται", // Full round-trip time from ARTEX-InsBhrs to the response, including the proxy hop when used
  "settings.viaPrefix": " · μέσω ", //  · via 
  "settings.proxyPool": "Δεξαμενή proxy", // Proxy pool
  "settings.currentProxyPrefix": "Τρέχον: ", // Current: 
  "settings.selectedProxy": "Επιλεγμένο proxy", // Selected proxy
  "settings.direct": "Απευθείας", // Direct
  "settings.testAll": "Δοκιμή όλων", // Test all
  "settings.importProxies": "Μαζική εισαγωγή proxy", // Import proxies in bulk
  "settings.importPlaceholder": "Ένα proxy ανά γραμμή: URL|name|notes", // One proxy per line: URL|name|notes
  "settings.import": "Εισαγωγή", // Import
  "settings.proxyCredentialsHidden": "Τα διαπιστευτήρια κρύβονται όταν εμφανίζονται οι διευθύνσεις των proxy.", // Credentials are hidden when proxy addresses are displayed.
  "settings.emptyProxyPool": "Δεν υπάρχουν proxy στη δεξαμενή.", // No proxies in the pool.
  "settings.enableProxy": "Ενεργοποίηση proxy", // Enable proxy
  "settings.testOutboundIp": "Δοκιμή IP εξόδου", // Test outbound IP
  "settings.probeFailed": "Η δοκιμή απέτυχε", // Probe failed
  "settings.notTested": "Χωρίς δοκιμή", // Not tested
  "settings.disabled": "Απενεργοποιημένο", // Disabled
  "settings.healthy": "Υγιές", // Healthy
  "settings.coolingDown": "Σε ψύξη", // Cooling down
  "settings.pendingCheck": "Σε αναμονή ελέγχου", // Awaiting check
  "settings.activeProxy": "Ενεργό", // Active
  "settings.noLatency": "Δεν υπάρχουν δεδομένα καθυστέρησης", // No latency data
  "settings.test": "Δοκιμή", // Test
  "settings.delete": "Διαγραφή", // Delete
  "settings.rotationHealth": "Εναλλαγή και έλεγχοι υγείας", // Rotation and health checks
  "settings.rotationHealthHelp": "Ρυθμίστε τις συνθήκες εναλλαγής proxy και τη συχνότητα των ελέγχων υγείας.", // Configure proxy rotation conditions and health check frequency.
  "settings.timedRotation": "Προγραμματισμένη εναλλαγή", // Scheduled rotation
  "settings.failureRotation": "Εναλλαγή σε αποτυχία", // Rotate on failure
  "settings.rotationOrder": "Σειρά εναλλαγής", // Rotation order
  "settings.sequential": "Διαδοχική", // Sequential
  "settings.random": "Τυχαία", // Random
  "settings.rotationInterval": "Διάστημα εναλλαγής (δευτερόλεπτα, ≥3)", // Rotation interval (seconds, ≥3)
  "settings.failureThreshold": "Όριο συνεχόμενων αποτυχιών", // Consecutive failure threshold
  "settings.cooldown": "Περίοδος ψύξης μετά από αποτυχία (δευτερόλεπτα)", // Failure cooldown (seconds)
  "settings.healthInterval": "Διάστημα ελέγχου υγείας (δευτερόλεπτα)", // Health check interval (seconds)
  "settings.saveRotation": "Αποθήκευση πολιτικής εναλλαγής", // Save rotation policy
  "settings.constraintInjection": "Εισαγωγή περιορισμών λειτουργίας", // Operation constraint injection
  "settings.constraintHelpStart": "Όταν είναι ενεργοποιημένη, οι ", // When enabled, each task’s 
  "settings.constraints": "περιορισμοί λειτουργίας", // operation constraints
  "settings.constraintHelpMiddle": " κάθε εργασίας (καταχωρίσεις allow/deny που τηρούνται στην επισκόπηση της εργασίας) προστίθενται στις σχετικές οδηγίες των Agent, για να καθορίσουν τα όρια της εξερεύνησης, όπως «μόνο η τρέχουσα θύρα» ή «χωρίς brute force».", // (allow/deny entries maintained in the task overview) are added to the relevant Agent instructions to define exploration boundaries, such as “current port only” or “no brute force”.
  "settings.constraintTargetsStart": "Εφαρμόστε τους περιορισμούς ξεχωριστά στον ", // Apply constraints independently to the 
  "settings.planner": "planner", // planner
  "settings.and": " και στον ", // and 
  "settings.worker": "worker", // worker
  "settings.constraintTargetsEnd": ". Και τα δύο είναι ενεργοποιημένα από προεπιλογή. Οι αλλαγές ισχύουν στον επόμενο κύκλο χωρίς ανακατασκευή των Agent. Ο Agent που είναι απενεργοποιημένος δεν λαμβάνει πλέον τους περιορισμούς.", // . Both are enabled by default. Changes take effect on the next turn without rebuilding Agents. A disabled Agent no longer receives the constraints.
  "settings.injectPlanner": "Εφαρμογή στον planner", // Apply to planner
  "settings.enabledSuffix": " · Ενεργοποιημένο", //  · Enabled
  "settings.disabledSuffix": " · Απενεργοποιημένο", //  · Disabled
  "settings.injectWorker": "Εφαρμογή στον worker", // Apply to worker
  "settings.experimental": "Πειραματικές δυνατότητες", // Experimental features
  "settings.experimentalHelp": "Δυνατότητες που βρίσκονται ακόμη υπό αξιολόγηση, απενεργοποιημένες από προεπιλογή. Ενδέχεται να αλλάξουν τη συμπεριφορά των Agent ή να επηρεάσουν τη σταθερότητα. Ενεργοποιήστε τις μόνο αφού κατανοήσετε τις επιπτώσεις.", // Features still under evaluation, disabled by default. They may change Agent behavior or affect stability. Enable them only after understanding the effects.
  "settings.noa": "συμπύκνωση πλαισίου noa", // noa context compaction
  "settings.noaHelpStart": ": Αφήστε το μοντέλο να συμπυκνώνει το μεγάλο ιστορικό συνομιλίας (norma v0.4.0). Όταν είναι ενεργοποιημένη, τέσσερα είδη Agent (", // : Let the model compact long conversation history (norma v0.4.0). When enabled, four types of Agent (
  "settings.noaAgentTypes": "planner / worker / κύριο Agent / chat", // planner / worker / main Agent / chat
  "settings.noaHelpEnd": ") χρησιμοποιούν τη διαχείριση πλαισίου noa αντί της ενσωματωμένης συμπύκνωσης. Το αρχικό περιεχόμενο αρχειοθετείται στον κατάλογο εργασίας της εργασίας για αναφορά. Οι αλλαγές ισχύουν για εκτελέσεις που ξεκινούν αργότερα, χωρίς ανακατασκευή των Agent. Η απενεργοποίηση αποκαθιστά αμέσως την ενσωματωμένη συμπύκνωση.", // ) use noa context management instead of built-in compaction. Original content is archived in the task working directory for reference. Changes apply to runs started afterward without rebuilding Agents. Disabling this immediately restores built-in compaction.
  "settings.autoTitles": "Αυτόματοι τίτλοι", // Automatic titles
  "settings.autoTitlesHelp": "Δημιουργία σύντομων ονομάτων για τις εργασίες που δημιουργούν οι Agent και τίτλων μετά το πρώτο μήνυμα συνομιλίας. Τα διακόπτερα αυτά είναι ανεξάρτητα και απενεργοποιημένα από προεπιλογή.", // Generate short names for Agent-created tasks and titles after the first chat message. These switches are independent and disabled by default.
  "settings.taskNames": "Ονόματα εργασιών", // Task names
  "settings.taskNamesHelp": "Δημιουργία ονόματος όταν ένας Agent δημιουργεί εργασία. Σε περίπτωση αποτυχίας, η εργασία παραμένει χωρίς όνομα.", // Generate a name when an Agent creates a task. On failure, keep the unnamed task.
  "settings.chatTitles": "Τίτλοι συνομιλίας", // Conversation titles
  "settings.chatTitlesHelp": "Δημιουργία τίτλου μετά το πρώτο μήνυμα. Πρώτα εμφανίζεται ένα συνοπτικό μήνυμα και διατηρείται αν αποτύχει η δημιουργία του τίτλου.", // Generate a title after the first message. A shortened message is shown first and kept if title generation fails.
  "settings.intelligence": "Νοημοσύνη εργασιών", // Task intelligence
  "settings.intelligenceHelp": "Αυτόματη καταγραφή διαπιστευτηρίων, υποδείξεων και ευαίσθητων δεδομένων που εντοπίζονται κατά τη διάρκεια μιας εργασίας, μαζί με τις αποδείξεις προέλευσης.", // Automatically record credentials, leads and sensitive data found during a task, along with source evidence.
  "settings.autoRecord": "Αυτόματη καταγραφή από τους Agent", // Automatic Agent recording
  "settings.autoRecordHelp": "Ενεργοποιημένη από προεπιλογή. Η αναφορά διαπιστευτηρίων, υποδείξεων και ευαίσθητων δεδομένων χρησιμοποιεί πρόσθετα token οδηγιών και αναφοράς των Agent. Αυτό καταγράφει μόνο δεδομένα· δεν ξεκινά την επεξεργασία των διαπιστευτηρίων. Η απενεργοποίησή της απενεργοποιεί επίσης τον Agent και τη σύνδεση κίνησης παρακάτω. Η υπάρχουσα νοημοσύνη και τα επεξεργασμένα αποτελέσματα παραμένουν διαθέσιμα.", // Enabled by default. Reporting credentials, leads and sensitive data uses additional Agent instruction and reporting tokens. This only records data; it does not start credential processing. Disabling it also disables the Agent and traffic binding below. Existing intelligence and processed results remain available.
  "settings.autoRecordEnabled": "Ενεργοποιήθηκε η αυτόματη καταγραφή νοημοσύνης", // Automatic intelligence recording enabled
  "settings.autoRecordDisabled": "Απενεργοποιήθηκε η αυτόματη καταγραφή νοημοσύνης", // Automatic intelligence recording disabled
  "settings.credentialAgent": "Agent επεξεργασίας διαπιστευτηρίων", // Credential processing Agent
  "settings.credentialAgentHelp": "Απενεργοποιημένος από προεπιλογή. Οργανώνει τα υπάρχοντα και τα νέα διαπιστευτήρια, διαχωρίζοντας και επισημαίνοντας ονόματα χρηστών, κωδικούς, token και cookies, χωρίς να αλλάζει την αρχική αναφορά ή την κατάσταση επαλήθευσης. Το πολύπλοκο κείμενο καταναλώνει επιπλέον token του μοντέλου· το JSON που αναλύεται όχι. Ενεργοποιήστε πρώτα την αυτόματη καταγραφή παραπάνω. Ρυθμίστε το μοντέλο στο Agents → Επεξεργασία διαπιστευτηρίων.", // Disabled by default. Organize existing and new credentials, separating and highlighting usernames, passwords, tokens and cookies without changing the original report or verification status. Complex text uses extra model tokens; parseable JSON does not. Enable automatic recording above first. Configure the model under Agents → Credential processing.
  "settings.bindTraffic": "Σύνδεση κίνησης", // Bind traffic
  "settings.bindTrafficHelp": "Απενεργοποιημένη από προεπιλογή και διαθέσιμη μόνο όταν ο Agent είναι ενεργοποιημένος. Αντιστοιχίζει περιουσιακά στοιχεία και διαπιστευτήρια με την καταγραφμένη κίνηση, συνδέει πραγματικές αιτήσεις ή απαντήσεις και αποθηκεύει τα αντίστοιχα αποσπάσματα. Δεν συνδέεται σε λογαριασμό και δεν θεωρεί την αντίστοιχη κίνηση ως επιτυχημένη επαλήθευση. Η απενεργοποίηση του Agent απενεργοποιεί και αυτή· οι υπάρχουσες συνδέσεις παραμένουν.", // Disabled by default and available only when the Agent is enabled. Match assets and credentials to captured traffic, link real requests or responses, and save matching excerpts. This does not sign in or treat matching traffic as successful verification. Disabling the Agent also disables this; existing bindings remain.
  "settings.webSearch": "Αναζήτηση στον web", // Web search
  "settings.searchOn": "Ενεργοποιημένη · Μπορεί να ενεργοποιηθεί ξεχωριστά στις ρυθμίσεις των Agent", // Enabled · Can be enabled individually in Agent settings
  "settings.searchOff": "Απενεργοποιημένη · Η αναζήτηση στον web δεν είναι διαθέσιμη σε κανέναν Agent", // Disabled · Web search is unavailable to all Agents
  "settings.searchProvider": "Πάροχος αναζήτησης", // Search provider
  "settings.chooseProvider": "Επιλογή παρόχου", // Select provider
  "settings.duckDuckGo": "DuckDuckGo (ddgs · δωρεάν, χωρίς κλειδί)", // DuckDuckGo (ddgs · free, no key)
  "settings.braveOption": "Brave (δωρεάν επίπεδο · απαιτεί κλειδί)", // Brave (free tier · key required)
  "settings.tavilyOption": "Tavily (απαιτεί κλειδί)", // Tavily (key required)
  "settings.deepSeekOption": "DeepSeek (επίσημο)", // DeepSeek (official)
  "settings.deepSeekSearch": "Αναζήτηση στον web με DeepSeek", // DeepSeek web search
  "settings.deepSeekHelp": "Χρησιμοποιήστε το ξεχωριστό API DeepSeek Search / Fetch για την αναζήτηση και την εξαγωγή σελίδων. Το μοντέλο του τρέχοντος Agent δημιουργεί τα ερωτήματα και οργανώνει τα αποτελέσματα.", // Use the separate DeepSeek Search / Fetch API for search and page extraction. The current Agent’s model generates queries and organizes results.
  "settings.deepSeekNetworkHelp": "Το ARTEX-InsBhrs στέλνει τα αιτήματα στο DeepSeek από τον διακομιστή, χρησιμοποιώντας τον ξεχωριστό proxy εξόδου παραπάνω, αν έχει ρυθμιστεί. Τα κλειδιά API αποθηκεύονται στον διακομιστή και δεν εμφανίζονται ποτέ.", // ARTEX-InsBhrs sends requests to DeepSeek from the server, using the separate outbound proxy above if configured. API keys are stored on the server and never shown.
  "settings.keyConfiguredPlaceholder": "Ρυθμισμένο (αφήστε κενό για να διατηρηθεί)", // Configured (leave blank to keep)
  "settings.keyConfigured": "Το κλειδί API έχει ρυθμιστεί", // API key configured
  "settings.configured": "Ρυθμισμένο", // Configured
  "settings.braveKeyPlaceholder": "Εισαγάγετε το κλειδί API του Brave", // Enter Brave API key
  "settings.braveMissingKey": "Έχει επιλεγεί το Brave αλλά δεν έχει ρυθμιστεί κλειδί. Το εργαλείο αναζήτησης παραμένει απενεργοποιημένο μέχρι να αποθηκευτεί κλειδί.", // Brave is selected but no key is configured. The search tool stays disabled until a key is saved.
  "settings.braveQuota": "Το δωρεάν επίπεδο παρέχει περίπου 2.000 αιτήματα τον μήνα. Αποκτήστε κλειδί στο https://brave.com/search/api/.", // The free tier provides approximately 2,000 requests per month. Get a key at https://brave.com/search/api/.
  "settings.tavilyKeyPlaceholder": "Εισαγάγετε το κλειδί API του Tavily (tvly-…)", // Enter Tavily API key (tvly-…)
  "settings.tavilyMissingKey": "Έχει επιλεγεί το Tavily αλλά δεν έχει ρυθμιστεί κλειδί. Το εργαλείο αναζήτησης παραμένει απενεργοποιημένο μέχρι να αποθηκευτεί κλειδί.", // Tavily is selected but no key is configured. The search tool stays disabled until a key is saved.
  "settings.tavilySignup": "Εγγραφή στο https://tavily.com για λήψη κλειδιού API.", // Register at https://tavily.com to get an API key.
  "settings.outboundProxy": "Proxy εξόδου (προαιρετικό)", // Outbound proxy (optional)
  "settings.proxyPlaceholder": "http://host:port ή socks5://host:port (κενό = άμεση σύνδεση)", // http://host:port or socks5://host:port (blank = direct)
  "settings.searchProxyHelp": "Ένας ξεχωριστός proxy εξόδου για τα endpoints αναζήτησης (VPN/SOCKS κ.λπ.), ανεξάρτητος από το proxy καταγραφής MITM. Χρησιμοποιήστε τον όταν οι υπηρεσίες αναζήτησης δεν είναι διαθέσιμες με άλλον τρόπο.", // A separate outbound proxy for search endpoints (VPN/SOCKS, etc.), independent of the MITM capture proxy. Use it when search services are otherwise unreachable.
  "settings.searchTestHelp": "Αναζητήστε για «test» με τον τρέχοντα πάροχο, το proxy και το κλειδί, για να επαληθεύσετε τη διαμόρφωση.", // Search for “test” with the current provider, proxy and key to verify the configuration.
  "settings.testSearch": "Δοκιμή αναζήτησης", // Test search
  "settings.python": "Προσαρμοσμένα script · Python interpreter", // Custom scripts · Python interpreter
  "settings.custom": "Προσαρμοσμένα ", // Custom 
  "settings.pythonHelp": " εργαλεία χρησιμοποιούν αυτόν τον Python interpreter για να εκτελούν Python. Το ARTEX-InsBhrs τον εντοπίζει κατά την εκκίνηση, προτιμώντας το python3. Εισαγάγετε μια απόλυτη διαδρομή για εικονικό περιβάλλον ή συγκεκριμένη έκδοση ή αφήστε το κενό για αυτόματο εντοπισμό κατά την εκτέλεση.", // tools use this interpreter to run Python. ARTEX-InsBhrs detects it at startup, preferring python3. Enter an absolute path for a virtual environment or specific version, or leave blank for automatic detection at runtime.
  "settings.pythonPlaceholder": "/usr/bin/python3 (κενό = αυτόματος εντοπισμός)", // /usr/bin/python3 (blank = automatic detection)
  "settings.detectAgain": "Εκ νέου εντοπισμός", // Detect again
  "settings.workers": "Ταυτοχρονισμός · Αριθμός Worker", // Concurrency · Worker count
  "settings.workersHelpStart": "Ο αριθμός των Worker που εκτελούνται ταυτόχρονα ανά εργασία (προεπιλογή: 3). Περισσότεροι Worker σημαίνουν περισσότερες παράλληλες δοκιμές και υψηλότερη χρήση. Οι αλλαγές ", // The number of Workers running concurrently per task (default: 3). More Workers mean more parallel probes and higher usage. Changes 
  "settings.workersLiveUpdate": "εφαρμόζονται αμέσως στις εργασίες που ακολουθούν την καθολική διαμόρφωση (worker_count = 0)", // apply immediately to tasks following the global configuration (worker_count = 0)
  "settings.workersDrainHelp": "; οι ρυθμίσεις ανά εργασία παραμένουν αμετάβλητες. Η αύξηση ξεκινά νέους βρόχους Worker· η μείωση επιτρέπει στις εκτελούμενες προθέσεις να ολοκληρωθούν πριν κλείσουν οι βρόχοι, χωρίς αναγκαστική ακύρωση. Οι πραγματικές μετρήσεις μπορεί να ξεπερνούν προσωρινά τον στόχο.", // ; per-task overrides are unchanged. Scaling up starts new Worker loops; scaling down lets running intents finish before loops exit, without force-cancelling them. Actual counts may temporarily exceed target.
  "settings.workerPools": "Σύνολα μοντέλων", // Model pools
  "settings.addPool": "Προσθήκη συνόλου μοντέλων", // Add model pool
  "settings.unavailableProfile": "Το προφίλ #{{id}} διεγράφη ή δεν είναι διαθέσιμο", // Profile #{{id}} deleted or unavailable
  "settings.chooseProfile": "Επιλογή προφίλ LLM", // Select LLM profile
  "settings.profilePrefix": "Προφίλ #", // Profile #
  "settings.profileUnavailableSuffix": " διεγράφη ή δεν είναι διαθέσιμο", //  deleted or unavailable
  "settings.poolConcurrencyHelp": "Όταν έχουν ρυθμιστεί σύνολα μοντέλων, οι αριθμοί Worker τους καθορίζουν τον ταυτοχρονισμό.", // When model pools are configured, their Worker counts determine concurrency.
  "settings.workerConfigLockedHelp": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων. Η διαμόρφωση των Worker είναι κλειδωμένη μέχρι να γίνει επιτυχής ανανέωση.", // Settings could not be loaded. Worker configuration is locked until a successful refresh.
  "settings.chatSendShortcut": "Συντόμευση αποστολής στη συνομιλία", // Chat send shortcut
  "settings.chatSendShortcutHelp": "Κοινή για τη σελίδα συνομιλίας και το πεδίο εισαγωγής του κύριου Agent στις λεπτομέρειες εργασίας. Οι αλλαγές ισχύουν αμέσως, χωρίς αποθήκευση.", // Shared by the chat page and main Agent input in task details. Changes take effect immediately, with no need to save.
  "settings.preferenceScopeStart": "Αυτή η προτίμηση ", // This preference is 
  "settings.browserOnly": "αποθηκεύεται μόνο σε αυτό το πρόγραμμα περιήγησης", // stored only in this browser
  "settings.language": "Γλώσσα διεπαφής", // Interface language
  "settings.languageHelp": "Η κονσόλα είναι στα Αγγλικά από προεπιλογή· τα Ελληνικά είναι η δεύτερη γλώσσα. Οι αλλαγές ισχύουν αμέσως.", // The console is English by default; Greek is the second locale. Changes take effect immediately.
  "settings.preferenceScopeEnd": " και δεν συγχρονίζεται με τον λογαριασμό σας. Ρυθμίστε την ξανά μετά την αλλαγή προγράμματος περιήγησης ή την εκκαθάριση των δεδομένων ιστότοπου.", //  and is not synced with your account. Set it again after switching browsers or clearing site data.
  "settings.sendMode": "Τρόπος αποστολής", // Send mode
  "settings.readFailed": "Δεν ήταν δυνατή η φόρτωση: {{message}}", // Could not load: {{message}}
  "settings.basicAuthEnabled": "Το HTTP Basic Auth είναι ενεργοποιημένο· αυτό το πρόγραμμα περιήγησης διατηρεί την πρόσβαση", // HTTP Basic Auth enabled; this browser retains access
  "settings.basicAuthDisabled": "Το HTTP Basic Auth είναι απενεργοποιημένο", // HTTP Basic Auth disabled
  "settings.basicAuthHelp": "Όταν είναι ενεργοποιημένο, οι επισκέπτες πρέπει να περνούν το εγγενές προτζέκτερ διαπιστευτηρίων του προγράμματος περιήγησης πριν φτάσουν στη σελίδα σύνδεσης του ARTEX-InsBhrs. Απενεργοποιημένο από προεπιλογή. Οι αποθηκευμένες αλλαγές ισχύουν αμέσως.", // When enabled, visitors must pass the browser’s native credential prompt before reaching the ARTEX-InsBhrs sign-in page. Disabled by default. Saved changes take effect immediately.
  "settings.enableBasicAuth": "Ενεργοποίηση επιτύμιας εισόδου", // Enable access authentication
  "settings.basicAuthUsername": "Όνομα χρήστη επιτύμιας εισόδου", // Authentication username
  "settings.basicAuthUsernamePlaceholder": "Ξεχωριστό από τον λογαριασμό σύνδεσης του ARTEX-InsBhrs", // Separate from your ARTEX-InsBhrs sign-in account
  "settings.basicAuthUsernameHelp": "Δεν μπορεί να περιέχει άνω στίγμα. Μέγιστο 128 byte.", // Cannot contain a colon. Maximum 128 bytes.
  "settings.basicAuthPassword": "Κωδικός επιτύμιας εισόδου", // Authentication password
  "settings.keepPassword": "Ήδη ορισμένος· αφήστε κενό για να διατηρηθεί", // Already set; leave blank to keep
  "settings.basicAuthPasswordPlaceholder": "Τουλάχιστον 8 χαρακτήρες, το πολύ 72 byte", // At least 8 characters, at most 72 bytes
  "settings.basicAuthPasswordHelp": "Ξεχωριστός από τον κωδικό του ARTEX-InsBhrs. Χρησιμοποιήστε HTTPS για δημόσια πρόσβαση.", // Separate from your ARTEX-InsBhrs password. Use HTTPS for public access.
  "settings.basicAuthSessionHelp": "Η αποθήκευση δεν διακόπτει την πρόσβαση σε αυτό το πρόγραμμα περιήγησης. Χρησιμοποιήστε ένα ιδιωτικό παράθυρο για να ελέγξετε το προτζέκτερ διαπιστευτηρίων· τα προγράμματα περιήγησης μπορεί να αποθηκεύουν διαπιστευτήρια στην κρυφομνήμη. Η απενεργοποίηση της επιτύμιας εισόδου διατηρεί τα διαπιστευτήρια για μελλοντική χρήση.", // Saving does not interrupt access in this browser. Use a private window to check the credential prompt; browsers may cache credentials. Disabling authentication keeps the credentials for future use.
  "settings.basicAuthMcpNote": "Το endpoint του διακομιστή MCP /mcp δεν καλύπτεται από αυτό το φίλτρο και δεν μπορεί να ανοίξει με αυτά τα διαπιστευτήρια: δέχεται μόνο access token.", // The MCP server endpoint /mcp is not covered by this gate and cannot be opened with these credentials: it accepts access tokens only.
  "settings.saveBasicAuth": "Αποθήκευση επιτύμιας εισόδου", // Save access authentication
  "settings.mcpServer.title": "Διακομιστής MCP", // MCP server
  "settings.mcpServer.help": "Όταν είναι ενεργοποιημένος, εξωτερικοί agent μπορούν να συνδεθούν στο ARTEX-InsBhrs μέσω MCP για να δουν εργασίες και ευρήματα, να δημιουργήσουν εργασίες και να τις θέσουν σε παύση ή να τις συνεχίσουν. Απενεργοποιημένος από προεπιλογή. Η δημιουργία εργασίας ξεκινά πραγματικές δοκιμές σε έναν στόχο, οπότε δώστε token μόνο σε agent που εμπιστεύεστε.", // When enabled, external agents can connect to ARTEX-InsBhrs over MCP to view tasks and findings, create tasks, and pause or resume them. Disabled by default. Creating a task starts real testing against a target, so give tokens only to agents you trust.
  "settings.mcpServer.enable": "Ενεργοποίηση διακομιστή MCP", // Enable MCP server
  "settings.mcpServer.enabled": "Ο διακομιστής MCP είναι ενεργοποιημένος", // MCP server enabled
  "settings.mcpServer.disabled": "Ο διακομιστής MCP είναι απενεργοποιημένος", // MCP server disabled
  "settings.mcpServer.endpoint": "Endpoint", // Endpoint
  "settings.mcpServer.endpointHelp": "Η μεταφορά γίνεται με Streamable HTTP. Εισαγάγετε αυτή τη URL στον agent σας και ορίστε την κεφαλίδα Authorization: Bearer <access token>.", // Transport is Streamable HTTP. Enter this URL in your agent and set the header Authorization: Bearer <access token>.
  "settings.mcpServer.noBasicAuth": "Το HTTP Basic Auth δεν μπορεί να χρησιμοποιηθεί: το /mcp δεν βρίσκεται πίσω από το φίλτρο Basic Auth και δεν δέχεται διαπιστευτήρια Basic ή τον κωδικό του ARTEX-InsBhrs. Τα access token είναι ο μόνος τρόπος εισόδου.", // HTTP Basic Auth cannot be used: /mcp is not behind the Basic Auth gate and does not accept Basic credentials or your ARTEX-InsBhrs password. Access tokens are the only way in.
  "settings.mcpServer.basicAuthOn": "Το HTTP Basic Auth είναι προς το παρόν ενεργοποιημένο· το /mcp παραμένει προσβάσιμο μόνο με access token.", // HTTP Basic Auth is currently enabled; /mcp remains reachable with an access token alone.
  "settings.mcpServer.allowlist": "Λίστα επιτρεπόμενων πηγών", // Source allowlist
  "settings.mcpServer.allowlistHelp": "Μόνο αυτές οι διευθύνσεις πηγής μπορούν να καλέσουν το /mcp. Μία IP ή CIDR ανά γραμμή (για παράδειγμα 203.0.113.7 ή 10.0.0.0/8). Αφήστε το κενό για κανένα περιορισμό πηγής. Η λίστα επιτρεπόμενων πηγών ελέγχεται πριν από το token: μια πηγή που δεν περιέχεται απορρίπτεται (403) ακόμη και με έγκυρο token.", // Only these source addresses may call /mcp. One IP or CIDR per line (for example 203.0.113.7 or 10.0.0.0/8). Leave empty for no source restriction. The allowlist is checked before the token: a source that is not listed is rejected (403) even with a valid token.
  "settings.mcpServer.allowlistPlaceholder": "Κενό = κανένας περιορισμός πηγής", // Empty = no source restriction
  "settings.mcpServer.trustedProxies": "Έμπιστοι proxy", // Trusted proxies
  "settings.mcpServer.trustedProxiesHelp": "Αν το ARTEX-InsBhrs εκτελείται πίσω από reverse proxy (nginx και παρόμοια), καταχωρίστε εδώ τις διευθύνσεις των proxy, μία IP ή CIDR ανά γραμμή· τα αιτήματα από αυτές χρησιμοποιούν ως πηγή τη διεύθυνση της X-Forwarded-For. Αν το αφήσετε κενό, χρησιμοποιείται πάντα η διεύθυνση της άμεσης σύνδεσης, οπότε κάθε αίτημα που έρχεται μέσω proxy φαίνεται να προέρχεται από το ίδιο το proxy. Μην καταχωρίσετε διευθύνσεις που δεν ελέγχετε, αλλιώς ο κάτοχός τους μπορεί να πλαστεύσει την πηγή.", // If ARTEX-InsBhrs runs behind a reverse proxy (nginx and the like), list the proxy addresses here, one IP or CIDR per line; requests from them use the address in X-Forwarded-For as the source. Left empty, the direct connection address is always used, so every request arriving through a proxy appears to come from the proxy itself. Never list addresses you do not control, or their owner can forge the source.
  "settings.mcpServer.trustedProxiesPlaceholder": "Αφήστε το κενό αν δεν χρησιμοποιείται reverse proxy", // Leave empty without a reverse proxy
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
  "settings.mcpServer.scopeHelp.taskControl": "Παύση και συνέχιση εργασιών και προσθήκη υποδείξεων σε αυτές", // Pause and resume tasks, and add hints to them
  "settings.mcpServer.allCompanies": "Όλες οι εταιρείες", // All companies
  "settings.mcpServer.companyCount": "Περιορισμένο σε {{n}} εταιρείες", // Restricted to {{n}} companies
  "settings.mcpServer.lastUsed": "Τελευταία χρήση: {{time}}", // Last used: {{time}}
  "settings.mcpServer.neverUsed": "Δεν χρησιμοποιήθηκε ποτέ", // Never used
  "settings.mcpServer.expires": "Λήξη: {{time}}", // Expires: {{time}}
  "settings.mcpServer.neverExpires": "Δεν λήγει ποτέ", // Never expires
  "settings.mcpServer.limits": "Όριο ανοικτών εργασιών {{active}} · όριο εργασιών ανά ώρα {{hourly}}", // Unfinished task limit {{active}} · tasks per hour limit {{hourly}}
  "settings.mcpServer.unlimited": "κανένα", // none
  "settings.mcpServer.revoke": "Ανάκληση", // Revoke
  "settings.mcpServer.revoked": "Το token ανακλήθηκε", // Token revoked
  "settings.mcpServer.revokeConfirm": "Ανάκληση του token «{{name}}»; οι Agent που το χρησιμοποιούν χάνουν αμέσως την πρόσβαση και δεν είναι δυνατή η επαναφορά του.", // Revoke token “{{name}}”? Agents using it lose access immediately and it cannot be restored.
  "settings.mcpServer.delete": "Διαγραφή", // Delete
  "settings.mcpServer.deleted": "Το token διαγράφηκε", // Token deleted
  "settings.mcpServer.deleteConfirm": "Διαγραφή του token «{{name}}»; τα αρχεία ελέγχου του διατηρούνται.", // Delete token “{{name}}”? Its audit records are kept.
  "settings.mcpServer.cancel": "Ακύρωση", // Cancel
  "settings.mcpServer.createTitle": "Νέο access token", // New access token
  "settings.mcpServer.createHelp": "Το token εμφανίζεται μόνο μία φορά μετά τη δημιουργία του. Αποθηκεύστε το αμέσως.", // The token is shown only once after creation. Save it right away.
  "settings.mcpServer.name": "Όνομα", // Name
  "settings.mcpServer.namePlaceholder": "Για παράδειγμα: ο προσωπικός μου βοηθός", // For example: my personal assistant
  "settings.mcpServer.scopes": "Δικαιώματα", // Permissions
  "settings.mcpServer.companies": "Περιορισμός σε εταιρείες", // Restrict to companies
  "settings.mcpServer.companiesHelp": "Αφήστε όλα τα πλαίσια ανεπιλεγμένα για κανένα περιορισμό. Διαφορετικά το token μπορεί να δημιουργεί εργασίες μόνο σε αυτές τις εταιρείες (και μόνο για στόχους στο πεδίο εφαρμογής τους) και να βλέπει και να ελέγχει μόνο τις εργασίες τους.", // Leave all unchecked for no restriction. Otherwise the token can create tasks only under these companies (and only for targets in their scope), and can see and control only their tasks.
  "settings.mcpServer.noCompanies": "Δεν υπάρχουν ακόμη εταιρείες", // No companies yet
  "settings.mcpServer.expiry": "Ισχύει για (ημέρες)", // Valid for (days)
  "settings.mcpServer.expiryHelp": "0 = δεν λήγει ποτέ", // 0 = never expires
  "settings.mcpServer.maxActive": "Όριο ανοικτών εργασιών", // Unfinished task limit
  "settings.mcpServer.maxActiveHelp": "Μέγιστος αριθμός ανοικτών εργασιών που δημιουργεί αυτό το token, συμπεριλαμβανομένων των σε παύση και των σε αναμονή. 0 = χωρίς όριο", // Maximum number of unfinished tasks created by this token, including paused and queued ones. 0 = no limit
  "settings.mcpServer.maxHourly": "Όριο εργασιών ανά ώρα", // Tasks per hour limit
  "settings.mcpServer.maxHourlyHelp": "0 = χωρίς όριο", // 0 = no limit
  "settings.mcpServer.create": "Δημιουργία", // Create
  "settings.mcpServer.creating": "Δημιουργία…", // Creating…
  "settings.mcpServer.createdTitle": "Το token δημιουργήθηκε", // Token created
  "settings.mcpServer.createdHelp": "Αυτή είναι η μόνη φορά που εμφανίζεται ολόκληρο το token. Δεν είναι δυνατή η επανάληψη μετά το κλείσιμο· αν χαθεί, ανακαλέστε το και δημιουργήστε νέο.", // This is the only time the full token is shown. It cannot be viewed again after closing; if lost, revoke it and create a new one.
  "settings.mcpServer.done": "Τον έχω αποθηκεύσει", // I have saved it
  "settings.mcpServer.audit": "Έλεγχος κλήσεων", // Call audit
  "settings.mcpServer.auditHelp": "Οι 50 πιο πρόσφατες κλήσεις εργαλείων", // Most recent 50 tool calls
  "settings.mcpServer.noAudit": "Δεν έχει καταγραφεί καμία κλήση", // No calls recorded yet
  "settings.mcpServer.auditOk": "Εντάξει", // OK
  "settings.mcpServer.auditFailed": "Απέτυχε", // Failed
  "settings.mcpServer.refresh": "Ανανέωση", // Refresh
  "settings.reload": "Επαναφόρτωση", // Reload
  "settings.updateNetworkLoadFailedPrefix": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων δικτύου ενημέρωσης: ", // Could not load update network settings: 
  "settings.updateCheckFailedPrefix": "Δεν ήταν δυνατός ο έλεγχος για ενημερώσεις: ", // Could not check for updates: 
  "settings.newVersion": "Η έκδοση {{version}} είναι διαθέσιμη", // Version {{version}} is available
  "settings.upToDate": "Χρησιμοποιείτε την πιο πρόσφατη έκδοση", // You are using the latest version
  "settings.updateNetworkSaved": "Οι ρυθμίσεις δικτύου ενημέρωσης αποθηκεύτηκαν", // Update network settings saved
  "settings.updatedVersion": "Ενημερώθηκε στην έκδοση {{version}}. Ανανέωση της σελίδας…", // Updated to {{version}}. Reloading the page…
  "settings.restartTimeout": "Έληξε το χρονικό όριο αναμονής για την επανεκκίνηση της υπηρεσίας. Ελέγξτε τα αρχεία καταγραφής του backend και βεβαιωθείτε ότι το ARTEX-InsBhrs ξεκίνησε με το start.sh / start.bat.", // Timed out waiting for the service to restart. Check the backend logs and confirm ARTEX-InsBhrs was started with start.sh / start.bat.
  "settings.confirmUpdateVersion": "Ενημέρωση στην έκδοση {{version}};", // Update to {{version}}?
  "settings.updateInterruptWarning": "Η εφαρμογή θα επανεκκινηθεί και οι εργασίες που εκτελούνται θα διακοπούν.", // The application will restart and running tasks will be interrupted.
  "settings.standaloneToSandboxTitle": "Standalone → Sandbox", // Standalone → Sandbox
  "settings.standaloneToSandboxWarning": "Αυτή η αναβάθμιση μεταφέρει από την έκδοση Standalone στην έκδοση Sandbox. Δεν είναι δυνατή η επαναφορά στη συνέχεια, αλλά βελτιώνει σημαντικά την ασφάλεια.", // This upgrade migrates from Standalone edition to Sandbox edition. It cannot be rolled back afterwards, but significantly improves security.
  "settings.confirmUpgradeAction": "Επιβεβαίωση αναβάθμισης", // Confirm upgrade
  "settings.dockerUpdateWarning": "Σημείωση: Οι ενημερώσεις Docker εντός της εφαρμογής αντικαθιστούν μόνο το δυαδικό ελέγχου του artex-insbhrs και δεν ενημερώνουν το docker-socket-proxy, το artex-insbhrs-gateway, το artex-insbhrs-sandbox ή τους κανόνες τείχους προστασίας του host. Για πλήρη αναβάθμιση χρησιμοποιήστε το ./update.sh.", // Note: In-app Docker updates replace only the artex-insbhrs control-plane binary and do not update docker-socket-proxy, artex-insbhrs-gateway, artex-insbhrs-sandbox, or host firewall rules. Use ./update.sh for a full upgrade.
  "settings.dockerRollbackWarning": "  Σημείωση: Η επαναφορά Docker εντός της εφαρμογής επαναφέρει μόνο το δυαδικό ελέγχου του artex-insbhrs, όχι το docker-socket-proxy, το artex-insbhrs-gateway ή το artex-insbhrs-sandbox. Για πλήρη επαναφορά εκτελέστε το ./update.sh --rollback.", // \n\nNote: In-app Docker rollback reverts only the artex-insbhrs control-plane binary, not docker-socket-proxy, artex-insbhrs-gateway, or artex-insbhrs-sandbox. Run ./update.sh --rollback for a full rollback.
  "settings.preparing": "Προετοιμασία…", // Preparing…
  "settings.updateStartFailedPrefix": "Δεν ήταν δυνατή η έναρξη της ενημέρωσης: ", // Could not start update: 
  "settings.confirmRollback": "Επαναφορά στην προηγούμενη έκδοση;  Η εφαρμογή θα επανεκκινηθεί και οι εργασίες που εκτελούνται θα διακοπούν. Σημείωση: Το σχήμα της βάσης δεδομένων δεν επαναφέρεται. Η παλιά έκδοση ενδέχεται να μην αναγνωρίζει δεδομένα που έγραψε η νέα έκδοση.", // Roll back to the previous version?\n\nThe application will restart and running tasks will be interrupted.\nNote: The database schema will not be rolled back. The old version may not recognize data written by the new version.
  "settings.rollingBack": "Έγινε επαναφορά στην προηγούμενη έκδοση. Επανεκκίνηση…", // Switched to the previous version. Restarting…
  "settings.rollbackFailedPrefix": "Η επαναφορά απέτυχε: ", // Rollback failed: 
  "settings.versionUpdates": "Έκδοση και ενημερώσεις", // Version and updates
  "settings.versionUpdatesHelp": "Ελέγξτε το GitHub για νέες εκδόσεις και εγκαταστήστε ενημερώσεις. Οι ενημερώσεις επανεκκινούν την εφαρμογή και διακόπτουν τις εργασίες που εκτελούνται.", // Check GitHub for new releases and install updates. Updates restart the application and interrupt running tasks.
  "settings.updateProxy": "Proxy ενημέρωσης (προαιρετικό)", // Update proxy (optional)
  "settings.updateProxyHelp": "Ένας ξεχωριστός proxy εξόδου για τους ελέγχους έκδοσης και τις λήψεις ενημερώσεων, με υποστήριξη HTTP / HTTPS / SOCKS5. Καθαρίστε και αποθηκεύστε για άμεση σύνδεση. Τα proxy των εργασιών, της αναζήτησης στον web και του LLM δεν επηρεάζονται.", // A separate outbound proxy for version checks and update downloads, supporting HTTP / HTTPS / SOCKS5. Clear and save for a direct connection. Task, web search and LLM proxies are unaffected.
  "settings.unsavedUpdateNetwork": "Μη αποθηκευμένες αλλαγές. Η αποθήκευση θα ελέγξει αυτόματα για ενημερώσεις.", // Unsaved changes. Saving will automatically check for updates.
  "settings.currentVersion": "Τρέχουσα έκδοση", // Current version
  "settings.standalone": "Standalone", // Standalone
  "settings.latestVersion": "Τελευταία έκδοση", // Latest version
  "settings.changelog": "Αρχείο αλλαγών", // Changelog
  "settings.githubUnavailablePrefix": "Δεν ήταν δυνατή η σύνδεση στο GitHub: ", // Unable to connect to GitHub: 
  "settings.retryUpdateNetwork": "Ρυθμίστε ένα proxy ενημέρωσης ή μεταβείτε σε άμεση σύνδεση και δοκιμάστε ξανά.", // Configure an update proxy or switch to a direct connection and try again.
  "settings.missingPackageStart": " δεν παρέχει πακέτο για ", //  does not provide a package for 
  "settings.missingPackageMiddle": " (λείπει ", //  (missing 
  "settings.missingPackageEnd": "). Οι αυτόματες ενημερώσεις δεν είναι διαθέσιμες.", // ). Automatic updates are unavailable.
  "settings.downloadStart": "Το ARTEX-InsBhrs θα κατεβάσει ", // ARTEX-InsBhrs will download 
  "settings.downloadEnd": ", θα επαληθεύσει το SHA256 και θα εκτελέσει ένα smoke test πριν αντικατασταθεί το πρόγραμμα. Η τρέχουσα έκδοση διατηρείται αν αποτύχει οποιοδήποτε βήμα.", // , verify SHA256 and run a smoke test before replacing the program. The current version is kept if any step fails.
  "settings.upToDateDetail": "Χρησιμοποιείτε την πιο πρόσφατη έκδοση.", // You are using the latest version.
  "settings.dockerUpdateHelpStart": "Στο Docker, η ενημέρωση/επαναφορά εντός της εφαρμογής επηρεάζει μόνο το δυαδικό ελέγχου του artex-insbhrs, όχι το docker-socket-proxy, το artex-insbhrs-gateway, το artex-insbhrs-sandbox ή τους κανόνες τείχους προστασίας του host. Για πλήρη αναβάθμιση, εκτελέστε ", // In Docker, in-app update/rollback affects only the artex-insbhrs control-plane binary, not docker-socket-proxy, artex-insbhrs-gateway, artex-insbhrs-sandbox, or host firewall rules. For a full upgrade, run 
  "settings.dockerUpdateHelpMiddle": ", και για πλήρη επαναφορά εκτελέστε ", // , and for a full rollback run 
  "settings.dockerUpdateHelpEnd": ".", // .
  "settings.dockerHostUpgradeTitle": "Πλήρης αναβάθμιση (στον κατάλογο εγκατάστασης του host)", // Full upgrade (run in host deployment directory)
  "settings.dockerHostUpgradeBadge": "Συνιστάται", // Recommended
  "settings.dockerHostUpgradeIntro": "Για εγκαταστάσεις Docker, εκτελέστε την εντολή παρακάτω στον Docker host σας, στον κατάλογο εγκατάστασης, για να ενημερώσετε μαζί το artex-insbhrs, το docker-socket-proxy, το artex-insbhrs-gateway, το artex-insbhrs-sandbox και τους κανόνες τείχους προστασίας του host. Μην την εκτελείτε μέσα σε ενεργό container με docker exec.", // For Docker deployments, run the command below on your Docker host in the deployment directory to update artex-insbhrs, docker-socket-proxy, artex-insbhrs-gateway, artex-insbhrs-sandbox, and host firewall rules together. Do not run it inside a running container via docker exec.
  "settings.dockerHostDeployDirLabel": "Κατάλογος εκτέλεσης (host)", // Run directory (host)
  "settings.dockerHostDeployDirGeneric": "Ο κατάλογος εγκατάστασης του host σας που περιέχει το update.sh και το docker-compose.yml", // Your host deployment directory containing update.sh and docker-compose.yml
  "settings.dockerHostCommandLabel": "Εντολή αναβάθμισης στον host", // Host upgrade command
  "settings.dockerHostCommandChecking": "Έλεγχος του GitHub για την τελευταία επίσημη έκδοση. Η εντολή αναβάθμισης στον host με --tag θα εμφανιστεί μόλις εντοπιστεί η έκδοση…", // Checking GitHub for the latest official release. The host upgrade command with --tag will appear once the version is detected…
  "settings.dockerHostCommandPending": "Η έκδοση της τελευταίας επίσημης έκδοσης δεν είναι ακόμη διαθέσιμη, οπότε δεν εμφανίζεται εντολή αναβάθμισης προς αντιγραφή. Ελέγξτε το δίκτυο ή το proxy ενημέρωσης και κάντε κλικ στο «Έλεγχος για ενημερώσεις».", // The latest official release version is not available yet, so no copyable upgrade command is shown. Check your network or update proxy and click Check for updates.
  "settings.dockerHostCommandOnlyHint": "Αυτή η εντολή εκτελεί μόνο την αναβάθμιση του ARTEX-InsBhrs (τα αμετάβλητα image digests παραλείπονται αυτόματα). Για ασφάλεια απομόνωσης, η κονσόλα web δεν εκτελεί ποτέ αυθαίρετες εντολές shell του host· κάντε κλικ παρακάτω για να αντιγράψετε αυτή την εντολή και εκτελέστε την στον κατάλογο εγκατάστασης του host σας.", // This command only runs the ARTEX-InsBhrs upgrade (unchanged image digests are skipped automatically). For security isolation, the web console never runs arbitrary host shell commands; click below to copy this command and run it in your host deployment directory.
  "settings.dockerHostPinnedTagWarning": "Το .env σας καθιερώνει το ARTEX_INSBHRS_TAG={{tag}}, οπότε το --tag {{target}} προστίθεται αυτόματα. Η εκτέλεση του ./update.sh --upgrade χωρίς --tag παραμένει στο {{tag}} αντί να μεταβεί στη νεότερη έκδοση.", // Your .env pins ARTEX_INSBHRS_TAG={{tag}}, so --tag {{target}} is added automatically. Running ./update.sh --upgrade without --tag stays on {{tag}} instead of moving to the newer release.
  "settings.dockerHostProxyHelp": "Χρησιμοποιεί από προεπιλογή το αποθηκευμένο proxy ενημέρωσης και μπορεί να επεξεργαστεί αμέσως εδώ. Ένα έγκυρο proxy προστίθεται αυτόματα στην εντολή αναβάθμισης παρακάτω, ώστε να μπορείτε να την αντιγράψετε και να την εκτελέσετε· κάντε κλικ στο «Αποθήκευση» για να το χρησιμοποιήσετε και στους ελέγχους έκδοσης.", // Uses your saved update proxy by default and can be edited right here. A valid proxy is automatically included in the upgrade command below so you can paste and run it; click Save to reuse it for version checks too.
  "settings.dockerHostProxyInvalid": "Μη έγκυρη URL proxy. Χρησιμοποιήστε http://, https://, socks5:// ή socks5h:// με έγκυρο host και προαιρετική θύρα (ή αφήστε κενό για άμεση σύνδεση).", // Invalid proxy URL. Use http://, https://, socks5://, or socks5h:// with a valid host and optional port (or leave empty for direct connection).
  "settings.copyHostUpgradeCommand": "Αντιγραφή εντολής αναβάθμισης", // Copy upgrade command
  "settings.runHostUpgradeCommand": "Αντιγραφή για εκτέλεση στον host", // Copy to run on host
  "settings.hostUpgradeCommandCopied": "Αντιγράφηκε", // Copied
  "settings.hostUpgradeCommandCopiedWithDir": "Η εντολή αναβάθμισης αντιγράφηκε. Επικολλήστε την και εκτελέστε την στον host, στον κατάλογο {{dir}} (όχι μέσα στο container).", // Upgrade command copied. Paste and run it on the host in {{dir}} (not inside the container).
  "settings.hostUpgradeCommandCopiedGeneric": "Η εντολή αναβάθμισης αντιγράφηκε. Επικολλήστε την και εκτελέστε την στον κατάλογο εγκατάστασης του host σας που περιέχει το update.sh και το docker-compose.yml (όχι μέσα στο container).", // Upgrade command copied. Paste and run it in your host deployment directory containing update.sh and docker-compose.yml (not inside the container).
  "settings.hostUpgradeCopyFailed": "Η αντιγραφή απέτυχε. Επιλέξτε και αντιγράψτε χειροκίνητα την εντολή παραπάνω.", // Copy failed. Please select and copy the command above manually.
  "settings.dockerBinaryOnlyTitle": "Μόνο το δυαδικό ελέγχου (δευτερεύον)", // Control-plane binary only (secondary)
  "settings.dockerBinaryOnlyUpdateTo": "Ενημέρωση μόνο του δυαδικού στην {{version}}", // Update binary only to {{version}}
  "settings.dockerBinaryOnlyUpdateNow": "Ενημέρωση μόνο του δυαδικού", // Update binary only
  "settings.restarting": "Επανεκκίνηση και εφαρμογή της νέας έκδοσης. Παρακαλώ περιμένετε· η σελίδα θα ανανεωθεί αυτόματα…", // Restarting and applying the new version. Please wait; the page will reload automatically…
  "settings.checkUpdates": "Έλεγχος για ενημερώσεις", // Check for updates
  "settings.updateTo": "Ενημέρωση στην {{version}}", // Update to {{version}}
  "settings.updateNow": "Ενημέρωση τώρα", // Update now
  "settings.rollback": "Επαναφορά στην προηγούμενη έκδοση", // Roll back to previous version
  "settings.restartScriptHelpStart": "Οι ενημερώσεις με ένα κλικ απαιτούν ένα script επιτήρησης για την επανεκκίνηση του ARTEX-InsBhrs. Ξεκινήστε το ARTEX-InsBhrs χρησιμοποιώντας ", // One-click updates require a supervisor script to restart ARTEX-InsBhrs. Start ARTEX-InsBhrs using 
  "settings.restartScriptHelpMiddle": " (Windows: ", //  (Windows: 
  "settings.restartScriptHelpEnd": "). Αν εκτελείτε το δυαδικό artex-insbhrs απευθείας, δεν θα επανεκκινηθεί αυτόματα μετά την έξοδό του.", // ). If you run the artex-insbhrs binary directly, it will not restart automatically after exiting.
  "settings.keywords.trafficCapture": "traffic capture recording proxy HTTP καταγραφή κίνησης", // traffic capture recording proxy HTTP
  "settings.keywords.trafficBinding": "Agent automatic traffic binding packets report evidence αυτόματη σύνδεση κίνησης πακέτα αναφορά απόδειξη", // Agent automatic traffic binding packets report evidence
  "settings.keywords.browserSecurity": "screenshots browser report timestamp OPSEC headers proxy TLS traffic στιγμιότυπα πρόγραμμα περιήγησης αναφορά χρονική σήμανση κεφαλίδες", // screenshots browser report timestamp OPSEC headers proxy TLS traffic
  "settings.keywords.globalProxy": "global proxy outbound IP egress SOCKS5 HTTP HTTPS pool rotation health check reconnection καθολικός proxy IP εξόδου δεξαμενή εναλλαγή έλεγχος υγείας επανασύνδεση", // global proxy outbound IP egress SOCKS5 HTTP HTTPS pool rotation health check reconnection
  "settings.keywords.constraints": "operation constraints allow deny planner worker brute force περιορισμοί λειτουργίας planner worker brute force", // operation constraints allow deny planner worker brute force
  "settings.keywords.noa": "experimental noa compaction context compression πειραματικό noa συμπύκνωση πλαισίου", // experimental noa compaction context compression
  "settings.keywords.autoTitles": "automatic titles task names conversations chat αυτόματοι τίτλοι ονόματα εργασιών συνομιλίες", // automatic titles task names conversations chat
  "settings.keywords.intelligence": "task intelligence credentials leads sensitive data νοημοσύνη εργασιών διαπιστευτήρια υποδείξεις ευαίσθητα δεδομένα", // task intelligence credentials leads sensitive data
  "settings.keywords.webSearch": "web search Brave Tavily DuckDuckGo DeepSeek web_search αναζήτηση στον web", // web search Brave Tavily DuckDuckGo DeepSeek web_search
  "settings.keywords.python": "Python interpreter custom scripts script Python interpreter προσαρμοσμένα script", // Python interpreter custom scripts script
  "settings.keywords.workers": "Worker concurrency model pools parallel ταυτοχρονισμός Worker σύνολα μοντέλων παράλληλα", // Worker concurrency model pools parallel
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
  "settings.webSearchOverview": "Αυτός είναι ο κύριος διακόπτης και η διαμόρφωση των παρόχων για την αναζήτηση στον web. Μόλις ενεργοποιηθεί, μπορείτε να ενεργοποιήσετε το web_search στις ρυθμίσεις κάθε Agent. Επιστρέφει τίτλους, συνδέσεις και περιλήψεις· το WebFetch ανακτά το περιεχόμενο των σελίδων. Η αναζήτηση στον web είναι ανεξάρτητη από την καταγραφή κίνησης και δεν χρησιμοποιεί το proxy καταγραφής.", // This is the master switch and provider configuration for web search. Once enabled, you can turn on web_search in each Agent’s settings. It returns titles, links and summaries; WebFetch retrieves page content. Web search is independent of traffic capture and does not use the capture proxy.
  "settings.searchProviderHelp": "Επιλέξτε DuckDuckGo (ddgs, δεν απαιτεί κλειδί), Brave (δωρεάν επίπεδο, απαιτεί κλειδί API του Brave), Tavily (απαιτεί κλειδί API του Tavily) ή DeepSeek (απαιτεί ξεχωριστό κλειδί Search API). Όταν ο κύριος διακόπτης είναι κλειστός, η αναζήτηση στον web δεν είναι διαθέσιμη σε κανέναν Agent.", // Choose DuckDuckGo (ddgs, no key required), Brave (free tier, Brave API key required), Tavily (Tavily API key required), or DeepSeek (a separate Search API key is required). When the master switch is off, web search is unavailable to all Agents.
  "settings.updateNetworkLoadFailed": "Δεν ήταν δυνατή η φόρτωση των ρυθμίσεων δικτύου ενημέρωσης: {{message}}", // Could not load update network settings: {{message}}
  "settings.nonReleaseVersion": "Η έκδοση {{version}} δεν είναι επίσημη κυκλοφορία. Οι ενημερώσεις με ένα κλικ είναι απενεργοποιημένες.", // Version {{version}} is not an official release. One-click updates are disabled.
  "settings.progress.idle": "Προετοιμασία…", // Preparing…
  "settings.progress.downloading": "Λήψη της ενημέρωσης…", // Downloading update…
  "settings.progress.verifying": "Επαλήθευση SHA256…", // Verifying SHA256…
  "settings.progress.extracting": "Αποσυμπίεση και εκτέλεση smoke test…", // Extracting and running a smoke test…
  "settings.progress.staged": "Η νέα έκδοση είναι έτοιμη. Επανεκκίνηση…", // The new version is ready. Restarting…
  "settings.progress.failed": "Η ενημέρωση απέτυχε", // Update failed
  "settings.directIp": "Άμεση IP", // Direct IP
  "settings.globalProxyIp": "IP καθολικού proxy", // Global proxy IP
  "settings.probingIp": "Έλεγχος της IP εξόδου…", // Probing outbound IP…
  "settings.noEgressResults": "Δεν υπάρχουν ακόμη αποτελέσματα IP εξόδου", // No outbound IP results yet
  "settings.refreshEgress": "Ανανέωση IP εξόδου", // Refresh outbound IP
  "settings.hideEgress": "Απόκρυψη IP εξόδου", // Hide outbound IP
  "settings.noProbeResult": "Δεν επιστράφηκε αποτέλεσμα", // No result returned
  "settings.notConfigured": "Μη ρυθμισμένο", // Not configured
  "settings.connected": "Συνδεδεμένο", // Connected
  "settings.egressCheck.direct": "① Άμεση IP εξόδου", // ① Direct outbound IP
  "settings.egressCheck.global": "② IP εξόδου καθολικού proxy", // ② Global proxy outbound IP
  "settings.noGlobalProxy": "Δεν έχει ρυθμιστεί καθολικός proxy", // No global proxy configured
  "settings.category.maintenance": "Σύστημα & συντήρηση", // System & maintenance
  "settings.category.maintenanceHint": "Ενημερώσεις και αντίγραφα ασφαλείας", // Updates and backups
  "settings.category.security": "Ασφάλεια & πρόσβαση", // Security & access
  "settings.category.securityHint": "Επιτύμια είσοδος και εξωτερικό MCP", // Auth and external MCP
  "settings.category.runtime": "Sandbox & χρόνος εκτέλεσης", // Sandbox & runtime
  "settings.category.runtimeHint": "Container, worker και Python", // Containers, workers and Python
  "settings.category.preferences": "Αναζήτηση & διεπαφή", // Search & interface
  "settings.category.preferencesHint": "Αναζήτηση στον web και συντομεύσεις", // Web search and shortcuts
  "settings.searchCount": "{{count}} αποτελέσματα", // {{count}} matched
  "settings.searchNoResults": "Δεν βρέθηκαν ρυθμίσεις που ταιριάζουν", // No matching settings found
  "settings.searchNoResultsHint": "Δοκιμάστε λέξεις-κλειδιά όπως sandbox, proxy, στιγμιότυπα, workers ή MCP.", // Try keywords such as sandbox, proxy, screenshot, workers, or MCP.
  "settings.status.on": "Ενεργό", // On
  "settings.status.off": "Ανεργό", // Off
  "settings.overview.capture": "Καταγραφή", // Capture
  "settings.overview.opsec": "OPSEC", // OPSEC
  "settings.overview.search": "Αναζήτηση", // Search
  "settings.overview.workers": "Worker", // Workers
  "settings.trafficRecordingTitle": "Καταγραφή κίνησης & αυτόματη σύνδεση", // Traffic capture & auto-binding
  "settings.trafficRecordingHelp": "Ελέγξτε την καταγραφή της κίνησης HTTP από τους Agent και την αυτόματη σύνδεση των αποδείξεων κίνησης με τα ευρήματα.", // Control Agent HTTP traffic recording and automatic traffic evidence binding for findings.
  "settings.storeErrorTrafficHint": "Η κίνηση σφαλμάτων σύνδεσης και DNS απορρίπτεται από προεπιλογή· ενεργοποιήστε την ανά πάσα στιγμή στο Proxy & Egress ή στην κίνηση.", // Connection and DNS error traffic is dropped by default; enable it anytime in Proxy & Egress or Traffic.
  "settings.automationTitle": "Αυτοματοποίηση & πειραματικές δυνατότητες", // Automation & experimental
  "settings.automationHelp": "Διαχείριση της αυτόματης ονομασίας εργασιών/συνομιλιών και της πειραματικής συμπύκνωσης πλαισίου.", // Manage automatic naming for tasks/chats and experimental context compaction.
  "settings.experimentalBadge": "Πειραματικό", // Experimental
  "settings.localScopeBadge": "Μόνο πρόγραμμα περιήγησης", // Browser only
} satisfies Record<string, string>;
