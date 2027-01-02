import { Link } from "react-router-dom";
import { TbInfoCircle, TbMail, TbShieldLock } from "react-icons/tb";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

const CONTACT_EMAIL = "contact@teaminfinitylabs.tech";

const SECTIONS = [
  {
    title: "Who we are",
    body: [
      `TrailGuard (SWAAS) is an operator dashboard and a companion app for a wearable that detects falls and sends an emergency package to people assigned to that incident. Contact: ${CONTACT_EMAIL}.`,
    ],
  },
  {
    title: "What an account stores",
    body: [
      "When you register, the backend stores your username, email, password hash (or the Google account link), phone number, height, weight, and emergency contact name and phone. Those fields are used to reach someone if an alert is active. The dashboard does not ask for a card number. There is no payment form on this site.",
    ],
  },
  {
    title: "Vitals and location",
    body: [
      "The product rule is: heart rate, SpO2, motion, and GPS stay on the phone in a rolling local store, and a cloud copy is limited to an active emergency plus at most the previous 6 hours. Historical rescue reads are written to an audit log before the data is returned.",
    ],
    note: "This repository’s current app build does not fully enforce that rule on every prototype path yet. The history view can still load cloud history alongside the 7-day SQLite store while migration completes.",
  },
  {
    title: "Who can see an emergency",
    body: [
      "The account owner can open their own session. A responder sees sessions assigned to them. A coordinator or admin can see the wider feed. Live updates go to clients subscribed to that session, not to a public channel. WebSocket access uses a single-use ticket that expires in about 60 seconds and is never placed in the page URL.",
    ],
  },
  {
    title: "What we do not want in logs",
    body: [
      `Application logs redact passwords, tokens, private keys, raw GPS coordinates, heart rate, SpO2, and phone numbers. If you find those in a log, write to ${CONTACT_EMAIL}.`,
    ],
  },
  {
    title: "How long emergency records last",
    body: [
      "Emergency session records are built to expire 48 hours after creation via MongoDB TTL. WebSocket tickets expire in 60 seconds. Account data stays until you ask for removal. Settings currently offers sign-out.",
    ],
  },
  {
    title: "Your requests",
    body: [
      `Email ${CONTACT_EMAIL} to request a copy, correction, or deletion of your account fields.`,
    ],
  },
];

export default function Privacy() {
  usePageMeta({
    title: "Privacy policy — TrailGuard",
    description: "What TrailGuard stores, what stays on the device, and what a rescuer can see during an emergency.",
    path: "/privacy",
  });

  return (
    <PublicPageLayout>
      {() => (
        <>
          <header className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
              <TbShieldLock className="h-3.5 w-3.5 text-[var(--action-primary)]" strokeWidth={1.9} />
              <span>Last updated 29 November 2026</span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Privacy policy
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              A plain-language summary of what TrailGuard stores, how emergency sharing is bounded, and who can read an active session.
            </p>
          </header>

          <div className="mt-8 space-y-4">
            {SECTIONS.map((section, idx) => (
              <section
                key={section.title}
                className="rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] font-mono text-[11px] font-semibold tabular-nums text-[var(--text-secondary)]">
                    {idx + 1}
                  </span>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    {section.title}
                  </h2>
                </div>
                {section.body.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]"
                  >
                    {paragraph}
                  </p>
                ))}
                {section.note && (
                  <p className="mt-3 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    <TbInfoCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--action-primary)]" strokeWidth={1.9} />
                    <span>{section.note}</span>
                  </p>
                )}
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-default)] pt-6 text-sm">
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/terms" className="font-medium text-[var(--action-primary)] hover:underline">
                Terms of use
              </Link>
              <Link to="/compliance" className="font-medium text-[var(--action-primary)] hover:underline">
                Certification status
              </Link>
            </div>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 font-medium text-[var(--action-primary)] hover:underline"
            >
              <TbMail className="h-4 w-4" strokeWidth={1.9} />
              <span>Contact operators</span>
            </Link>
          </div>
        </>
      )}
    </PublicPageLayout>
  );
}
