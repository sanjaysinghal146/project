# AyurDiet 🌿

Cloud-based Practice Management & Nutrient Analysis Software for Ayurvedic dietitians — combines Ayurveda concepts (Dosha, Rasa, Virya, Vipaka) with modern nutrition metrics to generate personalized 7-day diet plans.

This is a two-part project:

| Folder      | What it is                                     | Tech                                           |
|-------------|-------------------------------------------------|-------------------------------------------------|
| `backend/`  | REST API — auth, patients, doctors, diet plans  | Java 21, Spring Boot 3.5, Spring Security, JWT, PostgreSQL |
| `frontend/` | Web app                                         | React 19, Vite, Tailwind CSS 4                  |

---

## ⚠️ Important — read this first

Your two uploaded ZIPs contained **two different copies of the backend**:

1. `ayur-diet-backend-main.zip` — a clean, environment-variable-driven Spring Boot API using PostgreSQL. This matches your production setup (Render + Neon.tech).
2. Inside `SIH-AYUR-DIET-main.zip` there was a second, older `webapp/` backend copy (an earlier hackathon-submission version) that used MySQL and had **real secrets hardcoded directly in `application.properties`** — a Gmail account + app password, and a live Gemini API key.

I used copy #1 as the backend for this cleaned-up project, since it's the safer, more current version and matches your notes. I did **not** copy the old `webapp/` folder's `application.properties` into the new ZIP, and I have not repeated the secret values anywhere in this response.

**You should treat that Gmail app password and Gemini API key as compromised** — anyone with the old ZIP or that repo's git history can read them. Please, as soon as you can:
- Revoke/regenerate the Gemini API key in Google AI Studio.
- Revoke that Gmail App Password and generate a new one (myaccount.google.com/apppasswords).
- If that `webapp/` folder was ever pushed to a public GitHub repo, the secrets are in the git history even if you delete the file now — rotating the keys is the only real fix.

Going forward, all secrets belong in a local `.env` file (never committed) — see setup below.

---

## What I fixed

**Backend** (`backend/`)
- Removed a duplicate `spring-boot-starter-security` dependency in `pom.xml`.
- Added `spring-dotenv` so a local `.env` file is loaded automatically — the original code expected every value as a real environment variable (`${SPRING_DATASOURCE_URL}` etc.) with no way to load them from a file locally, which would fail immediately on `mvn spring-boot:run` unless you exported ~20 env vars by hand.
- Cleaned up a `.gitignore` with 6 duplicated, malformed `".env"` lines.
- Added `backend/.env.example` listing every variable `application.properties` actually needs.

**Frontend** (`frontend/`)
- `src/services/api.js` crashed with `Cannot read properties of undefined (reading 'status')` whenever a request failed with *no* response — e.g. the backend is down, CORS blocks it, or the network drops. Fixed with optional chaining (`error.response?.status`).
- The API base URL was hardcoded to `http://localhost:8080`. It now reads from `VITE_API_URL` (with that same localhost value as the dev fallback), so you can point it at your deployed Render backend without editing code.
- Added `frontend/.env.example`.

**Not changed:** everything else — all your components, routes, controllers, models, and business logic are untouched. `npm run build` succeeds cleanly on the frontend with these changes.

## What I could not test

This sandbox's network only allows npm/PyPI/GitHub-style registries — **not Maven Central**. So:
- ✅ Frontend: installed dependencies and ran a full `npm run build` successfully.
- ❌ Backend: I could not run `./mvnw compile` or start the Spring Boot app here, because Maven can't reach `repo.maven.apache.org` from this environment. I read through the Java source (Security config, JWT service, controllers, models) and found no syntax or wiring errors, but you'll want to run `./mvnw spring-boot:run` yourself locally to confirm it compiles and starts — see Troubleshooting below if it doesn't.
- ❌ Neither app was tested against a real database or real email/Gemini credentials, since none were provided (and none should be, per the note above).

---

## Step 1: Requirements

