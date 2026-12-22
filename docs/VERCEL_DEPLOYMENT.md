# Deploy the complete app to Vercel

Use one Vercel **Flask** project from the **repository root**. The root entrypoint serves the Flask API and React routes on the same domain. This preserves cookie authentication without cross-origin configuration. The build compiles React and copies its assets into `public/` for Vercel's CDN.

## 1. Import the repository

Open https://vercel.com/new and import `abdullahassanraja/securetrust`.

- Root Directory: `./` (leave blank/default; **do not choose frontend**)
- Framework Preset: **Flask**
- Build Command: uses `node scripts/build-vercel.mjs` from `vercel.json`
- Output Directory: leave default; do not override to `frontend/dist`
- Python: 3.12 from `.python-version`

Configure the storage and environment below before deploying. Deploying the frontend alone will display pages but will not provide login, uploads or verification.

## 2. Connect persistent storage

In Vercel Storage/Marketplace, create/connect:

1. **PostgreSQL**, for example Neon. Use its pooled PostgreSQL connection string, including SSL settings.
2. **Redis**, for example Upstash. Use its Redis protocol URL (`rediss://...`), **not** a REST endpoint. Enable persistence and avoid eviction for the audit checkpoint. Redis contains rate-limit state and the signed checkpoint; the PDF ciphertext itself is in PostgreSQL.

Vercel's runtime filesystem is not persistent. SQLite, uploaded key files and checkpoints in `/tmp` would not survive across instances. This deployment refuses to use SQLite.

## 3. Add environment variables

In Project → Settings → Environment Variables, add the following. Do not put secret values in GitHub, frontend `VITE_` variables or chat.

| Variable | Value |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string from your database provider |
| `REDIS_URL` | TLS Redis protocol URL from your Redis provider |
| `SESSION_SECRET` | Random secret generated below |
| `MASTER_KEY` | Base64-encoded 32-byte key generated below |
| `AUDIT_SIGNING_KEY` | Base64-encoded 32-byte key generated below |
| `AUDIT_NAMESPACE` | `securetrust-production` |
| `INITIALIZE_DATABASE` | `1` for initial setup |
| `DEMO_PASSWORD` | Fresh password generated below; used for the initial admin/issuer/student accounts |
| `PUBLIC_ORIGIN` | Your final HTTPS Vercel/custom-domain origin, e.g. `https://your-project.vercel.app` |

Generate the four random secrets locally, from the repository root:

```powershell
python scripts/generate-cloud-secrets.py
```

Copy the values directly into Vercel's environment settings. Keep your own secure backup of the master and audit keys. **Do not regenerate keys on redeploy**: existing encrypted records depend on them.

If you use Preview deployments, give them a separate database, Redis namespace and keys. Do not connect untrusted preview code to the production database. You can initially configure only Production and skip Preview until separate storage is available.

## 4. Deploy and initialize

Click **Deploy**. The build installs dependencies, compiles the frontend, publishes static assets and, when `INITIALIZE_DATABASE=1`, initializes the schema and synthetic demo records. Initialization does not replace existing accounts. Passwords are suppressed from cloud build logs.

When deployment succeeds:

1. Set `PUBLIC_ORIGIN` to the actual public URL and redeploy if needed.
2. Remove `INITIALIZE_DATABASE` and `DEMO_PASSWORD` from runtime environment settings, then redeploy. Keep the password privately for login.
3. Open `/api/health`; it should return `{"status":"ok"}`.
4. Open `/signup` and create a new student.
5. Log in with `issuer@securetrust.local` and the **cloud DEMO_PASSWORD**, enroll an authenticator, and issue a small synthetic PDF to that student.
6. Verify its reference and PDF; create and open a sharing link; check audit integrity as admin.

Local accounts, Abdullah's local password and local documents are **not automatically transferred** to the new database. New students can sign up. The seeded institutional accounts use the cloud DEMO_PASSWORD. A data migration would need the old database and its matching encryption/audit keys; do not commit those files.

## Deployment limits and boundaries

- Cloud uploads are capped at **4 MB** to stay below the default Vercel function body limit; local development still permits 12 MB. Request overhead and platform limits also apply.
- Checkpoints use Redis under a namespace and appends use a shared Redis lock. Losing or evicting the checkpoint must fail audit validation; do not treat Redis as disposable cache.
- A failed checkpoint write after a committed event can produce an audit mismatch. Stop issuance and investigate; do not silently reset the checkpoint. PostgreSQL and Redis do not share a transaction.
- Cloud-provider costs, limits, network connectivity and end-to-end deployment require checking in your account. The repository configuration is not proof of a successful hosted deployment.
- This remains an academic teaching build with the limitations in `PROGRESS.md`. Cloud compatibility does not imply a production security assessment.

## Troubleshooting

**Missing deployment configuration:** add every required variable, then redeploy.

**PostgreSQL connection fails:** use the provider's pooled URL with required SSL settings. Raw `postgres://` and `postgresql://` URLs are normalized to the installed psycopg driver.

**Redis connection fails:** check that `REDIS_URL` uses the Redis protocol and TLS rather than the Upstash REST URL/token pair.

**Login fails after deployment:** cloud demo passwords come from the initial `DEMO_PASSWORD`, not the local development password. Existing database accounts are never overwritten by seeding.

**404 on dashboard refresh:** ensure the project root is the repository root and Flask is selected. The Flask entrypoint serves the SPA's explicit routes.

**QR code points to localhost:** update `PUBLIC_ORIGIN` and redeploy.

Sources: [Flask on Vercel](https://vercel.com/docs/frameworks/backend/flask), [Python runtime](https://vercel.com/docs/functions/runtimes/python), [persistent-storage migration guidance](https://vercel.com/kb/guide/migrate-a-python-api-from-render-to-vercel).
