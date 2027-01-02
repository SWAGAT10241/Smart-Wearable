import { Link } from "react-router-dom";
import loginBackground from "../../assets/images/login-background.webp";
import {
  PiArrowLeft,
  PiHeartbeat,
  PiMapPin,
  PiPersonSimpleThrow,
  PiShieldCheck,
} from "react-icons/pi";

const FEATURES = [
  [
    <PiHeartbeat key="pulse" />,
    "Pulse & Blood Oxygen",
    "Checks heart rate and SpO₂ right on your wrist.",
  ],
  [
    <PiPersonSimpleThrow key="fall" />,
    "Fall & Impact Detection",
    "Watches for hard falls with a 30s wrist cancel timer.",
  ],
  [
    <PiMapPin key="loc" />,
    "GPS & 6-Hour Trail History",
    "Shares NEO-6M coordinates and recent vitals only during alerts.",
  ],
  [
    <PiShieldCheck key="shield" />,
    "Signed Rescue Alerts",
    "Pairs hardware with Ed25519 keys so responders trust every alert.",
  ],
];

export default function AuthLayout({ headline, children }) {
  return (
    <div
      className="relative flex min-h-svh flex-col overflow-x-clip tg-scrollbar bg-[var(--surface-canvas)]"
      style={{
        backgroundImage: `url(${loginBackground})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[var(--surface-canvas)] opacity-[0.84]" />

      {/* Gradients */}
      <div className="hidden lg:block absolute inset-y-0 left-0 w-[52%] bg-gradient-to-b from-[var(--surface-canvas)] via-[var(--surface-canvas)]/90 to-transparent" />
      <div className="absolute inset-y-0 right-0 w-full lg:w-[48%] bg-gradient-to-b from-[var(--surface-canvas)]/90 via-[var(--surface-canvas)]/80 to-[var(--surface-canvas)]/60" />

      <div className="relative z-10 flex flex-1 flex-col lg:flex-row">
        {/* Left content (Branding & Features) */}
        <div className="flex w-full flex-col justify-center px-[var(--space-6)] py-[var(--space-8)] sm:px-[var(--space-10)] lg:w-[50%] lg:px-[var(--space-10)] xl:w-[52%] xl:px-[var(--space-16)] lg:py-[var(--space-10)]">
        
        {/* Top bar with clickable Home brand mark & explicit exit */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-[var(--space-3)] rounded-[var(--btn-radius)] text-[var(--font-size-2xl)] font-bold tracking-tight text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--border-focus)]/50 bg-[var(--action-primary)]/15 text-[var(--action-primary)]">
              <PiShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>

            <span>
              Trail<span className="text-[var(--action-primary)]">Guard</span>
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-default)] bg-[var(--surface-card)]/80 px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <PiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Main headline */}
        <h1 className="mt-[var(--space-6)] max-w-[620px] text-[32px] font-extrabold leading-[1.12] tracking-tight sm:text-[42px] lg:text-[50px] text-[var(--text-primary)]">
          {headline}
        </h1>

        {/* Description */}
        <p className="mt-[var(--space-4)] max-w-[510px] text-[var(--font-size-md)] leading-relaxed text-[var(--text-secondary)]">
          Track vitals, falls, and trail GPS—with instant alerts only when you need help.
        </p>

        {/* Features (Desktop split only so mobile keeps forms above the fold) */}
        <ul className="mt-[var(--space-8)] hidden lg:flex list-none flex-col gap-[var(--space-4)] p-0">
          {FEATURES.map(([icon, title, sub]) => (
            <li
              key={title}
              className="flex items-center gap-[var(--space-3)] sm:gap-[var(--space-4)] group"
            >
              <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)] text-lg sm:text-xl text-[var(--action-primary)] transition-colors group-hover:border-[var(--border-focus)]">
                {icon}
              </span>

              <div>
                <div className="text-[var(--font-size-sm)] font-semibold text-[var(--text-primary)]">
                  {title}
                </div>
                <div className="text-[var(--font-size-xs)] text-[var(--text-muted)]">
                  {sub}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

        {/* Right content (Auth Card Form) */}
        <div className="flex w-full items-center justify-center p-[var(--space-4)] sm:p-[var(--space-8)] lg:w-[50%] lg:px-[var(--space-6)] xl:w-[48%] xl:px-[var(--space-12)]">
          {children}
        </div>
      </div>

      {/* Global footer */}
      <footer className="relative z-10 py-[var(--space-4)] text-center text-[var(--font-size-xs)] text-[var(--text-muted)]">
        <span>TrailGuard secures your adventures.</span>
        <span className="mx-2 opacity-50">•</span>
        <span>Stay safe. Explore more.</span>
      </footer>
    </div>
  );
}
