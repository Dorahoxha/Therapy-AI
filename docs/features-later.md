# Terapi AI – features and fixes for later

Last updated: 24 Dec 2026

Things that were found or postponed while redesigning the patient app. Priority: **P1** = before anyone outside the team uses the app, **P2** = soon, **P3** = nice to have.

---

## 1. Notifications and reminders

| Priority | Item | Notes |
| --- | --- | --- |
| P2 | Install `expo-notifications` | `npx expo install expo-notifications`. Ask for permission after login, not at app start. |
| P2 | Morning reminder to plan the day | Local notification, e.g. 08:30. Opens Plan Day. Skip if today's intention is already set. |
| P2 | Evening reflection reminder | Local notification at 20:00 if today has a plan and no evening rating. Uses `EVENING_HOUR` in `src/constants/dayPlan.ts`. |
| P2 | Appointment reminders | Local notification the day before and 1 hour before a session (from `GET /Appointment/GetPatientAppointments`). Cancel/reschedule them when the appointment changes. |
| P3 | Real push from the backend | Store each device's Expo push token on the server; send on new chat message, reschedule, cancellation. Needs a dev build (push does not work fully in Expo Go). |
| P3 | Reminder settings in Profile | On/off and time for morning, evening and appointment reminders. |

---

## 2. Daily plan and routine

| Priority | Item | Notes |
| --- | --- | --- |
| P2 | Store the check-in's local date | Mood score is matched to a day plan by the **UTC** date, so a check-in between 00:00 and 01:00 local counts for the day before. Save the patient's local date with the result. |
| P3 | Psychologist-suggested steps | Psychologist adds a step (e.g. "Walk 15 min") that appears in the patient's plan. Needs a field on the step: `suggestedBy`. |
| P3 | Journal attachments | The `JournalAttachments` table exists (image/audio). Needs upload endpoints + a picker in `JournalEntryScreen`. |
| P3 | Journal reminders | Optional "write a few lines" reminder in the evening (see section 1). |
| P3 | Journal on the psychologist side | Shared entries are reachable from Patient details → Daily plans → "Journal". Give it its own entry point when the psychologist screens are redesigned. |
| P3 | Multi-day programs | "Day 1, Day 2…" as a sequence of Mindfulness exercises that unlock one per day, content uploaded by the psychologist. |
| P2 | Replace `expo-av` with `expo-video` | `expo-av` is deprecated in SDK 54 and removed in SDK 55. Used by the in-app player in `MindfulnessExerciseDetailsScreen.tsx` (uploaded files). |
| P2 | Own exercise content | The 3 demo exercises link to YouTube (UCLA Health, NHS inform, University of Georgia). Replace or add content recorded by the clinic's psychologists, reviewed clinically, later also in Albanian. |
| P3 | Play YouTube inside the app | YouTube exercises open in the YouTube app, so completion is marked by the patient ("I'm done"). An embedded player (e.g. `react-native-youtube-iframe`) would keep them in the app. |

---

## 3. Backend and data

| Priority | Item | Notes |
| --- | --- | --- |
| P1 | Fix presence (SignalR) connection | `PresenceProvider` starts once at app launch, probably before login, and never reconnects. Start it after login, stop it on logout. Shows a red "Error: Connec…" toast in dev. |
| P2 | Send dates with time zone | The API returns UTC times without `Z` (chat, notifications). The app works around it with `parseServerTime` in `src/utils/dates.ts`. Fix at the source: `DateTimeKind.Utc` / a JSON converter. |
| P2 | End time in patient appointments | `AppointmentCalendarDto` has no `EndTime`, so the session page shows only the start time. |
| P2 | Mark-all-read endpoint for notifications | The app marks them one by one (`POST /notifications/{id}/read` per item). |
| P3 | Return notification enums as names | `notificationType` / `severity` may come as numbers or names; the app handles both. Pick one. |
| P3 | Unread count per therapist chat | For a "Therapist" row with a badge on Home. |

---

## 4. Security

| Priority | Item | Notes |
| --- | --- | --- |
| P1 | `NotesController` ownership check | Any psychologist can read any patient's notes. Check the patient is linked to that psychologist (same as `IsPatientLinkedToPsychologistAsync`). |
| P1 | Remove `debug-token` / `debug-claims` endpoints | Or keep them only in Development. |
| P1 | Restrict CORS | Currently `AllowAnyOrigin`. |
| P2 | Two-factor authentication (MFA) | Shown greyed out in Profile → Security ("Coming soon"). Use ASP.NET Identity's authenticator-app support (TOTP: `GenerateTwoFactorTokenAsync` / `VerifyTwoFactorTokenAsync`), a QR code to set it up, recovery codes, and a second step in sign-in. Strongly advised for psychologists and admins, who see patient data. |
| P1 | Set a new OpenAI key | The old key was revoked. `dotnet user-secrets set "OpenAI:ApiKey" "<key>"`. Chat AI fails until then. |
| P2 | Hardcoded `UseUrls("http://0.0.0.0:5000")` | Move to configuration so the port can change per environment. |
| P2 | `AppointmentDetailsScreen` has `isAdmin = true // TEMP` | Psychologist side; remove before release. |

