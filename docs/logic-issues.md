# Terapi AI – logic problems found

Last checked: 24 Dec 2026 (app branch `dev`, backend branch `feature/patient-features`).

These are behaviour bugs and gaps in the rules of the app, not styling. **Severity**: High = a feature does not work or data/privacy is at risk · Medium = wrong result in some cases · Low = edge case or clean-up. **Status**: Open / Fixed (with where).

---

## 1. Appointments and patients

| # | Severity | Problem | Effect | Suggested fix | Status |
| --- | --- | --- | --- | --- | --- |
| A1 | High | A patient only counts as "your patient" when an appointment already links them (`PatientRepository.GetPatientsByPsychologistAsync`). The booking screen chooses from that same list. | A brand-new patient can never be booked: you need an appointment to appear in the list, and you need to be in the list to get an appointment. | Store the assignment explicitly (e.g. `PsychologistId` on `Patient`, or an approved `PsychologistRequest`) and use it for "my patients", the chat link and access checks. | Fixed: `Patient.AssignedPsychologistId` (migration `PatientAssignedPsychologist`, existing patients back-filled), `POST /api/patients/assign` by email, "Add patient" in the patient list |
| A2 | High | Appointment details calls `GET /Appointment/{id}/details` and `PUT /Appointment/{id}/check-in`, `/complete`, `/no-show`. None of these endpoints exist in `AppointmentController`. | Buttons fail silently (only a console log). Sessions can never become **Completed** or **No-show**, so every past session stays "Scheduled" forever (wrong counts on dashboards, wrong "past" lists). | Add the status endpoints (owner psychologist only, allowed transitions: Scheduled → Completed / NoShow, not in the future) and show errors in the app. | Fixed: `/details`, `/check-in`, `/complete`, `/no-show` added with time rules; new status `InProgress` (4); app shows the error message |
| A3 | High | `CreateAppointmentScreen` reads `/patients/my-patients` as `patientId` / `fullName`, but the API returns `id` / `name`. | Patient names in the picker are empty and the chosen patient id is `undefined`, so creating an appointment fails. | Read `id ?? patientId` and `name ?? fullName`. | Fixed in the app (calendar work, 24 Dec) |
| A4 | Medium | The backend accepts appointments in the past (no check against "now" in `AppointmentService.CreateAsync` / update). | A session can be booked yesterday by mistake, and it immediately counts as "missed"/past. | Reject start times in the past on the server; the calendar now hides "New session" on past days. | Fixed: server refuses past start times on create and reschedule |
| A5 | Medium | Overlap check (`HasOverlappingAppointmentAsync`) counts Completed and No-show sessions, and on **update** it may collide with the appointment itself. | Rebooking a slot that was a no-show is refused; moving a session by a few minutes may be refused. | Only count Scheduled sessions and exclude the appointment being edited. | Partly fixed: reschedule now ignores the session itself and only counts Scheduled ones; create still counts Completed/No-show |
| A6 | Medium | Psychologist calendar tapped on a Completed / Cancelled / No-show session showed "Not available" instead of opening it. | Notes cannot be written or read for a finished session from the calendar. | Always open the details; only the actions depend on the status. | Fixed in the new calendar |
| A7 | Medium | Old calendar used `new Date().toISOString()` for "today". | Between 00:00 and 01:00 (Albania, UTC+1) "today" is yesterday. | Use the local date (`localDateKey`). | Fixed in the new calendar |
| A8 | Low | `AppointmentDetailsScreen` has `const isAdmin = true; // TEMP`. | Every psychologist sees admin-only note actions. | Read the role. | Fixed: the notes API only returns the psychologist's own notes and checks ownership on delete |
| A10 | High | `NotesController` read the user id from the NameIdentifier claim, which holds the **email** in these tokens. | Notes calls could fail with a server error. | Read the `uid` claim like the other controllers. | Fixed |
| A11 | Low | `ChatService.GetOrCreateSessionAsync` stores **user ids** in `ChatSession.PatientId` / `PsychologistId`, which hold patient / psychologist ids. | Not called anywhere today; would create broken chats if used. | Map user ids to patient / psychologist ids first. | Open |
| A12 | Medium | The booking screen sent a duration and a description, but the server ignores both (every session is 50 minutes, nothing stores the description), and an existing session could only be moved to another time on the **same day**. | The psychologist believed a 30-minute session or a description was saved. | Store duration (and an optional note) on `Appointment` if needed; until then the app shows the fixed 50 minutes and can move a session to any future day. | Fixed: length is chosen per session (50 min recommended, 15–180 allowed) and stored as the planned end; real start/end are recorded (`StartedAt`/`EndedAt`, migration `AppointmentActualTimes`) and shown with a live stopwatch. Description still not stored. |
| A9 | Low | Cancelling uses `DELETE` with a JSON body (reason). Some proxies/clients drop bodies on DELETE. | Reason may be lost behind a proxy. | Use `POST /Appointment/{id}/cancel`. | Open |

