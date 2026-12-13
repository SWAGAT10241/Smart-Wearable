import { Link } from "react-router-dom";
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
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Radio and safety marks</h1>
          <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
            This page lists what TrailGuard can verify today. Each item stays &ldquo;Not published&rdquo; until a formal document is linked.
            LoRa radios must still operate within the frequency band permitted in your country.
          </p>
          <div className="mt-8 overflow-x-auto rounded-[var(--radius-xl)] border border-[var(--border-default)] bg-[var(--surface-card)]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--surface-elevated)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Note</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map(([item, status, note]) => (
                  <tr
                    key={item}
                    className="border-t border-[var(--border-default)]"
                  >
                    <td className="px-4 py-3 font-medium text-[var(--text-primary)]">{item}</td>
                    <td className="px-4 py-3 text-[var(--text-primary)]">{status}</td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-8 text-sm">
            <Link to="/" className="font-medium text-[var(--action-primary)] hover:underline">
              Back to the homepage
            </Link>
          </p>
        </>
      )}
    </PublicPageLayout>
  );
}
