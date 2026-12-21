// Greek translations for finding-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const findingMessagesGr = {
  "findingDetail.remark": "Σημειώσεις", // Notes
  "findingDetail.addRemark": "Προσθήκη σημειώσεων", // Add notes
  "findingDetail.editRemark": "Επεξεργασία σημειώσεων", // Edit notes
  "findingDetail.remarkEmpty": "Δεν υπάρχουν ακόμη σημειώσεις. Κάντε κλικ για να προσθέσετε σημειώσεις αξιολόγησης ή υπενθυμίσεις.", // No notes yet. Click to add review notes or reminders.
  "findingDetail.remarkEmptyReadOnly": "Δεν υπάρχουν σημειώσεις", // No notes
  "findingDetail.remarkPlaceholder": "Καταγράψτε σημειώσεις διαλογής, προϋποθέσεις εκμετάλλευσης ή υπενθυμίσεις παρακολούθησης…", // Record triage notes, exploit conditions, or follow-up reminders…
  "findingDetail.remarkHint": "Ctrl/⌘ + Enter για αποθήκευση, Esc για ακύρωση; αποθηκεύστε κενό για εκκαθάριση", // Ctrl/⌘ + Enter to save, Esc to cancel; save empty to clear
  "findingDetail.remarkTooLong": "Οι σημειώσεις πρέπει να έχουν έως {{max}} χαρακτήρες", // Notes must be {{max}} characters or fewer
  "findingDetail.remarkSaved": "Οι σημειώσεις αποθηκεύτηκαν", // Notes saved
  "findingDetail.remarkCleared": "Οι σημειώσεις εκκαθαρίστηκαν", // Notes cleared
  "findingDetail.editButton": "Επεξεργασία", // Edit
  "findingDetail.editTitle": "Επεξεργασία ευρήματος", // Edit finding
  "findingDetail.editDescription": "Μη αυτόματη ενημέρωση του τίτλου, της κατηγορίας, της σοβαρότητας, της κατάστασης, των λεπτομερειών και των σημειώσεων του ευρήματος.", // Manually update the finding title, category, severity, status, details, and notes.
  "findingDetail.nameLabel": "Τίτλος", // Title
  "findingDetail.summaryPlaceholder": "Συνοψίστε το επηρεαζόμενο στοιχείο, την αιτία ρίζας και τον αντίκτυπο…", // Summarize the affected component, root cause, and impact…
  "findingDetail.evidencePlaceholder": "Επικολλήστε βασικά αιτήματα, τμήματα αποκρίσεων ή PoC…", // Paste key requests, response snippets, or PoC…
  "findingDetail.reportPlaceholder": "Αναλυτική αναφορά ευπάθειας σε Markdown…", // Detailed Markdown vulnerability report…
  "findingDetail.findingSaved": "Το εύρημα ενημερώθηκε", // Finding updated
} as const satisfies Record<string, string>;
