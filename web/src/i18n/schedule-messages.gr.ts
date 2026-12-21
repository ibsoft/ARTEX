// Greek translations for schedule-messages.
//
// The English catalog stays the source of truth: this file only replaces the keys
// it provides. An empty value falls back to the English string, so a key that is
// still missing keeps working.
export const scheduleMessagesGr: Record<string, string> = {
  "schedule.loadingTimeline": "Φόρτωση χρονολογίου εκτελέσεων…", // Loading run timeline…
  "schedule.emptyTimeline": "Δεν υπάρχουν ακόμη εκτελέσεις. Το χρονολόγιο εμφανίζεται μετά το πρώτο προγραμματισμένο παράθυρο.", // No runs yet. The timeline appears after the first scheduled window.
  "schedule.timeline": "Χρονολόγιο εκτελέσεων", // Run timeline
  "schedule.title": "Προγραμματισμοί", // Schedules
  "schedule.noTasks": "Δεν υπάρχουν ακόμη εργασίες", // No tasks yet
  "schedule.noMatchingTasks": "Δεν βρέθηκαν εργασίες που να ταιριάζουν", // No matching tasks
  "schedule.name": "Όνομα προγραμματισμού", // Schedule name
  "schedule.nameExample": "Για παράδειγμα: Συνεχής σάρωση το Σαββατοκύριακο", // For example: Weekend continuous scan
  "schedule.rule": "Κανόνας", // Rule
  "schedule.weekly": "Εβδομαδιαία", // Weekly
  "schedule.once": "Συγκεκριμένη ημερομηνία", // Specific date
  "schedule.timezone": "Ζώνη ώρας", // Time zone
  "schedule.beijing": "Ώρα Πεκίνου (UTC+8)", // Beijing time (UTC+8)
  "schedule.systemTimezone": "Ζώνη ώρας συστήματος", // System time zone
  "schedule.startDate": "Ημερομηνία έναρξης", // Start date
  "schedule.endDateOptional": "Ημερομηνία λήξης (προαιρετική)", // End date (optional)
  "schedule.noEndDate": "Χωρίς ημερομηνία λήξης", // No end date
  "schedule.endDateAccessible": "Ημερομηνία λήξης, προαιρετική", // End date, optional
  "schedule.weekdays": "Ημέρες της εβδομάδας", // Days of the week
  "schedule.startTime": "Ώρα έναρξης", // Start time
  "schedule.endTime": "Ώρα λήξης", // End time
  "schedule.endTimeOptional": "Ώρα λήξης (προαιρετική)", // End time (optional)
  "schedule.endTimeAccessible": "Ώρα λήξης, προαιρετική", // End time, optional
  "schedule.windowHelp": "Ένας προγραμματισμός μίας φοράς μπορεί να έχει ημερομηνία λήξης. Χωρίς αυτή, μόνο η ώρα λήξης καθορίζει πότε σταματά. Αφήστε την ώρα λήξης κενή για συνεχή εκτέλεση. Μια ώρα λήξης νωρίτερα από την ώρα έναρξης συνεχίζει πέρα από τα μεσάνυχτα.", // A one-time schedule can have an end date. Without one, only the end time controls when it stops. Leave the end time empty to run continuously. An end time earlier than the start time runs past midnight.
  "schedule.startImmediately": "Έναρξη αμέσως μετά τη δημιουργία, πριν από το πρώτο προγραμματισμένο παράθυρο", // Start immediately after creation, before the first scheduled window
  "schedule.boundTasks": "Συνδεδεμένες εργασίες", // Linked tasks
  "schedule.searchTasks": "Αναζήτηση ονομάτων, περιγραφών ή ID εργασιών", // Search task names, descriptions or IDs
  "schedule.cancel": "Ακύρωση", // Cancel
  "schedule.save": "Αποθήκευση προγραμματισμού", // Save schedule
  "schedule.required": "Συμπληρώστε όνομα προγραμματισμού, ημερομηνία ή ημέρες εβδομάδας και ώρα έναρξης", // Enter a schedule name, date or weekdays, and start time
  "schedule.saved": "Ο προγραμματισμός αποθηκεύτηκε", // Schedule saved
  "schedule.confirmDelete": "Διαγραφή αυτού του προγραμματισμού;", // Delete this schedule?
  "schedule.loading": "Φόρτωση προγραμματισμών…", // Loading schedules…
  "schedule.empty": "Δεν υπάρχουν ακόμη προγραμματισμοί. Κάντε κλικ στο «Νέος προγραμματισμός» για να ξεκινήσετε.", // No schedules yet. Click “New schedule” to get started.
  "schedule.search": "Αναζήτηση ονομάτων προγραμματισμών, ID προγραμματισμών ή ID εργασιών", // Search schedule names, schedule IDs or task IDs
  "schedule.perPage": "Ανά σελίδα", // Per page
  "schedule.runNow": "Εκτέλεση τώρα", // Run now
  "schedule.delete": "Διαγραφή", // Delete
  "schedule.clearSelection": "Καθαρισμός επιλογής", // Clear selection
  "schedule.noMatches": "Δεν βρέθηκαν προγραμματισμοί που να ταιριάζουν.", // No matching schedules.
  "schedule.selectPage": "Επιλογή προγραμματισμών σε αυτή τη σελίδα", // Select schedules on this page
  "schedule.remark": "Σημειώσεις", // Notes
  "schedule.timelineColumn": "Χρονολόγιο", // Timeline
  "schedule.period": "Περίοδος εκτέλεσης", // Run period
  "schedule.runCount": "Αριθμός εκτελέσεων", // Run count
  "schedule.statusLabel": "Κατάσταση", // Status
  "schedule.actions": "Ενέργειες", // Actions
  "schedule.collapse": "Σύμπτυξη", // Collapse
  "schedule.view": "Προβολή", // View
  "schedule.none": "Κανένας", // None
  "schedule.edit": "Επεξεργασία", // Edit
  "schedule.pause": "Παύση", // Pause
  "schedule.enable": "Ενεργοποίηση", // Enable
  "schedule.previous": "Προηγούμενη σελίδα", // Previous page
  "schedule.next": "Επόμενη σελίδα", // Next page
  "schedule.description": "Εκκινήστε, παύστε και συνεχίστε εργασίες σάρωσης με την ώρα Πεκίνου ή τη ζώνη ώρας του συστήματος.", // Start, pause and resume scan tasks using Beijing time or the system time zone.
  "schedule.create": "Νέος προγραμματισμός", // New schedule
  "schedule.editSchedule": "Επεξεργασία προγραμματισμού", // Edit schedule
  "schedule.pauseHelp": "Οι εργασίες τίθενται σε παύση όταν λήγει το παράθυρο και συνεχίζονται αυτόματα στο επόμενο προγραμματισμένο παράθυρο.", // Tasks pause when the window ends and resume automatically in the next scheduled window.
  "schedule.notSet": "Δεν έχει οριστεί", // Not set
  "schedule.onceRange": "Μία φορά · {{from}} έως {{to}}", // Once · {{from}} to {{to}}
  "schedule.onceDate": "Μία φορά · {{date}}", // Once · {{date}}
  "schedule.weeklyDays": "Εβδομαδιαία · {{days}}", // Weekly · {{days}}
  "schedule.noWeekdays": "Δεν επιλέχθηκαν ημέρες εβδομάδας", // No weekdays selected
  "schedule.continuous": "Εκτελείται συνεχώς", // Runs continuously
  "schedule.endClock": "{{time}}{{nextDay}}", // {{time}}{{nextDay}}
  "schedule.nextDay": " (την επόμενη ημέρα)", //  (next day)
  "schedule.windowRange": "{{start}} έως {{end}}", // {{start}} to {{end}}
  "schedule.continuousFrom": "Εκτελείται συνεχώς από {{start}}", // Runs continuously from {{start}}
  "schedule.systemTimezoneWithName": "Ζώνη ώρας συστήματος ({{timezone}})", // System time zone ({{timezone}})
  "schedule.unknownStatus": "Άγνωστη κατάσταση", // Unknown status
  "schedule.statusChanged": "Η κατάσταση άλλαξε", // Status changed
  "schedule.recentRecords_one": "Τελευταία {{count}} καταγραφή", // Latest {{count}} record
  "schedule.recentRecords_other": "Τελευταίες {{count}} καταγραφές", // Latest {{count}} records
  "schedule.taskId": "Εργασία #{{id}}", // Task #{{id}}
  "schedule.scheduleId": "Προγραμματισμός #{{id}}", // Schedule #{{id}}
  "schedule.scheduleLabel": "Προγραμματισμός #{{id}} {{name}}", // Schedule #{{id}} {{name}}
  "schedule.selectedTasks_one": "{{count}} επιλεγμένη", // {{count}} selected
  "schedule.selectedTasks_other": "{{count}} επιλεγμένες", // {{count}} selected
  "schedule.startedWithErrors": "Εργασίες που ξεκίνησαν: {{started}}; εργασίες που δεν μπόρεσαν να ξεκινήσουν: {{failed}}. {{errors}}", // Tasks started: {{started}}; tasks that could not start: {{failed}}. {{errors}}
  "schedule.started_one": "Ξεκίνησε αμέσως {{count}} εργασία", // Started {{count}} task immediately
  "schedule.started_other": "Ξεκίνησαν αμέσως {{count}} εργασίες", // Started {{count}} tasks immediately
  "schedule.scheduleError": "Προγραμματισμός #{{id}}: {{message}}", // Schedule #{{id}}: {{message}}
  "schedule.bulkStartedWithErrors": "Εργασίες που ξεκίνησαν: {{started}}; ενέργειες που δεν ολοκληρώθηκαν: {{failed}}. {{errors}}", // Tasks started: {{started}}; incomplete operations: {{failed}}. {{errors}}
  "schedule.confirmBulkDelete_one": "Διαγραφή {{count}} επιλεγμένου προγραμματισμού;", // Delete {{count}} selected schedule?
  "schedule.confirmBulkDelete_other": "Διαγραφή {{count}} επιλεγμένων προγραμματισμών;", // Delete {{count}} selected schedules?
  "schedule.deletedWithErrors": "Προγραμματισμοί που διαγράφηκαν: {{deleted}}; προγραμματισμοί που δεν μπόρεσαν να διαγραφούν: {{failed}}", // Schedules deleted: {{deleted}}; schedules that could not be deleted: {{failed}}
  "schedule.deleted_one": "Διαγράφηκε {{count}} προγραμματισμός", // Deleted {{count}} schedule
  "schedule.deleted_other": "Διαγράφηκαν {{count}} προγραμματισμοί", // Deleted {{count}} schedules
  "schedule.rows_one": "{{count}} γραμμή", // {{count}} row
  "schedule.rows_other": "{{count}} γραμμές", // {{count}} rows
  "schedule.total_one": "{{count}} καταγραφή", // {{count}} record
  "schedule.total_other": "{{count}} καταγραφές", // {{count}} records
  "schedule.selectedSchedules_one": "{{count}} επιλεγμένος προγραμματισμός", // {{count}} schedule selected
  "schedule.selectedSchedules_other": "{{count}} επιλεγμένοι προγραμματισμοί", // {{count}} schedules selected
  "schedule.selectSchedule": "Επιλογή προγραμματισμού {{name}}", // Select schedule {{name}}
  "schedule.nextWindow": "Επόμενο: {{time}}", // Next: {{time}}
  "schedule.lastRun": "Τελευταία εκτέλεση: {{time}}", // Last run: {{time}}
  "schedule.lastTransition": "Τελευταία αλλαγή: {{time}}", // Last change: {{time}}
  "schedule.page": "Σελίδα {{page}} από {{totalPages}}", // Page {{page}} of {{totalPages}}
  "schedule.weekday.1": "Δευ", // Mon
  "schedule.weekday.2": "Τρι", // Tue
  "schedule.weekday.3": "Τετ", // Wed
  "schedule.weekday.4": "Πεμ", // Thu
  "schedule.weekday.5": "Παρ", // Fri
  "schedule.weekday.6": "Σαβ", // Sat
  "schedule.weekday.7": "Κυρ", // Sun
  "schedule.status.waiting": "Σε αναμονή", // Pending
  "schedule.status.running": "Ενεργή", // Active
  "schedule.status.outside": "Εκτός ωρών", // Off-hours
  "schedule.status.completed": "Ολοκληρώθηκε", // Completed
  "schedule.status.error": "Σφάλμα", // Error
  "schedule.status.paused": "Σε παύση", // Paused
  "schedule.statusHint.running": "Βρίσκεται αυτή τη στιγμή εντός του προγραμματισμένου χρονικού διαστήματος· οι συνδεδεμένες εργασίες εκτελούνται", // Currently inside the scheduled time range; linked tasks are running
  "schedule.statusHint.waiting": "Είναι ενεργοποιημένος και περιμένει την πρώτη προγραμματισμένη εκτέλεσή του", // Enabled and waiting for its first scheduled run
  "schedule.statusHint.outside": "Έχει εκτελεστεί στο παρελθόν· βρίσκεται εκτός των προγραμματισμένων ωρών και περιμένει την επόμενη εκτέλεση", // Previously ran; currently outside the scheduled hours and waiting for the next run
  "schedule.statusHint.paused": "Απενεργοποιήθηκε χειροκίνητα· δεν θα εκτελείται αυτόματα", // Manually disabled; will not run automatically
  "schedule.statusHint.completed": "Ο προγραμματισμός μίας φοράς ολοκληρώθηκε και δεν θα επαναληφθεί", // One-time schedule has finished and will not repeat
  "schedule.statusHint.error": "Αποτυχία αυτόματης εκκίνησης ή παύσης μιας συνδεδεμένης εργασίας", // Failed to start or pause a linked task automatically
  "schedule.history.running": "Ο προγραμματισμός είναι ενεργός", // Schedule active
  "schedule.history.outside": "Ο προγραμματισμός τερμάτισε", // Schedule ended
  "schedule.history.completed": "Ο προγραμματισμός ολοκληρώθηκε", // Schedule completed
  "schedule.history.waiting": "Σε αναμονή πρώτης εκτέλεσης", // Pending first run
  "schedule.history.paused": "Ο προγραμματισμός είναι σε παύση", // Schedule paused
  "schedule.history.resume": "Η εργασία συνεχίστηκε", // Task resumed
  "schedule.history.pause": "Η εργασία τέθηκε σε παύση", // Task paused
  "schedule.history.error": "Σφάλμα εκτέλεσης", // Execution error
  "schedule.field.end_date": "Ημερομηνία λήξης", // End date
  "schedule.field.run_date": "Ημερομηνία έναρξης", // Start date
  "schedule.field.start_time": "Ώρα έναρξης", // Start time
  "schedule.field.end_time": "Ώρα λήξης", // End time
  "schedule.field.weekdays": "Ημέρες εβδομάδας", // Weekdays
  "schedule.field.timezone_mode": "Ζώνη ώρας", // Time zone
  "schedule.field.schedule_type": "Κανόνας", // Rule
  "schedule.runtime.invalidId": "Μη έγκυρο ID προγραμματισμού", // Invalid schedule ID
  "schedule.runtime.notFound": "Ο προγραμματισμός δεν βρέθηκε", // Schedule not found
  "schedule.runtime.cannotStart": "Δεν ήταν δυνατή η εκκίνηση του προγραμματισμού", // Could not start schedule
  "schedule.runtime.nameRequired": "Το όνομα προγραμματισμού είναι υποχρεωτικό", // Schedule name is required
  "schedule.runtime.timezoneRequired": "Επιλέξτε την ώρα Πεκίνου ή τη ζώνη ώρας του συστήματος", // Choose Beijing time or the system time zone
  "schedule.runtime.ruleRequired": "Επιλέξτε έναν προγραμματισμό μίας φοράς ή εβδομαδιαίο", // Choose a one-time or weekly schedule
  "schedule.runtime.startTimeInvalid": "Μη έγκυρη ώρα έναρξης. Χρησιμοποιήστε τη μορφή HH:MM", // Invalid start time. Use HH:MM
  "schedule.runtime.endTimeInvalid": "Μη έγκυρη ώρα λήξης. Χρησιμοποιήστε τη μορφή HH:MM", // Invalid end time. Use HH:MM
  "schedule.runtime.startDateInvalid": "Μη έγκυρη ημερομηνία έναρξης", // Invalid start date
  "schedule.runtime.endDateInvalid": "Μη έγκυρη ημερομηνία λήξης", // Invalid end date
  "schedule.runtime.endDateBeforeStart": "Η ημερομηνία λήξης δεν μπορεί να είναι πριν από την ημερομηνία έναρξης", // End date cannot be before start date
  "schedule.runtime.endTimeBeforeStart": "Η ώρα λήξης πρέπει να είναι μετά την ώρα έναρξης της ίδιας ημέρας", // End time must be after start time on the same day
  "schedule.runtime.weekdaysInvalid": "Επιλέξτε κάθε ημέρα εβδομάδας μία φορά, από Δευτέρα έως Κυριακή", // Choose each weekday at most once, from Monday to Sunday
  "schedule.runtime.weekdaysRequired": "Επιλέξτε τουλάχιστον μία ημέρα εβδομάδας", // Select at least one weekday
  "schedule.runtime.taskIdsInvalid": "Τα ID συνδεδεμένων εργασιών είναι μη έγκυρα ή διπλότυπα", // Linked task IDs are invalid or duplicated
  "schedule.runtime.tooManyTasks": "Επιλέξτε έως 100 εργασίες", // Select up to 100 tasks
  "schedule.runtime.taskIdInvalid": "Μη έγκυρο ID εργασίας", // Invalid task ID
  "schedule.runtime.manualRun": "Ξεκίνησε χειροκίνητα αμέσως", // Manually started immediately
  "schedule.runtime.stateFailed": "Δεν ήταν δυνατή η ανάγνωση της κατάστασης της εργασίας", // Could not read task state
  "schedule.runtime.manualPause": "Η χειροκίνητη παύση έχει προτεραιότητα", // Manual pause takes priority
  "schedule.runtime.runNow": "Εκτέλεση τώρα", // Run now
  "schedule.runtime.forceResume": "Εκτέλεση τώρα (συνέχιση ρητά των εργασιών σε χειροκίνητη παύση)", // Run now (explicitly resume manually paused tasks)
  "schedule.runtime.window": "Προγραμματισμένο παράθυρο", // Scheduled window
  "schedule.runtime.taskNotFound": "Η εργασία #{{id}} δεν βρέθηκε", // Task #{{id}} not found
  "schedule.runtime.taskMissing": "Η εργασία #{{id}} δεν υπάρχει", // Task #{{id}} does not exist
  "schedule.runtime.taskEnded": "Η εργασία #{{id}} έχει τερματίσει και δεν μπορεί να εκτελεστεί αμέσως", // Task #{{id}} has ended and cannot run immediately
  "schedule.runtime.taskStateFailed": "Δεν ήταν δυνατή η ανάγνωση της κατάστασης της εργασίας #{{id}}", // Could not read the state of task #{{id}}
  "schedule.runtime.taskManualPause": "Η εργασία #{{id}} τέθηκε σε χειροκίνητη παύση και δεν μπορεί να συνεχιστεί από τον προγραμματισμό", // Task #{{id}} was paused manually and cannot be resumed by the schedule
  "schedule.runtime.taskError": "Εργασία #{{id}}: {{message}}", // Task #{{id}}: {{message}}
  "schedule.runtime.demoNoExecution": "Η λειτουργία επίδειξης δεν εκτελεί προγραμματισμούς. Εκτελέστε αυτόν τον προγραμματισμό σε εγκατεστημένη εγκατάσταση.", // Demo mode does not execute schedules. Run this schedule in a deployed instance.
  "schedule.proxy": "Proxy εξόδου / Δεξαμενή proxy", // Egress Proxy / Proxy Pool
  "schedule.proxyInherit": "Διατήρηση του proxy εργασίας / global (χωρίς αντικατάσταση)", // Keep task / global proxy (do not override)
  "schedule.proxyHelp": "Όταν οριστεί σε direct, pool ή συγκεκριμένο proxy, οι συνδεδεμένες εργασίες εφαρμόζουν αυτόματα αυτή τη διαδρομή κατά την αποθήκευση και όταν εκτελείται ο προγραμματισμός.", // When set to direct, proxy pool, or specific proxy, bound tasks automatically apply this route on save and when the schedule runs.
  "schedule.calendar.searchEvents": "Αναζήτηση προγραμματισμών, σημειώσεων ή ID εργασιών…", // Search schedules, remarks, or task IDs…
  "schedule.calendar.today": "Σήμερα", // Today
  "schedule.calendar.view.day": "Ημέρα", // Day
  "schedule.calendar.view.week": "Εβδομάδα", // Week
  "schedule.calendar.view.month": "Μήνας", // Month
  "schedule.calendar.view.list": "Ατζέντα", // Agenda
  "schedule.calendar.view.year": "Έτος", // Year
  "schedule.calendar.allDay": "Ολόκληρη η ημέρα", // All day
  "schedule.calendar.filters": "Φιλτράρισμα ανά κατάσταση", // Filter by status
  "schedule.calendar.upNext": "Αμέσως επόμενο", // Up next
  "schedule.calendar.noUpcoming": "Δεν υπάρχουν επερχόμενοι προγραμματισμοί", // No upcoming schedules
  "schedule.calendar.clockMode": "Ρολόγιο ημερολογίου", // Calendar clock
  "schedule.calendar.clockServer": "Ώρα διακομιστή", // Server time
  "schedule.calendar.clockBeijing": "Πεκίνο (GMT+8)", // Beijing (GMT+8)
  "schedule.calendar.clockLocal": "Τοπική ώρα", // Local time
  "schedule.calendar.jumpDate": "Μετάβαση σε ημερομηνία", // Jump to date
  "schedule.calendar.duplicate": "Αντιγραφή", // Duplicate
  "schedule.calendar.duplicateSuffix": " (αντίγραφο)", //  (copy)
  "schedule.calendar.boundTasksCount": "{{count}} συνδεδεμένες εργασίες", // {{count}} linked tasks
  "schedule.calendar.boundTasksCount_one": "1 συνδεδεμένη εργασία", // 1 linked task
  "schedule.calendar.boundTasksCount_other": "{{count}} συνδεδεμένες εργασίες", // {{count}} linked tasks
  "schedule.calendar.noBoundTasks": "Δεν υπάρχουν συνδεδεμένες εργασίες", // No linked tasks
  "schedule.calendar.moreEvents": "+{{count}} ακόμη", // +{{count}} more
  "schedule.calendar.inMinutes": "σε {{count}}λ", // in {{count}}m
  "schedule.calendar.inHours": "σε {{count}}ώ", // in {{count}}h
  "schedule.calendar.inDays": "σε {{count}}η", // in {{count}}d
  "schedule.calendar.nowRunning": "Τώρα", // Now
  "schedule.calendar.dragUpdated": "Η ώρα του προγραμματισμού ενημερώθηκε", // Schedule time updated
  "schedule.calendar.dragHint": "Σύρετε για μετακίνηση · σύρετε την κάτω άκρη για αλλαγή μεγέθους", // Drag to move · drag bottom edge to resize
  "schedule.calendar.durationHours": "{{hours}}ώ", // {{hours}}h
  "schedule.calendar.durationHoursMinutes": "{{hours}}ώ {{minutes}}λ", // {{hours}}h {{minutes}}m
  "schedule.calendar.durationMinutes": "{{minutes}}λ", // {{minutes}}m
  "schedule.calendar.timelineToggle": "Χρονολόγιο εκτελέσεων", // Run timeline
  "schedule.calendar.prevMonth": "Προηγούμενος μήνας", // Previous month
  "schedule.calendar.nextMonth": "Επόμενος μήνας", // Next month
  "schedule.calendar.prevPeriod": "Προηγούμενη περίοδος", // Previous period
  "schedule.calendar.nextPeriod": "Επόμενη περίοδος", // Next period
  "schedule.calendar.selectAll": "Όλα", // All
  "schedule.calendar.continuousTag": "Συνεχής", // Continuous
  "schedule.calendar.weekdayShort.1": "Δ", // M
  "schedule.calendar.weekdayShort.2": "Τ", // T
  "schedule.calendar.weekdayShort.3": "Τ", // W
  "schedule.calendar.weekdayShort.4": "Π", // T
  "schedule.calendar.weekdayShort.5": "Π", // F
  "schedule.calendar.weekdayShort.6": "Σ", // S
  "schedule.calendar.weekdayShort.7": "Κ", // S
  "schedule.calendar.currentTimeTooltip": "Τρέχουσα ώρα {{time}}", // Current time {{time}}
  "schedule.calendar.dayEventCount": "{{count}} προγραμματισμοί αυτή την ημέρα", // {{count}} schedule(s) on this day
  "schedule.calendar.allDayShort": "Ολόκληρη ημέρα", // All day
  "schedule.calendar.yearPickerHint": "Κάντε κλικ για αλλαγή έτους / μήνα", // Click to switch year / month
  "schedule.calendar.swipeHint": "Σύρετε αριστερά/δεξιά για πλοήγηση", // Swipe left/right to navigate
  "schedule.calendar.monthSchedulesCount": "{{count}}", // {{count}}
  "schedule.calendar.prevYear": "Προηγούμενο έτος", // Previous year
  "schedule.calendar.nextYear": "Επόμενο έτος", // Next year
  "schedule.month.laneTitle": "Λωρίδες προγραμματισμών", // Schedule lanes
  "schedule.month.laneHint": "Κάντε κλικ στην ημερομηνία για προβολή Ημέρας · Κάντε κλικ στο μπλοκ για λεπτομέρειες", // Click date for Day view · Click block for details
  "schedule.month.cadenceOnce": "Μία φορά", // Once
  "schedule.month.cadenceDaily": "Καθημερινά", // Daily
  "schedule.month.cadenceWeekdays": "Ημέρες εβδομάδας", // Weekdays
  "schedule.month.cadenceWeekends": "Σαββατοκύριακα", // Weekends
  "schedule.month.cadenceWeekly": "Εβδομαδιαία", // Weekly
  "schedule.month.runDays": "{{count}}η", // {{count}}d
  "schedule.month.inactiveGroup": "Δεν υπάρχουν εκτελέσεις αυτόν τον μήνα ({{count}})", // No runs this month ({{count}})
  "schedule.month.empty": "Κανένας προγραμματισμός δεν ταιριάζει με τα τρέχοντα φίλτρα", // No schedules match the current filters
  "schedule.month.footerSummary": "{{active}} ενεργοί προγραμματισμοί · {{runs}} εκτελέσεις αυτόν τον μήνα", // {{active}} active schedules · {{runs}} runs this month
  "schedule.month.createAtDay": "Δημιουργία προγραμματισμού στις {{date}}", // Create schedule on {{date}}
  "schedule.month.overnight": "Διανυκτέριο", // Overnight
  "schedule.month.sortLabel": "Σειρά ταξινόμησης", // Sort order
  "schedule.month.sortByTime": "Ανά ώρα", // By time
  "schedule.month.sortByPriority": "Ανά προτεραιότητα", // By priority
  "schedule.year.dayEmpty": "Δεν υπάρχουν προγραμματισμοί αυτή την ημέρα", // No schedules on this day
  "schedule.year.openDayView": "Προβολή ημέρας", // Day view
  "schedule.year.openMonthView": "Προβολή μήνα", // Month view
  "schedule.year.quickCreate": "Νέος", // New
  "schedule.year.dayHint": "Κάντε κλικ για προεπισκόπηση της ημέρας · Κάντε διπλό κλικ για προβολή Ημέρας", // Click to preview day · Double-click for Day view
  "schedule.calendar.expandDetails": "Τραβήξτε προς τα κάτω ή κάντε κλικ για ανάπτυξη των λεπτομερειών", // Pull down or click to expand details
  "schedule.calendar.collapseDetails": "Τραβήξτε προς τα πάνω ή κάντε κλικ για σύμπτυξη των λεπτομερειών", // Pull up or click to collapse details
  "schedule.calendar.fullDetails": "Πλήρεις λεπτομέρειες", // Full details
  "schedule.calendar.collapseSidebar": "Σύμπτυξη πλαϊνής στήλης", // Collapse sidebar
  "schedule.calendar.expandSidebar": "Ανάπτυξη πλαϊνής στήλης", // Expand sidebar
};
