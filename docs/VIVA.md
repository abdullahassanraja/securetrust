# Viva guide

**What is protected?** Exact original academic PDF bytes and their institutional issuance claims. The wallet, sharing rules and institution checks protect who may read originals.

**Why both hashing and signing?** A hash detects a change against a trusted reference. A signature authenticates the reference and its issuer. A hash stored beside a file without a trusted signature could be replaced with the file.

**Why encryption as well?** Signatures do not hide content. AES-GCM provides confidentiality and authenticated decryption. Each file has an independent key, wrapped under the separately stored master key.

**Does a QR code prove a PDF is unchanged?** No. It finds the issuance record. Only hashing the candidate PDF checks that its bytes match the signed digest.

**Can a valid signature belong to an invalid document?** Yes. A document may be revoked or expired. Historical signature validity and current lifecycle status are different checks.

**Are audit logs tamper-proof?** No. Chaining and independently trusted signed checkpoints make changes detectable. A full host compromise is a stronger threat than a database-only change.

**What does the lab prove?** Each experiment runs a bounded functional correctness check using standard libraries and synthetic data. It demonstrates specific controls, not a comprehensive security assessment.

**What remains?** Explain the boundaries in PROGRESS.md candidly, especially revocable sessions, recovery codes, concurrent audit writes, additional experiments and deployment validation.
