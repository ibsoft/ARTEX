// Greek translations for the messages that live directly in messages.ts, plus the
// status vocabulary.
//
// The English catalog stays the source of truth: an empty value falls back to the
// English string.
export const greekMessages: Record<string, string> = {
  "common.cancel": "Άκυρο", // Cancel
  "common.retry": "Επανάληψη", // Retry
  "common.close": "Κλείσιμο", // Close
  "common.loading": "Φόρτωση…", // Loading…
  "common.search": "Αναζήτηση", // Search
  "common.all": "Όλα", // All
  "common.other": "Άλλα", // Other
  "common.previous": "Προηγούμενη σελίδα", // Previous page
  "common.next": "Επόμενη σελίδα", // Next page
  "common.version": "Έκδοση", // Version
  "notFound.title": "Η σελίδα δεν βρέθηκε.", // Page not found.
  "notFound.description": "Η σελίδα που αναζητάτε δεν βρέθηκε.", // The page you are looking for could not be found.
  "notFound.back": "Επιστροφή στην αρχική σελίδα", // Go back home
  "meta.title": "ARTEX-InsBhrs — Αυτόνομη κονσόλα ελέγχου διείσδυσης", // ARTEX-InsBhrs — Autonomous Pentesting Console
  "meta.description": "Αυτόνομη κονσόλα ελέγχου διείσδυσης με βάση LLM", // An LLM-powered autonomous penetration testing console
  "language.label": "Γλώσσα", // Language
  "language.change": "Αλλαγή γλώσσας", // Change language
  "nav.features": "Δυνατότητες", // Features
  "nav.system": "Σύστημα", // System
  "nav.dashboard": "Πίνακας ελέγχου", // Dashboard
  "nav.chat": "Συνομιλία", // Chat
  "nav.tasks": "Εργασίες", // Tasks
  "nav.schedules": "Προγραμματισμοί", // Schedules
  "nav.findings": "Ευρήματα", // Findings
  "nav.traffic": "Κίνηση δικτύου", // Traffic
  "nav.repeater": "Repeater", // Repeater
  "nav.commands": "Εκτελέσεις εργαλείων", // Tool executions
  "nav.llm-records": "Καταγραφές LLM", // LLM recordings
  "nav.assets": "Περιουσιακά στοιχεία", // Assets
  "nav.sync": "Συγχρονισμός περιουσιακών στοιχείων", // Asset sync
  "nav.workspace": "Χώρος εργασίας", // Workspace
  "nav.llm": "LLM", // LLM
  "nav.agents": "Πράκτορες", // Agents
  "nav.mcp": "MCP", // MCP
  "nav.skills": "Δεξιότητες", // Skills
  "nav.tools": "Εργαλεία", // Tools
  "nav.notify": "Ειδοποιήσεις", // Notifications
  "nav.intercept": "Κανόνες παρεμβολής", // Interception rules
  "nav.asset-intercept": "Παρεμβολή περιουσιακών στοιχείων", // Asset interception
  "nav.approvals": "Ιστορικό εγκρίσεων", // Approval history
  "nav.sandbox": "Sandbox", // Sandbox
  "nav.proxy": "Proxy & Egress", // Proxy & Egress
  "nav.logs": "Αρχεία καταγραφής", // Logs
  "nav.settings": "Ρυθμίσεις", // Settings
  "search.placeholder": "Αναζήτηση σελίδων και δυνατοτήτων…", // Search pages and features…
  "search.empty": "Δεν βρέθηκαν αποτελέσματα", // No results found
  "account.changePassword": "Αλλαγή κωδικού", // Change password
  "account.logout": "Αποσύνδεση", // Sign out
  "account.currentPassword": "Τρέχων κωδικός", // Current password
  "account.newPassword": "Νέος κωδικός", // New password
  "account.confirmNewPassword": "Επιβεβαίωση νέου κωδικού", // Confirm new password
  "account.passwordRequired": "Εισαγάγετε τον τρέχοντα και τον νέο κωδικό", // Enter your current and new passwords
  "account.passwordMismatch": "Οι νέοι κωδικοί δεν ταιριάζουν", // The new passwords do not match
  "account.passwordChanged": "Ο κωδικός άλλαξε", // Password changed
  "account.changing": "Αλλαγή…", // Changing…
  "account.confirmChange": "Επιβεβαίωση αλλαγής", // Confirm change
  "account.usernameFixed": "Το όνομα χρήστη είναι το", // The username is
  "account.tokenNotice": ". Εισαγάγετε τον τρέχοντα κωδικό για να επιβεβαιώσετε την ταυτότητά σας. Τα υπάρχοντα διακριτικά σύνδεσης παραμένουν έγκυρα έως τη λήξη τους.", // . Enter your current password to verify your identity. Existing sign-in tokens remain valid until they expire.
  "account.changeFailed": "Δεν ήταν δυνατή η αλλαγή του κωδικού: {{message}}", // Could not change password: {{message}}
  "auth.backendUnavailable": "Δεν είναι δυνατή η σύνδεση στην υπηρεσία backend", // Unable to connect to the backend service
  "auth.agreementRequired": "Διαβάστε και αποδεχτείτε πρώτα τους Όρους Χρήσης", // Read and accept the Terms of Use first
  "auth.invalidCredentials": "Λανθασμένο όνομα χρήστη ή κωδικός", // Incorrect username or password
  "auth.checking": "Έλεγχος της κατάστασης σύνδεσης…", // Checking sign-in status…
  "auth.login": "Σύνδεση", // Sign in
  "auth.welcome": "Καλώς ήρθατε ξανά. Εισαγάγετε τον κωδικό σας για να συνεχίσετε να χρησιμοποιείτε το ARTEX-InsBhrs.", // Welcome back. Enter your password to continue using ARTEX-InsBhrs.
  "auth.username": "Όνομα χρήστη", // Username
  "auth.password": "Κωδικός", // Password
  "auth.enterPassword": "Εισαγάγετε τον κωδικό σας", // Enter your password
  "auth.agreePrefix": "Έχω διαβάσει και αποδέχομαι τους", // I have read and accept the
  "auth.termsLink": "Όρους Χρήσης", // Terms of Use
  "auth.signingIn": "Σύνδεση…", // Signing in…
  "auth.passwordMismatch": "Οι κωδικοί δεν ταιριάζουν", // The passwords do not match
  "auth.passwordMin": "Χρησιμοποιήστε τουλάχιστον 8 χαρακτήρες", // Use at least 8 characters
  "auth.initFailed": "Η αρχική ρύθμιση απέτυχε", // Setup failed
  "auth.statusUnknown": "Δεν είναι δυνατός ο προσδιορισμός της κατάστασης αρχικής ρύθμισης", // Unable to determine setup status
  "auth.initPassword": "Ορίστε τον κωδικό σας", // Set up your password
  "auth.setupUnavailable": "Το backend ή η βάση δεδομένων δεν είναι προσωρινά διαθέσιμα. Η αρχική ρύθμιση είναι απενεργοποιημένη για την προστασία υπαρχόντων κωδικών. Επαναφέρετε την υπηρεσία και δοκιμάστε ξανά.", // The backend or database is temporarily unavailable. Setup is disabled to protect any existing password. Restore the service and try again.
  "auth.setupWelcome": "Καλώς ήρθατε στο ARTEX-InsBhrs. Ορίστε κωδικό σύνδεσης με τουλάχιστον 8 χαρακτήρες.", // Welcome to ARTEX-InsBhrs. Set a sign-in password with at least 8 characters.
  "auth.minPlaceholder": "Τουλάχιστον 8 χαρακτήρες", // At least 8 characters
  "auth.confirmPassword": "Επιβεβαίωση κωδικού", // Confirm password
  "auth.reenterPassword": "Εισαγάγετε ξανά τον κωδικό σας", // Enter your password again
  "auth.saving": "Αποθήκευση…", // Saving…
  "auth.setupAndLogin": "Ορισμός κωδικού και σύνδεση", // Set password and sign in
  "mention.task": "Εργασία", // Task
  "mention.schedule": "Πρόγραμμα", // Schedule
  "mention.finding": "Εύρημα", // Finding
  "mention.asset": "Περιουσιακό στοιχείο", // Asset
  "mention.company": "Εταιρεία", // Company
  "mention.endpoint": "Τελικό σημείο", // Endpoint
  "mention.ip": "IP", // IP
  "mention.app": "Εφαρμογή", // Application
  "mention.root_domain": "Βασικός τομέας", // Root domain
  "mention.subdomain": "Υποτομέας", // Subdomain
  "mention.service": "Υπηρεσία", // Service
  "mention.messageLabel": "Μήνυμα; πληκτρολογήστε @ για αναφορά σε μια καταγραφή", // Message; type @ to reference a record
  "mention.chooseRecord": "Επιλέξτε μια καταγραφή για αναφορά", // Choose a record to reference
  "mention.chooseType": "Επιλέξτε τύπο αναφοράς", // Choose a reference type
  "mention.searchType": "Αναζήτηση {{kind}}", // Search {{kind}}
  "mention.allRecords": "όλες οι καταγραφές", // all records
  "mention.keyboard": "↑↓ επιλογή · Enter επιβεβαίωση · Esc κλείσιμο", // ↑↓ select · Enter confirm · Esc close
  "mention.candidates": "Προτάσεις αναφοράς", // Reference suggestions
  "mention.searching": "Αναζήτηση…", // Searching…
  "mention.searchFailed": "Η αναζήτηση απέτυχε: {{error}}. Επεξεργαστείτε το ερώτημα για να δοκιμάσετε ξανά.", // Search failed: {{error}}. Edit the query to retry.
  "mention.empty": "Δεν βρέθηκαν καταγραφές. Δοκιμάστε άλλο όνομα, διεύθυνση ή αναγνωριστικό.", // No records found. Try another name, address or ID.
  "mention.loadingMore": "Φόρτωση περισσότερων…", // Loading more…
  "mention.retryPage": "Η φόρτωση απέτυχε. Κάντε κλικ για να δοκιμάσετε ξανά.", // Loading failed. Click to retry.
  "mention.more": "Εμφανίζονται {{count}} καταγραφές. Κύλιστε κάτω για περισσότερα.", // Showing {{count}} records. Scroll down for more.
  "mention.more_one": "Εμφανίζεται {{count}} καταγραφή. Κύλιστε κάτω για περισσότερα.", // Showing {{count}} record. Scroll down for more.
  "mention.more_other": "Εμφανίζονται {{count}} καταγραφές. Κύλιστε κάτω για περισσότερα.", // Showing {{count}} records. Scroll down for more.
  "mention.all": "Εμφανίζονται όλες οι {{count}} καταγραφές", // Showing all {{count}} records
  "mention.all_one": "Εμφανίζεται {{count}} καταγραφή", // Showing {{count}} record
  "mention.all_other": "Εμφανίζονται όλες οι {{count}} καταγραφές", // Showing all {{count}} records
  "mention.searchHelp": "Αναζήτηση καταγραφών με βάση όνομα, διεύθυνση ή αναγνωριστικό", // Search records by name, address or ID
  "mention.remove": "Αφαίρεση αναφοράς {{label}}", // Remove reference {{label}}
  "mention.limit": "Κατά την αποστολή φορτώνονται οι πιο πρόσφατες λεπτομέρειες · Έως 10 αναφορές", // Latest details are loaded when sent · Up to 10 references
  "pagination.perPage": "ανά σελίδα", // per page
  "pagination.range": "{{from}}–{{to}} από {{total}} καταγραφές", // {{from}}–{{to}} of {{total}} records
  "pagination.range_one": "{{from}}–{{to}} από {{total}} καταγραφή", // {{from}}–{{to}} of {{total}} record
  "pagination.range_other": "{{from}}–{{to}} από {{total}} καταγραφές", // {{from}}–{{to}} of {{total}} records
  "pagination.empty": "0 καταγραφές", // 0 records
  "date.select": "Επιλογή ημερομηνίας", // Select date
  "date.clear": "Καθαρισμός ημερομηνίας", // Clear date
  "date.placeholder": "Έτος / Μήνας / Ημέρα", // Year / Month / Day
  "date.unboundedStart": "Χωρίς ημερομηνία έναρξης", // No start date
  "date.unboundedEnd": "Χωρίς ημερομηνία λήξης", // No end date
  "date.filter": "Φίλτρο ημερομηνίας", // Date filter
  "date.filterLabel": "Φιλτράρισμα ανά ημερομηνία", // Filter by date
  "date.filterTitle": "Φιλτράρισμα ανά ώρα ανακάλυψης", // Filter by discovery time
  "date.filterHelp": "Επιλέξτε ημερομηνίες και ώρες. Περιλαμβάνονται και τα δύο άκρα.", // Choose dates and times. Both endpoints are included.
  "date.startTime": "Ώρα έναρξης", // Start time
  "date.endTime": "Ώρα λήξης", // End time
  "date.startDate": "Ημερομηνία έναρξης", // Start date
  "date.endDate": "Ημερομηνία λήξης", // End date
  "date.startHourMinute": "Ώρα έναρξης", // Start time
  "date.endHourMinute": "Ώρα λήξης", // End time
  "date.clearFilter": "Καθαρισμός φίλτρου ημερομηνίας", // Clear date filter
  "time.select": "Επιλογή ώρας", // Select time
  "time.hour": "Ώρα", // Hour
  "time.minute": "Λεπτό", // Minute
  "time.hourLabel": "{{label}}: ώρα", // {{label}} hour
  "time.minuteLabel": "{{label}}: λεπτό", // {{label}} minute
  "time.clearEnd": "Καθαρισμός ώρας λήξης", // Clear end time
  "time.noEnd": "Χωρίς ώρα λήξης", // No end time
  "clock.current": "Τρέχουσα ώρα", // Current time
  "clock.local": "Τρέχουσα τοπική ώρα", // Current local time
  "theme.light": "Φωτεινό", // Light
  "theme.dark": "Σκοτεινό", // Dark
  "theme.system": "Σύστημα", // System
  "theme.cycle": "Τρέχον θέμα: {{theme}}. Κάντε κλικ για εναλλαγή θεμάτων.", // Current theme: {{theme}}. Click to cycle themes.
  "layout.preferences": "Προτιμήσεις", // Preferences
  "layout.description": "Προσαρμόστε τη διάταξη και την εμφάνιση της κονσόλας σας.", // Customize your console layout and appearance.
  "layout.preset": "Προκαθορισμένο θέμα", // Theme preset
  "layout.fonts": "Γραμματοσειρές", // Fonts
  "layout.selectFont": "Επιλογή γραμματοσειράς", // Select font
  "layout.themeMode": "Λειτουργία θέματος", // Theme mode
  "layout.pageLayout": "Διάταξη σελίδας", // Page layout
  "layout.centered": "Κεντραρισμένη", // Centered
  "layout.fullWidth": "Πλήρης πλάτος", // Full width
  "layout.navbar": "Συμπεριφορά γραμμής πλοήγησης", // Navbar behavior
  "layout.sticky": "Σταθερή", // Sticky
  "layout.scroll": "Κύλιση", // Scroll
  "layout.sidebarStyle": "Στυλ πλαϊνής στήλης", // Sidebar style
  "layout.inset": "Με εσωτερικό πλαίσιο", // Inset
  "layout.sidebar": "Πλαϊνή στήλη", // Sidebar
  "layout.floating": "Πλανήρια", // Floating
  "layout.collapse": "Τρόπος σύμπτυξης πλαϊνής στήλης", // Sidebar collapse mode
  "layout.icon": "Εικονίδια", // Icons
  "layout.offcanvas": "Εκτός καμβά", // Off-canvas
  "layout.restore": "Επαναφορά προεπιλογών", // Restore defaults
  "ui.previousSlide": "Προηγούμενη διαφάνεια", // Previous slide
  "ui.nextSlide": "Επόμενη διαφάνεια", // Next slide
  "ui.mobileSidebar": "Πλαϊνή στήλη κινητού", // Mobile sidebar
  "ui.toggleSidebar": "Εναλλαγή πλαϊνής στήλης", // Toggle sidebar
  "ui.morePages": "Περισσότερες σελίδες", // More pages
  "ui.commandTitle": "Αναζήτηση σελίδων και δυνατοτήτων", // Search pages and features
  "ui.commandDescription": "Πληκτρολογήστε μια λέξη-κλειδί για να αναζητήσετε τις διαθέσιμες σελίδες και δυνατότητες.", // Type a keyword to search available pages and features.
  "ui.sortDescending": "Ταξινόμηση {{label}} σε φθίνουσα σειρά", // Sort {{label}} in descending order
  "ui.sortActive": "Η στήλη {{label}} είναι ταξινομημένη {{direction}}. Κάντε κλικ για αντιστροφή της σειράς.", // {{label}} is sorted {{direction}}. Click to reverse the order.
  "ui.ascending": "αύξουσα", // ascending
  "ui.descending": "φθίνουσα", // descending
  "llm.maxTokensFieldHint.gemini": "Ρυθμίζεται μόνο για τη μορφή openai. Το Gemini χρησιμοποιεί το maxOutputTokens.", // Only configurable for the openai format. Gemini uses maxOutputTokens.
  "findingsCleanup.button": "Καθαρισμός με ένα κλικ", // One-click cleanup
  "findingsCleanup.title": "Καθαρισμός ιστορικών ευρημάτων", // Clean up historical findings
  "findingsCleanup.description": "Οριστική διαγραφή των ευρημάτων που ταιριάζουν, μαζί με τους κόμβους εξερεύνησης από τους οποίους προήλθαν, τις καταγραφές επανελέγχου και τη συμμετοχή τους σε υποθέσεις. Η ενέργεια αυτή δεν είναι δυνατό να αναιρεθεί.", // Permanently delete matching findings along with their originating exploration nodes, retest records, and case memberships. This action cannot be undone.
  "findingsCleanup.scopeLabel": "Εύρος καθαρισμού", // Cleanup scope
  "findingsCleanup.scopeFiltered": "Αποτελέσματα τρέχοντος φίλτρου ({{count}})", // Current filter results ({{count}})
  "findingsCleanup.scopeSelected": "Επιλεγμένα ευρήματα ({{count}})", // Selected findings ({{count}})
  "findingsCleanup.scopeAll": "Όλα τα ιστορικά ευρήματα", // All historical findings
  "findingsCleanup.confirm": "Επιβεβαίωση καθαρισμού", // Confirm cleanup
  "findingsCleanup.cleaning": "Καθαρισμός…", // Cleaning up…
  "findingsCleanup.success": "Διαγράφηκαν {{count}} ευρήματα", // Deleted {{count}} finding(s)
  "findingsCleanup.empty": "Δεν υπάρχουν ευρήματα που ταιριάζουν για διαγραφή", // No matching findings to delete
  "findingsCleanup.failed": "Ο καθαρισμός απέτυχε: {{message}}", // Cleanup failed: {{message}}
  "findingsAutoMerge.button": "Αυτόματη συγχώνευση με AI", // AI auto-merge
  "findingsAutoMerge.running": "Υποβολή…", // Submitting…
  "findingsAutoMerge.started": "Ξεκίνησε η αυτόματη συγχώνευση με AI για {{count}} εργασίες; η AI θα κρίνει και θα συγχωνεύσει αυτόματα", // Started AI auto-merge for {{count}} task(s); AI will judge and merge automatically
  "findingsAutoMerge.startedWithSkipped": "Ξεκίνησε η αυτόματη συγχώνευση με AI για {{count}} εργασίες; {{skipped}} εργασίες εκτελούνται ήδη", // Started AI auto-merge for {{count}} task(s); {{skipped}} task(s) already running
  "findingsAutoMerge.empty": "Δεν υπάρχουν ευρήματα που μπορούν να συγχωνευτούν αυτόματα με AI (απαιτούνται τουλάχιστον 2 ευρήματα ανά εργασία)", // No findings eligible for AI auto-merge (at least 2 findings per task required)
  "findingsAutoMerge.failed": "Η εκκίνηση της αυτόματης συγχώνευσης με AI απέτυχε: {{message}}", // Failed to start AI auto-merge: {{message}}
  "traffic.source": "Πηγή", // Source
  "traffic.scopeAll": "Όλες οι πηγές", // All sources
  "traffic.scopeTask": "Εργασία", // Task
  "traffic.scopeSession": "Συνομιλία", // Chat
  "traffic.ownerPlaceholder": "ID κατόχου (εργασία/συνομιλία)…", // Owner ID (task/chat)…
  "traffic.containerPlaceholder": "ID container…", // Container ID…
  "traffic.sourceTask": "Εργασία #{{id}}", // Task #{{id}}
  "traffic.sourceSession": "Συνομιλία {{id}}", // Chat {{id}}
  "traffic.sourceHost": "Κόμβος", // Host
};

