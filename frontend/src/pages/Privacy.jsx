import { Link } from "react-router-dom";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

const CONTACT_EMAIL = "contact@teaminfinitylabs.tech";

export default function Privacy() {
  usePageMeta({
    title: "Privacy policy — TrailGuard",
    description: "What TrailGuard stores, what stays on the device, and what a rescuer can see during an emergency.",
    path: "/privacy",
  });

  return (
    <PublicPageLayout>
      {({ isDark }) => {
        const bodyText = isDark ? "text-slate-300" : "text-slate-700";
        const mutedText = isDark ? "text-slate-400" : "text-slate-600";
        const linkCls = isDark ? "text-cyan-400 hover:underline" : "text-cyan-700 hover:underline";

        return (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Privacy policy</h1>
            <p className={`mt-2 text-xs ${mutedText}`}>Last updated 29 November 2026.</p>

            <h2 className="mt-8 text-lg font-semibold">Who we are</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              TrailGuard (SWAAS) is an operator dashboard and a companion app for a wearable that detects falls and
              sends an emergency package to people assigned to that incident. Contact: {CONTACT_EMAIL}.
            </p>

            <h2 className="mt-8 text-lg font-semibold">What an account stores</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              When you register, the backend stores your username, email, password hash (or the Google account link),
              phone number, height, weight, and emergency contact name and phone. Those fields are used to reach
              someone if an alert is active. The dashboard does not ask for a card number. There is no payment form on this site.
            </p>

            <h2 className="mt-8 text-lg font-semibold">Vitals and location</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              The product rule is: heart rate, SpO2, motion, and GPS stay on the phone in a rolling local store, and
              a cloud copy is limited to an active emergency plus at most the previous 6 hours. Historical rescue
              reads are written to an audit log before the data is returned.
            </p>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              This repository&rsquo;s current app build does not fully enforce that rule on every prototype path yet.
              The history view can still load cloud history alongside the 7-day SQLite store while migration completes.
            </p>

            <h2 className="mt-8 text-lg font-semibold">Who can see an emergency</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              The account owner can open their own session. A responder sees sessions assigned to them. A coordinator
              or admin can see the wider feed. Live updates go to clients subscribed to that session, not to a public channel.
              WebSocket access uses a single-use ticket that expires in about 60 seconds and is never placed in the page URL.
            </p>

            <h2 className="mt-8 text-lg font-semibold">What we do not want in logs</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              Application logs redact passwords, tokens, private keys, raw GPS coordinates, heart rate, SpO2,
              and phone numbers. If you find those in a log, write to {CONTACT_EMAIL}.
            </p>

            <h2 className="mt-8 text-lg font-semibold">How long emergency records last</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              Emergency session records are built to expire 48 hours after creation via MongoDB TTL. WebSocket tickets expire
              in 60 seconds. Account data stays until you ask for removal. Settings currently offers sign-out.
            </p>

            <h2 className="mt-8 text-lg font-semibold">Your requests</h2>
            <p className={`mt-2 text-sm leading-relaxed ${bodyText}`}>
              Email {CONTACT_EMAIL} to request a copy, correction, or deletion of your account fields.
            </p>

            <p className="mt-8 text-sm">
              <Link to="/terms" className={linkCls}>Terms</Link>
              {" · "}
              <Link to="/contact" className={linkCls}>Contact</Link>
            </p>
          </>
        );
      }}
    </PublicPageLayout>
  );
}
