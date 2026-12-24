# Terapi AI – mobile app (React Native / Expo)

A mental-wellbeing app with three roles: **patients** (daily check-in, planning, journal, exercises, chat), **psychologists** (patients, sessions, notes) and an **admin** (accounts and content). This folder is the mobile app; the API (ASP.NET Core + SQL Server, run with Docker) is in the `backend/` folder.

> A development project, not a medical device. Check-ins and the AI chat are not a diagnosis or a replacement for professional care.

## Quick start

You need: **Docker Desktop**, **Node.js 20+**, and a phone with **Expo Go** (SDK 54) on the same Wi-Fi as your computer.

1. **Start the backend:** `cd backend`, copy `.env.example` to `.env`, fill in the two secrets, run `docker compose up --build`. Details in `backend/README.md`.
2. **Point the app at your computer.** Here, copy `.env.example` to `.env.local` and set your computer's local IP:
   ```dotenv
   EXPO_PUBLIC_API_BASE_URL=http://YOUR_COMPUTER_IP:5000/api
   ```
   Windows: `ipconfig` → "IPv4 Address" under Wi-Fi. macOS: `ipconfig getifaddr en0`. Android emulator: `http://10.0.2.2:5000/api`.
3. **Run the app:**
   ```bash
   npm install
   npx expo start -c
   ```
   Scan the QR code with Expo Go.
4. **Sign in** with a demo account (password `Demo-Pass-2026!`):

   | Role | Email |
   | --- | --- |
   | Patient | `patient@demo.local` |
   | Psychologist | `psychologist@demo.local` |
   | Admin | `admin@demo.local` |

   Or sign up as a new patient in the app.

**Phone can't connect?** Same Wi-Fi for phone and computer (public Wi-Fi often blocks this; a phone hotspot works), allow port 5000 in the computer's firewall, and restart with `npx expo start -c` after changing `.env.local`.

## Running on a phone

This is a **mobile app**: Docker only runs the server (API + database). The app itself runs on your phone, loaded from your computer.

```text
Phone (Expo Go)  ── Wi-Fi ──>  Computer: npx expo start      (sends the app code to the phone)
       │
       └──────────── Wi-Fi ──>  Computer: Docker → API :5000  (the app's data)
```

Phone and computer must be on the **same Wi-Fi**, and port **5000** must be allowed in the computer's firewall.

### Choose how to run it

| Option | Best for | Steps |
| --- | --- | --- |
| **Android phone + Expo Go** (recommended) | Quickest way to try it | Install Expo Go for **SDK 54** (see below), run `npx expo start -c`, scan the QR code |
| **Android emulator** | No phone, or Wi-Fi problems | Install Android Studio and create an emulator; set `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:5000/api`; run `npx expo start -c` and press `a` |
| **iPhone** | iOS testing | Needs Expo Go for SDK 54 (only possible while it is the current version) or a development build (see below) |
| **APK (installable app)** | Installing it like a real app, sharing it | Create a free Expo account, run `npx eas-cli init`, set the API address in `.env.local`, then `npx eas-cli build -p android --profile preview` and install the APK |

### Important: the Expo Go version

This project uses **Expo SDK 54**. Expo Go from the Play Store / App Store only supports the **newest** SDK, so it may say *"Project is incompatible with this version of Expo Go"*.

- **Android:** install the Expo Go version for SDK 54 from <https://expo.dev/go> (it offers older versions as an APK), or use the emulator, where Expo installs the right version for you.
- **iPhone:** older Expo Go versions cannot be installed. Use a development build (`npx eas-cli build -p ios --profile development`, needs an Apple developer account) or test on Android.
- **Long term:** upgrading the project to the current Expo SDK removes this problem.

### The API address is built in

The app reads `EXPO_PUBLIC_API_BASE_URL` when it starts with Expo, or when an APK is built. If your computer's IP changes (another Wi-Fi network), update `.env.local` and restart with `npx expo start -c`, or build the APK again.

## What the app does

### Patient
- **Home**: daily check-in card, plan-of-the-day card, next session, self-care exercises, quick tools.
- **Daily check-in**: one question per step; result with feedback; **mood history** with a weekly chart and how planned days compare with others.
- **Plan your day**: a morning intention, up to five small steps, an evening reflection.
- **Journal**: private entries with mood and tags; each entry can be shared with the psychologist.
- **Mindfulness**: guided exercises (video, audio or YouTube), sessions and progress with a streak.
- **Sessions**: month calendar, session list and details.
- **Chats**: the therapist chat (real time) and an AI chat (needs an OpenAI key in the backend).
- **Find a psychologist**: ask the clinic for a psychologist; **Crisis help** screen; notifications; profile with password change.

### Psychologist
- **Home** with today's sessions, the next session and quick numbers.
- **Patients / messages**: conversations, groups, add a patient by email.
- **Patient details**: last check-in, next session, daily plans, shared journal, contact.
- **Calendar and sessions**: book with a recommended length, reschedule, cancel with a reason, start/complete with a live stopwatch, mark as missed.
- **Session notes**: per session or general, drafts and locking.
- **Content**: edit the daily check-in questions, create mindfulness exercises; a public profile for patients.

### Admin
- Overview, **users** (assign a psychologist, edit, deactivate, reset password), **add psychologists**, **psychologist requests**, exercise publishing and an **activity log**. Admins do not see clinical data.

## Tech

| Part | Technology |
| --- | --- |
| App | Expo SDK 54, React Native 0.81, React 19, TypeScript |
| Navigation | React Navigation (native stack, bottom tabs) |
| Data | Axios with JWT + refresh token, Expo SecureStore |
| Real time | Microsoft SignalR client |
| UI | Shared theme and components, react-native-calendars, charts, expo-av |
| Backend (`backend/`) | ASP.NET Core 10, Identity/JWT, EF Core, SQL Server, SignalR, Docker |

## Folder structure

```text
src/
  api/            API clients (auth, admin, care, notes, day plans, journal, …)
  components/     Shared UI (cards, chips, calendar, home, chat, notes, …)
  hooks/          Data hooks (day plan, appointments, keyboard handling, …)
  navigation/     Router, stacks and tabs per role, route types
  screens/        auth, patient, psychologist, admin, chat, journal, mindfulness, moodFeature, profile
  styles/         Theme (colours, spacing, fonts)
  utils/          Dates, appointment helpers
backend/          ASP.NET Core API, Dockerfile, docker-compose.yml (see backend/README.md)
docs/             logic-issues.md (known problems and fixes), features-later.md (planned work)
assets/           Icons and images
```

## Notes

- Type check: `npx tsc --noEmit` (a few older type errors are known).
- `.env.local` is only for the API address. `EXPO_PUBLIC_` values end up inside the app, so never put secrets there.
- Known issues and planned features: see `docs/`.
