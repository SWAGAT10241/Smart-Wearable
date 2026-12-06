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
            <Link
              to="/register"
              className={`rounded-lg border-[1.5px] px-5 py-2 text-sm font-bold transition-colors ${
                isDark
                  ? "border-cyan-400 bg-cyan-400 text-[#070D1B] hover:border-white hover:bg-white"
                  : "border-slate-900 bg-slate-900 text-white hover:bg-transparent hover:text-slate-900"
              }`}
            >
              Create operator account
            </Link>
            <Link
              to="/pricing"
              className={`rounded-lg border-[1.5px] px-5 py-2 text-sm font-semibold transition-colors ${
                isDark
                  ? "border-slate-600 text-slate-100 hover:border-white hover:bg-white hover:text-[#070D1B]"
                  : "border-slate-400 text-slate-900 hover:border-slate-900 hover:bg-slate-900 hover:text-white"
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
