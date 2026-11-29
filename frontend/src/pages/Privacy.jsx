import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";

const CONTACT_EMAIL = "contact@teaminfinitylabs.tech";

export default function Privacy() {
  usePageMeta({
    title: "Privacy policy — TrailGuard",
    description: "What TrailGuard stores, what stays on the device, and what a rescuer can see during an emergency.",
    path: "/privacy",
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-slate-100">
      <p className="font-mono text-xs text-cyan-400">Policy</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Privacy policy</h1>
      <p className="mt-2 text-xs text-slate-400">Last updated 29 November 2026.</p>

      <h2 className="mt-8 text-lg font-semibold">Who we are</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        TrailGuard (SWAAS) is an operator dashboard and a companion app for a wearable that detects falls and
        sends an emergency package to people assigned to that incident. Contact: {CONTACT_EMAIL}.
      </p>

      <h2 className="mt-8 text-lg font-semibold">What an account stores</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        When you register, the backend stores your username, email, password hash (or the Google account link),
        phone number, height, weight, and emergency contact name and phone. Those fields are used to reach
        someone if an alert is active. The dashboard does not ask for a card number. There is no payment form on this site.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Vitals and location</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        The product rule is: heart rate, SpO2, motion, and GPS stay on the phone in a rolling local store, and
        a cloud copy is limited to an active emergency plus at most the previous 6 hours. Historical rescue
        reads are written to an audit log before the data is returned.
      </p>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        This repository’s current app build does not fully meet that rule yet. The history view can still load
        cloud history, and an encrypted 7-day on-device buffer is the target, not a finished guarantee.
        Until that buffer is the only normal path, treat any non-emergency upload in this build as prototype behavior
        and do not describe the live site as zero-surveillance.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Who can see an emergency</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        The account owner can open their own session. A responder sees sessions assigned to them. A coordinator
        or admin can see the wider feed. Live updates go to clients subscribed to that session, not to a public channel.
        WebSocket access uses a single-use ticket that expires in about 60 seconds. The ticket is not put in the page URL.
      </p>

      <h2 className="mt-8 text-lg font-semibold">What we do not want in logs</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        Application logs are meant to omit passwords, tokens, private keys, raw GPS coordinates, heart rate, SpO2,
        and phone numbers. If you find those in a log, write to {CONTACT_EMAIL}.
      </p>

      <h2 className="mt-8 text-lg font-semibold">How long emergency records last</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        Emergency session records are built to expire about 48 hours after they are created. WebSocket tickets expire
        in about 60 seconds. Account data stays until you ask for it to be removed or the project provides a deletion control.
        Settings currently offers sign-out, not account deletion.
      </p>

      <h2 className="mt-8 text-lg font-semibold">Your requests</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">
        Email {CONTACT_EMAIL} to ask for a copy of the account fields above, a correction, or deletion.
        Deletion of health records is manual in this build. We will say so in the reply instead of implying a button that does not exist.
      </p>

      <p className="mt-8 text-sm">
        <Link to="/terms" className="text-cyan-400">Terms</Link>
        {" · "}
        <Link to="/contact" className="text-cyan-400">Contact</Link>
      </p>
    </main>
  );
}
