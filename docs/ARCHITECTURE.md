# Architecture and threat model

Browser → same-origin React application → Flask REST API → SQLAlchemy → SQLite locally / PostgreSQL in Docker. Redis supplies rate-limit counters in Docker. Private keys, session secret and the master key are never sent to the frontend. TOTP enrollment secrets are revealed only after a correct password during enrollment.

## Document pipeline

PDF MIME and magic-byte checks → PyMuPDF parsing → SHA-256 over exact original bytes → deterministic canonical JSON → institution-specific Ed25519 signature → fresh AES-256 document key and 96-bit nonce → AES-GCM ciphertext. The document ID is authenticated associated data. The master key wraps each document key using AES-GCM with a fresh nonce. The PDF is never modified after hashing. QR receipts are separate assets.

Canonical JSON is UTF-8, sorted keys, compact separators, `ensure_ascii=False`, no floating-point fields. Issuance version 1 contains ID, institution, type, SHA-256, integer UTC issuance/expiration, key ID and version. Title and owner are private metadata outside the signed claim. Changes to those fields do not alter cryptographic validity.

Verification separately checks signature, trust status, expiration, revocation and optional candidate digest. The most severe applicable result is returned; a reference alone does not prove file integrity. Retired keys remain trusted. Keys marked compromised are rejected; management UI for declaring compromise is not implemented.

## Access boundaries

Students access only their assigned institutional documents; issuers/admins access their own institution. Sharing tokens carry scoped access, are stored only as SHA-256 hashes, expire, have atomic bounded counters and may be revoked. The raw token appears in the URL fragment, avoiding standard HTTP request paths and access logs. PDF download via sharing is explicit. Confidential original text comparison requires account authorization.

Authentication uses Argon2id and HttpOnly SameSite=Lax Flask cookies, CSRF tokens, 30-minute expiration, required privileged TOTP enrollment, a single accepted code per time step and rate limits. Login clears prior session state. No credentials go into localStorage. Local HTTP cannot use Secure cookies; HTTPS mode enables them.

Audit events chain the previous hash with canonical event JSON. A signed checkpoint is written outside the database. This detects database-only mutation or truncation, provided checkpoint/key files remain independently trusted. A host administrator controlling all secrets can rewrite history. Current appends are intended for a single local application worker; production needs transactional serialization and remote checkpoint storage.

## Threat coverage and residual risks

| Threat | Implemented control | Boundary |
|---|---|---|
| PDF modification | SHA-256 and signed issuance record | Institution issuance and keys must be trustworthy |
| Database/file disclosure | Envelope encryption | Metadata is readable; host/master-key compromise is outside protection |
| Cross-institution access | Server-side scope checks | No super-admin management workflow yet |
| Stolen password | Required privileged TOTP | Recovery codes and self-service MFA reset pending |
| Brute force | Login/verification limits | Local memory counters reset on process restart |
| Share reuse | Atomic maximum-use counter | A recipient can retain a legitimately downloaded PDF |
| Audit changes | Hash chain + external signed checkpoint | Concurrent appends and host compromise require stronger infrastructure |
| XSS/CSRF | React escaping, CSP, CSRF token, SameSite | Full security assessment has not been performed |

## Restore plan

Stop writes; create a PostgreSQL dump (or a consistent SQLite backup); include master, session and audit keys plus the signed checkpoint from the private volume; encrypt using an established backup tool; keep recovery keys separately. Restore into an isolated environment, run schema migrations, validate audit chain/checkpoint, decrypt a known synthetic document, then verify its signature and digest. A full encrypted backup/restore exercise has not yet been automated or executed.
