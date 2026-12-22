# Current system architecture

```mermaid
flowchart TD
  B[Browser: React + TypeScript] -->|Same-origin API + CSRF token| F[Flask REST API]
  F --> A[Authentication + role/institution checks]
  A --> D[Document service]
  A --> S[Temporary sharing service]
  A --> L[Synthetic security lab]
  D --> H[SHA-256 fingerprint]
  H --> E[Ed25519 signed issuance record]
  E --> C[AES-256-GCM envelope encryption]
  C --> DB[(SQLAlchemy: SQLite local / PostgreSQL Docker)]
  S --> DB
  F --> DB
  F --> R[Rate limiter: memory local / Redis Docker]
  D --> AU[Audit events: hash chain]
  S --> AU
  L --> AU
  AU --> DB
  AU --> CP[Signed checkpoint outside database]
  K[Private runtime secrets: master/session/audit keys] --> F
```

## Three layers

**Interface:** React provides landing, authentication, verification, dashboard, wallet, sharing, activity, lab, settings and walkthrough pages. Framer Motion handles scroll scenes. Recharts shows recorded activity.

**Backend:** Flask validates requests, checks CSRF, authenticates the session, enforces institution/role rules, processes PDFs and performs cryptographic operations through established Python libraries. Public registration creates student accounts only. Public verification reveals limited institutional information; original content requires account or sharing authorization.

**Persistence:** SQLAlchemy stores accounts, institutions, document ciphertext, wrapped file keys, signed claims, encrypted institutional signing keys, token hashes and audit events. Local development uses SQLite; Docker uses PostgreSQL. Runtime secrets and the signed audit checkpoint are separate files in a private instance directory.

## Issuance sequence

```mermaid
sequenceDiagram
  participant I as Authorized issuer
  participant API as Flask API
  participant Crypto as Document engine
  participant DB as Private database
  I->>API: PDF + owner account + metadata
  API->>API: Check session, role, institution, CSRF, PDF
  API->>Crypto: Original PDF bytes
  Crypto->>Crypto: SHA-256 fingerprint
  Crypto->>Crypto: Sign canonical issuance JSON with Ed25519
  Crypto->>Crypto: Encrypt file with fresh AES-256-GCM key
  Crypto->>Crypto: Wrap file key under external master key
  Crypto->>DB: Ciphertext + wrapped key + signed metadata
  API->>DB: Audit event
  API-->>I: Verification reference
```

## What this architecture does not claim

The application is a functional teaching build. Sessions use signed Flask cookies, not a revocable server-side session store. Ciphertext is currently stored in database binary columns, not a separate object-storage service. Signing keys are encrypted in the database under the external master key, not in an HSM. Local rate limits are in memory. Audit appends/checkpoints target a single worker and need transactional concurrency and remote anchoring for production. No external AI or paid API is required at runtime.
