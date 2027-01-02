import { Link } from "react-router-dom";
import { TbAlertTriangle, TbFileText } from "react-icons/tb";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

const SECTIONS = [
  {
    title: "What you are using",
    body: "TrailGuard is a software aid for fall detection, operator login, and incident coordination. It does not replace local search-and-rescue, a personal locator beacon, or a phone call to emergency services. Radio range, GPS fix, battery, and terrain can all prevent an alert from arriving.",
  },
  {
    title: "Accounts",
    body: "You need an account for the dashboard. Keep your password secure and verify your emergency contact details. Creating an account does not purchase hardware or start a paid subscription.",
  },
  {
    title: "Acceptable use",
    body: "Do not dispatch false emergency sessions, probe other operators’ incidents, or share session tickets. Rescue staff may only open incidents their server-enforced role permits.",
  },
  {
    title: "No uptime guarantee",
    body: "LoRa radio links are best-effort and TrailGuard does not publish an SLA guarantee.",
  },
  {
    title: "Marks and hardware",
    body: "Unless a document is linked on the compliance page, TrailGuard does not claim CE, FCC, or RoHS certification. You are responsible for operating radio hardware lawfully in your jurisdiction.",
  },
];

export default function Terms() {
  usePageMeta({
    title: "Terms of use — TrailGuard",
    description: "Rules for using the TrailGuard dashboard and companion app. TrailGuard is an aid, not a substitute for rescue services.",
    path: "/terms",
  });

  return (
    <PublicPageLayout>
      {() => (
        <>
          <header className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
              <TbFileText className="h-3.5 w-3.5 text-[var(--action-primary)]" strokeWidth={1.9} />
              <span>Last updated 29 November 2026</span>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Terms of use
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              Ground rules for operating the TrailGuard dashboard, companion app, and emergency session workflows.
            </p>
          </header>

          <p className="mt-6 flex items-start gap-2.5 rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <TbAlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-warning)]" strokeWidth={1.9} />
            <span>
              TrailGuard is a coordination aid — always contact local emergency services directly when life or safety is at risk.
            </span>
          </p>

          <div className="mt-6 space-y-4">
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
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[var(--border-default)] pt-6 text-sm">
            <Link to="/privacy" className="font-medium text-[var(--action-primary)] hover:underline">
              Privacy policy
            </Link>
            <Link to="/compliance" className="font-medium text-[var(--action-primary)] hover:underline">
              Certification status
            </Link>
            <Link to="/contact" className="font-medium text-[var(--action-primary)] hover:underline">
              Contact
            </Link>
          </div>
        </>
      )}
    </PublicPageLayout>
  );
}
