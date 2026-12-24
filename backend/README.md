# Terapi AI – backend (ASP.NET Core 10 + SQL Server)

The API for the Terapi AI mobile app (patients, psychologists, admin). The fastest way to run it is Docker: one command starts SQL Server and the API, creates the database and adds demo accounts.

## Run with Docker

**Needs:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running).

1. In this `backend` folder, copy the settings file and fill it in:
   ```bash
   cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
   ```
   - `SA_PASSWORD`: a strong password for the database (upper, lower, number, symbol).
   - `JWT_KEY`: 64+ random characters (the file shows a command to generate one).
   - `OPENAI_API_KEY`: optional, only for the "Chat AI" tab.
2. Start everything:
   ```bash
   docker compose up --build
   ```
   The first start downloads the images (a few minutes). When you see `Now listening on: http://0.0.0.0:5000`, it is ready.
3. Check it: open <http://localhost:5000/swagger> (or your `API_PORT`).

Stop with `Ctrl+C`, or `docker compose down`. Data stays in Docker volumes; `docker compose down -v` deletes the database and uploads and starts fresh next time.

### Demo accounts (created on the first start)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@demo.local` | `Demo-Pass-2026!` (or `DEMO_PASSWORD` from `.env`) |
| Psychologist | `psychologist@demo.local` | same |
| Patient | `patient@demo.local` | same (already linked to the demo psychologist) |

New patients can also sign up in the app. Demo accounts are only created when the database has no users; set `SEED_DEMO_DATA=false` to skip them.

## Connect the mobile app

The app is the Expo (SDK 54) project in the folder above this one. Expo does not run in Docker; run it on your computer:

1. Find your computer's local IP address (Windows: `ipconfig` → "IPv4 Address" under Wi-Fi; macOS: `ipconfig getifaddr en0`).
2. In the app folder (one level up) create `.env.local`:
   ```
   EXPO_PUBLIC_API_BASE_URL=http://YOUR_IP:5000/api
   ```
3. `npm install`, then `npx expo start -c`, and scan the QR code with **Expo Go** (phone and computer on the same Wi-Fi).

If the phone cannot reach the API: allow port 5000 in the computer's firewall, and avoid public Wi-Fi that blocks devices from talking to each other (a phone hotspot works).

## Run without Docker (Windows, SQL Server Express)

1. Install the .NET 10 SDK and SQL Server Express; `appsettings.Development.json` points to `.\SQLEXPRESS`.
2. Secrets (never in the repo):
   ```bash
   dotnet user-secrets set "Jwt:Key" "<64+ random characters>"
   dotnet user-secrets set "OpenAI:ApiKey" "<optional>"
   ```
3. Create the database: `dotnet ef database update` (needs `dotnet tool install --global dotnet-ef`).
4. Run: `dotnet run --launch-profile http` (listens on port 5000).

## Notes

- `ASPNETCORE_ENVIRONMENT=Development` in Docker enables Swagger and the `/api/Test/*` helpers. Use Production settings (and HTTPS behind a proxy) for anything real.
- Uploaded exercise media is stored in the `uploads` volume (`wwwroot/uploads`).
- Known issues and planned work: see `../docs/logic-issues.md` and `../docs/features-later.md`.
- Ports already in use? Set `API_PORT` and `DB_PORT` in `.env` (the app then uses `http://YOUR_IP:API_PORT/api`).
