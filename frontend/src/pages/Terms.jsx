import { Link } from "react-router-dom";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

export default function Terms() {
  usePageMeta({
    title: "Terms of use — TrailGuard",
    description: "Rules for using the TrailGuard dashboard and companion app. TrailGuard is an aid, not a substitute for rescue services.",
    path: "/terms",
  });

  return (
    <PublicPageLayout>
      {({ isDark }) => {
        const bodyText = isDark ? "text-slate-300" : "text-slate-700";
        const mutedText = isDark ? "text-slate-400" : "text-slate-600";
        const linkCls = isDark ? "text-cyan-400 hover:underline" : "text-cyan-700 hover:underline";

        return (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Terms of use</h1>
            <p className={`mt-2 text-xs ${mutedText}`}>Last updated 29 November 2026.</p>

            <h2 className="mt-8 text-lg font-semibold">What you are using</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              TrailGuard is a software aid for fall detection, operator login, and incident coordination.
              It does not replace local search-and-rescue, a personal locator beacon, or a phone call to emergency services.
              Radio range, GPS fix, battery, and terrain can all prevent an alert from arriving.
            </p>

            <h2 className="mt-8 text-lg font-semibold">Accounts</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              You need an account for the dashboard. Keep your password secure and verify your emergency contact details.
              Creating an account does not purchase hardware or start a paid subscription.
            </p>

            <h2 className="mt-8 text-lg font-semibold">Acceptable use</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              Do not dispatch false emergency sessions, probe other operators&rsquo; incidents, or share session tickets.
              Rescue staff may only open incidents their server-enforced role permits.
            </p>

            <h2 className="mt-8 text-lg font-semibold">No uptime guarantee</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              LoRa radio links are best-effort and TrailGuard does not publish an SLA guarantee.
            </p>

            <h2 className="mt-8 text-lg font-semibold">Marks and hardware</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              Unless a document is linked on the compliance page, TrailGuard does not claim CE, FCC, or RoHS certification.
              You are responsible for operating radio hardware lawfully in your jurisdiction.
            </p>

            <p className="mt-8 text-sm">
              <Link to="/privacy" className={linkCls}>Privacy policy</Link>
              {" · "}
              <Link to="/compliance" className={linkCls}>Certification status</Link>
            </p>
          </>
        );
      }}
    </PublicPageLayout>
  );
}
