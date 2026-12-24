import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  motion,
  AnimatePresence,
  useScroll,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import {
  ShieldCheck,
  ArrowUpRight,
  ArrowRight,
  LockKeyhole,
  Fingerprint,
  FileCheck2,
  ChevronRight,
  Plus,
  Search,
  LayoutDashboard,
  Files,
  FlaskConical,
  Activity,
  Settings,
  LogOut,
  Check,
  Copy,
  Download,
  X,
  Link2,
  Loader2,
  Eye,
  Menu,
  AlertTriangle,
  KeyRound,
} from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import "./style.css";
import "./guardian.css";
import "./auth-odyssey.css";
import "./workspace-monochrome.css";
import "./modern-auth.css";
import { WorkspaceGuide } from "./WorkspaceGuide";
type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  institution: string;
};
type Doc = {
  id: string;
  reference: string;
  title: string;
  kind: string;
  status: string;
  issued: number;
  fingerprint: string;
  key_id: string;
  expires: number | null;
};
type Result = {
  status: string;
  reference?: string;
  institution?: string;
  kind?: string;
  checks: { name: string; passed: boolean | null }[];
};
let csrf = "";
let uploadLimitMB = 12;
async function api(path: string, body?: unknown) {
  const response = await fetch("/api" + path, {
    credentials: "same-origin",
    method: body === undefined ? "GET" : "POST",
    headers:
      body instanceof FormData
        ? { "X-CSRF-Token": csrf }
        : { "Content-Type": "application/json", "X-CSRF-Token": csrf },
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });
  if (!response.ok) {
    let data;
    try {
      data = await response.json();
    } catch {
      throw Error(
        "Server unavailable. Check that the Flask backend is running.",
      );
    }
    throw Error(data.error || "Request failed");
  }
  if (response.headers.get("content-type")?.includes("application/pdf")) {
    const blob = await response.blob();
    save(blob, "credential.pdf");
    return { ok: true };
  }
  return response.json();
}
function save(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportJSON(value: unknown, name: string) {
  save(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
    name,
  );
}
const Logo = () => (
  <span className="logo">
    <span className="brand-mark">
      <ShieldCheck size={23} />
    </span>
    securetrust<span className="logo-dot">®</span>
  </span>
);
const Arrow = () => <ArrowUpRight size={18} />;
const date = (n: number) =>
  new Date(n * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function App() {
  const [path, setPath] = useState(location.pathname),
    [user, setUser] = useState<User | null>(null),
    [ready, setReady] = useState(false),
    [toast, setToast] = useState("");
  const navigate = (p: string) => {
    history.pushState({}, "", p);
    setPath(p.split("?")[0]);
    window.scrollTo(0, 0);
  };
  const refresh = async () => {
    try {
      const s = await api("/session");
      csrf = s.csrf;
      uploadLimitMB = s.upload_limit_mb || 12;
      setUser(s.user);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setReady(true);
    }
  };
  function notify(message: string) {
    setToast(message);
    setTimeout(() => setToast(""), 4500);
  }
  useEffect(() => {
    refresh();
    const pop = () => setPath(location.pathname);
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={path}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {path === "/" ? (
            <Landing go={navigate} />
          ) : path === "/login" ? (
            <Login go={navigate} refresh={refresh} />
          ) : path === "/signup" ? (
            <Signup go={navigate} refresh={refresh} />
          ) : path === "/verify" ? (
            <Verify go={navigate} />
          ) : path === "/share" ? (
            <Shared go={navigate} />
          ) : !ready ? (
            <div className="loading">
              <Loader2 className="spin" />
            </div>
          ) : user ? (
            <Workspace
              user={user}
              go={navigate}
              path={path}
              notify={notify}
              refresh={refresh}
            />
          ) : (
            <Login go={navigate} refresh={refresh} />
          )}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            className="toast"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ShieldCheck size={18} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
function GuardianHero({ go }: { go: (p: string) => void }) {
  const scene = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: scene,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 28,
    mass: 0.35,
  });
  const statueY = useTransform(progress, [0, 1], [32, -55]);
  const statueX = useTransform(progress, [0, 1], ["0%", "25%"]);
  const statueRotate = useTransform(progress, [0, 1], [-5, 6]);
  const statueScale = useTransform(progress, [0, 1], [1.05, 0.88]);
  const introOpacity = useTransform(progress, [0, 0.38], [1, 0]);
  const introY = useTransform(progress, [0, 0.45], [0, -100]);
  const revealOpacity = useTransform(progress, [0.38, 0.65], [0, 1]);
  const revealY = useTransform(progress, [0.38, 1], [70, 0]);
  const ringRotate = useTransform(progress, [0, 1], [-25, 80]);
  const ringScale = useTransform(progress, [0, 1], [0.85, 1.2]);
  const tagY = useTransform(progress, [0, 1], [0, -130]);
  return (
    <div
      ref={scene}
      className={"guardian-scene" + (reduced ? " reduced-motion" : "")}
    >
      <section className="hero guardian-hero">
        <div className="hero-grid" />
        <div className="hero-top">
          <span className="eyebrow">
            <i /> DOCUMENT SECURITY. END TO END.
          </span>
          <span className="edition">SECURETRUST / 2.0</span>
        </div>
        <motion.div
          className="hero-head"
          style={reduced ? undefined : { opacity: introOpacity, y: introY }}
        >
          <h1>
            Trust.
            <br />
            <span>On record.</span>
          </h1>
          <div className="hero-copy">
            <p>
              Real documents.
              <br />
              Verifiable proof.
              <br />
              Nothing left to chance.
            </p>
            <button className="button yellow" onClick={() => go("/login")}>
              Enter your workspace <Arrow />
            </button>
            <span className="micro">
              Issue securely. Share privately. Verify instantly.
            </span>
          </div>
        </motion.div>
        <motion.div
          className="guardian-halo"
          aria-hidden="true"
          style={reduced ? undefined : { rotate: ringRotate, scale: ringScale }}
        >
          <span />
          <span />
          <span />
        </motion.div>
        <motion.div
          className="guardian-statue"
          style={
            reduced
              ? undefined
              : {
                  x: statueX,
                  y: statueY,
                  rotate: statueRotate,
                  scale: statueScale,
                }
          }
        >
          <img
            src="/images/athena-guardian.png"
            alt="Classical marble guardian wearing a yellow visor and shield emblem"
            width="1024"
            height="1536"
            fetchPriority="high"
            draggable="false"
          />
        </motion.div>
        {!reduced && (
          <motion.div
            className="guardian-reveal"
            style={{ opacity: revealOpacity, y: revealY }}
          >
            <span className="eyebrow">A GUARDIAN FOR EVERY RECORD</span>
            <h2>
              Original.
              <br />
              Protected.
              <br />
              <em>Proven.</em>
            </h2>
            <p>
              From the moment it’s issued.
              <br />
              To the moment it matters.
            </p>
            <a href="#how" className="button yellow">
              Follow the chain of trust <ArrowRight size={17} />
            </a>
          </motion.div>
        )}
        <motion.div
          className="guardian-tag"
          aria-hidden="true"
          style={reduced ? undefined : { y: tagY }}
        >
          <ShieldCheck size={17} />
          <span>
            INSTITUTIONALLY SIGNED<small>AUTHENTICITY HAS A SIGNATURE.</small>
          </span>
          <i />
        </motion.div>
        <div className="guardian-caption" aria-hidden="true">
          <span>THE GUARDIAN / 001</span>
          <span>
            ANCIENT WISDOM.
            <br />
            MODERN PROTECTION.
          </span>
        </div>
        <div className="hero-bottom">
          <span>A MULTI-LAYER DOCUMENT TRUST SYSTEM</span>
          <a className="scroll-cue" href="#how">
            <span className="scroll-mouse">
              <i />
            </span>
            Scroll to uncover the protection <span>↓</span>
          </a>
          <span>BUILT FOR ACADEMIC CREDENTIALS</span>
        </div>
        {!reduced && (
          <motion.div
            className="guardian-progress"
            style={{ scaleX: progress }}
            aria-hidden="true"
          />
        )}
      </section>
    </div>
  );
}

function OdysseyLab({ go }: { go: (p: string) => void }) {
  const section = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start end", "end start"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  const y = useTransform(progress, [0, 1], [65, -45]);
  const rotate = useTransform(progress, [0, 1], [-7, 4]);
  const scale = useTransform(progress, [0, 1], [0.94, 1.04]);
  return (
    <section ref={section} className="lab-callout section-pad odyssey-section">
      <span className="eyebrow">03 / THE ODYSSEY CONTINUES</span>
      <div className="odyssey-copy">
        <h2>
          Don’t just trust it.
          <br />
          <em>Test it.</em>
        </h2>
        <p>
          Follow the evidence. Challenge the record.
          <br />
          See the protection hold.
        </p>
        <button className="button dark" onClick={() => go("/lab")}>
          Explore the security lab <Arrow />
        </button>
        <span className="odyssey-note">
          SYNTHETIC DOCUMENTS. REAL SECURITY CHECKS.
        </span>
      </div>
      <div className="odyssey-orbit" aria-hidden="true">
        <span>TRUST IS A JOURNEY. PROOF IS THE DESTINATION.</span>
      </div>
      <motion.div
        className="odyssey-statue"
        style={reduced ? undefined : { y, rotate, scale }}
      >
        <img
          src="/images/odysseus-explorer.png"
          alt="Marble statue of Odysseus holding a compass, wearing a dark visor with a yellow edge"
          width="1200"
          height="1296"
          loading="lazy"
          draggable="false"
        />
      </motion.div>
      <div className="odyssey-coordinate" aria-hidden="true">
        <span>THE EXPLORER / 002</span>
        <span>FROM TRUST → TO PROOF</span>
      </div>
    </section>
  );
}

function Landing({ go }: { go: (p: string) => void }) {
  const [stage, setStage] = useState(0);
  const stages = ["Issue", "Protect", "Share", "Verify"];
  useEffect(() => {
    const id = setInterval(() => setStage((x) => (x + 1) % 4), 3500);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="landing">
      <header className="public-nav">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go("/");
          }}
        >
          <Logo />
        </a>
        <nav>
          <a href="#how">How it works</a>
          <a href="#security">Built-in security</a>
          <button onClick={() => go("/lab")}>
            Security lab <Arrow />
          </button>
        </nav>
        <div className="nav-actions">
          <button className="signup-nav" onClick={() => go("/signup")}>
            Sign up
          </button>
          <button className="text-button" onClick={() => go("/login")}>
            Log in
          </button>
          <button className="button yellow" onClick={() => go("/verify")}>
            Verify a document <Arrow />
          </button>
        </div>
      </header>
      <main>
        <GuardianHero go={go} />
        <section id="how" className="how section-pad">
          <div className="section-intro">
            <span className="eyebrow">01 / FROM ISSUE TO PROOF</span>
            <h2>
              One document.
              <br />
              Every layer protected.
            </h2>
            <p>
              A clear chain of trust, from the institution
              <br />
              that issues it to the person who checks it.
            </p>
          </div>
          <div className="lifecycle-tabs">
            {stages.map((s, i) => (
              <button
                className={stage === i ? "selected" : ""}
                onClick={() => setStage(i)}
                key={s}
              >
                <span>0{i + 1}</span>
                {s}
                <ArrowRight size={20} />
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={stage}
              className="lifecycle-detail"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <span className="lifecycle-symbol">
                {
                  [<FileCheck2 />, <LockKeyhole />, <Link2 />, <ShieldCheck />][
                    stage
                  ]
                }
              </span>
              <h3>
                {
                  [
                    "Make it official.",
                    "Keep it private.",
                    "Share on your terms.",
                    "Know it’s authentic.",
                  ][stage]
                }
              </h3>
              <p>
                {
                  [
                    "An authorized institution signs the document. Its original fingerprint becomes a permanent point of reference.",
                    "Each document is encrypted with its own key. Access stays with the people who are allowed to have it.",
                    "Create a temporary link. Set its access limit. Revoke it whenever you need to.",
                    "Check the signature, file integrity and current status. A changed or revoked record never gets a silent pass.",
                  ][stage]
                }
              </p>
              <button
                className="round-button"
                aria-label="Next lifecycle step"
                onClick={() => setStage((stage + 1) % 4)}
              >
                <ArrowRight />
              </button>
            </motion.div>
          </AnimatePresence>
        </section>
        <section id="security" className="security section-pad">
          <div>
            <span className="eyebrow">02 / TRUST HAS A FOUNDATION</span>
            <h2>
              No guesswork.
              <br />
              Just evidence.
            </h2>
          </div>
          <div className="security-rows">
            {[
              [
                <LockKeyhole />,
                "Private by default.",
                "AES-256-GCM encryption",
              ],
              [
                <Fingerprint />,
                "Changes leave a trace.",
                "SHA-256 document fingerprints",
              ],
              [
                <ShieldCheck />,
                "Authenticity has a signature.",
                "Ed25519 institutional signatures",
              ],
            ].map(([icon, title, sub], i) => (
              <motion.div
                whileInView={{ opacity: 1, x: 0 }}
                initial={{ opacity: 0, x: 20 }}
                viewport={{ once: true }}
                className="security-row"
                key={i}
              >
                <span>{icon}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{sub}</p>
                </div>
                <span className="index">0{i + 1}</span>
              </motion.div>
            ))}
          </div>
        </section>
        <OdysseyLab go={go} />
        <section className="final-cta section-pad">
          <h2>
            Good records.
            <br />
            Stronger trust.
          </h2>
          <button className="button yellow" onClick={() => go("/verify")}>
            Verify a document <Arrow />
          </button>
        </section>
      </main>
      <footer>
        <Logo />
        <span>An information security semester project.</span>
        <span>© 2026 SecureTrust</span>
      </footer>
    </div>
  );
}
function Signup({
  go,
  refresh,
}: {
  go: (p: string) => void;
  refresh: () => Promise<void>;
}) {
  const [name, setName] = useState(""),
    [username, setUsername] = useState(""),
    [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [visible, setVisible] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/signup", { name, username, password });
      await refresh();
      go("/dashboard");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page signup-page">
      <aside className="auth-story signup-story">
        <button onClick={() => go("/")}>
          <Logo />
        </button>
        <div className="signup-story-copy">
          <span className="eyebrow">
            <i /> YOUR JOURNEY STARTS HERE
          </span>
          <h1>
            A little trust.
            <br />A stronger
            <br />
            tomorrow.
          </h1>
        </div>
        <img
          className="signup-statue"
          src="/images/odyssey-modern-lounge.png"
          alt="Modern marble voyager wearing sunglasses, with a yellow cup and laptop"
          width="2000"
          height="908"
        />
        <span className="micro">THE GUARDIAN / YOUR RECORDS, PROTECTED.</span>
      </aside>
      <main className="auth-form">
        <button className="back-link" onClick={() => go("/")}>
          ← Back to home
        </button>
        <div>
          <div className="signup-mobile-art" aria-hidden="true">
            <img
              src="/images/odyssey-modern-lounge.png"
              alt=""
              width="2000"
              height="908"
            />
          </div>
          <span className="eyebrow">BEGIN YOUR ODYSSEY</span>
          <h2>Your trust starts here.</h2>
          <p>Create your space. Keep your records close.</p>
          <form onSubmit={submit}>
            <label>
              Your name
              <input
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                placeholder="Alex Morgan"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Username
              <input
                required
                minLength={3}
                maxLength={32}
                pattern="[A-Za-z0-9_]{3,32}"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Choose a username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label>
              Password
              <div className="password-field">
                <input
                  required
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  type={visible ? "text" : "password"}
                  placeholder="At least 12 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  onClick={() => setVisible(!visible)}
                >
                  <Eye size={18} />
                </button>
              </div>
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button disabled={busy} className="button yellow full">
              {busy ? (
                <Loader2 className="spin" size={18} />
              ) : (
                <>
                  Create account <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>
          <p className="signup-prompt">
            Already have an account?{" "}
            <button onClick={() => go("/login")}>
              Sign in <ArrowUpRight size={14} />
            </button>
          </p>
          <div className="auth-note">
            <LockKeyhole size={15} />
            <span>
              No email needed. Just a private space for your credentials.
            </span>
          </div>
        </div>
        <small>SecureTrust 2.0 · Academic demonstration</small>
      </main>
    </div>
  );
}
function Login({
  go,
  refresh,
}: {
  go: (p: string) => void;
  refresh: () => Promise<void>;
}) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [enrollment, setEnrollment] = useState<{
      secret: string;
      uri: string;
    } | null>(null),
    [visible, setVisible] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api(
        enrollment ? "/enroll" : "/login",
        enrollment ? { code } : { email, password, code },
      );
      if (r.enrollment) {
        setEnrollment(r);
        return;
      }
      await refresh();
      go("/dashboard");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <aside className="auth-story">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go("/");
          }}
        >
          <Logo />
        </a>
        <div>
          <span className="eyebrow">
            <i /> YOUR RECORDS. YOUR TRUST.
          </span>
          <h1>
            Proof.
            <br />
            Protected.
          </h1>
          <p>
            A secure home for the documents
            <br />
            that matter.
          </p>
          <div className="auth-emblem">
            <img
              src="/images/odyssey-modern-lounge.png"
              alt="A marble voyager using a laptop beside a yellow cup"
              width="2000"
              height="908"
            />
          </div>
        </div>
        <span className="micro">ENCRYPTED AT REST. VERIFIED BY DESIGN.</span>
      </aside>
      <main className="auth-form">
        <button className="back-link" onClick={() => go("/")}>
          ← Back to home
        </button>
        <div>
          <span className="eyebrow">YOUR SECURE WORKSPACE</span>
          <h2>{enrollment ? "One more layer." : "Welcome back."}</h2>
          <p>
            {enrollment
              ? "Add SecureTrust to your authenticator app."
              : "Sign in to manage your documents with confidence."}
          </p>
          <form onSubmit={submit}>
            {!enrollment ? (
              <>
                <label>
                  Username or institutional email
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder="Your username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Password
                  <div className="password-field">
                    <input
                      type={visible ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      aria-label="Toggle password visibility"
                      onClick={() => setVisible(!visible)}
                    >
                      <Eye size={18} />
                    </button>
                  </div>
                </label>
                <label>
                  Authenticator code{" "}
                  <span className="optional">if already enrolled</span>
                  <input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    maxLength={6}
                  />
                </label>
              </>
            ) : (
              <>
                <div className="enrollment">
                  <KeyRound />
                  <p>Enter this setup key in your authenticator:</p>
                  <code>{enrollment.secret}</code>
                  <a href={enrollment.uri}>
                    Open authenticator app <Arrow />
                  </a>
                </div>
                <label>
                  Confirmation code
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="6-digit code"
                    pattern="[0-9]{6}"
                  />
                </label>
              </>
            )}
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button disabled={busy} className="button yellow full">
              {busy ? (
                <Loader2 className="spin" size={18} />
              ) : enrollment ? (
                "Activate protection"
              ) : (
                "Sign in securely"
              )}
              <ArrowRight size={18} />
            </button>
          </form>
          <p className="signup-prompt">
            New to SecureTrust?{" "}
            <button onClick={() => go("/signup")}>
              Create an account <ArrowUpRight size={14} />
            </button>
          </p>
          <div className="auth-note">
            <LockKeyhole size={15} />
            <span>
              Your records stay private. Administrative access is managed by
              your institution.
            </span>
          </div>
        </div>
        <small>SecureTrust 2.0 · Academic demonstration</small>
      </main>
    </div>
  );
}
function ResultPanel({ result }: { result: Result }) {
  return (
    <motion.div
      className="result-panel"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="result-heading">
        <ShieldCheck />
        <div>
          <span className="eyebrow">VERIFICATION RESULT</span>
          <h3>{result.status}</h3>
        </div>
      </div>
      {result.institution && (
        <p>
          {result.institution} · {result.kind}
        </p>
      )}
      {result.checks.map((c) => (
        <div className="check-row" key={c.name}>
          <span>{c.name}</span>
          <span
            className={
              c.passed === false
                ? "negative"
                : c.passed === null
                  ? "muted"
                  : "positive"
            }
          >
            {c.passed === null
              ? "Not checked"
              : c.passed
                ? "Passed ✓"
                : "Failed ×"}
          </span>
        </div>
      ))}
      {result.checks.some((c) => c.passed === null) && (
        <p className="notice">
          The record was checked. Upload the candidate PDF to confirm the file
          is unchanged.
        </p>
      )}
      <button
        className="button outline"
        onClick={() => exportJSON(result, "verification-report.json")}
      >
        Download report <Download size={16} />
      </button>
    </motion.div>
  );
}
function Verify({ go }: { go: (p: string) => void }) {
  const [reference, setReference] = useState(
      new URLSearchParams(location.search).get("ref") || "",
    ),
    [file, setFile] = useState<File | null>(null),
    [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("reference", reference);
      if (file) form.append("file", file);
      setResult(await api("/verify", form));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="portal">
      <header className="public-nav">
        <button onClick={() => go("/")}>
          <Logo />
        </button>
        <button className="button outline" onClick={() => go("/login")}>
          Institutional login <Arrow />
        </button>
      </header>
      <main className="verify-main">
        <span className="eyebrow">
          <i /> INDEPENDENT VERIFICATION
        </span>
        <h1>
          Trust starts
          <br />
          with a check.
        </h1>
        <p>Confirm who issued it. Know if it changed.</p>
        <form onSubmit={submit} className="verify-form">
          <label>
            Verification reference
            <input
              required
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="ST-XXXXXXXXXXXX"
            />
          </label>
          <FileInput file={file} setFile={setFile} />
          <p className="micro">
            PDF optional. Required to check file integrity. Maximum{" "}
            {uploadLimitMB} MB.
          </p>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button className="button yellow full" disabled={busy}>
            {busy ? <Loader2 className="spin" /> : "Verify document"}
            <ShieldCheck size={18} />
          </button>
        </form>
        {result && <ResultPanel result={result} />}
        <div className="verify-foot">
          <LockKeyhole size={15} /> Only safe institutional metadata is
          disclosed.
        </div>
      </main>
    </div>
  );
}
function FileInput({
  file,
  setFile,
}: {
  file: File | null;
  setFile: (f: File | null) => void;
}) {
  return (
    <label
      className="dropzone"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        setFile(e.dataTransfer.files[0] || null);
      }}
    >
      <FileCheck2 size={28} />
      <strong>{file ? file.name : "Drop your PDF here"}</strong>
      <span>
        {file ? "Click to choose another file" : "or click to browse"}
      </span>
      <input
        type="file"
        accept="application/pdf"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />
    </label>
  );
}
function Shared({ go }: { go: (p: string) => void }) {
  const [message, setMessage] = useState(""),
    [result, setResult] = useState<Result | null>(null);
  return (
    <div className="portal">
      <header className="public-nav">
        <button onClick={() => go("/")}>
          <Logo />
        </button>
      </header>
      <main className="verify-main">
        <span className="eyebrow">PRIVATE DOCUMENT ACCESS</span>
        <h1>
          Shared with
          <br />
          confidence.
        </h1>
        <p>Opening this link uses one permitted access.</p>
        <button
          className="button yellow"
          onClick={async () => {
            try {
              const token = new URLSearchParams(location.hash.slice(1)).get(
                "token",
              );
              const r = await api("/access", { token });
              if (r.status) setResult(r);
              else setMessage("Document downloaded.");
            } catch (e) {
              setMessage((e as Error).message);
            }
          }}
        >
          Open shared document <Arrow />
        </button>
        {message && <p role="status">{message}</p>}
        {result && <ResultPanel result={result} />}
      </main>
    </div>
  );
}
const navigation = [
  ["/guide", "How it works", FileCheck2],
  ["/dashboard", "Overview", LayoutDashboard],
  ["/documents", "Documents", Files],
  ["/wallet", "Credential wallet", ShieldCheck],
  ["/shares", "Secure sharing", Link2],
  ["/operations", "Security activity", Activity],
  ["/lab", "Security lab", FlaskConical],
  ["/settings", "Settings", Settings],
] as const;
function Workspace({
  user,
  go,
  path,
  notify,
  refresh,
}: {
  user: User;
  go: (p: string) => void;
  path: string;
  notify: (s: string) => void;
  refresh: () => Promise<void>;
}) {
  const [docs, setDocs] = useState<Doc[]>([]),
    [events, setEvents] = useState<any[]>([]),
    [error, setError] = useState(""),
    [modal, setModal] = useState<"issue" | Doc | null>(null),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [mobile, setMobile] = useState(false),
    [page, setPage] = useState(0);
  const load = async () => {
    try {
      setDocs(await api("/documents"));
      if (user.role !== "student") setEvents(await api("/events"));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    load();
  }, [path]);
  const [signingOut, setSigningOut] = useState(false);
  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await api("/logout", {});
      await refresh();
      go("/login");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setSigningOut(false);
    }
  };
  const title = navigation.find((n) => n[0] === path)?.[1] || "Overview";
  const filtered = docs.filter(
    (d) =>
      (d.title + " " + d.reference)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "all" || d.status === filter),
  );
  return (
    <div className="workspace">
      <aside className={"sidebar " + (mobile ? "open" : "")}>
        <button onClick={() => go("/")}>
          <Logo />
        </button>
        <div className="institution">
          <span className="institution-icon">N</span>
          <div>
            <strong>{user.institution}</strong>
            <span>Institution workspace</span>
          </div>
          <ChevronRight size={14} />
        </div>
        <span className="sidebar-label">WORKSPACE</span>
        <nav>
          {navigation
            .filter(
              (n) =>
                user.role !== "student" ||
                !["/operations", "/settings"].includes(n[0]),
            )
            .map(([url, label, Icon]) => (
              <button
                className={path === url ? "active" : ""}
                onClick={() => {
                  go(url);
                  setMobile(false);
                }}
                key={url}
              >
                <Icon size={18} />
                {label}
                {url === "/lab" && <span className="new-label">LAB</span>}
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="protected">
            <ShieldCheck size={18} />
            <div>
              <strong>Protection is built in.</strong>
              <span>Encrypted. Signed. Accountable.</span>
            </div>
          </div>
          <button
            className="profile"
            onClick={signOut}
            disabled={signingOut}
            aria-label="Sign out"
          >
            <span className="avatar">
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </span>
            <span>
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </span>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-header">
          <button
            className="mobile-menu"
            aria-label="Open menu"
            onClick={() => setMobile(!mobile)}
          >
            <Menu />
          </button>
          <span>
            Workspace <ChevronRight size={13} /> <strong>{title}</strong>
          </span>
          <div>
            <span className="live">
              <i /> System operational
            </span>
            <span className="header-divider" />
            <button className="sign-out-button" onClick={signOut} disabled={signingOut}>
              <LogOut size={16} />
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
            <span className="avatar small">
              {user.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </span>
          </div>
        </header>
        <main className="workspace-content">
          <div className="page-heading">
            <div>
              <span className="eyebrow">
                {path === "/dashboard"
                  ? "YOUR TRUST, AT A GLANCE"
                  : "SECURETRUST / WORKSPACE"}
              </span>
              <h1>
                {path === "/dashboard"
                  ? `Good to see you, ${user.name.split(" ")[0]}.`
                  : title}
              </h1>
              <p>
                {path === "/dashboard"
                  ? "Your documents are protected. Here’s the latest."
                  : path === "/documents"
                    ? "Every record. Every layer of protection."
                    : path === "/lab"
                      ? "Controlled experiments. Real backend evidence."
                      : path === "/wallet"
                        ? "Your achievements, securely in your hands."
                        : "Clear controls. Verifiable actions."}
              </p>
            </div>
            {user.role !== "student" &&
              ["/dashboard", "/documents"].includes(path) && (
                <button
                  className="button yellow"
                  onClick={() => setModal("issue")}
                >
                  <Plus size={17} /> Issue document
                </button>
              )}
          </div>
          {error && <p className="error">{error}</p>}
          {path === "/dashboard" && (
            <>
              <div className="stat-grid">
                {[
                  [
                    Files,
                    "Documents issued",
                    docs.length,
                    "Your institutional records",
                  ],
                  [
                    ShieldCheck,
                    "Active credentials",
                    docs.filter((d) => d.status === "active").length,
                    "Current and available",
                  ],
                  [
                    Activity,
                    "Verification checks",
                    events.filter((e) => e.type === "verification").length,
                    "Recorded in the last 100 events",
                  ],
                  [
                    LockKeyhole,
                    "Encrypted at rest",
                    docs.length ? "100%" : "—",
                    "AES-256-GCM protected",
                  ],
                ].map(([Icon, label, value, caption]: any, i) => (
                  <motion.div
                    className="stat-card"
                    key={label}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                  >
                    <div>
                      <span>{label}</span>
                      <Icon size={18} />
                    </div>
                    <strong>{value}</strong>
                    <small>{caption}</small>
                  </motion.div>
                ))}
              </div>
              <div className="dashboard-middle">
                <section className="panel chart-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Verification activity</h3>
                      <p>Real checks over the last seven days</p>
                    </div>
                    <span className="chip">Last 7 days</span>
                  </div>
                  <div className="chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={Array.from({ length: 7 }, (_, i) => {
                          const d = new Date();
                          d.setDate(d.getDate() - 6 + i);
                          return {
                            day: d.toLocaleDateString("en-US", {
                              weekday: "short",
                            }),
                            checks: events.filter(
                              (e) =>
                                e.type === "verification" &&
                                new Date(e.timestamp * 1000).toDateString() ===
                                  d.toDateString(),
                            ).length,
                          };
                        })}
                      >
                        <defs>
                          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                            <stop
                              offset="0%"
                              stopColor="#d4d4d4"
                              stopOpacity={0.4}
                            />
                            <stop
                              offset="100%"
                              stopColor="#d4d4d4"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <XAxis
                          dataKey="day"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 11, fill: "#929292" }}
                        />
                        <Tooltip
                          contentStyle={{
                            background: "#202020",
                            border: "1px solid #454545",
                            borderRadius: 8,
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="checks"
                          stroke="#eeeeee"
                          strokeWidth={2}
                          fill="url(#fill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>
                <section className="trust-panel">
                  <div className="trust-orb">
                    <ShieldCheck size={48} strokeWidth={1} />
                  </div>
                  <span className="eyebrow">LAYERED BY DESIGN</span>
                  <h3>
                    Trust is more than
                    <br />a checkmark.
                  </h3>
                  <p>
                    Encryption protects the file.
                    <br />
                    Signatures prove its origin.
                    <br />
                    Verification checks its status.
                  </p>
                  <button onClick={() => go("/lab")}>
                    See the security work <Arrow />
                  </button>
                </section>
              </div>
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Recent documents</h3>
                    <p>Your latest issued credentials</p>
                  </div>
                  <button
                    className="subtle-link"
                    onClick={() => go("/documents")}
                  >
                    View all documents <ArrowRight size={15} />
                  </button>
                </div>
                <DocumentTable
                  docs={docs.slice(-4).reverse()}
                  select={setModal}
                />
              </div>
              <div className="dashboard-bottom">
                <ShieldCheck size={16} />
                <span>
                  Every document uses an individual encryption key and an
                  institutional signature.
                </span>
                <span>SECURITY, IN EVERY LAYER.</span>
              </div>
            </>
          )}
          {["/documents", "/wallet"].includes(path) && (
            <>
              <div className="table-toolbar">
                <div className="search">
                  <Search size={17} />
                  <input
                    placeholder="Search documents or reference…"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(0);
                    }}
                  />
                </div>
                <select
                  aria-label="Filter by status"
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="revoked">Revoked</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
              <div className="panel">
                <DocumentTable
                  docs={filtered.slice(page * 8, page * 8 + 8)}
                  select={setModal}
                />
                <div className="pagination">
                  <span>{filtered.length} documents</span>
                  <button disabled={!page} onClick={() => setPage(page - 1)}>
                    Previous
                  </button>
                  <span>{page + 1}</span>
                  <button
                    disabled={(page + 1) * 8 >= filtered.length}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
          {path === "/guide" && (
            <WorkspaceGuide role={user.role} account={user.email} go={go} />
          )}
          {path === "/lab" && <Lab notify={notify} />}
          {path === "/shares" && <Shares notify={notify} />}
          {path === "/settings" && <SettingsPage notify={notify} />}
          {path === "/operations" && <Operations events={events} />}
        </main>
      </div>
      <AnimatePresence>
        {modal && (
          <div className="modal-backdrop" onClick={() => setModal(null)}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={
                modal === "issue" ? "Issue document" : "Document details"
              }
              className="modal"
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="close"
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <X />
              </button>
              {modal === "issue" ? (
                <Issue
                  close={() => {
                    setModal(null);
                    load();
                  }}
                  notify={notify}
                />
              ) : (
                <DocumentDetail
                  doc={modal}
                  user={user}
                  notify={notify}
                  reload={() => {
                    load();
                    setModal(null);
                  }}
                />
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
function DocumentTable({
  docs,
  select,
}: {
  docs: Doc[];
  select: (d: Doc) => void;
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>DOCUMENT NAME</th>
            <th>TYPE</th>
            <th>ISSUED</th>
            <th>STATUS</th>
            <th aria-label="Open document" />
          </tr>
        </thead>
        <tbody>
          {docs.map((d) => (
            <tr key={d.id} onClick={() => select(d)}>
              <td>
                <div className="document-name">
                  <span className="file-icon">
                    <FileCheck2 size={19} />
                  </span>
                  <span>
                    <strong>{d.title}</strong>
                    <small>{d.reference}</small>
                  </span>
                </div>
              </td>
              <td>{d.kind}</td>
              <td>{date(d.issued)}</td>
              <td>
                <span className={"badge " + d.status}>
                  <i />
                  {d.status}
                </span>
              </td>
              <td>
                <button
                  aria-label={"View " + d.title}
                  onClick={(e) => {
                    e.stopPropagation();
                    select(d);
                  }}
                >
                  <ArrowUpRight size={18} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!docs.length && (
        <div className="empty">
          <Files />
          <h3>No documents here yet.</h3>
          <p>Issued documents will appear here.</p>
        </div>
      )}
    </div>
  );
}
function Issue({
  close,
  notify,
}: {
  close: () => void;
  notify: (s: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [recipients, setRecipients] = useState<
    { id: string; name: string; account: string }[]
  >([]);
  const [recipientsLoading, setRecipientsLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api("/recipients")
      .then((data) => {
        if (active) setRecipients(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setRecipientsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <>
      <span className="eyebrow">CREATE A TRUSTED RECORD</span>
      <h2>Make it official.</h2>
      <p>The original PDF is hashed, signed and encrypted.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!file) {
            setError("Choose a PDF.");
            return;
          }
          setBusy(true);
          try {
            const data = new FormData(e.currentTarget);
            data.set("file", file);
            await api("/documents", data);
            notify("Document issued, signed and encrypted.");
            close();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Document title
          <input
            name="title"
            required
            placeholder="Academic transcript · Fall 2026"
          />
        </label>
        <label>
          Recipient
          <select
            name="owner"
            required
            defaultValue=""
            disabled={recipientsLoading}
          >
            <option value="" disabled>
              {recipientsLoading
                ? "Loading students…"
                : "Choose a student in your institution"}
            </option>
            {recipients.map((student) => (
              <option key={student.id} value={student.account}>
                {student.name} — {student.account}
              </option>
            ))}
          </select>
          {!recipientsLoading && !recipients.length && (
            <span className="optional">
              No students found. A student must sign up before you can issue
              their document.
            </span>
          )}
        </label>
        <div className="form-grid">
          <label>
            Type
            <select name="kind">
              <option>Transcript</option>
              <option>Degree</option>
              <option>Letter</option>
              <option>Certificate</option>
            </select>
          </label>
          <label>
            Expires <span className="optional">optional</span>
            <input name="expires" type="date" />
          </label>
        </div>
        <FileInput file={file} setFile={setFile} />
        {error && <p className="error">{error}</p>}
        <button
          disabled={busy || recipientsLoading || !recipients.length}
          className="button yellow full"
        >
          {busy ? <Loader2 className="spin" /> : "Issue securely"}
          <ShieldCheck size={18} />
        </button>
      </form>
    </>
  );
}
function DocumentDetail({
  doc,
  user,
  notify,
  reload,
}: {
  doc: Doc;
  user: User;
  notify: (s: string) => void;
  reload: () => void;
}) {
  const [share, setShare] = useState(""),
    [reason, setReason] = useState(""),
    [hours, setHours] = useState(24),
    [maximum, setMaximum] = useState(1),
    [download, setDownload] = useState(false),
    [compare, setCompare] = useState<File | null>(null),
    [diff, setDiff] = useState<any>(null);
  const action = async (fn: () => Promise<void>) => {
    try {
      await fn();
    } catch (e) {
      notify((e as Error).message);
    }
  };
  return (
    <>
      <span className="eyebrow">DOCUMENT SECURITY</span>
      <h2>{doc.title}</h2>
      <span className={"badge " + doc.status}>
        <i />
        {doc.status}
      </span>
      <div className="detail-list">
        <div>
          <span>Verification reference</span>
          <code>{doc.reference}</code>
        </div>
        <div>
          <span>Issued</span>
          <strong>{date(doc.issued)}</strong>
        </div>
        <div>
          <span>Expires</span>
          <strong>{doc.expires ? date(doc.expires) : "No expiration"}</strong>
        </div>
        <div>
          <span>SHA-256 fingerprint</span>
          <code>{doc.fingerprint}</code>
        </div>
        <div>
          <span>Signing key</span>
          <code>{doc.key_id}</code>
        </div>
        <div>
          <span>Storage protection</span>
          <strong>AES-256-GCM · Envelope encryption</strong>
        </div>
      </div>
      <div className="action-row">
        <a
          className="button yellow"
          href={"/api/documents/" + doc.id + "/download"}
        >
          <Download size={16} /> Download PDF
        </a>
        <a
          className="button outline"
          href={"/api/documents/" + doc.id + "/qr"}
          target="_blank"
        >
          Verification QR <Arrow />
        </a>
      </div>
      <hr />
      <h3>Share on your terms.</h3>
      <div className="form-grid">
        <label>
          Expires in
          <select value={hours} onChange={(e) => setHours(+e.target.value)}>
            <option value={1}>1 hour</option>
            <option value={24}>24 hours</option>
            <option value={168}>7 days</option>
          </select>
        </label>
        <label>
          Maximum accesses
          <input
            type="number"
            min="1"
            max="100"
            value={maximum}
            onChange={(e) => setMaximum(+e.target.value)}
          />
        </label>
      </div>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={download}
          onChange={(e) => setDownload(e.target.checked)}
        />{" "}
        Allow PDF download
      </label>
      <button
        className="button outline"
        onClick={() =>
          action(async () => {
            const r = await api("/documents/" + doc.id + "/shares", {
              hours,
              maximum,
              download,
            });
            setShare(location.origin + "/share#token=" + r.token);
          })
        }
      >
        Create secure link <Link2 size={16} />
      </button>
      {share && (
        <div className="share-result">
          <code>{share}</code>
          <button
            aria-label="Copy sharing link"
            onClick={() => {
              navigator.clipboard.writeText(share);
              notify("Sharing link copied.");
            }}
          >
            <Copy size={16} />
          </button>
        </div>
      )}
      <hr />
      <h3>Compare a candidate PDF</h3>
      <p className="muted">Authorized comparison with the original text.</p>
      <FileInput file={compare} setFile={setCompare} />
      <button
        disabled={!compare}
        className="button outline"
        onClick={() =>
          action(async () => {
            const form = new FormData();
            form.append("file", compare!);
            setDiff(await api("/documents/" + doc.id + "/compare", form));
          })
        }
      >
        Compare text <Search size={16} />
      </button>
      {diff && (
        <pre>
          {diff.integrity
            ? "Exact file match."
            : diff.diff.join("\n") ||
              "Files differ. No text changes detected; visual or metadata changes may exist."}
        </pre>
      )}
      {user.role !== "student" && doc.status !== "revoked" && (
        <>
          <hr />
          <h3>Revoke document</h3>
          <label>
            Reason
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is this document being revoked?"
            />
          </label>
          <button
            className="button danger"
            disabled={reason.trim().length < 5}
            onClick={() =>
              action(async () => {
                await api("/documents/" + doc.id + "/revoke", { reason });
                notify("Document revoked. Issuance history retained.");
                reload();
              })
            }
          >
            Revoke document
          </button>
        </>
      )}
    </>
  );
}
const experiments = [
  [
    "integrity",
    "01",
    "Document integrity",
    "Change a synthetic CGPA. Compare the original and candidate SHA-256 fingerprints.",
    Fingerprint,
  ],
  [
    "signature",
    "02",
    "Institutional signatures",
    "Verify an original fixture, then check that changed signed metadata is rejected.",
    ShieldCheck,
  ],
  [
    "encryption",
    "03",
    "Encrypted storage",
    "Decrypt an authorized fixture and check rejection of modified ciphertext.",
    LockKeyhole,
  ],
  [
    "password",
    "04",
    "Password storage",
    "Hash the same synthetic password twice. See unique Argon2id salts.",
    KeyRound,
  ],
  [
    "mfa",
    "05",
    "Second-factor checks",
    "Check that an invalid authenticator code is rejected.",
    ShieldCheck,
  ],
  [
    "audit",
    "06",
    "Audit integrity",
    "Change a disposable event and detect the hash-chain inconsistency.",
    Activity,
  ],
] as const;
function Lab({ notify }: { notify: (s: string) => void }) {
  const [selected, setSelected] = useState("integrity"),
    [value, setValue] = useState("3.90"),
    [results, setResults] = useState<any[]>([]),
    [busy, setBusy] = useState(false);
  async function run(all = false) {
    setBusy(true);
    try {
      const list = all ? experiments.map((e) => e[0]) : [selected];
      const next = [];
      for (const experiment of list)
        next.push(await api("/lab", { experiment, value }));
      setResults(next);
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="lab-guardian">
        <div>
          <span className="eyebrow">THE ODYSSEY / EXPERIMENTS</span>
          <h2>
            Question the record.
            <br />
            <em>Follow the proof.</em>
          </h2>
          <p>
            A guided journey through the layers
            <br />
            that protect your documents.
          </p>
        </div>
        <div className="lab-guardian-orbit" aria-hidden="true" />
        <img
          src="/images/odysseus-explorer.png"
          alt="Odysseus, the marble explorer, holding a compass"
          width="1214"
          height="1311"
        />
        <span className="lab-guardian-label">THE EXPLORER / 002</span>
      </section>
      <div className="lab-banner">
        <FlaskConical />
        <span>
          <strong>A safe place to ask “what if?”</strong>
          <small>
            Disposable synthetic fixtures. No changes to your documents.
          </small>
        </span>
        <span className="chip">ISOLATED DEMONSTRATION</span>
      </div>
      <div className="lab-layout">
        <nav className="experiment-nav">
          {experiments.map(([id, num, name, , Icon]) => (
            <button
              className={selected === id ? "active" : ""}
              onClick={() => {
                setSelected(id);
                setResults([]);
              }}
              key={id}
            >
              <span>{num}</span>
              <Icon size={17} />
              {name}
              <ChevronRight size={15} />
            </button>
          ))}
        </nav>
        <section className="panel experiment">
          <span className="eyebrow">LIVE BACKEND EXPERIMENT</span>
          <h2>{experiments.find((e) => e[0] === selected)?.[2]}</h2>
          <p>{experiments.find((e) => e[0] === selected)?.[3]}</p>
          {selected === "integrity" && (
            <div className="fixture">
              <div>
                <span>Original CGPA</span>
                <strong>3.50</strong>
              </div>
              <ArrowRight />
              <label>
                Candidate CGPA
                <input
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  maxLength={20}
                />
              </label>
            </div>
          )}
          <div className="action-row">
            <button
              className="button yellow"
              disabled={busy}
              onClick={() => run()}
            >
              {busy ? (
                <Loader2 className="spin" size={17} />
              ) : (
                <FlaskConical size={17} />
              )}
              Run experiment
            </button>
            <button
              className="button outline"
              disabled={busy}
              onClick={() => run(true)}
            >
              Run all checks
            </button>
            <button
              className="text-button"
              onClick={() => {
                setResults([]);
                setValue("3.90");
              }}
            >
              Reset
            </button>
          </div>
          {results.length > 0 && (
            <>
              <div className="results-title">
                <h3>Execution evidence</h3>
                <button
                  className="subtle-link"
                  onClick={() =>
                    exportJSON(
                      {
                        generated: new Date().toISOString(),
                        synthetic: true,
                        results,
                      },
                      "security-lab-report.json",
                    )
                  }
                >
                  <Download size={16} /> Export report
                </button>
              </div>
              {results.map((r) => (
                <div className="experiment-result" key={r.experiment}>
                  <div>
                    <span className={r.passed ? "positive" : "negative"}>
                      {r.passed ? (
                        <Check size={18} />
                      ) : (
                        <AlertTriangle size={18} />
                      )}{" "}
                      {r.passed
                        ? "Expected protection confirmed"
                        : "Expected outcome not observed"}
                    </span>
                    <small>
                      {r.experiment} · {r.elapsed_ms} ms
                    </small>
                  </div>
                  <pre>{JSON.stringify(r.evidence, null, 2)}</pre>
                </div>
              ))}
            </>
          )}
        </section>
      </div>
    </>
  );
}
function Shares({ notify }: { notify: (s: string) => void }) {
  const [shares, setShares] = useState<any[]>([]);
  const load = () =>
    api("/shares")
      .then(setShares)
      .catch((e) => notify(e.message));
  useEffect(() => {
    load();
  }, []);
  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h3>Access, with an end date.</h3>
          <p>Create links from a document’s security details.</p>
        </div>
        <Link2 />
      </div>
      {shares.map((s) => (
        <div className="share-row" key={s.id}>
          <div>
            <strong>{s.title}</strong>
            <p>
              {s.uses} / {s.maximum} accesses · Expires {date(s.expires)} ·{" "}
              {s.download ? "Download permitted" : "Verification only"}
            </p>
          </div>
          <span
            className={
              "badge " +
              (s.revoked || s.expires < Date.now() / 1000
                ? "revoked"
                : "active")
            }
          >
            {s.revoked
              ? "Revoked"
              : s.expires < Date.now() / 1000
                ? "Expired"
                : "Active"}
          </span>
          <button
            disabled={s.revoked}
            onClick={async () => {
              try {
                await api("/shares/" + s.id + "/revoke", {});
                load();
              } catch (e) {
                notify((e as Error).message);
              }
            }}
          >
            Revoke
          </button>
        </div>
      ))}
      {!shares.length && (
        <div className="empty">
          <Link2 />
          <h3>No sharing links yet.</h3>
          <p>Open a document to create a temporary access link.</p>
        </div>
      )}
    </div>
  );
}
function SettingsPage({ notify }: { notify: (s: string) => void }) {
  const [keys, setKeys] = useState<any[]>([]),
    [audit, setAudit] = useState<any>(null),
    [password, setPassword] = useState("");
  useEffect(() => {
    api("/keys")
      .then(setKeys)
      .catch((e) => notify(e.message));
  }, []);
  return (
    <div className="settings-grid">
      <section className="panel settings-panel">
        <KeyRound />
        <h2>Institutional signing keys</h2>
        <p>Retired keys remain trusted for historical signatures.</p>
        {keys.map((k) => (
          <div className="key-row" key={k.id}>
            <code>{k.id}</code>
            <span className="badge active">{k.status}</span>
          </div>
        ))}
        <label>
          Re-enter password to rotate
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button
          className="button outline"
          disabled={!password}
          onClick={async () => {
            try {
              await api("/keys/rotate", { password });
              setKeys(await api("/keys"));
              setPassword("");
              notify("Signing key rotated. Previous key retired.");
            } catch (e) {
              notify((e as Error).message);
            }
          }}
        >
          Rotate signing key <Arrow />
        </button>
      </section>
      <section className="panel settings-panel">
        <Activity />
        <h2>Audit integrity</h2>
        <p>
          Verify the event chain and its separately stored signed checkpoint.
          Tamper-evident, rather than tamper-proof.
        </p>
        <button
          className="button yellow"
          onClick={async () => {
            try {
              setAudit(await api("/audit"));
            } catch (e) {
              notify((e as Error).message);
            }
          }}
        >
          Check audit integrity <ShieldCheck size={17} />
        </button>
        {audit && (
          <div className="audit-result">
            <strong className={audit.valid ? "positive" : "negative"}>
              {audit.valid ? "Integrity verified" : "Integrity check failed"}
            </strong>
            <p>{audit.events} events checked</p>
            <p>
              Chain: {audit.chain ? "Valid" : "Invalid"} · Checkpoint:{" "}
              {audit.checkpoint ? "Valid" : "Invalid"}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
function Operations({ events }: { events: any[] }) {
  const [query, setQuery] = useState("");
  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h3>An accountable history.</h3>
          <p>
            Latest 100 institutional security events. Suspicious patterns
            require review.
          </p>
        </div>
        <select
          aria-label="Filter security events"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        >
          <option value="">All events</option>
          <option value="verification">Verification</option>
          <option value="document">Documents</option>
          <option value="authentication">Authentication</option>
          <option value="lab">Lab</option>
          <option value="share">Sharing</option>
        </select>
      </div>
      {events
        .filter((e) => e.type.includes(query))
        .map((e) => (
          <div className="event-row" key={e.id}>
            <span className="event-icon">
              <Activity size={17} />
            </span>
            <div>
              <strong>{e.type.replaceAll(".", " / ")}</strong>
              <small>
                {e.outcome} · {e.target || "Platform"}
              </small>
            </div>
            <time>{new Date(e.timestamp * 1000).toLocaleString()}</time>
          </div>
        ))}
      {!events.length && <div className="empty">No security events yet.</div>}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
