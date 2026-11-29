import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";

export default function Pilot() {
  usePageMeta({
    title: "Operator access — TrailGuard",
    description: "Create a TrailGuard operator account. A hardware pilot kit is not available for checkout on this site.",
    path: "/pilot",
  });

  return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-slate-100">
      <p className="font-mono text-xs text-cyan-400">Operator access</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Create an account to use the dashboard</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">
        The landing page animation does not ship a device. This build lets you register an operator,
        sign in, and open the rescue dashboard. There is no card form and no hardware kit order on this site.
      </p>
      <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-slate-300">
        <li>You get a login for the web dashboard on a laptop or tablet.</li>
        <li>The companion app is the phone and tablet client. Install that separately.</li>
        <li>A paid plan and a mailed pilot kit are not offered here yet. See Pricing.</li>
      </ul>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/register" className="rounded-full bg-[#00D4FF] px-5 py-2 text-sm font-bold text-[#070D1B]">
          Continue to register
        </Link>
        <Link to="/pricing" className="rounded-full border border-slate-700 px-5 py-2 text-sm">
          Pricing
        </Link>
      </div>
    </main>
  );
}
