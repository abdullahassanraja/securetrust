# SecureTrust 2.0

Deploying online? Follow the [complete Vercel setup guide](docs/VERCEL_DEPLOYMENT.md). Import the repository root as a Flask project; PostgreSQL, Redis and persistent environment keys are required for the full app.

**Trust. On record.** A semester project for issuing, privately sharing and verifying academic PDFs. React/TypeScript + Flask, with an animated, minimal public site and institutional dashboard.

## Run locally

Python 3.11+ and Node 22+ are required. In a terminal at the project root:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
cd backend
flask --app app seed
python app.py
```

The seed command prints a generated password. Keep it for the demo; it is not embedded in the source. In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. Accounts: `admin@securetrust.local`, `issuer@securetrust.local`, `student@securetrust.local`. All use the generated seed password. Admin/issuer accounts must enroll a TOTP authenticator on first login. Student login provides the simplest initial demo.

Or choose **Sign up** to create a local student account with your name, username and password. No email or external provider is needed. Usernames use 3–32 letters, numbers or underscores; passwords use 12–128 characters. Public registration cannot create issuers/admins. This teaching build assigns new students to the initialized demo institution. In a multi-institution deployment, replace this with invitation-based enrollment.

On Windows you can also run `./start.ps1` from PowerShell. It installs dependencies on first use, seeds the demo, starts Flask in the background and runs Vite in the terminal. The API defaults to loopback port 5001.

SQLite and an in-process limiter are local conveniences. Docker uses PostgreSQL and Redis:

```powershell
Copy-Item .env.example .env
# Set a strong POSTGRES_PASSWORD in .env before starting.
docker compose up --build -d
docker compose exec backend flask --app app seed
```

Open http://localhost:8080. Docker deployment is bound to loopback. Do not expose this teaching build directly to the internet.

## Demo flow

1. Sign in as the student. Open a seeded synthetic credential in the wallet.
2. Download the PDF and copy its verification reference.
3. Use the public verification page with the reference and downloaded PDF. All checks should pass. Without the PDF, the result explicitly says the file was not checked.
4. In the lab, change the synthetic CGPA and run the integrity experiment. Export the actual backend evidence.
5. Create a single-use sharing link from document details; its second access is rejected.
6. Sign in as admin using an authenticator. Issue a new PDF, inspect events, verify the audit checkpoint, rotate keys, or revoke a document with a reason.

## Verification

```powershell
cd backend
python -m pytest -q
cd ../frontend
npm run build
```

See the [simple user guide](docs/USER_GUIDE.md), [system architecture diagrams](docs/SYSTEM_ARCHITECTURE.md), [architecture and security boundaries](docs/ARCHITECTURE.md), [progress and limitations](docs/PROGRESS.md), [actual validation results](docs/VALIDATION.md) and [viva notes](docs/VIVA.md). The workspace includes a role-specific **How it works** page. This is a functional foundation, not completion of every feature in the master specification.

## Secrets and data

Local runtime secrets, encrypted records, and the audit checkpoint are generated in `backend/instance/`, excluded from Git. Back up the database **and** runtime secrets together using an established encrypted backup tool. Losing the master key makes the encrypted records unrecoverable. For deployment, supply `MASTER_KEY` (base64-encoded 32 bytes), `SESSION_SECRET`, `DATABASE_URL`, `REDIS_URL`, and `HTTPS=1` behind TLS. Signing keys are encrypted under the master key; a managed key service would provide stronger separation.

The design references the dark editorial presentation, yellow accents and motion of [Prime Security](https://www.primesec.ai/). SecureTrust uses original copy and CSS/SVG artwork; it includes no copied site imagery or source.