## 2. Roles and access

| # | Severity | Problem | Effect | Suggested fix | Status |
| --- | --- | --- | --- | --- | --- |
| R1 | High | `NotesController` lets any psychologist read any patient's notes. | Privacy breach between psychologists. | Same link check as mood/day plans (`IsPatientLinkedToPsychologistAsync`). | Fixed: notes need the patient to be linked to the psychologist, only own notes are returned, appointment must be own and match the patient |
| R2 | Medium | Admins can read mood history, day plans and shared journal entries of every patient. | An administrator sees clinical data they do not need. | Keep admin to accounts and content; remove admin from clinical endpoints. | Fixed: mood history, day plans, shared journal, patient details and notes are psychologist-only; admins use `/api/admin` (accounts only) |
| R3 | Low | Role `Director` exists in `UserType` but the app has no screens for it. | A Director login would land on nothing. | Remove it or define it (e.g. anonymous statistics). | Open: no Director screens; decide to remove or define (anonymous statistics) |
| R4 | Low | Identity role tables are empty; the role lives in `AspNetUsers.UserType`. `[Authorize(Roles=…)]` works only because the token carries `UserType`. | `UserManager.GetRolesAsync` returns nothing (already worked around in `/Account/me`). | Either use Identity roles everywhere or document `UserType` as the source. | Open |
| R6 | High | Sign-up (`PostRegister`) created the login but never the `Patient` profile. | New patients could not check in, write a journal, plan their day, be added by a psychologist or booked. Existing accounts created this way were affected. | Create the profile on sign-up; create missing ones. | Fixed (sign-up creates it; missing profiles were created for existing accounts) |
| R7 | Medium | Sign-up crashed on a one-word name (`names[1]`). | "Ana" could not register (server error). | Last name empty when only one word is given. | Fixed |
| R8 | High | The token refresh endpoint printed the user's access and refresh tokens to the server log. | Anyone with the logs could take over sessions. | Never log tokens. | Fixed |
| R9 | High | `POST /api/Test/set-role` changed a user's role without creating the matching profile. | A patient turned into a psychologist this way had a broken account. | Remove; admins create psychologists properly. | Fixed (removed) |
| R10 | Medium | No way to deactivate an account; login ignored it anyway. | A psychologist who leaves keeps access to patients. | Admin deactivate/activate (lockout); login and token refresh refuse locked accounts. | Fixed |
| R11 | Medium | Deactivating ends refresh, but an access token already issued stays valid until it expires (10 min). | Up to 10 minutes of access after deactivation. | Check the account on each request, or keep tokens short (they are). | Open (accepted for now) |
| R12 | Medium | No "forgot password" for anyone; psychologist accounts could only be made in the database. | Locked-out users need a developer. | Admin creates psychologists and resets passwords to a temporary one. Self-service reset by email is still missing. | Partly fixed: admin creates psychologists and resets passwords; everyone can change their password in Profile. Self-service reset by email still Open |
| R13 | Low | Users get a temporary password but are not forced to change it. | Temporary passwords stay in use. | Add "change password" in Profile and require it after a reset. | Fixed: `MustChangePassword` (migration `UserMustChangePassword`) is set on new psychologist accounts and after a reset; the app shows only "Choose a new password" until it is changed |
| R14 | Low | A psychologist who adds a patient by email does not close that patient's open "find a psychologist" request. | The admin still sees the request as waiting. | Mark open requests Approved when a patient gets assigned any other way. | Open |
| R15 | Medium | Password rules allowed 5-character passwords with no other requirements. | Weak passwords for accounts with health data. | Minimum 8 characters on the server (the change-password screen asks for more). | Fixed (8); stronger server rules Open |
| R16 | Low | A developer machine IP address was hard-coded as an accepted token issuer/audience in `Program.cs`. | Machine address in code. | Use only `Jwt:Issuer` / `Jwt:Audience` from config. | Fixed |
| R5 | Medium | Debug endpoints (`debug-token`, `debug-claims`) and `AllowAnyOrigin` CORS. | Information leak / easier attacks. | Development only; restrict CORS. | Partly fixed: `TestController` is Development-only and `set-role` is removed; `debug-token`/`debug-claims` and CORS still Open |
## 3. Dates and times

