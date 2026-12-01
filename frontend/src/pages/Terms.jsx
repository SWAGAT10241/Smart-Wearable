import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";

export default function Terms() {
  usePageMeta({
    title: "Terms of use — TrailGuard",
    description: "Rules for using the TrailGuard dashboard and companion app. TrailGuard is an aid, not a substitute for rescue services.",
    path: "/terms",
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-slate-100">
      <p className="font-mono text-xs text-cyan-400">Terms</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Terms of use</h1>
      <p className="mt-2 text-xs text-slate-400">Last updated 29 November 2026.</p>

      <h2 className="mt-8 text-lg font-semibold">What you are using</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        TrailGuard is a software aid for fall detection, operator login, and incident coordination.
        It does not replace local search-and-rescue, a personal locator beacon, or a phone call to emergency services.
        Radio range, GPS fix, battery, and terrain can all stop an alert from arriving.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Accounts</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        You need an account for the dashboard. Keep the password to yourself. You are responsible for the
        emergency contact you enter. Creating an account does not buy hardware and does not start a paid pilot.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Acceptable use</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        Do not send false emergency sessions, probe other people’s incidents, or share session links.
        Rescue staff may only open incidents their role allows. The software checks role on the server.
      </p>

      <h2 className="mt-8 text-lg font-semibold">No uptime promise</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        The site does not promise 99.999% availability for LoRa, the API, or the dashboard.
        LoRa is a best-effort radio link. The service can be down for maintenance or for a failed deploy.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Marks and hardware</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        Unless a document is linked from the certification page, TrailGuard does not claim CE, FCC, or RoHS approval.
        You are responsible for using radio hardware legally where you are.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Liability</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        The software is provided as available, including prototype paths that still sync more telemetry than the
        privacy policy’s target design. To the extent the law allows, the project is not liable for missed alerts,
        delayed rescue, or lost data. If a local law does not allow that limit, the limit applies only as far as that law allows.
      </p>

      <p className="mt-8 text-sm">
        <Link to="/privacy" className="text-cyan-400">Privacy policy</Link>
        {" · "}
        <Link to="/compliance" className="text-cyan-400">Certification status</Link>
      </p>
    </main>
  );
}
