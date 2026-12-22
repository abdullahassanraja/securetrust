# Validation results

Executed locally on 22 December 2026.

- Backend: **20 tests passed**. Exact PDF issuance/verification/download, modified PDF rejection, reference-only result, ciphertext storage, cross-institution and role restrictions, CSRF, unauthenticated access, bounded single-use sharing, revocation, invalid PDF rejection, authorized text comparison, signed audit checkpoint mismatch, six synthetic lab checks, password login/logout and privileged authenticator enrollment/replay.
- Frontend: TypeScript and Vite production build executed. Vendor chunks split into React, motion and charts.
- Browser: inspected rendered landing page; logged in as seeded student; confirmed dashboard with three actual seeded records; inspected mobile and 1440-pixel desktop layouts; executed Run All Checks and observed six backend-generated evidence results; verified a public reference and observed the explicit “Record Verified — File Not Checked” result.
- Local preview: frontend at http://127.0.0.1:5175 and API at http://127.0.0.1:5001 during authoring. Normal Vite startup defaults to port 5173. API defaults to port 5001. Port 5000 was unreliable in this environment.

Not executed: Docker build, PostgreSQL/Redis integration, ZAP baseline, encrypted backup/restore, camera QR scan, full browser regression suite. See PROGRESS.md for incomplete master-spec features.

Additional checks: three-field local username signup, duplicate/invalid username rejection, and forced student role despite privileged role input. The Odyssey artwork appears in the landing lab section, lab header and signup page.

Vercel preparation: eight local entrypoint route checks passed; cloud environment guardrails, health endpoint and environment-backed audit key checks passed. No live Vercel/PostgreSQL/Redis deployment has been run yet.
