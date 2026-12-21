// Greek translations for task-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const taskMessagesGr = {
  "taskWorkers.edit": "Προσαρμογή ταυτοχρονισμού Worker", // Adjust Worker concurrency
  "taskWorkers.label": "Αριθμός Worker (0–50)", // Worker count (0–50)
  "taskWorkers.counts": "Worker πραγματικοί / στόχος: {{actual}} / {{target}}", // Workers actual / target: {{actual}} / {{target}}
  "taskWorkers.help": "Χρησιμοποιήστε 0 για να ακολουθείτε την καθολική διαμόρφωση Worker ή 1–50 για να την παρακάμψετε για αυτή την εργασία. Η αποθήκευση εφαρμόζει τις αλλαγές αμέσως, χωρίς επανεκκίνηση της εργασίας.", // Use 0 to follow the global Worker configuration, or 1–50 to override it for this task. Saving applies changes live without restarting the task.
  "taskWorkers.transitionHelp": "Οι πραγματικές μετρήσεις αφορούν τους ενεργούς βρόχους Worker, συμπεριλαμβανομένων των βρόχων που αποστύγγονται, όχι τις προθέσεις σε εξέλιξη. Η αύξηση ξεκινά νέους βρόχους. Η μείωση επιτρέπει στις εκτελούμενες προθέσεις να ολοκληρωθούν πριν κλείσουν οι βρόχοι, χωρίς αναγκαστική ακύρωση, οπότε η πραγματική τιμή μπορεί να ξεπερνά προσωρινά τον στόχο.", // Actual counts live Worker loops, including draining loops, not in-flight intents. Scaling up starts new loops. Scaling down lets running intents finish before loops exit, without force-cancelling them, so actual may temporarily exceed target.
  "taskWorkers.draining": "Μείωση: αναμονή για να ολοκληρωθούν οι εκτελούμενες προθέσεις· δεν θα ακυρωθούν αναγκαστικά.", // Scaling down: waiting for running intents to finish; they will not be force-cancelled.
  "taskWorkers.saved": "Ο ταυτοχρονισμός Worker ενημερώθηκε", // Worker concurrency updated
  "taskWorkers.saveFailed": "Δεν ήταν δυνατή η ενημέρωση του ταυτοχρονισμού Worker: {{message}}", // Could not update Worker concurrency: {{message}}
  "taskFiles.tab": "Αρχεία", // Files
  "taskFiles.tree": "Δέντρο καταλόγου", // Directory tree
  "taskFiles.recent": "Πρόσφατα αρχεία", // Recent files
  "taskFiles.summary": "{{count}} αρχεία · {{size}}", // {{count}} files · {{size}}
  "taskFiles.refresh": "Ανανέωση", // Refresh
  "taskFiles.archiveAll": "Λήψη ZIP εργασίας", // Download task ZIP
  "taskFiles.workspace": "Άνοιγμα στον χώρο εργασίας", // Open in workspace
  "taskFiles.scope": "Αρχεία στον κατάλογο εκτέλεσης αυτής της εργασίας. Δεν περιλαμβάνονται αρχεία που γράφτηκαν αλλού.", // Files in this task’s run directory. Files written elsewhere are not included.
  "taskFiles.truncated": "Εμφανίζονται τα 2.000 πιο πρόσφατα αρχεία· τα σύνολα περιλαμβάνουν όλα τα αρχεία.", // Showing the latest 2,000 files; totals include all files.
  "taskFiles.name": "Όνομα", // Name
  "taskFiles.size": "Μέγεθος", // Size
  "taskFiles.modified": "Τροποποιήθηκε", // Modified
  "taskFiles.actions": "Ενέργειες", // Actions
  "taskFiles.loading": "Φόρτωση…", // Loading…
  "taskFiles.empty": "Αυτή η εργασία δεν έχει παράγει αρχεία ή ο κατάλογος είναι κενός.", // This task has not produced files, or this directory is empty.
  "taskFiles.symlink": "Συμβολικός σύνδεσμος (δεν ακολουθείται)", // Symbolic link (not followed)
  "taskFiles.intent": "Πρόθεση #{{id}} · {{title}}", // Intent #{{id}} · {{title}}
  "taskFiles.session": "Προβολή συνεδρίας", // View session
  "taskFiles.uploads": "Μεταφορτωμένες συνημμένες", // Uploaded attachments
  "taskFiles.commands": "Έξοδος εντολών", // Command output
  "taskFiles.screenshots": "Στιγμιότυπα αναφοράς", // Report screenshots
  "taskFiles.archive": "Λήψη ZIP καταλόγου", // Download directory ZIP
  "taskFiles.download": "Λήψη", // Download
  "taskFiles.copy": "Αντιγραφή διαδρομής σχετικής με τον χώρο εργασίας", // Copy workspace-relative path
  "taskFiles.copied": "Η διαδρομή αντιγράφηκε", // Path copied
  "taskFiles.copyFailed": "Δεν ήταν δυνατή η αντιγραφή της διαδρομής. Ελέγξτε τις άδειες του προσωρινού αποθηκευτικού.", // Could not copy the path. Check clipboard permissions.
  "taskFiles.tooLarge": "Αυτό το αρχείο ξεπερνά τα 2 MiB. Κατεβάστε το για να το δείτε.", // This file exceeds 2 MiB. Download it to view.
  "taskFiles.binary": "Δυαδικό αρχείο. Κατεβάστε το για να το δείτε.", // Binary file. Download it to view.
  "taskFiles.imageFailed": "Δεν είναι δυνατή η προεπισκόπηση αυτής της εικόνας. Ενδέχεται να λείπει ή να περιέχει μη υποστηριζόμενα δεδομένα.", // Cannot preview this image. It may be missing or contain unsupported data.
  "taskFiles.unavailable": "Η εργασία διαγράφηκε ή αρχειοθετήθηκε, ή το αρχείο δεν υπάρχει πλέον.", // The task was deleted or archived, or the file no longer exists.
  "taskFiles.denied": "Η πρόσβαση σε αυτό το αρχείο ή στον στόχο του συμβολικού συνδέσμου απορρίπτεται.", // Access to this file or symbolic link target is denied.
  "taskFiles.invalidPath": "Μη έγκυρη ή μη προσβάσιμη διαδρομή.", // Invalid or inaccessible path.
  "taskFiles.notFile": "Επιλέξτε ένα κανονικό αρχείο.", // Select a regular file.
  "taskFiles.notDirectory": "Επιλέξτε έναν κατάλογο για αρχειοθέτηση.", // Select a directory to archive.
  "taskFiles.notImage": "Μπορούν να προεπισκοπούν μόνο εικόνες PNG, JPEG, WebP και GIF.", // Only PNG, JPEG, WebP and GIF images can be previewed.
  "taskFiles.failed": "Δεν ήταν δυνατή η φόρτωση των αρχείων. Ανανεώστε για να δοκιμάσετε ξανά.", // Could not load files. Refresh to try again.
  "taskFiles.pathGone": "Μερικοί κατάλογοι λείπουν ή δεν είναι προσβάσιμοι. Επιλέξτε άλλον κατάλογο.", // Some directories are missing or inaccessible. Select another directory.

  "taskUI.filesDeleted": "Τα αρχεία της εργασίας διαγράφηκαν", // Task files deleted
  "taskUI.taskDeleted": "Η εργασία διαγράφηκε", // Task deleted
  "taskUI.created": "Δημιουργήθηκε", // Created
  "taskUI.queued": "Σε αναμονή", // Queued
  "taskUI.running": "Σε εξέλιξη", // Running
  "taskUI.paused": "Σε παύση", // Paused
  "taskUI.done": "Ολοκληρώθηκε", // Completed
  "taskUI.failed": "Απέτυχε", // Failed
  "taskUI.timeout": "Έληξε το χρονικό όριο", // Timed out
  "taskUI.name": "Όνομα", // Name
  "taskUI.remark": "Σημειώσεις", // Notes
  "taskUI.description": "Περιγραφή", // Description
  "taskUI.goal": "Στόχος", // Goal
  "taskUI.status": "Κατάσταση", // Status
  "taskUI.progress": "Πρόοδος στόχου", // Goal progress
  "taskUI.findings": "Ευρήματα", // Findings
  "taskUI.workers": "Ενεργοί Worker", // Active Workers
  "taskUI.createdAt": "Δημιουργήθηκε", // Created
  "taskUI.duration": "Διάρκεια εκτέλεσης", // Run duration
  "taskUI.batchLimit": "Έλεγχος έως 100 εργασιών τη φορά", // Control up to 100 tasks at a time
  "taskUI.categoryBatchLimit": "Μετακίνηση έως 100 εργασιών τη φορά", // Move up to 100 tasks at a time
  "taskUI.uncategorized": "Χωρίς κατηγορία", // Uncategorized
  "taskUI.currentTasks": "Τρέχουσες εργασίες", // Current tasks
  "taskUI.archived": "Αρχειοθετημένες", // Archived
  "taskUI.search": "Αναζήτηση περιγραφής / στόχου / ID", // Search description / goal / ID
  "taskUI.clearSearch": "Εκκαθάριση αναζήτησης", // Clear search
  "taskUI.allStates": "Όλες οι καταστάσεις", // All statuses
  "taskUI.category": "Κατηγορία εργασίας", // Task category
  "taskUI.allCategories": "Όλες οι κατηγορίες", // All categories
  "taskUI.deselect": "Εκκαθάριση επιλογής", // Clear selection
  "taskUI.pause": "Παύση", // Pause
  "taskUI.resume": "Συνέχιση", // Resume
  "taskUI.archive": "Αρχειοθέτηση", // Archive
  "taskUI.empty": "Δεν υπάρχουν ακόμη εργασίες. Κάντε κλικ στη «Νέα εργασία» επάνω δεξιά για να ξεκινήσετε.", // No tasks yet. Click “New task” at the top right to get started.
  "taskUI.noMatches": "Δεν βρέθηκαν εργασίες που ταιριάζουν.", // No matching tasks.
  "taskUI.selectPage": "Επιλογή όλων των εργασιών σε αυτή τη σελίδα", // Select all tasks on this page
  "taskUI.findingSeverity": "Μοναδικά ευρήματα: Κρίσιμο / Υψηλό / Μεσαίο / Χαμηλό", // Distinct findings: Critical / High / Medium / Low
  "taskUI.severityShort": "Κριτ/Υψ/Μεσ/Χαμ", // Crit/High/Med/Low
  "taskUI.actions": "Ενέργειες", // Actions
  "taskUI.columnsSettings": "Ρυθμίσεις εμφάνισης της λίστας εργασιών", // Task list display settings
  "taskUI.columns": "Στήλες", // Columns
  "taskUI.columnsHelp": "Επιλέξτε στήλες για την τρέχουσα λίστα εργασιών. Οι προτιμήσεις σας αποθηκεύονται σε αυτό το πρόγραμμα περιήγησης.", // Choose columns for the current task list. Your preferences are saved in this browser.
  "taskUI.reset": "Επαναφορά προεπιλογών", // Reset defaults
  "taskUI.finish": "Τέλος", // Done
  "taskUI.concurrencyDisabled": "Το όριο ταυτοχρονισμού εργασιών απενεργοποιήθηκε", // Task concurrency limit disabled
  "taskUI.concurrencySettings": "Ρυθμίσεις ταυτοχρονισμού εργασιών", // Task concurrency settings
  "taskUI.concurrency": "Ταυτοχρονισμός", // Concurrency
  "taskUI.concurrencyLimit": "Όριο ταυτοχρονισμού εργασιών", // Task concurrency limit
  "taskUI.concurrencyHelp": "Περιορίστε τον αριθμό των εργασιών που εκτελούνται ταυτόχρονα. Οι νέες εργασίες περιμένουν με σειρά δημιουργίας και ξεκινούν αυτόματα όταν ελευθερωθεί μια θέση.", // Limit the number of tasks running at once. New tasks wait in creation order and start automatically when a slot opens.
  "taskUI.enableConcurrency": "Ενεργοποίηση ορίου ταυτοχρονισμού εργασιών", // Enable task concurrency limit
  "taskUI.offByDefault": "Απενεργοποιημένο από προεπιλογή", // Off by default
  "taskUI.maxConcurrent": "Μέγιστες ταυτόχρονες εργασίες", // Maximum concurrent tasks
  "taskUI.cancel": "Ακύρωση", // Cancel
  "taskUI.save": "Αποθήκευση", // Save
  "taskUI.pinned": "Καρφιτσωμένη", // Pinned
  "taskUI.inputShort": "Είσ", // In
  "taskUI.cacheShort": "· Cache", // · Cache
  "taskUI.outputShort": "· Έξ", // · Out
  "taskUI.viewTask": "Προβολή λεπτομερειών εργασίας", // View task details
  "taskUI.viewTaskHelp": "Προβολή της προόδου της εργασίας, του ιστορικού εξερεύνησης, των περιουσιακών στοιχείων δοκιμών και των ευρημάτων.", // View task progress, exploration history, test assets and findings.
  "taskUI.untitled": "Χωρίς τίτλο", // Untitled
  "taskUI.rename": "Μετονομασία εργασίας", // Rename task
  "taskUI.renameHelp": "Δώστε στην εργασία ένα όνομα που είναι εύκολο αναγνωρίσιμο και εύκολα εύρετο.", // Give the task a name that is easy to recognize and find.
  "taskUI.unpin": "Κατάργηση καρφίτσας", // Unpin
  "taskUI.pin": "Καρφίτσωμα εργασίας", // Pin task
  "taskUI.unpinHelp": "Καταργήστε την καρφίτσα αυτής της εργασίας για να επανέλθει η συνηθισμένη σειρά ταξινόμησής της.", // Unpin this task to restore its normal sort order.
  "taskUI.pinHelp": "Κρατήστε αυτή την εργασία στην κορυφή της λίστας για γρήγορη πρόσβαση.", // Keep this task at the top of the list for quick access.
  "taskUI.on": "Ενεργό", // On
  "taskUI.off": "Ανεργό", // Off
  "taskUI.shareHelp": "Ενεργοποιήστε την πρόσβαση στην καθολική βιβλιοθήκη περιουσιακών στοιχείων. Όταν είναι απενεργοποιημένη, χρησιμοποιούνται μόνο τα περιουσιακά στοιχεία που συνδέονται με αυτή την εργασία και με τις εργασίες που συνδέονται άμεσα με αυτήν.", // Enable access to the global asset library. When disabled, only assets linked to this task and its directly linked tasks are used.
  "taskUI.stopSharing": "Κάντε κλικ για να διακόψετε την κοινή χρήση", // Click to stop sharing
  "taskUI.startSharing": "Κάντε κλικ για να ξεκινήσει η κοινή χρήση", // Click to start sharing
  "taskUI.resumeTask": "Συνέχιση εργασίας", // Resume task
  "taskUI.pauseTask": "Παύση εργασίας", // Pause task
  "taskUI.pauseHelp": "Θέστε αυτή την εργασία σε παύση. Μπορείτε να τη συνεχίσετε αργότερα.", // Pause this task. You can resume it later.
  "taskUI.resumeHelp": "Συνεχίστε μια εργασία σε παύση. Οι εργασίες που περιμένουν επιστρέφουν στον προγραμματισμό.", // Resume a paused task. Waiting tasks return to scheduling.
  "taskUI.controlUnavailable": "Αυτή η εργασία δεν μπορεί να τεθεί σε παύση ή να συνεχιστεί στην τρέχουσα κατάστασή της.", // This task cannot be paused or resumed in its current state.
  "taskUI.pauseQueuedFirst": "Θέστε πρώτα σε παύση τις εργασίες σε αναμονή", // Pause queued tasks first
  "taskUI.pauseActiveFirst": "Θέστε πρώτα σε παύση τις ενεργές ή τις ανοικτές εργασίες", // Pause active or unfinished tasks first
  "taskUI.archiveTask": "Αρχειοθέτηση εργασίας", // Archive task
  "taskUI.archiveHelp": "Η αρχειοθέτηση σταματά τον προγραμματισμό της εργασίας και συμπιέζει το γράφημα, το ιστορικό LLM, τα αρχεία, τα αποκλειστικά περιουσιακά στοιχεία και την κίνηση σε τοπικό αποθηκευτικό χώρο. Αργότερα μπορείτε να επαναφέρετε την εργασία από τις Αρχειοθετημένες.", // Archiving stops task scheduling and compresses the graph, LLM history, files, exclusive assets and traffic into local storage. Restore the task later from Archived.
  "taskUI.confirmArchive": "Επιβεβαίωση αρχειοθέτησης", // Confirm archive
  "taskUI.cannotArchive": "Δεν είναι δυνατή ακόμη η αρχειοθέτηση", // Cannot archive yet
  "taskUI.archiveTooltip": "Συμπιέστε και αποθηκεύστε αυτή την εργασία και τα αρχεία της για μελλοντική επαναφορά από τις Αρχειοθετημένες. Απαιτείται επιβεβαίωση.", // Compress and save this task and its records for later restoration from Archived. Confirmation is required.
  "taskUI.archiveQueued": "Σε αναμονή αρχειοθέτησης", // Queued for archiving
  "taskUI.archiving": "Αρχειοθέτηση", // Archiving
  "taskUI.archiveFailed": "Η αρχειοθέτηση απέτυχε", // Archiving failed
  "taskUI.ready": "Έτοιμη για επαναφορά", // Ready to restore
  "taskUI.restoreQueued": "Σε αναμονή επαναφοράς", // Queued for restoration
  "taskUI.restoring": "Επαναφορά", // Restoring
  "taskUI.restoreFailed": "Η επαναφορά απέτυχε", // Restoration failed
  "taskUI.deleteQueued": "Σε αναμονή διαγραφής", // Queued for deletion
  "taskUI.deleting": "Διαγραφή", // Deleting
  "taskUI.deleteFailed": "Η διαγραφή απέτυχε", // Deletion failed
  "taskUI.permanentDelete": "Οριστική διαγραφή", // Delete permanently
  "taskUI.archiveNotFound": "Δεν βρέθηκε η αρχειοθέτηση", // Archive not found
  "taskUI.requeued": "Επανατέθηκε σε αναμονή για επεξεργασία", // Queued again for processing
  "taskUI.archiveSearch": "Αναζήτηση ονόματος / περιγραφής / ID εργασίας", // Search task name / description / ID
  "taskUI.processingState": "Κατάσταση επεξεργασίας", // Processing status
  "taskUI.restore": "Επαναφορά", // Restore
  "taskUI.noArchives": "Δεν υπάρχουν ακόμη αρχειοθετημένες εργασίες", // No task archives yet
  "taskUI.noArchivesHelp": "Οι εργασίες σε παύση και οι ολοκληρωμένες μπορούν να αρχειοθετηθούν από την τρέχουσα λίστα εργασιών.", // Paused and finished tasks can be archived from the current task list.
  "taskUI.selectArchivePage": "Επιλογή αρχειοθετημένων σε αυτή τη σελίδα", // Select archives on this page
  "taskUI.task": "Εργασία", // Task
  "taskUI.originalState": "Αρχική κατάσταση", // Original status
  "taskUI.categoryLabel": "Κατηγορία", // Category
  "taskUI.archivedAt": "Αρχειοθετήθηκε", // Archived
  "taskUI.compressedSize": "Συμπιεσμένο μέγεθος", // Compressed size
  "taskUI.dataCount": "Αριθμός δεδομένων", // Data count
  "taskUI.retryArchive": "Επανάληψη της λειτουργίας αρχειοθέτησης", // Retry archive operation
  "taskUI.retryArchiveHelp": "Επαναλάβετε την τελευταία αποτυχημένη λειτουργία αρχειοθέτησης, επαναφοράς ή διαγραφής.", // Retry the last failed archive, restore or delete operation.
  "taskUI.restoreTask": "Επαναφορά εργασίας", // Restore task
  "taskUI.restoreHelp": "Επαναφέρετε αυτή την εργασία και τα αρχεία της στην τρέχουσα λίστα εργασιών.", // Restore this task and its records to the current task list.
  "taskUI.deleteArchive": "Οριστική διαγραφή αρχειοθέτησης", // Delete archive permanently
  "taskUI.deleteArchiveHelp": "Οριστική διαγραφή αυτής της αρχειοθέτησης και των αποθηκευμένων δεδομένων της. Απαιτείται επιβεβαίωση.", // Permanently delete this archive and its stored data. Confirmation is required.
  "taskUI.cleanup": "Καθαρισμός και των συναφών δεδομένων", // Also clean up related data
  "taskUI.deleteAll": "Διαγραφή όλων", // Delete all
  "taskUI.deleteAllHelp": "Επιλέξτε όλα τα συναφή δεδομένα παρακάτω, συμπεριλαμβανομένων περιουσιακών στοιχείων, κίνησης, αρχείων, ευρημάτων και αρχείων αιτήσεων/απαντήσεων LLM.", // Select all related data below, including assets, traffic, files, findings and LLM request/response records.
  "taskUI.linkedAssets": "Συνδεδεμένα περιουσιακά στοιχεία", // Linked assets
  "taskUI.deleteAssetsHelp": "Διαγράψτε τα περιουσιακά στοιχεία που ανήκουν αποκλειστικά σε αυτή την εργασία. Τα κοινά περιουσιακά στοιχεία αποσυνδέονται από αυτή την εργασία.", // Delete assets exclusive to this task. Shared assets are unlinked from this task.
  "taskUI.linkedTraffic": "Συνδεδεμένη κίνηση", // Linked traffic
  "taskUI.deleteTrafficHelp": "Διαγράψτε την κίνηση που αντιστοιχεί στα ακριβή hostnames των συνδεδεμένων περιουσιακών στοιχείων. Η κίνηση για host που χρησιμοποιούνται ακόμη από άλλες εργασίες διατηρείται.", // Delete traffic matching the exact hostnames of linked assets. Traffic for hosts still used by other tasks is retained.
  "taskUI.taskFiles": "Αρχεία εργασίας", // Task files
  "taskUI.deleteFilesHelp": "Διαγράψτε τα μεταφορτωμένα αρχεία, την έξοδο εντολών και άλλα τεχνουργήματα στον κατάλογο εργασίας αυτής της εργασίας.", // Delete uploaded files, command output and other artifacts in this task’s working directory.
  "taskUI.linkedFindings": "Συνδεδεμένα ευρήματα", // Linked findings
  "taskUI.deleteFindingsHelp": "Οριστική διαγραφή των μοναδικών ευρημάτων και των αναφορών ευρημάτων που δημιούργησε αυτή η εργασία.", // Permanently delete distinct findings and finding reports produced by this task.
  "taskUI.llmRecords": "Αρχεία αιτήσεων/απαντήσεων LLM", // LLM request/response records
  "taskUI.deleteLLMHelp": "Οριστική διαγραφή των καταγραμένων αιτήσεων, απαντήσεων, χρήσης token και λεπτομερειών σφαλμάτων LLM αυτής της εργασίας.", // Permanently delete this task’s recorded LLM requests, responses, token usage and error details.
  "taskUI.deleteTask": "Διαγραφή εργασίας", // Delete task
  "taskUI.deleteTaskHelp": "Διαγράψτε την εργασία και το ιστορικό εκτέλεσής της. Επιλέξτε αν θέλετε να καθαριστούν τα συναφή δεδομένα στο παράθυρο επιβεβαίωσης.", // Delete the task and execution history. Choose whether to clean up related data in the confirmation dialog.
  "taskUI.thisTask": "αυτή η εργασία", // this task
  "taskUI.delete": "Διαγραφή", // Delete
  "taskUI.changeCategory": "Αλλαγή κατηγορίας", // Change category
  "taskUI.changeCategoryHelp": "Εφαρμόστε μία κατηγορία σε όλες τις επιλεγμένες εργασίες. Επιλέξτε «Χωρίς κατηγορία» για να καταργήσετε την τρέχουσα κατηγορία τους.", // Apply one category to all selected tasks. Choose Uncategorized to remove their current category.
  "taskUI.targetCategory": "Κατηγορία προορισμού", // Target category
  "taskUI.selectCategory": "Επιλογή κατηγορίας", // Select category
  "taskUI.noCategoriesHelp": "Δεν υπάρχουν ακόμη κατηγορίες. Δημιουργήστε μία στη Διαχείριση κατηγοριών.", // No categories yet. Create one in Manage categories.
  "taskUI.move": "Μετακίνηση", // Move
  "taskUI.deleteSelectedHelp": "Οριστική διαγραφή του ιστορικού εκτέλεσης και των μονοπατιών εξερεύνησης αυτών των εργασιών. Οι επιλογές καθαρισμού παρακάτω ισχύουν για όλες τις επιλεγμένες εργασίες.", // Permanently delete the execution history and exploration paths of these tasks. The cleanup options below apply to all selected tasks.
  "taskUI.sourceSearch": "Αναζήτηση ID, περιγραφής ή στόχου εργασίας", // Search task ID, description or goal
  "taskUI.sourceNoMatches": "Δεν βρέθηκαν εργασίες που ταιριάζουν", // No matching tasks
  "taskUI.unknownTask": "Άγνωστη εργασία", // Unknown task
  "taskUI.unknownCategory": "Άγνωστη κατηγορία", // Unknown category
  "taskUI.categorySearch": "Αναζητήστε κατηγορίες ή πληκτρολογήστε νέο όνομα και πατήστε Enter για να δημιουργηθεί", // Search categories, or enter a new name and press Enter to create one
  "taskUI.categorySearchHelp": "Πληκτρολογήστε ένα όνομα για να βρείτε ή να δημιουργήσετε μια κατηγορία", // Enter a name to find or create a category
  "taskUI.domain": "Τομέας", // Domain
  "taskUI.keyword": "Λέξη-κλειδί", // Keyword
  "taskUI.noScope": "Δεν έχει ρυθμιστεί πεδίο περιουσιακών στοιχείων", // No asset scope configured
  "taskUI.companySearch": "Αναζήτηση ονόματος εταιρείας ή πεδίου περιουσιακών στοιχείων", // Search company name or asset scope
  "taskUI.companyNoMatches": "Δεν βρέθηκαν εταιρείες που ταιριάζουν", // No matching companies
  "taskUI.dropToMove": "Αφήστε για μετακίνηση", // Release to move
  "taskUI.moveCategory": "Μετακίνηση εργασίας σε κατηγορία", // Move task to category
  "taskUI.dragHelp": "Σύρετε αυτό το εικονίδιο για να μετακινήσετε την εργασία σε μια κατηγορία.", // Drag this icon to move the task to a category.
  "taskUI.categoryCreated": "Η κατηγορία δημιουργήθηκε", // Category created
  "taskUI.categoryUpdated": "Η κατηγορία ενημερώθηκε", // Category updated
  "taskUI.categoryDeleted": "Η κατηγορία διαγράφηκε. Οι συνδεδεμένες εργασίες μετακινήθηκαν στην κατηγορία «Χωρίς κατηγορία».", // Category deleted. Linked tasks moved to Uncategorized.
  "taskUI.targetCategoryMissing": "Η κατηγορία προορισμού δεν υπάρχει πλέον. Ανανεώστε και δοκιμάστε ξανά.", // The target category no longer exists. Refresh and try again.
  "taskUI.saving": "Αποθήκευση", // Saving
  "taskUI.createCategory": "Δημιουργία κατηγορίας", // Create category
  "taskUI.saveChanges": "Αποθήκευση αλλαγών", // Save changes
  "taskUI.manageCategories": "Διαχείριση κατηγοριών", // Manage categories
  "taskUI.categoryManagement": "Διαχείριση κατηγοριών εργασιών", // Manage task categories
  "taskUI.categoryManagementHelp": "Χρησιμοποιήστε τις κατηγορίες για να φιλτράρετε και να οργανώσετε τις εργασίες. Η επεξεργασία μιας κατηγορίας δεν επηρεάζει την εκτέλεση. Η διαγραφή της μετακινεί τις εργασίες της στην κατηγορία «Χωρίς κατηγορία».", // Use categories to filter and organize tasks. Editing a category does not affect execution. Deleting it moves its tasks to Uncategorized.
  "taskUI.newCategory": "Νέα κατηγορία", // New category
  "taskUI.categoryName": "Όνομα κατηγορίας", // Category name
  "taskUI.categoryExample": "Για παράδειγμα: Εξωτερική αξιολόγηση", // For example: External assessment
  "taskUI.categoryCreateHelp": "Χρησιμοποιήστε την κατηγορία κατά τη δημιουργία ή το φιλτράρισμα εργασιών.", // Use the category when creating or filtering tasks.
  "taskUI.categoryTasks": "Εργασίες στην κατηγορία", // Tasks in category
  "taskUI.uncategorizedTasks": "Εργασίες χωρίς κατηγορία", // Uncategorized tasks
  "taskUI.categoryEmpty": "Δεν υπάρχουν εργασίες σε αυτή την κατηγορία", // No tasks in this category
  "taskUI.uncategorizedEmpty": "Δεν υπάρχουν εργασίες χωρίς κατηγορία", // No uncategorized tasks
  "taskUI.categoryEmptyHelp": "Οι εργασίες εμφανίζονται εδώ όταν προστίθενται στην κατηγορία.", // Tasks appear here when they are added to the category.
  "taskUI.deleteCategory": "Διαγραφή κατηγορίας", // Delete category
  "taskUI.close": "Κλείσιμο", // Close
  "taskUI.untitledCategory": "Κατηγορία χωρίς τίτλο", // Untitled category
  "taskUI.defaultSchedule": "Πρόγραμμα νέας εργασίας", // New task schedule
  "taskUI.descriptionGoalRequired": "Εισαγάγετε περιγραφή και στόχο", // Enter a description and goal
  "taskUI.taskCreated": "Η εργασία δημιουργήθηκε", // Task created
  "taskUI.newTask": "Νέα εργασία", // New task
  "taskUI.newTaskHelp": "Εισαγάγετε τον στόχο της δοκιμής και τον στόχο της εργασίας. Ανοίξτε τις προηγμένες ρυθμίσεις όπως χρειάζεται.", // Enter the test target and goal. Expand advanced settings as needed.
  "taskUI.nameOptional": "Όνομα (προαιρετικό)", // Name (optional)
  "taskUI.nameExample": "Επιλέξτε ένα αναγνωρίσιμο όνομα, για παράδειγμα: Αξιολόγηση ιστότοπου της Acme", // Choose a recognizable name, for example: Acme website assessment
  "taskUI.remarkOptional": "Σημειώσεις (προαιρετικές)", // Notes (optional)
  "taskUI.remarkExample": "Προσθέστε στοιχεία συνομιλίας ή περιβάλλοντος για να αναγνωρίσετε αυτή την εργασία στη λίστα", // Add context or environment details to identify this task in the list
  "taskUI.categoryHelp": "Προαιρετικά επιλέξτε μία κατηγορία για φιλτράρισμα και οργάνωση. Δεν επηρεάζει την εκτέλεση των Agent.", // Optionally choose one category for filtering and organization. This does not affect Agent execution.
  "taskUI.scheduleOptional": "Προγραμματισμένη έναρξη (προαιρετική)", // Scheduled start (optional)
  "taskUI.scheduleEnable": "Επισύναψη προγράμματος για την έναρξη και την παύση της εργασίας σε χρονικά παράθυρα", // Attach a schedule to start and pause the task in time windows
  "taskUI.scheduleName": "Όνομα προγράμματος", // Schedule name
  "taskUI.rule": "Κανόνας", // Rule
  "taskUI.weekly": "Εβδομαδιαίο", // Weekly
  "taskUI.once": "Συγκεκριμένη ημερομηνία", // Specific date
  "taskUI.timezone": "Ζώνη ώρας", // Time zone
  "taskUI.beijing": "Ώρα Πεκίνου", // Beijing time
  "taskUI.systemTimezone": "Ζώνη ώρας συστήματος", // System time zone
  "taskUI.startDate": "Ημερομηνία έναρξης", // Start date
  "taskUI.endDateOptional": "Ημερομηνία λήξης (προαιρετική)", // End date (optional)
  "taskUI.noEndDate": "Χωρίς ημερομηνία λήξης", // No end date
  "taskUI.endDateAccessible": "Ημερομηνία λήξης, προαιρετική", // End date, optional
  "taskUI.weekdays": "Ημέρες εβδομάδας (1=Δευτέρα, 7=Κυριακή)", // Weekdays (1=Monday, 7=Sunday)
  "taskUI.weekdaysExample": "Για παράδειγμα: 6,7", // For example: 6,7
  "taskUI.startTime": "Ώρα έναρξης", // Start time
  "taskUI.endTimeOptional": "Ώρα λήξης (προαιρετική)", // End time (optional)
  "taskUI.endTimeAccessible": "Ώρα λήξης, προαιρετική", // End time, optional
  "taskUI.startImmediately": "Έναρξη αμέσως μετά τη δημιουργία· διαφορετικά αναμονή του πρώτου προγραμματισμένου παραθύρου", // Start immediately after creation; otherwise wait for the first scheduled window
  "taskUI.descriptionExample": "Στόχος δοκιμής και συνομιλία, για παράδειγμα: Αξιολόγηση του example.com", // Test target and context, for example: Assess example.com
  "taskUI.upload": "Μεταφόρτωση αρχείων", // Upload files
  "taskUI.uploadHelp": "Επιλέξτε πολλαπλά αρχεία. Οι απόλυτες διαδρομές τους προστίθενται στην περιγραφή ώστε ο Worker να μπορεί να τα ανοίξει με Read/Bash.", // Select multiple files. Their absolute paths are appended to the description so the Worker can open them with Read/Bash.
  "taskUI.goalExample": "Επιθυμητό αποτέλεσμα, για παράδειγμα: Αξιολόγηση της πρόσβασης στον πίνακα διαχείρισης ή στον διακομιστή", // Desired outcome, for example: Assess access to the admin panel or server
  "taskUI.shareGlobal": "Κοινή χρήση καθολικών περιουσιακών στοιχείων", // Share global assets
  "taskUI.shareGlobalHelp": "Απενεργοποιημένη από προεπιλογή. Χρησιμοποιούνται περιουσιακά στοιχεία από αυτή την εργασία και από εργασίες που έχουν συνδεθεί ρητά. Ενεργοποιήστε την για αναζήτηση στην καθολική βιβλιοθήκη περιουσιακών στοιχείων· η δοκιμή εξακολουθεί να ακολουθεί το εγκεκριμένο πεδίο εφαρμογής.", // Off by default. Use assets from this task and explicitly linked tasks. Enable to query the global asset library; testing still follows the authorized scope.
  "taskUI.linkedTasks": "Συνδεδεμένες εργασίες", // Linked tasks
  "taskUI.companyScope": "Σύνδεση πεδίου περιουσιακών στοιχείων εταιρείας", // Link company asset scope
  "taskUI.companyScopeHelp": "Κατά τη δημιουργία της εργασίας, τα υπάρχοντα περιουσιακά στοιχεία των επιλεγμένων εταιρειών προστίθενται στα περιουσιακά στοιχεία δοκιμών. Οι λέξεις-κλειδιά τομέα, IP, CIDR, ICP και εταιρείας παρέχουν στον Agent το πλαίσιο του πεδίου εφαρμογής, χωρίς να δημιουργούν αυτόματα προθέσεις ή να αλλάζουν τον στόχο.", // When the task is created, existing assets of the selected companies are added to Test assets. Domain, IP, CIDR, ICP and company keywords provide scope context to the Agent without automatically creating intents or changing the goal.
  "taskUI.interceptOptional": "Κανόνες αποκλεισμού / επιτύμιας περιουσιακών στοιχείων για την εργασία (προαιρετικοί)", // Task asset block / allow rules (optional)
  "taskUI.interceptHelp": "Ισχύει μόνο για αυτή την εργασία. Οι κανόνες αποκλεισμού, συμπεριλαμβανομένων των καθολικών, ελέγχονται πρώτοι. Αν κανένας δεν ταιριάζει και υπάρχουν κανόνες επιτύμιας για την εργασία, ένα περιουσιακό στοιχείο πρέπει να ταιριάζει με κανόνα επιτύμιας πριν τη δοκιμή. Χωρίς κανόνες επιτύμιας δεν επιβάλλεται λίστα επιτύμιας.", // Applies only to this task. Block rules, including global rules, are checked first. If none match and task allow rules exist, an asset must match an allow rule before testing. Without allow rules, no allowlist is enforced.
  "taskUI.llmChain": "Αλυσίδα διαμορφώσεων LLM", // LLM configuration chain
  "taskUI.llmChainHelp": "Αντιμετατώπιση αστοχίας με τη σειρά της λίστας. Η πρώτη διαμόρφωση είναι η τρέχουσα· μεταβείτε στην επόμενη μόνο όταν επιβεβαιωθεί ότι η ποσόστωση δεν επαρκεί.", // Fail over in list order. The first configuration is current; switch to the next only when quota is confirmed insufficient.
  "taskUI.advanced": "Προηγμένες ρυθμίσεις", // Advanced settings
  "taskUI.advancedSummary": "Χρονικό όριο · Διακοπή χωρίς αποτελέσματα · Έλεγχος ζωής · Worker · Πρώτη πρόθεση", // Timeout · No-result stop · Heartbeat · Workers · First intent
  "taskUI.timeoutOptional": "Χρονικό όριο εργασίας (λεπτά, προαιρετικό)", // Task timeout (minutes, optional)
  "taskUI.noTimeout": "Αφήστε κενό για κανένα χρονικό όριο", // Leave empty for no timeout
  "taskUI.timeoutHelp": "Στο χρονικό όριο, οι Agent κάνουν εγγραφή στο πίσω μέρος και ο Planner παίρνει την τελική απόφαση πριν λήξει η εργασία με κατάσταση χρονικού ορίου.", // At the timeout, Agents write back and the Planner makes a final decision before the task ends with timeout status.
  "taskUI.noResultStopped": "Διακόπηκε: χωρίς αποτελέσματα", // Stopped: no results
  "taskUI.noResultOptional": "Διακοπή χωρίς αποτελέσματα (λεπτά, προαιρετική)", // No-result stop (minutes, optional)
  "taskUI.noResultCount": "Ελάχιστα ευρήματα", // Minimum findings
  "taskUI.noResultSeverity": "Ελάχιστη σοβαρότητα", // Minimum severity
  "taskUI.noResultAnySeverity": "Οποιαδήποτε σοβαρότητα", // Any severity
  "taskUI.noResultLow": "Χαμηλή ή υψηλότερη", // Low or above
  "taskUI.noResultMedium": "Μεσαία ή υψηλότερη", // Medium or above
  "taskUI.noResultHigh": "Υψηλή ή υψηλότερη", // High or above
  "taskUI.noResultCritical": "Κρίσιμη", // Critical
  "taskUI.noResultHelp": "Το κενό ή το 0 απενεργοποιεί την επιλογή. Ελέγξτε μία φορά μετά από αυτό το χρόνο ενεργής εκτέλεσης: διακόψτε αν τα ανεξάρτητα ευρήματα που πληρούν τα κριτήρια είναι πολύ λίγα· διαφορετικά συνεχίστε χωρίς περαιτέρους ελέγχους. Δεν μετρούν οι παύσεις, ο χρόνος αναμονής και τα κλειστά προγραμματισμένα παράθυρα. Εξαιρείτε τα ψευδώς θετικά και μετράτε μία φορά τα συγχωνευμένα ευρήματα. Ελάχιστο: 1 λεπτό. Μπορεί να συνδυαστεί με το χρονικό όριο της εργασίας.", // Empty or 0 disables this option. Check once after this much active runtime: stop if too few independent findings qualify; otherwise continue without further checks. Pauses, queue time and closed schedule windows do not count. Exclude false positives and count merged findings once. Minimum: 1 minute. Can be combined with the task timeout.
  "taskUI.heartbeat": "Έλεγχος ζωής του Planner (λεπτά)", // Planner heartbeat (minutes)
  "taskUI.defaultTen": "Προεπιλογή: 10", // Default: 10
  "taskUI.heartbeatHelp": "Ενεργοποιείτε αυτόματα τον σχεδιασμό μετά από αυτό το διάστημα από την έναρξη της εργασίας ή από τον προηγούμενο κύκλο σχεδιασμού, αν δεν ενεργοποιηθεί κάποιος άλλος παράγοντας. Βοηθά στην ανάκαμψη εργασιών που έχουν σταματήσει και στην επιτήρηση των ενεργών Worker. Ελάχιστο: 10 λεπτά.", // Automatically trigger planning after this interval from the task start or previous planning cycle if no other trigger occurs. This helps recover stalled work and supervise active Workers. Minimum: 10 minutes.
  "taskUI.workerCount": "Αριθμός Worker (προαιρετικό)", // Worker count (optional)
  "taskUI.globalDefault": "Αφήστε κενό για την καθολική προεπιλογή", // Leave empty for global default
  "taskUI.workerCountHelp": "Ορίστε τους ταυτόχρονους Worker για αυτή την εργασία. Αφήστε κενό ή εισαγάγετε 0 για να χρησιμοποιηθεί η καθολική ρύθμιση ταυτοχρονισμού Worker (προεπιλογή: 3). Μέγιστο: 50.", // Set concurrent Workers for this task. Leave empty or enter 0 to use the global Worker concurrency setting (default: 3). Maximum: 50.
  "taskUI.seedIntent": "Αποστολή της πρώτης πρόθεσης απευθείας (περιγραφή + στόχος)", // Send the first intent directly (description + goal)
  "taskUI.seedIntentHelp": "Στείλτε αμέσως την περιγραφή και τον στόχο ως πρώτη πρόθεση, ώστε ένας Worker να μπορεί να ξεκινήσει πριν τον πρώτο κύκλο σχεδιασμού. Ο Planner εξετάζει και συνεχίζει στη συνέχεια. Χρήσιμο για εργασίες CTF που συχνά χρειάζονται ένα μόνο εργαλείο εργασίας. Όταν είναι απενεργοποιημένο, ο σχεδιασμός εκτελείται πριν την εκτέλεση.", // Immediately send the description and goal as the first intent so a Worker can start before the first planning cycle. The Planner reviews and follows up afterward. Useful for CTF tasks that often need one work item. When disabled, planning runs before execution.
  "taskUI.coverage": "Κάλυψη περιουσιακών στοιχείων", // Asset coverage
  "taskUI.coverageHelp": "Ενεργοποιημένη από προεπιλογή. Υπολογίζει την κάλυψη, δείχνει την πρόοδο των δοκιμών στο γράφημα περιουσιακών στοιχείων και συσσωρεύει το πεδίο δοκιμών. Όταν είναι απενεργοποιημένη, το γράφημα δείχνει τα περιουσιακά στοιχεία χωρίς πρόοδο, η κάλυψη δεν υπολογίζεται και οι Agent δεν λαμβάνουν εργαλεία πεδίου. Τα συνδεδεμένα πεδία εταιρειών δεν επηρεάζονται.", // On by default. Calculate coverage, show test progress on the asset graph and accumulate test scope. When disabled, the graph shows assets without progress, coverage is not calculated and Agents do not receive scope tools. Linked company scopes are unaffected.
  "taskUI.creating": "Δημιουργία", // Creating
  "taskUI.create": "Δημιουργία", // Create
  "taskUI.queueSuffix": ", σε αναμονή", // , queued
  "taskUI.queueSome": ", ορισμένες εργασίες σε αναμονή", // , some tasks queued
  "taskUI.andMore": " και άλλα", //  and more
  "taskUI.stateChanged": "Η κατάσταση άλλαξε", // Status changed
  "taskUI.taskMissing": "Η εργασία δεν υπάρχει πλέον", // Task no longer exists
  "taskUI.pinAction": "Καρφίτσωμα", // Pin
  "taskUI.enableAction": "ενεργοποιήθηκε", // enabled
  "taskUI.updateAction": "Ενημέρωση", // Update
  "taskUI.batchPause": "Μαζική παύση", // Batch pause
  "taskUI.batchResume": "Μαζική συνέχιση", // Batch resume
  "taskUI.ascending": "αύξουσα", // ascending
  "taskUI.descending": "φθίνουσα", // descending
  "taskUI.rawReports": "Ακατέργαστες αναφορές", // Raw reports
  "taskUI.distinctFindings": "Μοναδικά ευρήματα", // Distinct findings
  "taskUI.shareOnLabel": "ενεργοποιημένη· κάντε κλικ για απενεργοποίηση", // enabled; click to disable
  "taskUI.shareOffLabel": "απενεργοποιημένη· κάντε κλικ για ενεργοποίηση", // disabled; click to enable
  "taskUI.deletedAssets": "Διαγράφηκαν {{count}} περιουσιακά στοιχεία", // Deleted {{count}} assets
  "taskUI.detachedAssets": "Αποσυνδέθηκαν {{count}} κοινά περιουσιακά στοιχεία", // Unlinked {{count}} shared assets
  "taskUI.deletedTraffic": "Διαγράφηκαν {{count}} καταγραφές κίνησης", // Deleted {{count}} traffic records
  "taskUI.deletedFindings": "Διαγράφηκαν {{count}} ευρήματα", // Deleted {{count}} findings
  "taskUI.deletedLLM": "Διαγράφηκαν {{count}} αρχεία αιτήσεων/απαντήσεων LLM", // Deleted {{count}} LLM request/response records
  "taskUI.deletedDetails": "Η εργασία διαγράφηκε ({{details}})", // Task deleted ({{details}})
  "taskUI.cleanupWarning": "{{summary}}; ορισμένα εξωτερικά δεδομένα δεν ήταν δυνατό να καθαριστούν: {{message}}", // {{summary}}; some external data could not be cleaned up: {{message}}
  "taskUI.taskPaused": "Η εργασία #{{id}} τέθηκε σε παύση", // Task #{{id}} paused
  "taskUI.taskResumed": "Η εργασία #{{id}} συνεχίστηκε{{queue}}", // Task #{{id}} resumed{{queue}}
  "taskUI.actionFailed": "{{action}} απέτυχε: {{message}}", // {{action}} failed: {{message}}
  "taskUI.taskRenamed": "Η εργασία #{{id}} μετονομάστηκε", // Task #{{id}} renamed
  "taskUI.renameFailed": "Δεν ήταν δυνατή η μετονομασία: {{message}}", // Could not rename: {{message}}
  "taskUI.taskUnpinned": "Η καρφίτσα της εργασίας #{{id}} καταργήθηκε", // Task #{{id}} unpinned
  "taskUI.taskPinned": "Η εργασία #{{id}} καρφιτσώθηκε", // Task #{{id}} pinned
  "taskUI.settingFailed": "Δεν ήταν δυνατή η ενημέρωση της ρύθμισης: {{message}}", // Could not update setting: {{message}}
  "taskUI.taskArchiveQueued": "Η εργασία #{{id}} τέθηκε σε αναμονή αρχειοθέτησης", // Task #{{id}} queued for archiving
  "taskUI.archiveError": "Δεν ήταν δυνατή η αρχειοθέτηση: {{message}}", // Could not archive: {{message}}
  "taskUI.deletedTasks": "Διαγράφηκαν {{count}} εργασίες", // Deleted {{count}} tasks
  "taskUI.deleteFailures": "Δεν ήταν δυνατή η διαγραφή {{count}} εργασιών: {{details}}{{more}}", // Could not delete {{count}} tasks: {{details}}{{more}}
  "taskUI.tasksArchiveQueued": "Τέθηκαν σε αναμονή αρχειοθέτησης {{count}} εργασίες", // Queued {{count}} tasks for archiving
  "taskUI.archiveFailures": "Δεν ήταν δυνατή η αρχειοθέτηση {{count}} εργασιών: {{details}}", // Could not archive {{count}} tasks: {{details}}
  "taskUI.itemError": "#{{id}} ({{message}})", // #{{id}} ({{message}})
  "taskUI.tasksPaused": "Τέθηκαν σε παύση {{count}} εργασίες", // Paused {{count}} tasks
  "taskUI.tasksResumed": "Συνεχίστηκαν {{count}} εργασίες{{queue}}", // Resumed {{count}} tasks{{queue}}
  "taskUI.controlFailures": "Δεν ήταν δυνατή η ενημέρωση {{count}} εργασιών: {{details}}{{more}}", // Could not update {{count}} tasks: {{details}}{{more}}
  "taskUI.tasksMoved": "Μετακινήθηκαν {{count}} εργασίες στην κατηγορία «{{category}}»", // Moved {{count}} tasks to “{{category}}”
  "taskUI.moveFailures": "Δεν ήταν δυνατή η μετακίνηση {{count}} εργασιών: {{details}}{{more}}", // Could not move {{count}} tasks: {{details}}{{more}}
  "taskUI.categoryChangeFailed": "Δεν ήταν δυνατή η αλλαγή κατηγορίας: {{message}}", // Could not change category: {{message}}
  "taskUI.sortDescending": "Ταξινόμηση {{label}} σε φθίνουσα σειρά", // Sort {{label}} in descending order
  "taskUI.sortCurrent": "Το {{label}} είναι {{direction}}· κάντε κλικ για αλλαγή της σειράς ταξινόμησης", // {{label}} is {{direction}}; click to change sort direction
  "taskUI.concurrencyEnabled": "Ενεργοποιήθηκε το όριο ταυτοχρονισμού: έως {{count}} εργασίες ταυτόχρονα", // Concurrency limit enabled: up to {{count}} tasks at once
  "taskUI.saveFailed": "Δεν ήταν δυνατή η αποθήκευση: {{message}}", // Could not save: {{message}}
  "taskUI.selectTask": "Επιλογή εργασίας {{id}}", // Select task {{id}}
  "taskUI.taskId": "Εργασία #{{id}}", // Task #{{id}}
  "taskUI.findingSummary": "{{source}}: Κρίσιμο / Υψηλό / Μεσαίο / Χαμηλό; αναφορές: {{reports}}; σε αναμονή αξιολόγησης: {{pending}}", // {{source}}: Critical / High / Medium / Low; reports: {{reports}}; pending assessment: {{pending}}
  "taskUI.unassessed": " · Σε αναμονή αξιολόγησης: {{count}}", //  · Pending assessment: {{count}}
  "taskUI.tokens": "Είσοδος {{input}} · Cache {{cache}} · Έξοδος {{output}}", // Input {{input}} · Cache {{cache}} · Output {{output}}
  "taskUI.taskNameLabel": "Όνομα για την εργασία #{{id}}", // Name for task #{{id}}
  "taskUI.renameTaskId": "Μετονομασία εργασίας #{{id}}", // Rename task #{{id}}
  "taskUI.unpinTaskId": "Κατάργηση καρφίτσας της εργασίας #{{id}}", // Unpin task #{{id}}
  "taskUI.pinTaskId": "Καρφίτσωμα εργασίας #{{id}}", // Pin task #{{id}}
  "taskUI.shareStateLabel": "Κοινή χρήση καθολικών περιουσιακών στοιχείων: {{state}}", // Share global assets: {{state}}
  "taskUI.archiveDependency": "Η εργασία #{{id}} κληρονομεί απευθείας αυτή την εργασία και δεν έχει αρχειοθετηθεί. Αρχειοθετήστε πρώτα την εξαρτημένη εργασία.", // Task #{{id}} directly inherits this task and is not archived. Archive that dependent task first.
  "taskUI.archiveTasks": "Αρχειοθέτηση {{count}} εργασιών", // Archive {{count}} tasks
  "taskUI.archiveTaskId": "Αρχειοθέτηση εργασίας #{{id}}", // Archive task #{{id}}
  "taskUI.compression": "{{size}} · {{saved}}% εξοικονομήθηκε", // {{size}} · {{saved}}% saved
  "taskUI.loadArchivesFailed": "Δεν ήταν δυνατή η φόρτωση των αρχειοθετημένων: {{message}}", // Could not load archives: {{message}}
  "taskUI.tasksRestoreQueued": "Τέθηκαν σε αναμονή επαναφοράς {{count}} εργασίες", // Queued {{count}} tasks for restoration
  "taskUI.restoreFailures": "Δεν ήταν δυνατή η επαναφορά {{count}} εργασιών", // Could not restore {{count}} tasks
  "taskUI.restoreError": "Δεν ήταν δυνατή η επαναφορά: {{message}}", // Could not restore: {{message}}
  "taskUI.archivesDeleteQueued": "Τέθηκαν σε αναμονή οριστικής διαγραφής {{count}} αρχειοθετημένες", // Queued {{count}} archives for permanent deletion
  "taskUI.archiveDeleteFailures": "Δεν ήταν δυνατή η διαγραφή {{count}} αρχειοθετημένων", // Could not delete {{count}} archives
  "taskUI.permanentDeleteFailed": "Δεν ήταν δυνατή η οριστική διαγραφή: {{message}}", // Could not permanently delete: {{message}}
  "taskUI.retryFailed": "Δεν ήταν δυνατή η επανάληψη: {{message}}", // Could not retry: {{message}}
  "taskUI.selectArchive": "Επιλογή αρχειοθέτησης για την εργασία #{{id}}", // Select archive for task #{{id}}
  "taskUI.beforeCompression": "Αρχικό μέγεθος: {{size}}", // Original size: {{size}}
  "taskUI.deleteProgress": "Διαγραφή {{done}}/{{total}}", // Deleting {{done}}/{{total}}
  "taskUI.deleteTasks": "Διαγραφή {{count}} εργασιών", // Delete {{count}} tasks
  "taskUI.sourceLimit": "Σύνδεση έως {{count}} εργασιών", // Link up to {{count}} tasks
  "taskUI.categoryCreatedName": "Δημιουργήθηκε η κατηγορία «{{name}}»", // Created category “{{name}}”
  "taskUI.createCategoryFailed": "Δεν ήταν δυνατή η δημιουργία κατηγορίας: {{message}}", // Could not create category: {{message}}
  "taskUI.scopeMore": " · {{count}} ακόμη", //  · {{count}} more
  "taskUI.companyId": "Εταιρεία #{{id}}", // Company #{{id}}
  "taskUI.taskCount": "{{count}} εργασίες", // {{count}} tasks
  "taskUI.dragTask": "Σύρετε την εργασία #{{id}}", // Drag task #{{id}}
  "taskUI.categorySaveFailed": "{{action}} κατηγορίας απέτυχε: {{message}}", // {{action}} category failed: {{message}}
  "taskUI.deleteCategoryFailed": "Δεν ήταν δυνατή η διαγραφή της κατηγορίας: {{message}}", // Could not delete category: {{message}}
  "taskUI.taskMoved": "Η εργασία #{{id}} μετακινήθηκε στην κατηγορία «{{category}}»", // Task #{{id}} moved to “{{category}}”
  "taskUI.moveTaskFailed": "Δεν ήταν δυνατή η μετακίνηση της εργασίας: {{message}}", // Could not move task: {{message}}
  "taskUI.categoryUsed": "{{count}} εργασίες χρησιμοποιούν αυτή την κατηγορία. Η μετονομασία ενημερώνει τη λίστα εργασιών.", // {{count}} tasks use this category. Renaming updates the task list.
  "taskUI.categoryContains": "Αυτή η κατηγορία περιέχει {{count}} εργασίες.", // This category contains {{count}} tasks.
  "taskUI.uncategorizedCount": "{{count}} εργασίες είναι χωρίς κατηγορία.", // {{count}} tasks are uncategorized.
  "taskUI.sourceTaskLimit": "Σύνδεση έως {{count}} εργασιών προέλευσης", // Link up to {{count}} source tasks
  "taskUI.invalidWorkers": "Ο αριθμός Worker πρέπει να είναι ακέραιος από 0 έως {{max}}", // Worker count must be an integer from 0 to {{max}}
  "taskUI.uploaded": "Μεταφορτώθηκαν {{count}} αρχεία. Οι απόλυτες διαδρομές προστίθενται στην περιγραφή και μπορούν να επεξεργαστούν.", // Uploaded {{count}} files. Absolute paths are appended to the description and can be edited.
  "taskUI.globalAssetsDisabled": "Η κοινή χρήση καθολικών περιουσιακών στοιχείων απενεργοποιήθηκε για την εργασία #{{id}}", // Global asset sharing disabled for task #{{id}}
  "taskUI.globalAssetsEnabled": "Η κοινή χρήση καθολικών περιουσιακών στοιχείων ενεργοποιήθηκε για την εργασία #{{id}}", // Global asset sharing enabled for task #{{id}}
  "taskUI.deleteError": "Δεν ήταν δυνατή η διαγραφή: {{message}}", // Could not delete: {{message}}
  "taskUI.uploadError": "Δεν ήταν δυνατή η μεταφόρτωση: {{message}}", // Could not upload: {{message}}
  "taskUI.createError": "Δεν ήταν δυνατή η δημιουργία: {{message}}", // Could not create: {{message}}
  "taskUI.filteredCount": "{{visible}}/{{total}} καταγραφές", // {{visible}}/{{total}} records
  "taskUI.selectedCount": "{{count}} επιλεγμένες", // {{count}} selected
  "taskUI.archiveCount": "{{count}} αρχειοθετημένες", // {{count}} archives
  "taskUI.sharingOn": "Κοινή χρήση καθολικών περιουσιακών στοιχείων · Ενεργή", // Share global assets · On
  "taskUI.sharingOff": "Κοινή χρήση καθολικών περιουσιακών στοιχείων · Ανεργή", // Share global assets · Off
  "taskUI.confirmDeleteArchives": "Οριστική διαγραφή {{count}} αρχειοθετημένων εργασιών;", // Permanently delete {{count}} task archives?
  "taskUI.deleteArchiveDetails": "Οριστική διαγραφή περίπου {{size}} αρχειοθετημένων και {{rows}} στιγμιότυπων συναφών δεδομένων. Δεν είναι δυνατή η ανάκληση.", // Permanently delete approximately {{size}} of archives and {{rows}} related data snapshots. This cannot be undone.
  "taskUI.confirmDeleteTask": "Διαγραφή της εργασίας #{{id}};", // Delete task #{{id}}?
  "taskUI.deleteTaskDetails": "Οριστική διαγραφή του ιστορικού εκτέλεσης και των μονοπατιών εξερεύνησης για «{{name}}».", // Permanently delete execution history and exploration paths for “{{name}}”.
  "taskUI.moveCategoryTitle": "Αλλαγή κατηγορίας για {{count}} επιλεγμένες εργασίες", // Change category for {{count}} selected tasks
  "taskUI.deleteSelectedCount": "Διαγραφή επιλεγμένων ({{count}})", // Delete selected ({{count}})
  "taskUI.confirmDeleteSelected": "Διαγραφή {{count}} επιλεγμένων εργασιών;", // Delete {{count}} selected tasks?
  "taskUI.moreSelected": "… {{count}} επιλεγμένες συνολικά", // … {{count}} selected in total
  "taskUI.createCategoryName": "Δημιουργία κατηγορίας «{{name}}»", // Create category “{{name}}”
  "taskUI.assetCount": "{{count}} περιουσιακά στοιχεία", // {{count}} assets
  "taskUI.confirmDeleteCategory": "Διαγραφή της κατηγορίας «{{name}}»;", // Delete category “{{name}}”?
  "taskUI.deleteCategoryDetails": "{{count}} εργασίες θα μετακινηθούν στην κατηγορία «Χωρίς κατηγορία». Τα δεδομένα τους θα διατηρηθούν.", // {{count}} tasks will move to Uncategorized. Their data will be retained.
  "taskUI.sourceHelp": "Συνδέστε έως {{count}} εργασίες για ζωντανή πρόσβαση, μόνο για ανάγνωση, στα αποθηκευμένα blackboards, τα πεδία περιουσιακών στοιχείων και τη συναφή κίνησή τους. Η νέα εργασία γράφει στο δικό της blackboard.", // Link up to {{count}} tasks for live read-only access to their persisted blackboards, asset scopes and related traffic. The new task writes to its own blackboard.
  "taskUI.findingCounts": "· {{count}} ευρήματα / {{reports}} αναφορές", // · {{count}} findings / {{reports}} reports
  "taskUI.templateRequired": "Εισαγάγετε όνομα, περιγραφή και στόχο για το πρότυπο", // Enter a template name, description and goal
  "taskUI.templateCreated": "Το πρότυπο δημιουργήθηκε", // Template created
  "taskUI.templateUpdated": "Το πρότυπο ενημερώθηκε", // Template updated
  "taskUI.templateDeleted": "Το πρότυπο διαγράφηκε", // Template deleted
  "taskUI.createTemplate": "Δημιουργία προτύπου", // Create template
  "taskUI.templateManagement": "Διαχείριση προτύπων εργασιών", // Manage task templates
  "taskUI.templateManagementHelp": "Τα πρότυπα αποθηκεύουν περιγραφές, στόχους, σημειώσεις, αριθμούς Worker, κατηγορίες και κανόνες αποκλεισμού/επιτύμιας εργασιών. Η επεξεργασία ενός προτύπου δεν επηρεάζει τις υπάρχουσες εργασίες.", // Templates save descriptions, goals, notes, Worker counts, categories and task block/allow rules. Editing a template does not affect existing tasks.
  "taskUI.newTemplate": "Νέο πρότυπο", // New template
  "taskUI.noTemplates": "Δεν υπάρχουν ακόμη πρότυπα", // No templates yet
  "taskUI.templateName": "Όνομα προτύπου", // Template name
  "taskUI.templateExample": "Για παράδειγμα: Εξωτερική αξιολόγηση ιστότοπου", // For example: External web assessment
  "taskUI.targetContext": "Στόχος δοκιμής και συνομιλία", // Test target and context
  "taskUI.goalPlaceholder": "Ο στόχος που πρέπει να επιτύχει αυτή η εργασία", // The goal this task should achieve
  "taskUI.templateNotesPlaceholder": "Σημειώσεις που αντιγράφονται σε νέες εργασίες όταν εφαρμόζεται αυτό το πρότυπο", // Notes to copy into new tasks when applying this template
  "taskUI.templateWorkersHelp": "Προσυμπληρώστε τον αριθμό Worker όταν εφαρμόζετε αυτό το πρότυπο. Αφήστε κενό ή εισαγάγετε 0 για την καθολική προεπιλογή.", // Prefill the Worker count when applying this template. Leave empty or enter 0 to use the global default.
  "taskUI.templateCategoryHelp": "Προσυμπληρώστε αυτή την κατηγορία όταν εφαρμόζετε το πρότυπο. Μπορείτε να την αλλάξετε αργότερα.", // Prefill this category when applying the template. You can change it afterward.
  "taskUI.templateRules": "Κανόνες αποκλεισμού / επιτύμιας εργασίας", // Task block / allow rules
  "taskUI.templateRulesHelp": "Αντιγράψτε αυτούς τους κανόνες αποκλεισμού/επιτύμιας σε νέες εργασίες όταν εφαρμόζετε αυτό το πρότυπο. Δεν επηρεάζουν τους καθολικούς κανόνες.", // Copy these task block/allow rules into new tasks when applying this template. They do not affect global rules.
  "taskUI.deleteTemplate": "Διαγραφή προτύπου", // Delete template
  "taskUI.untitledTemplate": "Πρότυπο χωρίς τίτλο", // Untitled template
  "taskUI.deleteTemplateHelp": "Οι εργασίες που έχουν ήδη δημιουργηθεί από αυτό το πρότυπο δεν επηρεάζονται.", // Tasks already created from this template are unaffected.
  "taskUI.loadingTemplates": "Φόρτωση προτύπων", // Loading templates
  "taskUI.noTaskTemplates": "Δεν υπάρχουν ακόμη πρότυπα εργασιών", // No task templates yet
  "taskUI.searchTemplates": "Αναζήτηση και επιλογή προτύπου εργασίας", // Search and select a task template
  "taskUI.taskTemplates": "Πρότυπα εργασιών", // Task templates
  "taskUI.manageTemplates": "Διαχείριση προτύπων", // Manage templates
  "taskUI.saveAsTemplate": "Αποθήκευση ως πρότυπο", // Save as template
  "taskUI.noMatchingTemplates": "Δεν βρέθηκαν πρότυπα που ταιριάζουν", // No matching templates
  "taskUI.applyTemplateHelp": "Αντιγράψτε την περιγραφή, τον στόχο, τις σημειώσεις, τον αριθμό Worker, την κατηγορία και τους κανόνες εργασίας του προτύπου. Η νέα εργασία παραμένει ανεξάρτητη από το πρότυπο.", // Copy the template’s description, goal, notes, Worker count, category and task rules. The new task stays independent of the template.
  "taskUI.overwriteTemplateHelp": "Το πρότυπο αντικαθιστά την τρέχουσα περιγραφή, τον στόχο, τις σημειώσεις και τον αριθμό Worker.", // The template replaces the current description, goal, notes and Worker count.
  "taskUI.overwrite": "Αντικατάσταση και εφαρμογή", // Replace and apply
  "taskUI.profileCurrent": "Τρέχουσα", // Current
  "taskUI.profileSkippedHelp": "Η αυτόματη αντιμετατώπιση αστοχίας παρακάμπτει τις διαμορφώσεις που προηγούν την τρέχουσα", // Automatic failover skips configurations before the current one
  "taskUI.profileSkipped": "Παρακαμφθεί", // Skipped
  "taskUI.profileSearch": "Αναζήτηση και προσθήκη διαμορφώσεων LLM", // Search and add LLM configurations
  "taskUI.profileNone": "Δεν υπάρχουν διαθέσιμες διαμορφώσεις LLM", // No LLM configurations available
  "taskUI.profileNoMatches": "Δεν βρέθηκαν διαμορφώσεις LLM που ταιριάζουν", // No matching LLM configurations
  "taskUI.profileActive": " (ενεργή)", //  (active)
  "taskUI.profileDefaultHelp": "Χωρίς επιλεγμένη διαμόρφωση, αυτή η εργασία ακολουθεί τη διαμόρφωση του Agent ή την καθολικά ενεργή διαμόρφωση.", // Without a selected configuration, this task follows the Agent or globally active configuration.
  "taskUI.profileUnavailable": "Η διαμόρφωση δεν είναι διαθέσιμη", // Configuration unavailable
  "taskUI.profileUp": "Μετακίνηση διαμόρφωσης προς τα πάνω", // Move configuration up
  "taskUI.profileDown": "Μετακίνηση διαμόρφωσης προς τα κάτω", // Move configuration down
  "taskUI.profileRemove": "Αφαίρεση διαμόρφωσης", // Remove configuration
  "taskUI.currentProfile": "Τρέχουσα διαμόρφωση", // Current configuration
  "taskUI.templateRemark": "Σημειώσεις: {{remark}}", // Notes: {{remark}}
  "taskUI.confirmDeleteTemplate": "Διαγραφή του προτύπου «{{name}}»;", // Delete template “{{name}}”?
  "taskUI.confirmApplyTemplate": "Εφαρμογή του προτύπου «{{name}}»;", // Apply template “{{name}}”?
  "taskUI.loadTemplatesFailed": "Δεν ήταν δυνατή η φόρτωση των προτύπων: {{message}}", // Could not load templates: {{message}}
  "taskUI.profileId": "Διαμόρφωση #{{id}}", // Configuration #{{id}}
  "taskUI.profileBackup": "Αντίγραφο {{index}}", // Backup {{index}}
  "taskUI.assetRule.block": "Αποκλεισμός", // Block
  "taskUI.assetRule.allow": "Επιτύμια", // Allow
  "taskUI.assetRule.noteOptional": "Σημειώσεις (προαιρετικές)", // Notes (optional)
  "taskUI.assetRule.add": "Προσθήκη κανόνα", // Add rule
  "taskUI.assetRule.remove": "Αφαίρεση κανόνα", // Remove rule
  "taskUI.assetRule.action": "Ενέργεια κανόνα", // Rule action
  "taskUI.assetRule.kind": "Τύπος αντιστοίχισης", // Match type
  "taskUI.assetRule.pattern": "Τιμή αντιστοίχισης", // Match value
  "taskUI.assetRule.exact_domain": "Τομέας (ακριβής)", // Domain (exact)
  "taskUI.assetRule.exact_ip": "IP (ακριβής)", // IP (exact)
  "taskUI.assetRule.exact_url": "URL (ακριβής)", // URL (exact)
  "taskUI.assetRule.fuzzy_domain": "Τομέας (μερικός)", // Domain (partial)
  "taskUI.assetRule.fuzzy_ip": "IP (μερική)", // IP (partial)
  "taskUI.assetRule.fuzzy_url": "URL (μερικό)", // URL (partial)
  "taskUI.assetRule.cidr": "Εύρος CIDR", // CIDR range
  "taskUI.deletedAssets_one": "Διαγράφηκε {{count}} περιουσιακό στοιχείο", // Deleted {{count}} asset
  "taskUI.deletedAssets_other": "Διαγράφηκαν {{count}} περιουσιακά στοιχεία", // Deleted {{count}} assets
  "taskUI.detachedAssets_one": "Αποσυνδέθηκε {{count}} κοινό περιουσιακό στοιχείο", // Unlinked {{count}} shared asset
  "taskUI.detachedAssets_other": "Αποσυνδέθηκαν {{count}} κοινά περιουσιακά στοιχεία", // Unlinked {{count}} shared assets
  "taskUI.deletedTraffic_one": "Διαγράφηκε {{count}} καταγραφή κίνησης", // Deleted {{count}} traffic record
  "taskUI.deletedTraffic_other": "Διαγράφηκαν {{count}} καταγραφές κίνησης", // Deleted {{count}} traffic records
  "taskUI.deletedFindings_one": "Διαγράφηκε {{count}} εύρημα", // Deleted {{count}} finding
  "taskUI.deletedFindings_other": "Διαγράφηκαν {{count}} ευρήματα", // Deleted {{count}} findings
  "taskUI.deletedLLM_one": "Διαγράφηκε {{count}} αρχείο αιτήσεων/απαντήσεων LLM", // Deleted {{count}} LLM request/response record
  "taskUI.deletedLLM_other": "Διαγράφηκαν {{count}} αρχεία αιτήσεων/απαντήσεων LLM", // Deleted {{count}} LLM request/response records
  "taskUI.deletedTasks_one": "Διαγράφηκε {{count}} εργασία", // Deleted {{count}} task
  "taskUI.deletedTasks_other": "Διαγράφηκαν {{count}} εργασίες", // Deleted {{count}} tasks
  "taskUI.deleteFailures_one": "Δεν ήταν δυνατή η διαγραφή {{count}} εργασίας: {{details}}{{more}}", // Could not delete {{count}} task: {{details}}{{more}}
  "taskUI.deleteFailures_other": "Δεν ήταν δυνατή η διαγραφή {{count}} εργασιών: {{details}}{{more}}", // Could not delete {{count}} tasks: {{details}}{{more}}
  "taskUI.tasksArchiveQueued_one": "Τέθηκε σε αναμονή αρχειοθέτησης {{count}} εργασία", // Queued {{count}} task for archiving
  "taskUI.tasksArchiveQueued_other": "Τέθηκαν σε αναμονή αρχειοθέτησης {{count}} εργασίες", // Queued {{count}} tasks for archiving
  "taskUI.archiveFailures_one": "Δεν ήταν δυνατή η αρχειοθέτηση {{count}} εργασίας: {{details}}", // Could not archive {{count}} task: {{details}}
  "taskUI.archiveFailures_other": "Δεν ήταν δυνατή η αρχειοθέτηση {{count}} εργασιών: {{details}}", // Could not archive {{count}} tasks: {{details}}
  "taskUI.tasksPaused_one": "Τέθηκε σε παύση {{count}} εργασία", // Paused {{count}} task
  "taskUI.tasksPaused_other": "Τέθηκαν σε παύση {{count}} εργασίες", // Paused {{count}} tasks
  "taskUI.tasksResumed_one": "Συνεχίστηκε {{count}} εργασία{{queue}}", // Resumed {{count}} task{{queue}}
  "taskUI.tasksResumed_other": "Συνεχίστηκαν {{count}} εργασίες{{queue}}", // Resumed {{count}} tasks{{queue}}
  "taskUI.controlFailures_one": "Δεν ήταν δυνατή η ενημέρωση {{count}} εργασίας: {{details}}{{more}}", // Could not update {{count}} task: {{details}}{{more}}
  "taskUI.controlFailures_other": "Δεν ήταν δυνατή η ενημέρωση {{count}} εργασιών: {{details}}{{more}}", // Could not update {{count}} tasks: {{details}}{{more}}
  "taskUI.tasksMoved_one": "Μετακινήθηκε {{count}} εργασία στην κατηγορία «{{category}}»", // Moved {{count}} task to “{{category}}”
  "taskUI.tasksMoved_other": "Μετακινήθηκαν {{count}} εργασίες στην κατηγορία «{{category}}»", // Moved {{count}} tasks to “{{category}}”
  "taskUI.moveFailures_one": "Δεν ήταν δυνατή η μετακίνηση {{count}} εργασίας: {{details}}{{more}}", // Could not move {{count}} task: {{details}}{{more}}
  "taskUI.moveFailures_other": "Δεν ήταν δυνατή η μετακίνηση {{count}} εργασιών: {{details}}{{more}}", // Could not move {{count}} tasks: {{details}}{{more}}
  "taskUI.concurrencyEnabled_one": "Ενεργοποιήθηκε το όριο ταυτοχρονισμού: έως {{count}} εργασία ταυτόχρονα", // Concurrency limit enabled: up to {{count}} task at once
  "taskUI.concurrencyEnabled_other": "Ενεργοποιήθηκε το όριο ταυτοχρονισμού: έως {{count}} εργασίες ταυτόχρονα", // Concurrency limit enabled: up to {{count}} tasks at once
  "taskUI.unassessed_one": " · Σε αναμονή αξιολόγησης: {{count}}", //  · Pending assessment: {{count}}
  "taskUI.unassessed_other": " · Σε αναμονή αξιολόγησης: {{count}}", //  · Pending assessment: {{count}}
  "taskUI.archiveTasks_one": "Αρχειοθέτηση {{count}} εργασίας", // Archive {{count}} task
  "taskUI.archiveTasks_other": "Αρχειοθέτηση {{count}} εργασιών", // Archive {{count}} tasks
  "taskUI.tasksRestoreQueued_one": "Τέθηκε σε αναμονή επαναφοράς {{count}} εργασία", // Queued {{count}} task for restoration
  "taskUI.tasksRestoreQueued_other": "Τέθηκαν σε αναμονή επαναφοράς {{count}} εργασίες", // Queued {{count}} tasks for restoration
  "taskUI.restoreFailures_one": "Δεν ήταν δυνατή η επαναφορά {{count}} εργασίας", // Could not restore {{count}} task
  "taskUI.restoreFailures_other": "Δεν ήταν δυνατή η επαναφορά {{count}} εργασιών", // Could not restore {{count}} tasks
  "taskUI.archivesDeleteQueued_one": "Τέθηκε σε αναμονή οριστικής διαγραφής {{count}} αρχειοθέτηση", // Queued {{count}} archive for permanent deletion
  "taskUI.archivesDeleteQueued_other": "Τέθηκαν σε αναμονή οριστικής διαγραφής {{count}} αρχειοθετημένες", // Queued {{count}} archives for permanent deletion
  "taskUI.archiveDeleteFailures_one": "Δεν ήταν δυνατή η διαγραφή {{count}} αρχειοθέτησης", // Could not delete {{count}} archive
  "taskUI.archiveDeleteFailures_other": "Δεν ήταν δυνατή η διαγραφή {{count}} αρχειοθετημένων", // Could not delete {{count}} archives
  "taskUI.deleteTasks_one": "Διαγραφή {{count}} εργασίας", // Delete {{count}} task
  "taskUI.deleteTasks_other": "Διαγραφή {{count}} εργασιών", // Delete {{count}} tasks
  "taskUI.sourceLimit_one": "Σύνδεση έως {{count}} εργασίας", // Link up to {{count}} task
  "taskUI.sourceLimit_other": "Σύνδεση έως {{count}} εργασιών", // Link up to {{count}} tasks
  "taskUI.scopeMore_one": " · {{count}} ακόμη", //  · {{count}} more
  "taskUI.scopeMore_other": " · {{count}} ακόμη", //  · {{count}} more
  "taskUI.taskCount_one": "{{count}} εργασία", // {{count}} task
  "taskUI.taskCount_other": "{{count}} εργασίες", // {{count}} tasks
  "taskUI.categoryUsed_one": "{{count}} εργασία χρησιμοποιεί αυτή την κατηγορία. Η μετονομασία ενημερώνει τη λίστα εργασιών.", // {{count}} task uses this category. Renaming updates the task list.
  "taskUI.categoryUsed_other": "{{count}} εργασίες χρησιμοποιούν αυτή την κατηγορία. Η μετονομασία ενημερώνει τη λίστα εργασιών.", // {{count}} tasks use this category. Renaming updates the task list.
  "taskUI.categoryContains_one": "Αυτή η κατηγορία περιέχει {{count}} εργασία.", // This category contains {{count}} task.
  "taskUI.categoryContains_other": "Αυτή η κατηγορία περιέχει {{count}} εργασίες.", // This category contains {{count}} tasks.
  "taskUI.uncategorizedCount_one": "{{count}} εργασία είναι χωρίς κατηγορία.", // {{count}} task is uncategorized.
  "taskUI.uncategorizedCount_other": "{{count}} εργασίες είναι χωρίς κατηγορία.", // {{count}} tasks are uncategorized.
  "taskUI.sourceTaskLimit_one": "Σύνδεση έως {{count}} εργασία προέλευσης", // Link up to {{count}} source task
  "taskUI.sourceTaskLimit_other": "Σύνδεση έως {{count}} εργασιών προέλευσης", // Link up to {{count}} source tasks
  "taskUI.uploaded_one": "Μεταφορτώθηκε {{count}} αρχείο. Οι απόλυτες διαδρομές προστίθενται στην περιγραφή και μπορούν να επεξεργαστούν.", // Uploaded {{count}} file. Absolute paths are appended to the description and can be edited.
  "taskUI.uploaded_other": "Μεταφορτώθηκαν {{count}} αρχεία. Οι απόλυτες διαδρομές προστίθενται στην περιγραφή και μπορούν να επεξεργαστούν.", // Uploaded {{count}} files. Absolute paths are appended to the description and can be edited.
  "taskUI.selectedCount_one": "{{count}} επιλεγμένη", // {{count}} selected
  "taskUI.selectedCount_other": "{{count}} επιλεγμένες", // {{count}} selected
  "taskUI.archiveCount_one": "{{count}} αρχειοθέτηση", // {{count}} archive
  "taskUI.archiveCount_other": "{{count}} αρχειοθετημένες", // {{count}} archives
  "taskUI.confirmDeleteArchives_one": "Οριστική διαγραφή {{count}} αρχειοθετημένης εργασίας;", // Permanently delete {{count}} task archive?
  "taskUI.confirmDeleteArchives_other": "Οριστική διαγραφή {{count}} αρχειοθετημένων εργασιών;", // Permanently delete {{count}} task archives?
  "taskUI.moveCategoryTitle_one": "Αλλαγή κατηγορίας για {{count}} επιλεγμένη εργασία", // Change category for {{count}} selected task
  "taskUI.moveCategoryTitle_other": "Αλλαγή κατηγορίας για {{count}} επιλεγμένες εργασίες", // Change category for {{count}} selected tasks
  "taskUI.deleteSelectedCount_one": "Διαγραφή επιλεγμένων ({{count}})", // Delete selected ({{count}})
  "taskUI.deleteSelectedCount_other": "Διαγραφή επιλεγμένων ({{count}})", // Delete selected ({{count}})
  "taskUI.confirmDeleteSelected_one": "Διαγραφή {{count}} επιλεγμένης εργασίας;", // Delete {{count}} selected task?
  "taskUI.confirmDeleteSelected_other": "Διαγραφή {{count}} επιλεγμένων εργασιών;", // Delete {{count}} selected tasks?
  "taskUI.moreSelected_one": "… {{count}} επιλεγμένη συνολικά", // … {{count}} selected in total
  "taskUI.moreSelected_other": "… {{count}} επιλεγμένες συνολικά", // … {{count}} selected in total
  "taskUI.assetCount_one": "{{count}} περιουσιακό στοιχείο", // {{count}} asset
  "taskUI.assetCount_other": "{{count}} περιουσιακά στοιχεία", // {{count}} assets
  "taskUI.deleteCategoryDetails_one": "{{count}} εργασία θα μετακινηθεί στην κατηγορία «Χωρίς κατηγορία». Τα δεδομένα της θα διατηρηθούν.", // {{count}} task will move to Uncategorized. Their data will be retained.
  "taskUI.deleteCategoryDetails_other": "{{count}} εργασίες θα μετακινηθούν στην κατηγορία «Χωρίς κατηγορία». Τα δεδομένα τους θα διατηρηθούν.", // {{count}} tasks will move to Uncategorized. Their data will be retained.
  "taskUI.sourceHelp_one": "Συνδέστε έως {{count}} εργασία για ζωντανή πρόσβαση, μόνο για ανάγνωση, στα αποθηκευμένα blackboards, τα πεδία περιουσιακών στοιχείων και τη συναφή κίνησή τους. Η νέα εργασία γράφει στο δικό της blackboard.", // Link up to {{count}} task for live read-only access to their persisted blackboards, asset scopes and related traffic. The new task writes to its own blackboard.
  "taskUI.sourceHelp_other": "Συνδέστε έως {{count}} εργασίες για ζωντανή πρόσβαση, μόνο για ανάγνωση, στα αποθηκευμένα blackboards, τα πεδία περιουσιακών στοιχείων και τη συναφή κίνησή τους. Η νέα εργασία γράφει στο δικό της blackboard.", // Link up to {{count}} tasks for live read-only access to their persisted blackboards, asset scopes and related traffic. The new task writes to its own blackboard.
  "taskUI.findingCounts_one": "· {{count}} εύρημα / {{reports}} αναφορές", // · {{count}} finding / {{reports}} reports
  "taskUI.findingCounts_other": "· {{count}} ευρήματα / {{reports}} αναφορές", // · {{count}} findings / {{reports}} reports
  "taskUI.runtime.requestTooLarge": "Το σώμα του αιτήματος είναι πολύ μεγάλο", // Request body is too large
  "taskUI.runtime.nameRequired": "Το όνομα της εργασίας είναι υποχρεωτικό", // Task name is required
  "taskUI.runtime.deleting": "Αυτή η εργασία διαγράφεται και δεν μπορεί να ελεγχθεί", // This task is being deleted and cannot be controlled
  "taskUI.runtime.terminalPause": "Οι ολοκληρωμένες εργασίες δεν μπορούν να τεθούν σε παύση", // Finished tasks cannot be paused
  "taskUI.runtime.alreadyPaused": "Η εργασία είναι ήδη σε παύση", // Task is already paused
  "taskUI.runtime.workerNegative": "Ο αριθμός των Worker δεν μπορεί να είναι αρνητικός", // Worker count cannot be negative
  "taskUI.runtime.templateExists": "Υπάρχει ήδη πρότυπο με αυτό το όνομα", // A template with this name already exists
  "taskUI.runtime.archiveBusy": "Αυτή η εργασία έχει ήδη ενεργή λειτουργία αρχειοθέτησης ή διαγραφής σε εξέλιξη", // This task already has an archive or delete operation in progress
  "taskUI.runtime.agentsRunning": "Αυτή η εργασία έχει ακόμη ενεργούς Agent. Θέστε την σε παύση πριν δοκιμάσετε ξανά την αρχειοθέτηση.", // This task still has active Agents. Pause it before trying to archive again.
  "taskUI.runtime.snapshotChanged": "Το ιστορικό εξερεύνησης της εργασίας άλλαξε όσο δημιουργούνταν το στιγμιότυπο αρχειοθέτησης", // Task exploration history changed while the archive snapshot was being created
  "taskUI.runtime.emptyArchivePath": "Η διαδρομή του πακέτου αρχειοθέτησης είναι κενή", // Archive package path is empty
  "taskUI.runtime.archivePathOutside": "Η διαδρομή του πακέτου αρχειοθέτησης βρίσκεται εκτός του διαχειριζόμενου καταλόγου", // Archive package path is outside the managed directory
  "taskUI.runtime.invalidArchiveId": "Μη έγκυρο ID αρχειοθέτησης", // Invalid archive ID
  "taskUI.runtime.archiveNotFound": "Δεν βρέθηκε η αρχειοθέτηση", // Archive not found
  "taskUI.runtime.invalidTaskId": "Μη έγκυρο ID εργασίας", // Invalid task ID
  "taskUI.runtime.taskIdsRequired": "Τα ID εργασιών είναι υποχρεωτικά", // Task IDs are required
  "taskUI.runtime.taskBatchLimit": "Επεξεργασία έως 100 εργασιών τη φορά", // Process up to 100 tasks at a time
  "taskUI.runtime.archiveIdsRequired": "Τα ID αρχειοθετήσεων είναι υποχρεωτικά", // Archive IDs are required
  "taskUI.runtime.archiveBatchLimit": "Επεξεργασία έως 100 αρχειοθετημένων τη φορά", // Process up to 100 archives at a time
  "taskUI.runtime.categoryRequired": "Το όνομα της κατηγορίας είναι υποχρεωτικό", // Category name is required
  "taskUI.runtime.categoryLimit": "Το όνομα της κατηγορίας πρέπει να είναι έως 80 χαρακτήρες", // Category name must be 80 characters or fewer
  "taskUI.runtime.categoryExists": "Υπάρχει ήδη κατηγορία με αυτό το όνομα", // A category with this name already exists
  "taskUI.runtime.invalidCategoryId": "Μη έγκυρο ID κατηγορίας εργασίας", // Invalid task category ID
  "taskUI.runtime.invalidRuleAction": "Η ενέργεια του κανόνα πρέπει να είναι αποκλεισμός ή επιτύμια", // Rule action must be block or allow
  "taskUI.runtime.nameLimit": "Το όνομα της εργασίας πρέπει να είναι έως {{limit}} χαρακτήρες", // Task name must be {{limit}} characters or fewer
  "taskUI.runtime.remarkLimit": "Οι σημειώσεις πρέπει να είναι έως {{limit}} χαρακτήρες", // Notes must be {{limit}} characters or fewer
  "taskUI.runtime.workerLimit": "Ο αριθμός των Worker πρέπει να είναι έως {{limit}}", // Worker count must be {{limit}} or fewer
  "taskUI.runtime.taskIdCount": "Επιλέξτε από 1 έως {{limit}} ID εργασιών", // Select between 1 and {{limit}} task IDs
  "taskUI.phase.queued": "Σε αναμονή", // Queued
  "taskUI.phase.starting": "Έναρξη", // Starting
  "taskUI.phase.interrupted": "Διακόπηκε", // Interrupted
  "taskUI.phase.stage_files": "Προετοιμασία αρχείων", // Staging files
  "taskUI.phase.snapshot_database": "Δημιουργία στιγμιότυπου βάσης δεδομένων", // Creating database snapshot
  "taskUI.phase.snapshot_traffic": "Δημιουργία στιγμιότυπου κίνησης", // Creating traffic snapshot
  "taskUI.phase.compress": "Συμπίεση", // Compressing
  "taskUI.phase.compact_traffic": "Καθαρισμός αποθηκευτικού χώρου κίνησης", // Cleaning up traffic storage
  "taskUI.phase.compact_database": "Καθαρισμός αποθηκευτικού χώρου βάσης δεδομένων", // Cleaning up database storage
  "taskUI.phase.verify_package": "Επαλήθευση πακέτου αρχειοθέτησης", // Verifying archive package
  "taskUI.phase.restore_traffic": "Επαναφορά κίνησης", // Restoring traffic
  "taskUI.phase.restore_files": "Επαναφορά αρχείων", // Restoring files
  "taskUI.phase.restore_database": "Επαναφορά βάσης δεδομένων", // Restoring database
  "taskUI.phase.database_restored": "Η βάση δεδομένων επαναφέρθηκε", // Database restored
  "taskUI.phase.consume_package": "Καθαρισμός πακέτου που επαναφέρθηκε", // Cleaning up restored package
  "taskUI.phase.stage_package_delete": "Προετοιμασία πακέτου για διαγραφή", // Staging package for deletion
  "taskUI.phase.delete_metadata": "Διαγραφή μεταδεδομένων αρχειοθέτησης", // Deleting archive metadata
  "taskUI.phase.ready": "Έτοιμη για επαναφορά", // Ready to restore
  "taskUI.phase.failed": "Απέτυχε", // Failed
  "taskUI.proxy": "Proxy εξόδου / Δεξαμενή proxy", // Egress Proxy / Proxy Pool
  "taskUI.proxyHelp": "Παράκαμψη του proxy εξόδου του container sandbox για αυτή την εργασία (άμεση σύνδεση, δεξαμενή proxy με αυτόματη εναλλαγή, συγκεκριμένος κόμβος της δεξαμενής ή προσαρμοσμένη URL).", // Override the sandbox container egress proxy for this task (direct, auto-rotating proxy pool, specific pool node, or custom URL).
  "taskUI.proxyRequired": "Επιλέξτε έναν κόμβο της δεξαμενής proxy ή εισαγάγετε μια προσαρμοσμένη URL proxy", // Select a proxy pool node or enter a custom proxy URL
} as const satisfies Record<string, string>;
