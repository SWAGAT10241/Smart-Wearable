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
      {({ isDark }) => (
        <>
          <h1 className="text-3xl font-semibold tracking-tight">Radio and safety marks</h1>
          <p className={`mt-4 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-700"}`}>
            This page lists what TrailGuard can verify today. Each item stays &ldquo;Not published&rdquo; until a formal document is linked.
            LoRa radios must still operate within the frequency band permitted in your country.
          </p>
          <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className={isDark ? "bg-[#0c1017] text-slate-300" : "bg-slate-100 text-slate-700"}>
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
                    className={`border-t ${isDark ? "border-slate-800" : "border-slate-200"}`}
                  >
                    <td className="px-4 py-3 font-medium">{item}</td>
                    <td className="px-4 py-3">{status}</td>
                    <td className={`px-4 py-3 ${isDark ? "text-slate-300" : "text-slate-600"}`}>{note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-8 text-sm">
            <Link to="/" className={isDark ? "text-cyan-400 hover:underline" : "text-cyan-700 hover:underline"}>
              Back to the homepage
            </Link>
          </p>
        </>
      )}
    </PublicPageLayout>
  );
}
