# Delivery checklist

## Implemented

- [x] Minimal responsive landing page, animated original credential artwork, lifecycle tabs and reduced-motion styles.
- [x] Login, password reveal, privileged authenticator enrollment and code checks.
- [x] Dashboard with actual document/event metrics, weekly chart and recent records.
- [x] PDF issuance, encrypted storage, signatures, exact-byte public verification and QR receipts.
- [x] Credential wallet, private downloads, text comparison and document revocation.
- [x] Institutional and role access boundaries.
- [x] Expiring bounded sharing links and revocation.
- [x] Security event view, audit chain/checkpoint verification, key rotation.
- [x] Six isolated backend functional demonstrations, run-all/reset and JSON evidence export.
- [x] Backend regression tests, Vite build configuration, Docker and documentation.
- [x] Vercel Flask entrypoint, frontend CDN build, environment-based cloud keys, PostgreSQL URL normalization, Redis-backed signed checkpoints and deployment guide. Hosted PostgreSQL/Redis integration remains unverified until services are connected.

## Remaining from the full master brief

- Super-admin institution/user provisioning interface and richer normalized role/session schema.
- Server-side revocable sessions, recovery codes, active-session inventory, password reset and full sensitive-action reauthentication.
- QR camera scanning, visual PDF region highlights/OCR and side-by-side rendered comparison.
- The remaining six lab scenarios, full session-based MFA and RBAC lab exercises, actual limiter demonstration, checkpoint-specific lab fixture, lifecycle/key compromise lab controls.
- Signing key compromise management, suspicious-pattern alerting and richer analytics.
- Committed migration baseline, PostgreSQL/Redis integration testing, transactional audit append serialization, remote signed checkpoint anchoring.
- Automated encrypted backups/restore rehearsal, Playwright suite and OWASP ZAP baseline.
- Focus-trapped modal/dialog keyboard polish and locally bundled web fonts.

This implementation must not be represented as production hardened or as satisfying the full original definition of done. Deployment configuration and Docker workflows require validation on a Docker-enabled host.
