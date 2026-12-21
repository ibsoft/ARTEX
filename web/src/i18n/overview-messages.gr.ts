// Fixed chat and dashboard UI text; conversation content is kept unchanged.
//
// Greek translations for overview-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const overviewMessagesGr = {
  "overview.live": "Σε πραγματικό χρόνο", // Live
  "overview.remove": "Αφαίρεση", // Remove
  "overview.uploadFile": "Μεταφόρτωση αρχείου", // Upload file
  "overview.sendSideQuestion": "Αποστολή παράλληλης ερώτησης", // Send side question
  "overview.stopRun": "Διακοπή αυτής της εκτέλεσης", // Stop this run
  "overview.sendMessage": "Αποστολή μηνύματος", // Send message
  "overview.change": "Αλλαγή", // Change
  "overview.chooseProfile": "Επιλογή προφίλ LLM", // Select LLM profile
  "overview.default": "Προεπιλογή", // Default
  "overview.sendFailedPrefix": "Η αποστολή απέτυχε: ", // Could not send: 
  "overview.uploadFailedPrefix": "Η μεταφόρτωση απέτυχε: ", // Upload failed: 
  "overview.chooseAgent": "Επιλογή Agent…", // Select Agent…
  "overview.custom": "Προσαρμοσμένο", // Custom
  "overview.messagePlaceholder": "Πληκτρολογήστε ένα μήνυμα, χρησιμοποιήστε @ για αναφορά σε εγγραφές, Enter για αποστολή", // Type a message, use @ to reference records, Enter to send
  "overview.switchProfileFailedPrefix": "Η αλλαγή LLM απέτυχε: ", // Could not switch LLM: 
  "overview.stopFailedPrefix": "Η διακοπή απέτυχε: ", // Could not stop: 
  "overview.sideQuestionUnavailable": "Κάντε ερώτηση αφού έχει εκτελεστεί μία φορά το κύριο Agent", // Ask a question after the main Agent has run once
  "overview.sideQuestionHelp": "Απαντάει με το τρέχον context του Agent όσο συνεχίζεται η κύρια εργασία.", // Answers using the current Agent’s context while the main task continues.
  "overview.roundsHint": "Αγγελίες του Agent (κλήσεις μοντέλου)", // Agent loop turns (model calls)
  "overview.olderMessages": "Κάντε κύλιση προς τα πάνω για να φορτωθούν παλαιότερα μηνύματα…", // Scroll up to load earlier messages…
  "overview.runningPlaceholder": "Το Agent απαντάει. Πληκτρολογήστε /btw για παράλληλη ερώτηση…", // Agent is replying. Type /btw to ask a side question…
  "overview.selectConversation": "Επιλογή συνομιλίας “{{title}}”", // Select conversation “{{title}}”
  "overview.renameHint": "Κάντε διπλό κλικ για μετονομασία", // Double-click to rename
  "overview.pinned": "Καρφιτσωμένη", // Pinned
  "overview.newConversation": "Νέα συνομιλία", // New conversation
  "overview.agentRunning": "Το Agent εκτελείται", // Agent is running
  "overview.running": "Σε εξέλιξη", // Running
  "overview.manageConversation": "Διαχείριση συνομιλίας “{{title}}”", // Manage conversation “{{title}}”
  "overview.rename": "Μετονομασία", // Rename
  "overview.unpin": "Ξεκαρφίτσωμα", // Unpin
  "overview.pin": "Καρφίτσωμα", // Pin
  "overview.delete": "Διαγραφή", // Delete
  "overview.irreversible": "Αυτή η ενέργεια δεν μπορεί να αναιρεθεί.", // This action cannot be undone.
  "overview.cancel": "Ακύρωση", // Cancel
  "overview.expandGroup": "Ανάπτυξη “{{name}}”", // Expand “{{name}}”
  "overview.collapseGroup": "Σύμπτυξη “{{name}}”", // Collapse “{{name}}”
  "overview.activeConversationGroup": "Η τρέχουσα συνομιλία βρίσκεται σε αυτήν την ομάδα", // The current conversation is in this group
  "overview.runningConversations": "{{count}} συνομιλίες σε εξέλιξη", // {{count}} conversations running
  "overview.totalConversations": "{{count}} συνολικά", // {{count}} total
  "overview.filteredConversations": "{{visible}} από {{total}}", // {{visible}} of {{total}}
  "overview.deleteFailedPrefix": "Η διαγραφή απέτυχε: ", // Could not delete: 
  "overview.conversationNotFound": "Η συνομιλία δεν βρέθηκε", // Conversation not found
  "overview.conversationsDeleted": "Διαγράφηκαν {{count}} συνομιλίες", // Deleted {{count}} conversations
  "overview.conversationsDeleteFailed": "Δεν ήταν δυνατή η διαγραφή {{count}} συνομιλιών: {{details}}{{more}}", // Could not delete {{count}} conversations: {{details}}{{more}}
  "overview.bulkDeleteFailed": "Η μαζική διαγραφή απέτυχε: {{message}}", // Bulk deletion failed: {{message}}
  "overview.pinFailed": "Απέτυχε το {{action}}: {{message}}", // Could not {{action}}: {{message}}
  "overview.renameFailedPrefix": "Η μετονομασία απέτυχε: ", // Could not rename: 
  "overview.createConversation": "Νέα συνομιλία", // New conversation
  "overview.filterAgents": "Φιλτράρισμα συνομιλιών ανά Agent", // Filter conversations by Agent
  "overview.allAgents": "Όλα τα Agent", // All Agents
  "overview.selectFilteredConversations": "Επιλογή όλων των φιλτραρισμένων συνομιλιών", // Select all filtered conversations
  "overview.selectedConversations": "{{count}} επιλεγμένες", // {{count}} selected
  "overview.done": "Έτοιμο", // Done
  "overview.selectMultiple": "Επιλογή πολλαπλών", // Select multiple
  "overview.emptyConversations": "Δεν υπάρχουν ακόμη συνομιλίες", // No conversations yet
  "overview.emptyAgentConversations": "Δεν υπάρχουν συνομιλίες για αυτό το Agent", // No conversations for this Agent
  "overview.loadMore": "Φόρτωση περισσότερων", // Load more
  "overview.conversationDeleted": "Αυτή η συνομιλία διαγράφηκε", // This conversation was deleted
  "overview.loadingConversation": "Φόρτωση συνομιλίας…", // Loading conversation…
  "overview.deleteConversationHelp": "Τα μηνύματα της συνομιλίας και το ιστορικό εκτελέσεων θα διαγραφούν επίσης. Αυτή η ενέργεια δεν μπορεί να αναιρεθεί.", // Conversation messages and execution history will also be deleted. This action cannot be undone.
  "overview.deleting": "Διαγραφή", // Deleting
  "overview.confirmDelete": "Επιβεβαίωση διαγραφής", // Confirm deletion
  "overview.input": "Είσοδος", // Input
  "overview.output": "Έξοδος", // Output
  "overview.cacheRead": "Ανάγνωση cache", // Cache read
  "overview.secondsAgo": "πριν από {{count}} δευτ.", // {{count}}s ago
  "overview.minutesAgo": "πριν από {{count}} λεπτά", // {{count}}m ago
  "overview.hoursAgo": "πριν από {{count}} ώρες", // {{count}}h ago
  "overview.daysAgo": "πριν από {{count}} ημέρες", // {{count}}d ago
  "overview.asset.root_domain": "Ριζικός τομέας", // Root domain
  "overview.asset.subdomain": "Υποτομέας", // Subdomain
  "overview.asset.app": "Εφαρμογή", // Application
  "overview.asset.service": "Υπηρεσία", // Service
  "overview.asset.endpoint": "Endpoint", // Endpoint
  "overview.resourceUnsupported": "Οι μετρήσεις πόρων δεν είναι διαθέσιμες σε αυτήν την πλατφόρμα", // Resource metrics are unavailable on this platform
  "overview.memory": "Μνήμη", // Memory
  "overview.disk": "Δίσκος", // Disk
  "overview.containerResources": "Πόροι container", // Container resources
  "overview.title": "Επισκόπηση", // Overview
  "overview.subtitle": "Καθολική κατάσταση συστήματος · Ενημερώνεται σε πραγματικό χρόνο", // Global system status · Updates live
  "overview.activeTasks": "Ενεργές εργασίες", // Active tasks
  "overview.exploring": "Εξερεύνηση", // Exploring
  "overview.paused": "Σε παύση", // Paused
  "overview.emptyTasks": "Δεν υπάρχουν ακόμη εργασίες", // No tasks yet
  "overview.confirmedFindings": "Επιβεβαιωμένα ευρήματα", // Confirmed findings
  "overview.critical": "Κρίσιμη", // Critical
  "overview.high": "Υψηλή", // High
  "overview.medium": "Μεσαία", // Medium
  "overview.low": "Χαμηλή", // Low
  "overview.assetNodes": "Κόμβοι πόρων", // Asset nodes
  "overview.sharedAcrossTasks": "Κοινόχρηστοι μεταξύ εργασιών", // Shared across tasks
  "overview.trafficExchanges": "Ανταλλαγές κίνησης", // Traffic exchanges
  "overview.recording": "Εγγραφή", // Recording
  "overview.captureDisabled": "Λήψη απενεργοποιημένη", // Capture disabled
  "overview.tokenUsage": "Χρήση token", // Token usage
  "overview.llmTokens": "Χρήση token LLM", // LLM token usage
  "overview.legacyMetrics": "Ιστορικά", // Legacy
  "overview.ledgerMetrics": "Μητρώο", // Ledger
  "overview.ledgerMetricsHelp": "Μητρώο: ακριβής λογαριασμός ανά κλήση από το llm_usage, συμπεριλαμβανομένων των διακοπών κλήσεων; καλύπτει τα δεδομένα που συλλέχθηκαν από την ενεργοποίησή του", // Ledger: precise per-call accounting from llm_usage, including interrupted calls; covers data collected since it was enabled
  "overview.legacyMetricsHelp": "Ιστορικά: συνολικά βάσει δραστηριότητας, συμπεριλαμβανομένων των ιστορικών εργασιών; δεν περιλαμβάνει διακοπείσες κλήσεις και δεν μπορεί να εντοπίσει τα ακριβή μοντέλα", // Legacy: activity-based totals, including historical tasks; excludes interrupted calls and cannot identify exact models
  "overview.all": "Όλα", // All
  "overview.totalTokens": "Σύνολο (είσοδος + έξοδος)", // Total (input + output)
  "overview.uncachedInput": "Είσοδος (χωρίς cache)", // Input (cache miss)
  "overview.cacheHit": "Επιτυχία cache", // Cache hit
  "overview.cacheHitRate": "Ποσοστό επιτυχίας cache", // Cache hit rate
  "overview.sevenDays": "7 ημέρες", // 7 days
  "overview.thirtyDays": "30 ημέρες", // 30 days
  "overview.threeMonths": "3 μήνες", // 3 months
  "overview.sixMonths": "6 μήνες", // 6 months
  "overview.oneYear": "1 έτος", // 1 year
  "overview.noData": "Δεν υπάρχουν ακόμη δεδομένα", // No data yet
  "overview.activity": "Δραστηριότητα", // Activity
  "overview.viewTasks": "Προβολή εργασιών", // View tasks
  "overview.emptyActivity": "Δεν υπάρχει ακόμη δραστηριότητα", // No activity yet
  "overview.findings": "Ευρήματα", // Findings
  "overview.emptyFindings": "Δεν υπάρχουν ακόμη ευρήματα", // No findings yet
  "overview.tasks": "Εργασίες", // Tasks
  "overview.status": "Κατάσταση", // Status
  "overview.engine": "Μηχανή", // Engine
  "overview.goalProgress": "Πρόοδος στόχου", // Goal progress
  "overview.inFlight": "Σε εξέλιξη", // In flight
  "overview.lastActivity": "Τελευταία δραστηριότητα", // Last activity
  "overview.byType": "Ανά τύπο", // By type
  "overview.assetDistribution": "Κατανομή πόρων", // Asset distribution
  "overview.emptyAssets": "Δεν υπάρχουν ακόμη δεδομένα πόρων", // No asset data yet
  "overview.requestCount": "{{count}} αιτήματα", // {{count}} requests
  "overview.trafficStatusCodes": "Κωδικοί κατάστασης κίνησης", // Traffic status codes
  "overview.emptyTraffic": "Δεν υπάρχουν ακόμη δεδομένα κίνησης", // No traffic data yet
  "overview.recentRequests": "Πρόσφατα αιτήματα", // Recent requests
  "overview.systemStatus": "Κατάσταση συστήματος", // System status
  "overview.llmProfiles": "Προφίλ LLM", // LLM profiles
  "overview.configured": "Διαμοσμολογημένο", // Configured
  "overview.notConfigured": "Μη διαμοσμολογημένο", // Not configured
  "overview.trafficCapture": "Λήψη κίνησης", // Traffic capture
  "overview.enabled": "Ενεργοποιημένο", // Enabled
  "overview.disabled": "Απενεργοποιημένο", // Disabled
  "overview.activeModel": "Ενεργό μοντέλο", // Active model
  "overview.noPendingApprovals": "Δεν υπάρχουν εκκρεμείς εγκρίσεις", // No pending approvals
  "overview.moreSuffix": " και άλλα", //  and others
  "overview.defaultProfileWithName": "Προεπιλογή ({{name}})", // Default ({{name}})
  "overview.startChat": "Ξεκινήστε συνομιλία με “{{name}}”", // Start a conversation with “{{name}}”
  "overview.deleteConversation": "Διαγραφή συνομιλίας “{{title}}”;", // Delete conversation “{{title}}”?
  "overview.deleteSelected": "Διαγραφή {{count}} επιλεγμένων συνομιλιών;", // Delete {{count}} selected conversations?
  "overview.deleteSelected_one": "Διαγραφή {{count}} επιλεγμένης συνομιλίας;", // Delete {{count}} selected conversation?
  "overview.deleteSelected_other": "Διαγραφή {{count}} επιλεγμένων συνομιλιών;", // Delete {{count}} selected conversations?
  "overview.rounds": "{{count}} αγγελίες", // {{count}} turns
  "overview.rounds_one": "{{count}} αγγελία", // {{count}} turn
  "overview.rounds_other": "{{count}} αγγελίες", // {{count}} turns
  "overview.taskCount": "{{count}} εργασίες", // {{count}} tasks
  "overview.taskCount_one": "{{count}} εργασία", // {{count}} task
  "overview.taskCount_other": "{{count}} εργασίες", // {{count}} tasks
  "overview.eventCount": "{{count}} γεγονότα", // {{count}} events
  "overview.eventCount_one": "{{count}} γεγονός", // {{count}} event
  "overview.eventCount_other": "{{count}} γεγονότα", // {{count}} events
  "overview.nodeTotal": "Σύνολο: {{count}} κόμβοι", // Total: {{count}} nodes
  "overview.nodeTotal_one": "Σύνολο: {{count}} κόμβος", // Total: {{count}} node
  "overview.nodeTotal_other": "Σύνολο: {{count}} κόμβοι", // Total: {{count}} nodes
  "overview.pendingApprovals": "Εκκρεμείς εγκρίσεις ({{count}})", // Pending approvals ({{count}})
  "overview.moreApprovals": "Και {{count}} ακόμη…", // Plus {{count}} more…
  "overview.tokenBreakdown": "Είσοδος {{input}} (συμπεριλαμβανομένου του cache {{cache}}) · Έξοδος {{output}}", // In {{input}} (including cache {{cache}}) · Out {{output}}
  "overview.runningConversations_one": "{{count}} συνομιλία σε εξέλιξη", // {{count}} conversation running
  "overview.runningConversations_other": "{{count}} συνομιλίες σε εξέλιξη", // {{count}} conversations running
  "overview.conversationsDeleted_one": "Διαγράφηκε {{count}} συνομιλία", // Deleted {{count}} conversation
  "overview.conversationsDeleted_other": "Διαγράφηκαν {{count}} συνομιλίες", // Deleted {{count}} conversations
  "overview.conversationsDeleteFailed_one": "Δεν ήταν δυνατή η διαγραφή {{count}} συνομιλίας: {{details}}{{more}}", // Could not delete {{count}} conversation: {{details}}{{more}}
  "overview.conversationsDeleteFailed_other": "Δεν ήταν δυνατή η διαγραφή {{count}} συνομιλιών: {{details}}{{more}}", // Could not delete {{count}} conversations: {{details}}{{more}}
  "overview.requestCount_one": "{{count}} αίτημα", // {{count}} request
  "overview.requestCount_other": "{{count}} αιτήματα", // {{count}} requests
  "overview.trendTitle": "Τάσεις τρωτότητας, container και κύκλου ζωής", // Vulnerability, container & lifecycle trends
  "overview.trendSubtitle": "Ζωντανή συγκέντρωση σε κουβέλες {{days}} ημερών · Περιηγηθείτε με το ποντίκι για λεπτομέρειες", // {{days}}-day live bucket aggregation · Hover for bucket details
  "overview.trendDays": "{{days}}η", // {{days}}d
  "overview.trendYAxisTick": "{{count}}", // {{count}}
  "overview.trendTabFindings": "Ευρήματα", // Findings
  "overview.trendTabContainers": "Container", // Containers
  "overview.trendTabLifecycle": "Κύκλος ζωής", // Lifecycle
  "overview.trendSeriesFindings": "Νέα ευρήματα", // New findings
  "overview.trendSeriesHighCrit": "Υψηλή & κρίσιμη", // High & critical
  "overview.trendSeriesMedLow": "Μεσαία & χαμηλή", // Medium & low
  "overview.trendSeriesClosed": "Κλειστά", // Closed
  "overview.trendSeriesContainersCreated": "Container που δημιουργήθηκαν", // Containers created
  "overview.trendSeriesContainersRunning": "Ακόμη σε εξέλιξη", // Still running
  "overview.trendSeriesTaskContainers": "Container εργασιών", // Task containers
  "overview.trendSeriesSessionContainers": "Container συνομιλιών", // Chat containers
  "overview.trendSeriesTasksCreated": "Εργασίες που δημιουργήθηκαν", // Tasks created
  "overview.trendSeriesTasksCompleted": "Εργασίες που ολοκληρώθηκαν", // Tasks completed
  "overview.trendFooterFindings": "Σύνολο περιόδου: {{total}} ευρήματα · {{highCrit}} υψηλή/κρίσιμη · {{closed}} κλειστά", // Window total: {{total}} findings · {{highCrit}} high/critical · {{closed}} closed
  "overview.trendFooterContainers": "Σύνολο περιόδου: {{created}} δημιουργήθηκαν · {{running}} σε εξέλιξη · {{stopped}} διακεκομμένα", // Window total: {{created}} created · {{running}} running · {{stopped}} stopped
  "overview.trendFooterLifecycle": "Περίοδος: {{created}} εργασίες δημιουργήθηκαν · {{completed}} ολοκληρώθηκαν · {{rate}}% ευρήματα κλειστά", // Window: {{created}} tasks created · {{completed}} completed · {{rate}}% findings closed
  "overview.trendLinkFindings": "Προβολή ευρημάτων", // View findings
  "overview.trendLinkContainers": "Διαχείριση container", // Manage containers
  "overview.trendLinkLifecycle": "Προβολή εργασιών", // View tasks
  "overview.sandboxDocker": "Docker · {{runtime}}", // Docker · {{runtime}}
  "overview.sandboxUnavailable": "Το Docker δεν είναι διαθέσιμο", // Docker unavailable
  "overview.sandboxLocal": "Τοπική λειτουργία", // Local mode
  "overview.activeRetests": "{{count}} σε επανεξέταση", // {{count}} retesting
} satisfies Record<string, string>;
