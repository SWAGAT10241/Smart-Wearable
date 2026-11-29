import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";

const ROWS = [
  ["CE marking", "Not published", "No declaration of conformity is in this project."],
  ["FCC", "Not published", "No equipment authorization is linked from this site."],
  ["RoHS", "Not published", "No materials declaration is linked from this site."],
  ["LoRa uptime", "Not published", "The site previously showed 99.999%. There is no public measurement behind that figure."],
];

export default function Compliance() {
  usePageMeta({
    title: "Certification status — TrailGuard",
    description: "TrailGuard has not published CE, FCC, or RoHS certificates, or a measured LoRa uptime figure.",
    path: "/compliance",
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-slate-100">
      <p className="font-mono text-xs text-cyan-400">Status</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Radio and safety marks</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">
        This page lists what TrailGuard can show today. A row stays “Not published” until a real document is linked.
        LoRa radios still have to use the band allowed in the country where the device is operated.
      </p>
      <div className="mt-8 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-slate-400">
            <tr>
              <th className="py-2 pr-4 font-medium">Item</th>
              <th className="py-2 pr-4 font-medium">Status</th>
              <th className="py-2 font-medium">Note</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([item, status, note]) => (
              <tr key={item} className="border-t border-white/10">
                <td className="py-3 pr-4">{item}</td>
                <td className="py-3 pr-4">{status}</td>
                <td className="py-3 text-slate-300">{note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-8 text-sm">
        <Link to="/" className="text-cyan-400">Back to the homepage</Link>
      </p>
    </main>
  );
}
