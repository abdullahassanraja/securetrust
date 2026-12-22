import { ArrowUpRight, FileCheck2, ShieldCheck } from "lucide-react";

export function WorkspaceGuide({
  role,
  account,
  go,
}: {
  role: string;
  account: string;
  go: (path: string) => void;
}) {
  const student = role === "student";
  const steps = student
    ? [
        [
          "01",
          "Receive your document",
          "Your institution issues a credential to your account. New accounts start with an empty wallet.",
          "/wallet",
          "Open your wallet",
        ],
        [
          "02",
          "Inspect the record",
          "Open a document to see its reference, fingerprint, issue date and current status.",
          "/documents",
          "View documents",
        ],
        [
          "03",
          "Download or share",
          "Download your authorized PDF, or create a temporary link with an expiration and access limit.",
          "/shares",
          "Manage links",
        ],
        [
          "04",
          "Check it independently",
          "Use the public verification page. Include the original PDF to check its exact bytes.",
          "/verify",
          "Verify a document",
        ],
        [
          "05",
          "See why it works",
          "Run the synthetic lab experiments. They demonstrate the controls without touching your documents.",
          "/lab",
          "Explore the lab",
        ],
      ]
    : [
        [
          "01",
          "Issue a PDF",
          "Choose Issue document, enter the owner’s account reference and upload the original PDF.",
          "/documents",
          "Issue a document",
        ],
        [
          "02",
          "Let the backend protect it",
          "SecureTrust fingerprints the PDF, signs its issuance record and encrypts the file before storing it.",
          "/documents",
          "Inspect a record",
        ],
        [
          "03",
          "Verify or share",
          "Send the public reference or a temporary authorized link. A reference does not grant access to private content.",
          "/shares",
          "Manage links",
        ],
        [
          "04",
          "Manage its lifecycle",
          "Revoke an issued record with a reason when necessary. Its issuance history stays available.",
          "/documents",
          "Manage documents",
        ],
        [
          "05",
          "Review the evidence",
          "Review institutional events and run isolated lab experiments to explain the security controls.",
          "/operations",
          "Review activity",
        ],
      ];
  return (
    <div className="workspace-guide">
      <section className="guide-intro panel">
        <ShieldCheck />
        <div>
          <span className="eyebrow">YOUR FIRST FIVE STEPS</span>
          <h2>From document to proof.</h2>
          <p>
            {student
              ? "Start with your wallet. Your institution supplies the official record."
              : "Start with an original PDF. SecureTrust creates the protected issuance record."}
          </p>
        </div>
      </section>
      {student && (
        <div className="guide-account">
          <span>Give your issuer this account reference</span>
          <code>{account}</code>
          <small>
            This is an internal account identifier. No email service is
            required.
          </small>
        </div>
      )}
      <div className="guide-steps">
        {steps.map(([number, title, description, path, action]) => (
          <section className="panel guide-step" key={number}>
            <span className="guide-number">{number}</span>
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
              <button className="subtle-link" onClick={() => go(path)}>
                {action}
                <ArrowUpRight size={15} />
              </button>
            </div>
          </section>
        ))}
      </div>
      <section className="panel guide-proof">
        <FileCheck2 />
        <div>
          <h3>Two different checks.</h3>
          <p>
            <strong>Reference only:</strong> validates the issuance record,
            signature and current status.
          </p>
          <p>
            <strong>Reference + PDF:</strong> also checks whether that file
            matches the signed fingerprint.
          </p>
        </div>
      </section>
    </div>
  );
}
