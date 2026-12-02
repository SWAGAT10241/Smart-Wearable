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
      {({ isDark }) => (
        <>
          <h1 className="text-3xl font-semibold tracking-tight">Operator access</h1>
          <p className={`mt-4 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-700"}`}>
            Register an operator account to sign in, pair an ESP32-S3 wearable over Web Bluetooth, and open the live rescue dashboard.
            There is no billing form or mailed hardware checkout on this site.
          </p>
          <ul className={`mt-6 list-disc space-y-2 pl-5 text-sm ${isDark ? "text-slate-300" : "text-slate-700"}`}>
            <li>Web rescue dashboard access on desktop or tablet browsers.</li>
            <li>Mobile companion app for local 7-day SQLite buffer and BLE relay.</li>
            <li>Free operator account signup with role-scoped emergency sessions.</li>
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="rounded-full bg-[#00D4FF] px-5 py-2 text-sm font-bold text-[#070D1B]">
              Create operator account
            </Link>
            <Link
              to="/pricing"
              className={`rounded-full border px-5 py-2 text-sm font-medium ${
                isDark ? "border-slate-700 text-slate-200 hover:bg-slate-900" : "border-slate-300 text-slate-800 hover:bg-slate-100"
              }`}
            >
              Pricing details
            </Link>
          </div>
        </>
      )}
    </PublicPageLayout>
  );
}