| # | Severity | Problem | Effect | Suggested fix | Status |
| --- | --- | --- | --- | --- | --- |
| D1 | Medium | The API sends UTC times without `Z` (chat, notifications). | Read as local time → shown 1 h off. | App works around it with `parseServerTime`; fix at the source with a UTC JSON converter. | Worked around in the app |
| D2 | Medium | Appointment times are stored as local wall-clock time without a time zone, while other tables use UTC. | Mixed rules; breaks if the server or a phone runs in another time zone. | Store UTC (or `DateTimeOffset`) everywhere and convert in the app. | Open |
| D3 | Low | Day plans are matched to mood check-ins by the **UTC** date. | A check-in between 00:00 and 01:00 counts for the day before. | Save the patient's local date with the check-in. | Open |

## 4. Patient features

| # | Severity | Problem | Effect | Suggested fix | Status |
| --- | --- | --- | --- | --- | --- |
| P1 | Medium | Journal "Delete" is a soft delete (`IsDeleted = 1`); the text stays in the database. | The patient believes the entry is gone; privacy expectations / GDPR "right to erasure". | Hard-delete journal entries (or purge soft-deleted ones after N days) and say so in the privacy notice. | Open |
| P2 | Low | The patient's "Therapist" button opens the **first** chat session returned. | A patient with more than one session (e.g. changed psychologist) may open the old one. | Return / pick the session with the current psychologist. | Open |
| P3 | Low | Home "updates already shown" list is stored per phone, not per user. | On a shared phone a second user may miss a popup. | Key the stored list by user id. | Open |
| P4 | Low | Chat AI keeps one session forever. | The conversation grows without limit; no "new conversation". | Allow starting a new session / clearing history. | Open |

## 5. App infrastructure

| # | Severity | Problem | Effect | Suggested fix | Status |
| --- | --- | --- | --- | --- | --- |
| I1 | High | Presence (SignalR) starts once at app launch, before login, and never reconnects. | Online dots are wrong; red "Error: Connec…" toast in development. | Start after login, stop on logout, reconnect automatically. | Open |
| I2 | Low | `AppRouter` polls SecureStore every 500 ms for the role. | Small constant battery/CPU cost. | Use an auth context that changes on login/logout. | Open |
| I3 | Low | 14 TypeScript errors (old files: `fakeChat.ts`, `TherapistChat` route typing, `AppointmentListScreen` `NavProps`, `BackButton`). | Type checking cannot catch new mistakes in those files. | Fix the types. | Open |