- **Java 21** (JDK) — [Adoptium Temurin 21](https://adoptium.net/)
- **Node.js 18+** and npm — [nodejs.org](https://nodejs.org/)
- **PostgreSQL** — either install locally, or use a free hosted instance at [neon.tech](https://neon.tech) (recommended — matches how this project is deployed)
- **VS Code** with the "Extension Pack for Java" and "Spring Boot Extension Pack" extensions (for the backend)

## Step 2: Open the project in VS Code

1. Download and unzip the project ZIP.
2. In VS Code: `File → Open Folder…` → select the unzipped `AyurDiet` folder.
3. Open a terminal: `` Terminal → New Terminal `` (or `` Ctrl+` ``). You'll run backend and frontend commands in **two separate terminals**, since both need to run at the same time.

## Step 3: Configure environment variables

**Backend:**
```bash
cd backend
cp .env.example .env
```
Open `.env` and fill in real values:
- `SPRING_DATASOURCE_URL`, `_USERNAME`, `_PASSWORD` — from your Postgres instance (Neon.tech gives you these on the dashboard after creating a project).
- `JWT_SECRET` — any long random string, e.g. `openssl rand -base64 48`.
- `SPRING_MAIL_USERNAME` / `SPRING_MAIL_PASSWORD` — a Gmail address + a fresh [App Password](https://myaccount.google.com/apppasswords) (not your real Gmail password).
- `FRONTEND_URL` — `http://localhost:5173` for local dev.

**Frontend:**
```bash
cd frontend
cp .env.example .env
```
The default `VITE_API_URL=http://localhost:8080` is correct for local dev against the backend above.

## Step 4: Database setup

Using Neon.tech (easiest for a beginner):
1. Create a free account and a new project at neon.tech.
2. Copy the connection string it gives you into `SPRING_DATASOURCE_URL`/`_USERNAME`/`_PASSWORD` in `backend/.env`.
3. No manual table creation needed — `spring.jpa.hibernate.ddl-auto=update` (set via `SPRING_JPA_HIBERNATE_DDL_AUTO` in `.env.example`) makes Hibernate create the tables automatically on first run.

Using local PostgreSQL instead: install Postgres, then `createdb ayurdiet`, and point `SPRING_DATASOURCE_URL` at `jdbc:postgresql://localhost:5432/ayurdiet`.

## Step 5: Install dependencies & run

**Terminal 1 — backend:**
```bash
cd backend
./mvnw spring-boot:run
```
(Windows: `mvnw.cmd spring-boot:run`). First run downloads dependencies from Maven Central — this needs internet access and can take a few minutes.

**Terminal 2 — frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Step 6: Open in the browser

- Frontend: **http://localhost:5173**
- Backend API: **http://localhost:8080** (no UI here — this is the API the frontend calls)
- To confirm the backend is up, visit `http://localhost:8080/actuator/health` if actuator is enabled, or just watch the terminal for `Started WebappApplication` with no stack trace.

---

## Troubleshooting

| Problem | Likely fix |
|---|---|
| `Could not resolve placeholder 'SPRING_DATASOURCE_URL'` on backend start | You haven't filled in `backend/.env`, or `spring-dotenv` isn't picking it up — make sure `.env` is directly inside `backend/` (same folder as `pom.xml`). |
| Backend fails with a Postgres connection error | Double-check the URL/username/password, and that `?sslmode=require` is included if you're using Neon. |
| `Port 8080 already in use` | Another process is using it — stop it, or add `server.port=8081` to `.env`/`application.properties` and update `VITE_API_URL` to match. |
| `Port 5173 already in use` | Vite will usually just pick the next free port (5174) — check the terminal output for the actual URL. |
| Frontend shows network errors / can't reach backend | Confirm the backend terminal shows it started with no errors, and that `VITE_API_URL` in `frontend/.env` matches where it's running. |
| CORS errors in the browser console | Make sure `FRONTEND_URL` in `backend/.env` exactly matches the URL your frontend is running on (including port). |
| `npm install` errors | Delete `frontend/node_modules` and `package-lock.json`-generated lock issues, then retry; make sure you're on Node 18+. |
| Email sending fails | Gmail requires an **App Password**, not your normal password, and your Google account needs 2-Step Verification turned on to generate one. |
| `./mvnw: Permission denied` (Mac/Linux) | Run `chmod +x mvnw` first. |

---

## Notes

- I did not invent or guess any database, email, or Gemini credentials — you need to supply your own in `backend/.env`, per Step 3.
- Deployment (per your existing setup): frontend → Netlify, backend → Render (from GitHub), database → Neon.tech Postgres. On Render, set the same variables from `.env.example` as real environment variables in the dashboard rather than uploading a `.env` file.
