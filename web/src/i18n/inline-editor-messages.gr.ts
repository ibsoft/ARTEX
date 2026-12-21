// Greek translations for inline-editor-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const inlineEditorMessagesGr = {
  "inlineEditor.remark": "Σημειώσεις", // Notes
  "inlineEditor.name": "Όνομα", // Name
  "inlineEditor.addRemark": "Προσθήκη σημειώσεων", // Add notes
  "inlineEditor.unnamed": "Χωρίς τίτλο", // Untitled
  "inlineEditor.nameRequired": "Το όνομα είναι υποχρεωτικό", // Name is required
  "inlineEditor.tooLong": "Το {{field}} πρέπει να έχει έως {{max}} χαρακτήρες", // {{field}} must be {{max}} characters or fewer
  "inlineEditor.saved": "Το {{field}} αποθηκεύτηκε", // {{field}} saved
  "inlineEditor.saveFailed": "Δεν ήταν δυνατή η αποθήκευση του {{field}}: {{message}}", // Could not save {{field}}: {{message}}
  "inlineEditor.fieldLabel": "{{field}} για {{label}}", // {{field}} for {{label}}
  "inlineEditor.multilineHelp": "Enter για αποθήκευση, Shift+Enter για νέα γραμμή, Esc για ακύρωση; αφήστε κενό για να εκκαθαρίσετε τις σημειώσεις", // Enter to save, Shift+Enter for a new line, Esc to cancel; leave empty to clear notes
  "inlineEditor.singleHelp": "Enter ή κλικ σε άλλο σημείο για αποθήκευση, Esc για ακύρωση", // Enter or click elsewhere to save, Esc to cancel
  "inlineEditor.clickLabel": "{{field}} για {{label}}; κάντε κλικ για επεξεργασία", // {{field}} for {{label}}; click to edit
  "inlineEditor.clickEdit": "Κάντε κλικ για να επεξεργαστείτε το {{field}}", // Click to edit {{field}}
  "inlineEditor.editLabel": "Επεξεργασία {{field}} για {{label}}", // Edit {{field}} for {{label}}
  "inlineEditor.editHelp": "Επεξεργασία {{field}}: πατήστε Enter ή κάντε κλικ σε άλλο σημείο για αποθήκευση ή πατήστε Esc για ακύρωση.", // Edit {{field}}: press Enter or click elsewhere to save, or press Esc to cancel.
} as const satisfies Record<string, string>;