export const greekStatuses: Record<string, readonly (readonly [string, string])[]> = {
  intent: [
    ["open", "Αναρχόριστη"], // Unclaimed
    ["running", "Σε εξέλιξη"], // Running
    ["paused", "Σε παύση"], // Paused
    ["done", "Ολοκληρώθηκε"], // Completed
    ["blocked", "Σφάλμα εκτέλεσης"], // Execution error
    ["exhausted", "Εξαντλήθηκε το προϋπολόγιο"], // Budget exhausted
    ["stopped", "Διακόπηκε"], // Stopped
    ["deleted", "Διαγράφηκε"], // Deleted
  ],
  task: [
    ["created", "Δημιουργήθηκε"], // Created
    ["queued", "Σε αναμονή"], // Queued
    ["running", "Σε εξέλιξη"], // Running
    ["paused", "Σε παύση"], // Paused
    ["done", "Ολοκληρώθηκε"], // Completed
    ["failed", "Απέτυχε"], // Failed
    ["timeout", "Υπέρβαση χρονικού ορίου"], // Timed out
  ],
  severity: [
    ["critical", "Κρίσιμη"], // Critical
    ["high", "Υψηλή"], // High
    ["medium", "Μεσαία"], // Medium
    ["low", "Χαμηλή"], // Low
  ],
  finding: [
    ["pending", "Σε αναμονή"], // Pending
    ["in_progress", "Σε εξέλιξη"], // In progress
    ["confirmed", "Επιβεβαιώθηκε"], // Confirmed
    ["resolved", "Επιλύθηκε"], // Resolved
    ["fixed", "Διορθώθηκε"], // Fixed
    ["false_positive", "Ψευδώς θετικό"], // False positive
    ["ignored", "Αγνοήθηκε"], // Ignored
    ["duplicate", "Διπλότυπο"], // Duplicate
    ["risk_accepted", "Ο κίνδυνος έγινε αποδεκτός"], // Risk accepted
  ],
  engine: [
    ["exploring", "Σε διερεύνηση"], // Exploring
    ["paused", "Σε παύση"], // Paused
    ["stalled", "Αδρανισμένο"], // Stalled
    ["idle", "Αδρανής"], // Idle
  ],
  goal: [
    ["open", "Σε εξέλιξη"], // In progress
    ["met", "Επιτεύχθηκε"], // Met
    ["abandoned", "Εγκαταλελίφθηκε"], // Abandoned
  ],
  audit: [
    ["allow", "Επιτρέπεται"], // Allowed
    ["block", "Αποκλεισμένο"], // Blocked
  ],
  node: [
    ["observed", "Παρατηρήθηκε"], // Observed
    ["confirmed", "Επιβεβαιώθηκε"], // Confirmed
    ["tombstoned", "Απορρίφθηκε"], // Discarded
  ],
  delivery: [
    ["pending", "Σε αναμονή"], // Pending
    ["sending", "Αποστολή"], // Sending
    ["sent", "Παραδόθηκε"], // Delivered
    ["failed", "Απέτυχε"], // Failed
    ["skipped", "Παραλείφθηκε"], // Skipped
  ],
  intelligence: [
    ["credential", "Διαπιστευτήριο"], // Credential
    ["lead", "Οδηγός"], // Lead
    ["sensitive_data", "Ευαίσθητα δεδομένα"], // Sensitive data
  ],
};
