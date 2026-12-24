<div align="center">

# SecureTrust 2.0

### Trust. On record.

**Issue securely. Share privately. Verify with evidence.**

An academic document platform with an Odyssey-inspired identity, a monochrome workspace, and real PDF verification behind the interface.

[The experience](#the-experience) · [Run locally](#run-locally) · [Architecture](#behind-the-interface) · [Academic report](docs/submission/SecureTrust_Academic_Report.pdf)

**React 19 · TypeScript · Flask · SQLAlchemy · Framer Motion**

</div>

![SecureTrust landing page with its marble guardian and pale yellow accents](docs/screenshots/landing.jpg)

## A transcript deserves more than a convincing logo

A PDF can look official and still leave questions. Who issued it? Does this file match the original? Has the institution revoked it?

SecureTrust connects an institutional issuance record to the exact PDF, gives students controlled ways to share it, and tells recipients what was actually verified.

> **A verified reference is not a verified file.** Upload the candidate PDF to check its fingerprint. Reference-only results explicitly say the file was not checked.

## One document. A clear journey.

1. **Issue.** An authorized issuer uploads a PDF and assigns it to an existing student in the same institution.
2. **Protect.** The backend fingerprints the original, signs the issuance record and encrypts the file for storage.
3. **Share.** The student creates an expiring, revocable link with a usage limit and optional download permission.
4. **Verify.** A recipient checks the record, its current status and—when supplied—the candidate file.

An authorized institutional user can revoke an incorrect credential with a reason. Subsequent verification reflects that status.

## The experience

Actual screenshots of the locally running application, using synthetic demonstration records.

### Black. White. Focused.

Document metrics, verification activity and recent records in a neutral workspace. A visible **Sign out** button keeps session control easy to find.

![Monochrome institutional dashboard](docs/screenshots/dashboard.jpg)

### Your credentials, together

Search assigned records and distinguish active, expired and revoked credentials. Documents and Credential Wallet are task views of the same underlying records.

![Student credential wallet](docs/screenshots/wallet.jpg)

### Ancient wisdom. A modern welcome.

Marble statues, sunglasses, contemporary details and soft yellow accents carry the Odyssey identity into authentication. Signup asks for a name, username and password, with no social provider or email service.

| Sign in | Create your space |
| --- | --- |
| ![Statue-themed login](docs/screenshots/login.jpg) | ![Simple student signup](docs/screenshots/signup.jpg) |

### Don’t just trust it. Test it.

Six isolated synthetic demonstrations explore document integrity, institutional signatures, encrypted storage, password storage, second-factor checks and audit integrity. Results come from the backend; fixtures are separate from user documents.

![Odysseus statue and security laboratory](docs/screenshots/security-lab.jpg)

The landing page adds scroll-linked statue movement, restrained parallax and smooth transitions, with reduced-motion styles for user preferences.

## Three roles. Distinct responsibilities.

| Role | Responsibilities |
| --- | --- |
| **Administrator** | Review institutional events, manage authorized document controls, revoke records and rotate signing keys. |
| **Issuer** | Upload and issue academic PDFs to registered students within the same institution. |
| **Student** | Access assigned credentials, download permitted originals and manage restricted sharing links. |
| **External recipient** | Verify a reference and optional candidate PDF, or use a sharing link within its permissions. |

Public registration creates **students only**. The API enforces roles and institution boundaries.

## Behind the interface

```mermaid
flowchart TD
    Browser[React + TypeScript] -->|Same-origin API| API[Flask API]
    API --> Access[Session, CSRF, role and institution checks]
    Access --> Documents[Issuance and verification]
    Access --> Sharing[Expiring, bounded sharing]
    Access --> Lab[Synthetic security laboratory]
    Documents --> Crypto[SHA-256 + Ed25519 + AES-256-GCM]
    Crypto --> DB[(SQLAlchemy database)]
    Sharing --> DB
    API --> Audit[Hash-chained audit events]
    Audit --> DB
    Audit --> Checkpoint[Separate signed checkpoint]
    Keys[Private runtime keys] --> API
```

| Layer | Implementation |
| --- | --- |
| Interface | React 19, TypeScript, Vite, Framer Motion, Recharts, Lucide icons |
| API | Python Flask, SQLAlchemy, Flask-Migrate, Flask-Limiter |
| Documents | PyMuPDF parsing, exact-byte SHA-256 fingerprints, Ed25519 signed claims |
| Private storage | AES-256-GCM envelope encryption with individual document keys |
| Accounts | Argon2 passwords, privileged TOTP, signed HttpOnly cookies and CSRF tokens |
| Local environment | SQLite, private key/checkpoint files and in-memory rate limits |
| Deployment configuration | PostgreSQL, Redis, Docker Compose and Vercel Flask entrypoint |

PDF ciphertext lives in database binary columns. Individual file keys are wrapped under an external master key. Signing keys are encrypted in the database. The implementation uses established libraries and no custom cryptographic algorithms.

Read the [architecture and trust boundaries](docs/ARCHITECTURE.md) and [system diagrams](docs/SYSTEM_ARCHITECTURE.md).

## Run locally

**Requirements:** Python 3.11+ and Node.js 22+. Commands below use Windows PowerShell.

```powershell
git clone https://github.com/abdullahassanraja/securetrust.git
cd securetrust
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
cd backend
..\.venv\Scripts\python.exe -m flask --app app seed
..\.venv\Scripts\python.exe app.py
```

In another terminal at the repository root:

```powershell
npm ci --prefix frontend
npm run dev --prefix frontend -- --port 5175 --strictPort
```

Open **http://127.0.0.1:5175**. Flask runs on loopback port **5001**; Vite forwards `/api` requests. Without an explicit port, Vite defaults to 5173.

### Demo accounts

The seed command prints a generated password. Save it locally; passwords are not embedded in this repository.

| Role | Account |
| --- | --- |
| Administrator | `admin@securetrust.local` |
| Issuer | `issuer@securetrust.local` |
| Student | `student@securetrust.local` |

Admin and issuer enroll an authenticator on first login; enrolled accounts need their current code and synchronized device clocks. Start with the seeded student for a quick walkthrough, or choose **Sign up**. Usernames accept 3–32 letters, numbers or underscores; passwords require 12–128 characters. This teaching build assigns new students to the initialized demo institution.

### Windows convenience launch

`./start.ps1` installs dependencies on first use, seeds the demo, starts Flask in the background and runs Vite in the terminal.

After setup, `scripts/run-local.ps1` supervises both local servers on ports 5001 and 5175, with logs under `work/`. It can be launched by a Windows sign-in task; cloning the repository does **not** install that task automatically. This is development convenience automation, not production service management.

## A five-minute walkthrough

1. Sign in as the seeded student and open **Credential wallet**.
2. Select an **active** credential, download the original PDF and copy its reference.
3. Verify the reference and PDF together. Compare that result with a reference-only lookup.
4. Create a single-use sharing link and observe its access limit.
5. Explore the synthetic security lab and export its backend evidence.
6. As an authenticated issuer/admin, issue a PDF to an existing student within your institution. As admin, inspect events and document controls.

## Validation and honest limits

The [recorded validation](docs/VALIDATION.md) reports **20 passing backend tests**, covering PDF workflows, modified-file rejection, roles, institution boundaries, sharing limits, revocation, audit checkpoints and privileged authentication. The frontend TypeScript/Vite build has passed. The screenshot walkthrough verified student login, dashboard/wallet navigation and sign out.

```powershell
cd backend
..\.venv\Scripts\python.exe -m pytest -q
cd ..
npm run build --prefix frontend
```

**A semester project, not a production-hardened credential authority.** Signed cookie sessions are not centrally revocable. Recovery codes, stronger institution provisioning, multi-worker audit serialization, independently anchored checkpoints and a tested encrypted restore process remain future work. A valid issuance record does not independently establish that an institution’s academic claim is true.

Complete hosted deployment, Docker runtime, load testing and an independent security assessment are not established by local test results. See [remaining work](docs/PROGRESS.md).

## Explore the repository

```text
frontend/src/       React pages, animations and styles
backend/app.py      Flask API and application services
backend/tests/      Backend functional checks
scripts/            Build, local runner and cloud helpers
docs/screenshots/   Real application captures
docs/submission/    Academic report in PDF and Word
app.py              Hosted Flask entrypoint and SPA routing
compose.yaml        Container configuration
vercel.json         Vercel build configuration
```

| Need | Start here |
| --- | --- |
| Understand the app | [User guide](docs/USER_GUIDE.md) |
| Explain the architecture | [System diagrams](docs/SYSTEM_ARCHITECTURE.md) |
| Review security assumptions | [Architecture and threat model](docs/ARCHITECTURE.md) |
| Prepare a demonstration | [Viva notes](docs/VIVA.md) |
| Read the academic submission | [PDF](docs/submission/SecureTrust_Academic_Report.pdf) · [Editable Word](docs/submission/SecureTrust_Academic_Report.docx) |
| Configure hosting | [Vercel deployment guide](docs/VERCEL_DEPLOYMENT.md) |

### Keep secrets local

Local databases, runtime keys, `.env` files and generated deployment secrets are excluded from Git. Back up the database **with its matching keys and checkpoint**, using an established encrypted backup tool. Losing the master key makes encrypted documents unrecoverable. Cloud secrets must not replace keys protecting an existing local database.

Use the deployment guide for PostgreSQL, Redis, persistent environment keys and HTTPS. Keep passwords and authenticator enrollment codes out of public screenshots.

## The team

**Abdullah Hassan — 232550**

**Arhum Ahmed — 232546**

Submitted to **Mam. Mehwish Fatima** as a semester project.

The visual direction draws inspiration from Prime Security’s editorial presentation, interpreted through SecureTrust’s own copy and Odyssey theme. No affiliation or endorsement is implied. See [art direction](docs/ART_DIRECTION.md).

---

<div align="center">

**Good records. Stronger trust.**

</div>
