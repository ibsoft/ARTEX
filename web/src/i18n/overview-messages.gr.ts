// Greek translations for overview-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const overviewMessagesGr: Record<string, string> = {
  "overview.live": "Ζωντανά", // Live
  "overview.remove": "Αφαίρεση", // Remove
  "overview.uploadFile": "Μεταφόρτωση αρχείου", // Upload file
  "overview.sendSideQuestion": "Αποστολή παράλληλης ερώτησης", // Send side question
  "overview.stopRun": "Διακοπή αυτής της εκτέλεσης", // Stop this run
  "overview.sendMessage": "Αποστολή μηνύματος", // Send message
  "overview.change": "Αλλαγή", // Change
  "overview.chooseProfile": "Επιλογή προφίλ LLM", // Select LLM profile
  "overview.default": "Προεπιλογή", // Default
  "overview.sendFailedPrefix": "Δεν ήταν δυνατή η αποστολή: ", // Could not send: 
  "overview.uploadFailedPrefix": "Η μεταφόρτωση απέτυχε: ", // Upload failed: 
  "overview.chooseAgent": "Επιλογή Agent…", // Select Agent…
  "overview.custom": "Προσαρμοσμένο", // Custom
  "overview.messagePlaceholder": "Πληκτρολογήστε ένα μήνυμα, χρησιμοποιήστε @ για παραπομπές σε καταγραφές, Enter για αποστολή", // Type a message, use @ to reference records, Enter to send
  "overview.switchProfileFailedPrefix": "Δεν ήταν δυνατή η εναλλαγή LLM: ", // Could not switch LLM: 
  "overview.stopFailedPrefix": "Δεν ήταν δυνατή η διακοπή: ", // Could not stop: 
  "overview.sideQuestionUnavailable": "Κάντε μια ερώτηση αφού έχει εκτελεστεί μία φορά το κύριο Agent", // Ask a question after the main Agent has run once
  "overview.sideQuestionHelp": "Απαντά με το τρέχον context του Agent όσο συνεχίζεται η κύρια εργασία.", // Answers using the current Agent’s context while the main task continues.
  "overview.roundsHint": "Τροπές του βρόχου του Agent (κλήσεις μοντέλου)", // Agent loop turns (model calls)
  "overview.olderMessages": "Κάντε κύλιση προς τα πάνω για να φορτώσετε παλαιότερα μηνύματα…", // Scroll up to load earlier messages…
  "overview.runningPlaceholder": "Το Agent απαντά. Πληκτρολογήστε /btw για παράλληλη ερώτηση…", // Agent is replying. Type /btw to ask a side question…
  "overview.selectConversation": "Επιλογή συνομιλίας «{{title}}»", // Select conversation “{{title}}”
  "overview.renameHint": "Κάντε διπλό κλικ για μετονομασία", // Double-click to rename
  "overview.pinned": "Καρφιτσωμένη", // Pinned
  "overview.newConversation": "Νέα συνομιλία", // New conversation
  "overview.agentRunning": "Το Agent εκτελείται", // Agent is running
  "overview.running": "Εκτελείται", // Running
  "overview.manageConversation": "Διαχείριση συνομιλίας «{{title}}»", // Manage conversation “{{title}}”
  "overview.rename": "Μετονομασία", // Rename
  "overview.unpin": "Αφαίρεση καρφίτσας", // Unpin
  "overview.pin": "Καρφίτσωμα", // Pin
  "overview.delete": "Διαγραφή", // Delete
  "overview.irreversible": "Αυτή η ενέργεια δεν μπορεί να αναιρεθεί.", // This action cannot be undone.
  "overview.cancel": "Ακύρωση", // Cancel
  "overview.expandGroup": "Ανάπτυξη «{{name}}»", // Expand “{{name}}”
  "overview.collapseGroup": "Σύμπτυξη «{{name}}»", // Collapse “{{name}}”
  "overview.activeConversationGroup": "Η τρέχουσα συνομιλία βρίσκεται σε αυτή την ομάδα", // The current conversation is in this group
  "overview.runningConversations": "{{count}} συνομιλίες σε εξέλιξη", // {{count}} conversations running
  "overview.totalConversations": "{{count}} συνολικά", // {{count}} total
  "overview.filteredConversations": "{{visible}} από {{total}}", // {{visible}} of {{total}}
  "overview.deleteFailedPrefix": "Δεν ήταν δυνατή η διαγραφή: ", // Could not delete: 
  "overview.conversationNotFound": "Η συνομιλία δεν βρέθηκε", // Conversation not found
  "overview.conversationsDeleted": "Διαγράφηκαν {{count}} συνομιλίες", // Deleted {{count}} conversations
  "overview.conversationsDeleteFailed": "Δεν ήταν δυνατή η διαγραφή {{count}} συνομιλιών: {{details}}{{more}}", // Could not delete {{count}} conversations: {{details}}{{more}}
  "overview.bulkDeleteFailed": "Η μαζική διαγραφή απέτυχε: {{message}}", // Bulk deletion failed: {{message}}
  "overview.pinFailed": "Δεν ήταν δυνατή η ενέργεια «{{action}}»: {{message}}", // Could not {{action}}: {{message}}
  "overview.renameFailedPrefix": "Δεν ήταν δυνατή η μετονομασία: ", // Could not rename: 
  "overview.createConversation": "Νέα συνομιλία", // New conversation
  "overview.filterAgents": "Φιλτράρισμα συνομιλιών ανά Agent", // Filter conversations by Agent
  "overview.allAgents": "Όλα τα Agent", // All Agents
  "overview.selectFilteredConversations": "Επιλογή όλων των συνομιλιών που ταιριάζουν με το φίλτρο", // Select all filtered conversations
  "overview.selectedConversations": "{{count}} επιλεγμένες", // {{count}} selected
  "overview.done": "Ολοκληρώθηκε", // Done
  "overview.selectMultiple": "Επιλογή πολλαπλών", // Select multiple
  "overview.emptyConversations": "Δεν υπάρχουν ακόμη συνομιλίες", // No conversations yet
  "overview.emptyAgentConversations": "Δεν υπάρχουν συνομιλίες για αυτό το Agent", // No conversations for this Agent
  "overview.loadMore": "Φόρτωση περισσότερων", // Load more
  "overview.conversationDeleted": "Αυτή η συνομιλία διαγράφηκε", // This conversation was deleted
  "overview.loadingConversation": "Φόρτωση συνομιλίας…", // Loading conversation…
  "overview.deleteConversationHelp": "Θα διαγραφούν επίσης τα μηνύματα της συνομιλίας και το ιστορικό εκτελέσεων. Αυτή η ενέργεια δεν μπορεί να αναιρεθεί.", // Conversation messages and execution history will also be deleted. This action cannot be undone.
  "overview.deleting": "Διαγραφή", // Deleting
  "overview.confirmDelete": "Επιβεβαίωση διαγραφής", // Confirm deletion
  "overview.input": "Είσοδος", // Input
  "overview.output": "Έξοδος", // Output
  "overview.cacheRead": "Ανάγνωση cache", // Cache read
  "overview.secondsAgo": "πριν {{count}}δ", // {{count}}s ago
  "overview.minutesAgo": "πριν {{count}}λ", // {{count}}m ago
  "overview.hoursAgo": "πριν {{count}}ώ", // {{count}}h ago
  "overview.daysAgo": "πριν {{count}}η", // {{count}}d ago
  "overview.asset.root_domain": "Ριζικός τομέας", // Root domain
  "overview.asset.subdomain": "Υποτομέας", // Subdomain
  "overview.asset.app": "Εφαρμογή", // Application
  "overview.asset.service": "Υπηρεσία", // Service
  "overview.asset.endpoint": "Endpoint", // Endpoint
  "overview.resourceUnsupported": "Οι μετρήσεις πόρων δεν είναι διαθέσιμες σε αυτή την πλατφόρμα", // Resource metrics are unavailable on this platform
  "overview.memory": "Μνήμη", // Memory
  "overview.disk": "Δίσκος", // Disk
  "overview.containerResources": "Πόροι container", // Container resources
  "overview.title": "Επισκόπηση", // Overview
  "overview.subtitle": "Καθολική κατάσταση συστήματος · Ενημερώνεται ζωντανά", // Global system status · Updates live
  "overview.activeTasks": "Ενεργές εργασίες", // Active tasks
  "overview.exploring": "Εξερεύνηση", // Exploring
  "overview.paused": "Σε παύση", // Paused
  "overview.emptyTasks": "Δεν υπάρχουν ακόμη εργασίες", // No tasks yet
  "overview.confirmedFindings": "Επιβεβαιωμένα ευρήματα", // Confirmed findings
  "overview.critical": "Κρίσιμη", // Critical
  "overview.high": "Υψηλή", // High
  "overview.medium": "Μεσαία", // Medium
  "overview.low": "Χαμηλή", // Low
  "overview.assetNodes": "Κόμβοι περιουσιακών στοιχείων", // Asset nodes
  "overview.sharedAcrossTasks": "Κοινά μεταξύ εργασιών", // Shared across tasks
  "overview.trafficExchanges": "Ανταλλαγές κίνησης", // Traffic exchanges
  "overview.recording": "Καταγραφή", // Recording
  "overview.captureDisabled": "Η λήψη είναι απενεργοποιημένη", // Capture disabled
  "overview.tokenUsage": "Χρήση token", // Token usage
  "overview.llmTokens": "Χρήση token LLM", // LLM token usage
  "overview.legacyMetrics": "Παλαιότερα", // Legacy
  "overview.ledgerMetrics": "Μητρώο", // Ledger
  "overview.ledgerMetricsHelp": "Μητρώο: ακριβής λογιστική ανά κλήση από το llm_usage, που περιλαμβάνει τις διακοπείσες κλήσεις· καλύπτει τα δεδομένα που συλλέχθηκαν από την ενεργοποίησή του", // Ledger: precise per-call accounting from llm_usage, including interrupted calls; covers data collected since it was enabled
  "overview.legacyMetricsHelp": "Παλαιότερα: σύνολα βάσει δραστηριότητας, που περιλαμβάνουν ιστορικές εργασίες· δεν περιλαμβάνει τις διακοπείσες κλήσεις και δεν μπορεί να εντοπίσει τα ακριβή μοντέλα", // Legacy: activity-based totals, including historical tasks; excludes interrupted calls and cannot identify exact models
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
  "overview.assetDistribution": "Κατανομή περιουσιακών στοιχείων", // Asset distribution
  "overview.emptyAssets": "Δεν υπάρχουν ακόμη δεδομένα περιουσιακών στοιχείων", // No asset data yet
  "overview.requestCount": "{{count}} αιτήματα", // {{count}} requests
  "overview.trafficStatusCodes": "Κωδικοί κατάστασης κίνησης", // Traffic status codes
  "overview.emptyTraffic": "Δεν υπάρχουν ακόμη δεδομένα κίνησης", // No traffic data yet
  "overview.recentRequests": "Πρόσφατα αιτήματα", // Recent requests
  "overview.systemStatus": "Κατάσταση συστήματος", // System status
  "overview.llmProfiles": "Προφίλ LLM", // LLM profiles
  "overview.configured": "Διαμορφωμένα", // Configured
  "overview.notConfigured": "Μη διαμορφωμένα", // Not configured
  "overview.trafficCapture": "Λήψη κίνησης", // Traffic capture
  "overview.enabled": "Ενεργοποιημένο", // Enabled
  "overview.disabled": "Απενεργοποιημένο", // Disabled
  "overview.activeModel": "Ενεργό μοντέλο", // Active model
  "overview.noPendingApprovals": "Δεν υπάρχουν εκκρεμής εγκρίσεις", // No pending approvals
  "overview.moreSuffix": " και άλλα", //  and others
  "overview.defaultProfileWithName": "Προεπιλογή ({{name}})", // Default ({{name}})
  "overview.startChat": "Ξεκινήστε συνομιλία με «{{name}}»", // Start a conversation with “{{name}}”
  "overview.deleteConversation": "Διαγραφή συνομιλίας «{{title}}»;", // Delete conversation “{{title}}”?
  "overview.deleteSelected": "Διαγραφή {{count}} επιλεγμένων συνομιλιών;", // Delete {{count}} selected conversations?
  "overview.deleteSelected_one": "Διαγραφή {{count}} επιλεγμένης συνομιλίας;", // Delete {{count}} selected conversation?
  "overview.deleteSelected_other": "Διαγραφή {{count}} επιλεγμένων συνομιλιών;", // Delete {{count}} selected conversations?
  "overview.rounds": "{{count}} τροπές", // {{count}} turns
  "overview.rounds_one": "{{count}} τροπή", // {{count}} turn
  "overview.rounds_other": "{{count}} τροπές", // {{count}} turns
  "overview.taskCount": "{{count}} εργασίες", // {{count}} tasks
  "overview.taskCount_one": "{{count}} εργασία", // {{count}} task
  "overview.taskCount_other": "{{count}} εργασίες", // {{count}} tasks
  "overview.eventCount": "{{count}} συμβάντα", // {{count}} events
  "overview.eventCount_one": "{{count}} συμβάν", // {{count}} event
  "overview.eventCount_other": "{{count}} συμβάντα", // {{count}} events
  "overview.nodeTotal": "Σύνολο: {{count}} κόμβοι", // Total: {{count}} nodes
  "overview.nodeTotal_one": "Σύνολο: {{count}} κόμβος", // Total: {{count}} node
  "overview.nodeTotal_other": "Σύνολο: {{count}} κόμβοι", // Total: {{count}} nodes
  "overview.pendingApprovals": "Εκκρεμής εγκρίσεις ({{count}})", // Pending approvals ({{count}})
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
  "overview.trendSubtitle": "Άθροιση σε ζώνες για {{days}} ημέρες σε πραγματικό χρόνο · Τοποθετήστε τον δείκτη για λεπτομέρειες ζώνης", // {{days}}-day live bucket aggregation · Hover for bucket details
  "overview.trendDays": "{{days}}η", // {{days}}d
  "overview.trendYAxisTick": "{{count}}", // {{count}}
  "overview.trendTabFindings": "Ευρήματα", // Findings
  "overview.trendTabContainers": "Containers", // Containers
  "overview.trendTabLifecycle": "Κύκλος ζωής", // Lifecycle
  "overview.trendSeriesFindings": "Νέα ευρήματα", // New findings
  "overview.trendSeriesHighCrit": "Υψηλής & κρίσιμης", // High & critical
  "overview.trendSeriesMedLow": "Μεσαίας & χαμηλής", // Medium & low
  "overview.trendSeriesClosed": "Κλειστά", // Closed
  "overview.trendSeriesContainersCreated": "Containers που δημιουργήθηκαν", // Containers created
  "overview.trendSeriesContainersRunning": "Σε εξέλιξη", // Still running
  "overview.trendSeriesTaskContainers": "Containers εργασιών", // Task containers
  "overview.trendSeriesSessionContainers": "Containers συνομιλιών", // Chat containers
  "overview.trendSeriesTasksCreated": "Εργασίες που δημιουργήθηκαν", // Tasks created
  "overview.trendSeriesTasksCompleted": "Εργασίες που ολοκληρώθηκαν", // Tasks completed
  "overview.trendFooterFindings": "Σύνολο περιόδου: {{total}} ευρήματα · {{highCrit}} υψηλής/κρίσιμης · {{closed}} κλειστά", // Window total: {{total}} findings · {{highCrit}} high/critical · {{closed}} closed
  "overview.trendFooterContainers": "Σύνολο περιόδου: {{created}} δημιουργήθηκαν · {{running}} σε εξέλιξη · {{stopped}} σε διακοπή", // Window total: {{created}} created · {{running}} running · {{stopped}} stopped
  "overview.trendFooterLifecycle": "Περίοδος: {{created}} εργασίες δημιουργήθηκαν · {{completed}} ολοκληρώθηκαν · {{rate}}% ευρημάτων κλειστά", // Window: {{created}} tasks created · {{completed}} completed · {{rate}}% findings closed
  "overview.trendLinkFindings": "Προβολή ευρημάτων", // View findings
  "overview.trendLinkContainers": "Διαχείριση containers", // Manage containers
  "overview.trendLinkLifecycle": "Προβολή εργασιών", // View tasks
  "overview.sandboxDocker": "Docker · {{runtime}}", // Docker · {{runtime}}
  "overview.sandboxUnavailable": "Το Docker δεν είναι διαθέσιμο", // Docker unavailable
  "overview.sandboxLocal": "Τοπική λειτουργία", // Local mode
  "overview.activeRetests": "{{count}} σε επανέλεγχο", // {{count}} retesting
};
