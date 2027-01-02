import { Link } from "react-router-dom";
import { TbArrowRight, TbDeviceMobile, TbDeviceDesktop, TbShieldLock } from "react-icons/tb";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

const ACCESS_ITEMS = [
  {
    icon: TbDeviceDesktop,
    title: "Web rescue dashboard",
    description: "Monitor active emergency sessions, live GPS tracks, and vitals on desktop or tablet browsers.",
  },
  {
    icon: TbDeviceMobile,
    title: "Mobile companion app",
    description: "Local 7-day rolling SQLite telemetry buffer and authenticated BLE relay for paired wearables.",
  },
  {
    icon: TbShieldLock,
    title: "Role-scoped access",
    description: "Free operator signup with emergency-bounded sharing, audit logs, and optional TOTP 2FA.",
  },
];

export default function Pilot() {
  usePageMeta({
    title: "Operator access — TrailGuard",
    description: "Create a TrailGuard operator account for the web dashboard and companion pairing.",
    path: "/pilot",
  });

  return (
    <PublicPageLayout maxWidth="max-w-3xl">
      {() => (
        <>
          <header className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Operator access
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              Register an operator account to sign in, pair an ESP32-S3 wearable over Web Bluetooth, and open the live rescue dashboard. There is no billing form or mailed hardware checkout on this site.
            </p>
          </header>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {ACCESS_ITEMS.map(({ icon: Icon, title, description }) => (
              <section
                key={title}
                className="rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--action-primary)]">
                  <Icon className="h-4.5 w-4.5" strokeWidth={1.85} />
                </div>
                <h2 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
                  {title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {description}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex min-h-[var(--btn-height)] items-center justify-center gap-2 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-5 py-2 text-sm font-bold text-[var(--text-on-action)] transition-colors hover:border-[var(--action-primary-hover)] hover:bg-[var(--action-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
            >
              <span>Create operator account</span>
              <TbArrowRight className="h-4 w-4" strokeWidth={2} />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex min-h-[var(--btn-height)] items-center justify-center rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-5 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
            >
              Pricing details
            </Link>
          </div>
        </>
      )}
    </PublicPageLayout>
  );
}
