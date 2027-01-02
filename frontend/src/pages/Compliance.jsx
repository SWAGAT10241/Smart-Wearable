import { Link } from "react-router-dom";
import { TbArrowLeft, TbInfoCircle } from "react-icons/tb";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

const ROWS = [
  ["CE marking", "Not published", "No declaration of conformity is in this project."],
  ["FCC", "Not published", "No equipment authorization is linked from this site."],
  ["RoHS", "Not published", "No materials declaration is linked from this site."],
  ["LoRa uptime", "Not published", "There is no public measured uptime certificate published here yet."],
];

export default function Compliance() {
  usePageMeta({
    title: "Certification status — TrailGuard",
    description: "TrailGuard has not published CE, FCC, or RoHS certificates, or a measured LoRa uptime figure.",
    path: "/compliance",
  });

  return (
    <PublicPageLayout>
      {() => (
        <>
          <header className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Radio and safety marks
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              This page lists what TrailGuard can verify today. Each item stays &ldquo;Not published&rdquo; until a formal document is linked. LoRa radios must still operate within the frequency band permitted in your country.
            </p>
          </header>

          <div className="mt-8 overflow-x-auto rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--surface-elevated)] text-xs uppercase tracking-wider text-[var(--text-secondary)]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Item</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([item, status, note]) => (
                  <tr
                    key={item}
                    className="border-t border-[var(--border-default)] transition-colors hover:bg-[var(--surface-elevated)]/60"
                  >
                    <td className="px-5 py-4 font-medium text-[var(--text-primary)] whitespace-nowrap">
                      {item}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
                        {status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-[var(--text-secondary)]">{note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-5 flex items-start gap-2 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <TbInfoCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--action-primary)]" strokeWidth={1.9} />
            <span>
              Notice a missing regulatory document or need to verify a regional LoRa band? Reach out via the{" "}
              <Link to="/contact" className="font-semibold text-[var(--action-primary)] hover:underline">
                contact page
              </Link>
              .
            </span>
          </p>

          <p className="mt-6 text-sm">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-medium text-[var(--action-primary)] hover:underline"
            >
              <TbArrowLeft className="h-4 w-4" strokeWidth={2} />
              <span>Back to the homepage</span>
            </Link>
          </p>
        </>
      )}
    </PublicPageLayout>
  );
}