---

## 5. App quality and platform

| Priority | Item | Notes |
| --- | --- | --- |
| P1 | Test on several phones and an iPhone | Small Android, large Android, iPhone 16/18. Keyboard handling (`useKeyboardOverlap`) is only verified on Android. |
| P2 | Splash waits up to 10 s | Cut to ~2 s unless something is loading. |
| P2 | Fix the 15 existing TypeScript errors | `fakeChat.ts`, `TherapistChat` route typing in the stacks, `AppointmentListScreen` `NavProps`, `PsychHomeScreen` line 507, `BackButton` import. |
| P3 | `s()` scaling on wide phones | `react-native-size-matters` makes text large on wide screens; consider capping. |
| P3 | Dynamic Type / font scaling | Check the screens with large system font sizes. |
| P3 | Remove unused files | `ExercisesScreen.tsx` (placeholder), `PatientStack.tsx` (appears unused), `screens/patient/CalendarScreen.tsx` (old shared calendar, replaced by `PatientCalendarScreen` and `PsychCalendarScreen`), `BackToRoutineButton`, `MainPageCards` if no longer used. |

---

## 6. Psychologist and admin side

Still in the old style and partly in Albanian. Redo with the shared theme (`src/styles/theme.ts`, `src/components/ui`):

- Psychologist home (`PsychHomeScreen`), patient list, patient details (the new "Daily plans & reflections" bar sits on top of the old layout – check it does not cover the info pills).
- Psychologist calendar, appointment list, create/edit appointment, appointment details.
- Session notes, add/edit note.
- ~~Admin home and the mindfulness management screens.~~ Done (see 6b).

---

## 6b. Admin (built 24 Dec 2026)

**Built**: Home (overview: patients, psychologists, sessions this week, deactivated; "needs attention": patients without a psychologist, exercises waiting), Users (patients / psychologists / admins, search, filters, assign or move a patient to a psychologist, deactivate / reactivate, reset password to a temporary one), Add psychologist (shows the temporary password once), exercise review with a "Waiting" filter. Tabs: Home · Users · Profile. Admins see no clinical data. Removed: RoleTest screen, the admin AI chat tab, `set-role`.

| Priority | Item | Notes |
| --- | --- | --- |
| ~~P1~~ | ~~Change password in Profile (all roles)~~ | Done: Profile → Security → Change password; forced after a temporary password. |
| P1 | Self-service "forgot password" by email | Needs an email service (e.g. SendGrid / SMTP) and Identity reset tokens. |
| ~~P2~~ | ~~Audit log of admin actions~~ | Done: Admin → Activity log (assignments, deactivations, resets, edits, password changes, requests). |
| ~~P2~~ | ~~Patients request a psychologist~~ | Done: patient → Find a psychologist (choose one or "any"); admin → Requests (approve / decline with a message); both get notifications. Psychologist approval could come later. |
| ~~P2~~ | ~~Psychologist profile fields~~ | Done: psychologist → Profile → My public profile (bio, years, taking new patients); shown in Find a psychologist. Working hours (StartHour/EndHour/days) still unused. |
| ~~P2~~ | ~~Edit an account's name or email~~ | Done: Admin → Users → tap → Edit name or email (audited). |
| P3 | Admin accounts management | Create another admin; today only one admin exists. |
| P3 | Statistics without personal data | Check-ins per week, sessions completed/missed, exercise use (could be the "Director" role). |
| P3 | Export | CSV of sessions per psychologist for billing / reporting. |

## 7. Decisions and content needed

- **Crisis numbers**: confirm `EMERGENCY_NUMBER = "112"` for the release country and add approved helplines in `src/constants/crisis.ts` (`HELPLINES` is empty, so that section is hidden).
- **Language**: English everywhere for now. Albanian later = add translations (e.g. `i18next`) instead of hardcoded text.
- **Privacy text**: patients are told their psychologist sees plans and reflections. Add a proper privacy notice before release.
- **Profile pages still missing**: Privacy policy, Terms of use, Contact / help centre, and "Edit personal details" (name, emergency contact). They were dead menu rows, so they were removed from Profile until there is content and an endpoint.
- **Language switch**: Profile shows "Language: English" as information only; make it a real setting once translations exist.

---

## 8. Delivery

- Commit the uncommitted work on both repos (app on `dev`; backend on a feature branch, keeping the user's own csproj / `AccountController` / `Program.cs` edits as their own commit).
- ~~Docker setup~~: done (backend repo: `docker-compose.yml`, `.env.example`, README; auto-migrates and creates demo accounts). Not yet tested end to end on a machine with Docker running.
- Seed data for a demo: one psychologist, two patients, a few appointments, notifications, check-ins and day plans.
