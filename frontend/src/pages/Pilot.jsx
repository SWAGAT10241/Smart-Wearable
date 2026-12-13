import { Link } from "react-router-dom";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

export default function Pilot() {
  usePageMeta({
    title: "Operator access — TrailGuard",
    description: "Create a TrailGuard operator account for the web dashboard and companion pairing.",
    path: "/pilot",
  });

  return (
    <PublicPageLayout maxWidth="max-w-2xl">
      {() => (
        <>
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Operator access</h1>
          <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
            Register an operator account to sign in, pair an ESP32-S3 wearable over Web Bluetooth, and open the live rescue dashboard.
            There is no billing form or mailed hardware checkout on this site.
          </p>
          <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-[var(--text-secondary)]">
            <li>Web rescue dashboard access on desktop or tablet browsers.</li>
            <li>Mobile companion app for local 7-day SQLite buffer and BLE relay.</li>
            <li>Free operator account signup with role-scoped emergency sessions.</li>
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex min-h-[var(--btn-height)] items-center justify-center rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-5 py-2 text-sm font-bold text-[var(--text-on-action)] transition-colors hover:border-[var(--action-primary-hover)] hover:bg-[var(--action-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
            >
              Create operator account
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
