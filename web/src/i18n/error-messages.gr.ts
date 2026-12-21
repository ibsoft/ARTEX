// Greek translations for error-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const errorMessagesGr = {
  "error.intelligence_response_invalid": "Η απόκριση intelligence είναι ελλιπής. Ανανεώστε για να δοκιμάσετε ξανά.", // The intelligence response is incomplete. Refresh to try again.
  "error.backup_busy": "Ένα αντίγραφο ασφαλείας ή μια επαναφορά βρίσκονται ήδη σε εξέλιξη", // A backup or restore is already in progress
  "error.backup_active_tasks": "Εκτελούνται ενεργές ή εργασίες σε αναμονή. Παύστε τις ή περιμένετε να ολοκληρωθούν πριν κάνετε λήψη αντιγράφου ασφαλείας.", // Active or queued tasks are running. Pause them or wait for them to finish before downloading a backup.
  "error.backup_update_running": "Μια ενημέρωση βρίσκεται σε εξέλιξη. Το αντίγραφο ασφαλείας δεν μπορεί να επαναφερθεί τώρα.", // An update is in progress. The backup cannot be restored now.
  "error.backup_invalid": "Μη έγκυρο πακέτο αντιγράφου ασφαλείας: {{message}}", // Invalid backup package: {{message}}
  "error.demo_backup_disabled": "Το αντίγραφο ασφαλείας και η επαναφορά δεν είναι διαθέσιμα στη demo. Χρησιμοποιήστε τα σε μια εγκατεστημένη εγκατάσταση.", // Backup and restore are not available in the demo. Use them in a deployed instance.
  "error.basic_auth_required": "Ολοκληρώστε πρώτα την επαλήθευση HTTP Basic Auth", // Complete HTTP Basic Auth verification first
  "error.auth_session_failed": "Δεν ήταν δυνατή η δημιουργία συνεδρίας επαλήθευσης", // Unable to create an authentication session
  "error.basic_auth_username_invalid": "Το όνομα χρήστη Basic Auth είναι υποχρεωτικό, δεν πρέπει να υπερβαίνει τα 128 byte και δεν μπορεί να περιέχει άνωστες ή χαρακτήρες ελέγχου", // The Basic Auth username is required, must not exceed 128 bytes, and cannot contain colons or control characters
  "error.basic_auth_password_required": "Ορίστε πρώτα κωδικό πρόσβασης Basic Auth", // Set a Basic Auth password first
  "error.basic_auth_save_failed": "Δεν ήταν δυνατή η αποθήκευση των ρυθμίσεων Basic Auth. Δοκιμάστε ξανά.", // Could not save Basic Auth settings. Try again.
  "error.unauthorized": "Μη εξουσιοδοτημένος", // Unauthorized
  "error.access_check_expired": "Ο έλεγχος πρόσβασης έχει λήξει, γίνεται επανασύνδεση", // The access check has expired, re-verifying
  "error.download_failed": "Η λήψη απέτυχε", // Download failed
  "error.notification_config_incomplete": "Η απόκριση της διαμόρφωσης ειδοποιήσεων είναι ελλιπής, ανανεώστε τη σελίδα και δοκιμάστε ξανά", // The notification configuration response is incomplete, please refresh and try again
  "error.token_expired": "Το token σύνδεσής σας είναι άκυρο ή έχει λήξει", // Your sign-in token is invalid or expired
  "error.data_unavailable": "Η πηγή δεδομένων δεν είναι προσωρινά διαθέσιμη. Δοκιμάστε αργότερα.", // The data source is temporarily unavailable. Try again later.
  "error.password_already_set": "Έχει ήδη οριστεί κωδικός πρόσβασης", // A password has already been set
  "error.password_required": "Ο κωδικός πρόσβασης είναι υποχρεωτικός", // Password is required
  "error.password_too_short": "Ο κωδικός πρόσβασης πρέπει να περιέχει τουλάχιστον {{min}} χαρακτήρες", // Password must contain at least {{min}} characters
  "error.password_too_long": "Ο κωδικός πρόσβασης δεν πρέπει να υπερβαίνει τα {{max}} byte", // Password must not exceed {{max}} bytes
  "error.password_hash_failed": "Δεν ήταν δυνατή η ασφαλής αποθήκευση του κωδικού πρόσβασης", // Unable to secure the password
  "error.save_failed": "Δεν ήταν δυνατή η αποθήκευση των αλλαγών", // Unable to save changes
  "error.token_failed": "Δεν ήταν δυνατή η δημιουργία token σύνδεσης", // Unable to create a sign-in token
  "error.invalid_request": "Μη έγκυρη μορφή αιτήματος", // Invalid request format
  "error.new_password_required": "Ο νέος κωδικός πρόσβασης είναι υποχρεωτικός", // New password is required
  "error.password_not_initialized": "Ορίστε πρώτα κωδικό πρόσβασης", // Set up a password first
  "error.current_password_incorrect": "Ο τρέχων κωδικός πρόσβασης είναι λανθασμένος", // The current password is incorrect
  "error.invalid_credentials": "Λανθασμένο όνομα χρήστη ή κωδικός πρόσβασης", // Incorrect username or password
  "error.proxy_pool_no_available_nodes": "Δεν υπάρχουν διαθέσιμοι κόμβοι στο σύνολο proxy. Προσθέστε και ενεργοποιήστε πρώτα έναν κόμβο στις Ρυθμίσεις Proxy.", // No available nodes in the proxy pool. Add and enable a node in Proxy Settings first.
  "error.proxy_route_invalid_mode": "Μη έγκυρη λειτουργία proxy. Πρέπει να είναι inherit, direct, pool ή proxy.", // Invalid proxy mode. Must be inherit, direct, pool, or proxy.
  "error.proxy_pool_node_not_found": "Ο κόμβος του σύνολου proxy δεν βρέθηκε: {{id}}", // Proxy pool node not found: {{id}}
  "error.proxy_route_invalid_target": "Μη έγκυρος στόχος διαδρομής container (το εύρος πρέπει να είναι εργασία ή συνεδρία).", // Invalid container route target (scope must be task or session).
  "error.proxy_route_invalid_url": "Μη έγκυρο URL proxy: {{detail}}", // Invalid proxy URL: {{detail}}
  "update.available": "Διαθέσιμη ενημέρωση", // Update available
  "update.hint": "Η έκδοση {{version}} είναι διαθέσιμη. Κάντε κλικ για ενημέρωση.", // Version {{version}} is available. Click to update.
} satisfies Record<string, string>;
