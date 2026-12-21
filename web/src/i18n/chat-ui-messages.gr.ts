// Greek translations for chat-ui-messages.
//
// Fixed conversation UI only. Model output and prompts are kept unchanged.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const chatUIMessagesGr = {
  "chatUI.preparing": "Προετοιμασία πλαισίου…", // Preparing context…
  "chatUI.summarizingHistory": "Σύνοψη προηγούμενων παράπλουρων ερωτήσεων…", // Summarizing earlier side questions…
  "chatUI.compressingSnapshot": "Συμπίεση του αντιγράφου πλαισίου…", // Compressing the context copy…
  "chatUI.retrying": "Συμπληρώθηκε το όριο πλαισίου. Μείωση του πλαισίου και νέα προσπάθεια…", // Context limit reached. Reducing context and retrying…
  "chatUI.answering": "Απάντηση…", // Answering…
  "chatUI.status.running": "Απάντηση", // Answering
  "chatUI.status.completed": "Ολοκληρώθηκε", // Completed
  "chatUI.status.failed": "Απέτυχε", // Failed
  "chatUI.status.cancelled": "Διακεκομμένο", // Stopped
  "chatUI.status.interrupted": "Διακοπή", // Interrupted
  "chatUI.panel": "Πάνελ παράπλουρων ερωτήσεων", // Side question panel
  "chatUI.clearLabel": "Εκκαθάριση ιστορικού παράπλουρων ερωτήσεων", // Clear side question history
  "chatUI.closePanel": "Κλείσιμο πάνελ παράπλουρων ερωτήσεων", // Close side question panel
  "chatUI.noSnapshot": "Κάντε μια ερώτηση αφού έχει εκτελεστεί μία φορά το κύριο Agent", // Ask a question after the main Agent has run once
  "chatUI.description": "Απαντά με το τρέχον πλαίσιο του Agent, ενώ συνεχίζεται η κύρια εργασία.", // Answers using the current Agent’s context while the main task continues.
  "chatUI.historySummary": " · Περιλαμβάνει σύνοψη προηγούμενων ερωτήσεων", //  · Includes a summary of earlier questions
  "chatUI.snapshotSummary": " · Χρησιμοποιεί σύνοψη του κύριου πλαισίου", //  · Uses a summary of the main context
  "chatUI.questionLabel": "Παράπλουρη ερώτηση", // Side question
  "chatUI.questionPlaceholder": "Ερωτήστε σχετικά με το τρέχον πλαίσιο…", // Ask about the current context…
  "chatUI.stopSide": "Διακοπή παράπλουρης απάντησης", // Stop side answer
  "chatUI.sendSide": "Αποστολή παράπλουρης ερώτησης", // Send side question
  "chatUI.suggestions": "Προτεινόμενες ερωτήσεις", // Suggested questions
  "chatUI.approval.scriptPurpose": "Τι κάνει αυτό το script;", // What does this script do?
  "chatUI.approval.scriptChanges": "Ποια αρχεία ή δεδομένα θα αλλάξει αυτό το script;", // Which files or data will this script change?
  "chatUI.approval.decisionReason": "Γιατί επιτράπηκε ή αποκλείστηκε αυτή η εκτέλεση;", // Why was this execution allowed or blocked?
  "chatUI.approval.uncertainBehavior": "Ποιες συμπεριφορές του script είναι αβέβαιες;", // Which script behaviors are uncertain?
  "chatUI.contextUpdated": "Το πλαίσιο ενημερώθηκε {{date}}", // Context updated {{date}}
  "chatUI.contextTime": "Πλαίσιο {{time}}", // Context {{time}}
  "chatUI.recentExchanges": "{{count}} πρόσφατες αυτούσιες ανταλλαγές", // {{count}} recent exchanges verbatim
  "chatUI.recentExchanges_one": "{{count}} πρόσφατη αυτούσιη ανταλλαγή", // {{count}} recent exchange verbatim
  "chatUI.recentExchanges_other": "{{count}} πρόσφατες αυτούσιες ανταλλαγές", // {{count}} recent exchanges verbatim
  "chatUI.drawerDescription": "Παράπλουρες ερωτήσεις για {{label}}", // Side questions for {{label}}
  "chatUI.sideQuestion": "Παράπλουρη ερώτηση", // Side question
  "chatUI.loadEarlier": "Φόρτωση προηγούμενων παράπλουρων ερωτήσεων", // Load earlier side questions
  "chatUI.askAnytime": "Κάντε ερώτηση ανά πάσα στιγμή", // Ask a question anytime
  "chatUI.noTools": "Ξεχωριστές ερωτήσεις και απαντήσεις · Δεν εκτελούνται εργαλεία", // Separate Q&A · No tools run
  "chatUI.clearTitle": "Εκκαθάριση ιστορικού παράπλουρων ερωτήσεων;", // Clear side question history?
  "chatUI.clearDescription": "Διαγράφει τις παράπλουρες ερωτήσεις αυτού του Agent και διακόπτει κάθε απάντηση σε εξέλιξη. Η κύρια συνομιλία και το στιγμιότυπο πλαισίου διατηρούνται.", // Deletes this Agent’s side questions and stops any answer in progress. The main conversation and context snapshot are retained.
  "chatUI.clearHistory": "Εκκαθάριση ιστορικού", // Clear history
  "chatUI.cancel": "Ακύρωση", // Cancel
  "chatUI.todoParseFailed": "Δεν ήταν δυνατή η ανάλυση της λίστας todo", // Could not parse the todo list
  "chatUI.noTodo": "Δεν υπάρχουν todos σε αυτή τη συνεμιλία", // No todos in this session
  "chatUI.recentTodoHint": "Προβολή των πιο πρόσφατων todo", // View latest todos
  "chatUI.todoLoading": " · Φόρτωση…", //  · Loading…
  "chatUI.recentTodo": "Πιο πρόσφατα todos", // Latest todos
  "chatUI.empty": "(Κενό)", // (Empty)
  "chatUI.sideParseFailed": "Δεν ήταν δυνατή η ανάγνωση των δεδομένων της παράπλουρης ερώτησης. Ανοίξτε ξανά το πάνελ.", // Could not read side question data. Reopen the panel.
  "chatUI.focusWrongOrigin": "Η έγκριση ανήκει σε άλλη συνεμιλία", // The approval belongs to another session
  "chatUI.focusUnavailable": "Δεν ήταν δυνατός ο εντοπισμός της αρχικής εκτέλεσης", // Could not locate the original execution
  "chatUI.focusMissingDeleted": "Η κλήση εργαλείου δεν βρέθηκε σε αυτή τη συνεμιλία. Ενδέχεται να έχει διαγραφεί.", // The tool call was not found in this session. It may have been deleted.
  "chatUI.focusMissing": "Η κλήση εργαλείου δεν βρέθηκε σε αυτή τη συνεμιλία", // The tool call was not found in this session
  "chatUI.focusError": "Δεν ήταν δυνατός ο εντοπισμός της εκτέλεσης: {{error}}", // Could not locate execution: {{error}}
  "chatUI.focusReady": "Αναπτύχθηκε η κλήση εργαλείου για την έγκριση #{{id}}", // Expanded the tool call for approval #{{id}}
  "chatUI.focusLoading": "Φόρτωση της θέσης στη συνομιλία για την έγκριση #{{id}}…", // Loading the conversation location for approval #{{id}}…
  "chatUI.focusRetry": "Επανάληψη εντοπισμού", // Retry locating
  "chatUI.focusCancel": "Ακύρωση εντοπισμού", // Cancel locating
  "chatUI.thinking": "Σκέψη", // Reasoning
  "chatUI.summary": "Σύνοψη", // Summary
  "chatUI.explanation": "Επεξήγηση", // Explanation
  "chatUI.newRound": "Νέος γύρος", // New round
  "chatUI.approvalLoadFailed": "Δεν ήταν δυνατή η φόρτωση των στοιχείων έγκρισης", // Could not load approval details
  "chatUI.command": "Εντολή", // Command
  "chatUI.output": "Έξοδος", // Output
  "chatUI.loadFailed": "(Δεν ήταν δυνατή η φόρτωση)", // (Could not load)
  "chatUI.focusedCall": "Εντοπίστηκε η κλήση εργαλείου #{{seq}}", // Located tool call #{{seq}}
  "chatUI.allowedExecution": "Η εκτέλεση επιτράπηκε", // Execution allowed
  "chatUI.deniedExecution": "Η εκτέλεση αποκλείστηκε", // Execution denied
  "chatUI.allowed": "Επιτράπηκε", // Allowed
  "chatUI.timeout": "Έληξε το χρονικό όριο", // Timed out
  "chatUI.denied": "Αποκλείστηκε", // Denied
  "chatUI.collapseApproval": "Σύμπτυξη στοιχείων έγκρισης", // Collapse approval details
  "chatUI.expandApproval": "Ανάπτυξη στοιχείων έγκρισης", // Expand approval details
  "chatUI.tool": "Εργαλείο", // Tool
  "chatUI.executing": "Σε εξέλιξη…", // Running…
  "chatUI.executionFailed": "✕ Απέτυχε", // ✕ Failed
  "chatUI.loading": "Φόρτωση…", // Loading…
  "chatUI.approvalRequest": "Αίτημα έγκρισης", // Approval request
  "chatUI.readOnlyHistory": "Ιστορικό · Μόνο ανάγνωση", // History · Read only
  "chatUI.allow": "Επιτρέπω", // Allow
  "chatUI.deny": "Απαγορεύω", // Deny
  "chatUI.retryDetails": "Επανάληψη στοιχείων", // Retry details
  "chatUI.loadingApproval": "Φόρτωση στοιχείων έγκρισης…", // Loading approval details…
  "chatUI.includesThinking": "· Περιλαμβάνει σκέψη", // · Includes reasoning
  "chatUI.streaming": "Ροή σε πραγματικό χρόνο…", // Streaming live…
} satisfies Record<string, string>;
