<div align="center">

# SecureTrust 2.0

### Trust. On record.

**A simple way to issue, share and check academic documents.**

React · TypeScript · Flask · SQLite

[See the screenshots](#a-look-at-the-app) · [Run the app](#run-the-app) · [Read the report](docs/submission/SecureTrust_Academic_Report.pdf)

</div>

![SecureTrust landing page with its modern marble statue](docs/screenshots/landing.jpg)

## What is SecureTrust?

SecureTrust helps a university give students digital transcripts, degrees and other PDF documents. Students keep their documents in one place and share them when needed. A recipient can check whether a PDF matches the one the university issued.

Think of it as a **document wallet with a way to check the original**.

This is a semester project for learning and demonstration.

## How it works: a simple story

1. **The issuer uploads a transcript.** They choose Abdullah’s registered student account in the same university and upload the PDF.
2. **SecureTrust protects the file.** It saves an encrypted copy and a signed record of the original file’s fingerprint.
3. **Abdullah sees it in his wallet.** He can check its details and download the original.
4. **Abdullah shares it.** He creates a link with an expiry date and a limit on how many times it can be opened.
5. **The recipient checks it.** They enter the document reference and upload the PDF to check whether it matches the issued file.
6. **The university can revoke it.** If a document was issued by mistake, an authorized user can revoke it with a reason. Future checks show its updated status.

> **Checking a reference alone does not check the PDF.** To confirm that a file matches the original, upload that file during verification.

## Who uses it?

| User | What they can do |
| --- | --- |
| **Admin** | Review university activity, manage document controls, revoke documents and rotate signing keys. |
| **Issuer** | Upload and issue PDFs to students in their university. |
| **Student** | View assigned documents, download originals and manage sharing links. |
| **Recipient** | Check a document reference and PDF, or open a sharing link within its limits. |

Anyone signing up through the public form gets a **student account**. They cannot choose to become an admin or issuer.

## A look at the app

These screenshots show the actual app running locally with sample records.

### Landing page

Classical marble statues with modern details give SecureTrust its Odyssey-inspired look. Soft yellow accents, large text and scroll animations keep the page simple and memorable.

![SecureTrust landing page](docs/screenshots/landing.jpg)

### Dashboard

A clean black-and-white workspace shows document counts, current records and recent activity. The **Sign out** button is in the top bar.

![SecureTrust dashboard](docs/screenshots/dashboard.jpg)

### Credential wallet

Students can search their records and see whether each one is active, expired or revoked. Documents and Wallet show the same underlying records, organized for different tasks.

![Student credential wallet](docs/screenshots/wallet.jpg)

### Login and signup

Signup only needs a name, username and password. There is no Google login or email service to set up. Admin and issuer accounts also use an authenticator code.

| Login | Signup |
| --- | --- |
| ![SecureTrust login](docs/screenshots/login.jpg) | ![SecureTrust signup](docs/screenshots/signup.jpg) |

### Security lab

The lab uses separate sample data to demonstrate checks for document changes, signatures, encryption, passwords, authenticator codes and audit records. It does not change your documents.

![SecureTrust security lab](docs/screenshots/security-lab.jpg)

## How the parts connect

```mermaid
flowchart LR
    A[Browser interface] --> B[Flask API]
    B --> C[Account and permission checks]
    C --> D[Documents, sharing and verification]
    D --> E[(Database)]
```

| Part | What it does |
| --- | --- |
| **React and TypeScript** | Show the pages, forms and dashboard. |
| **Framer Motion** | Adds the scroll effects and transitions. |
| **Flask** | Handles requests, login, permissions and document actions. |
| **SQLAlchemy and SQLite** | Store local accounts and document records. |
| **SHA-256** | Creates a fingerprint of the exact PDF bytes. |
| **Ed25519** | Signs the university’s issuance record. |
| **AES-256-GCM** | Encrypts stored PDFs. |

The backend uses established libraries for these security features. Private keys stay on the server.

## Run the app

You need **Python 3.11+** and **Node.js 22+**. These commands use Windows PowerShell.

First, download the project and install the backend packages:

```powershell
git clone https://github.com/abdullahassanraja/securetrust.git
cd securetrust
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
```

Create the sample accounts and start the backend:

```powershell
cd backend
..\.venv\Scripts\python.exe -m flask --app app seed
..\.venv\Scripts\python.exe app.py
```

Open another terminal in the project folder and start the frontend:

```powershell
npm ci --prefix frontend
npm run dev --prefix frontend -- --port 5175 --strictPort
```

Open **http://127.0.0.1:5175**. The backend runs at **http://127.0.0.1:5001**.

### Sample accounts

The seed command prints the password for the sample accounts. Keep it locally.

| Role | Account |
| --- | --- |
| Admin | `admin@securetrust.local` |
| Issuer | `issuer@securetrust.local` |
| Student | `student@securetrust.local` |

Start with the student account for the easiest demo. Admin and issuer must set up an authenticator on first login. Already enrolled accounts need the current code from that authenticator, with matching device time.

You can also create a new student account through **Sign up**. Usernames need 3–32 letters, numbers or underscores. Passwords need 12–128 characters. New students join the initialized sample university.

For a Windows shortcut workflow, `./start.ps1` handles first-time setup and starts the app. After setup, `scripts/run-local.ps1` can keep both local servers running. Automatic sign-in startup requires a separately configured Windows task.

## Try it in five minutes

1. Sign in as the sample student.
2. Open the wallet and download an **active** document.
3. Copy its reference and verify it together with the downloaded PDF.
4. Create a sharing link and try its access limit.
5. Visit the security lab to see the sample checks.
6. Sign out using the button in the top bar.

## What is complete?

Login, simple student signup, the dashboard, PDF issuance, encrypted storage, the wallet, restricted sharing, public verification, revocation and the sample security lab are implemented.

The backend test suite passed **20 tests**. The frontend build also passed. The screenshot walkthrough confirmed student login, dashboard and wallet navigation, and sign out.

This is an educational prototype. Account recovery, centrally revocable sessions, broader institution management, production deployment checks and a full security assessment need more work. A valid document record does not prove that the university’s academic information is true.

See the [validation notes](docs/VALIDATION.md) and [remaining work](docs/PROGRESS.md).

## Guides and report

- [Simple user guide](docs/USER_GUIDE.md)
- [Architecture diagrams](docs/SYSTEM_ARCHITECTURE.md)
- [Security design and limitations](docs/ARCHITECTURE.md)
- [Viva notes](docs/VIVA.md)
- [Academic report — PDF](docs/submission/SecureTrust_Academic_Report.pdf)
- [Academic report — editable Word file](docs/submission/SecureTrust_Academic_Report.docx)
- [Vercel setup guide](docs/VERCEL_DEPLOYMENT.md)

Keep passwords, `.env` files, databases and private keys out of GitHub. Back up the local database together with its matching keys; losing the master key makes encrypted documents unreadable.

## Project members

**Abdullah Hassan — 232550**

**Arhum Ahmed — 232546**

Submitted to **Mam. Mehwish Fatima**.

The visual style takes inspiration from Prime Security’s editorial presentation, interpreted through SecureTrust’s own copy and Odyssey theme. There is no affiliation or endorsement. See [art direction](docs/ART_DIRECTION.md).

---

<div align="center">

**Good records. Stronger trust.**

</div>
