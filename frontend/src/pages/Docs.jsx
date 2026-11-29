import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";

export default function Docs() {
  usePageMeta({
    title: "Docs — TrailGuard",
    description: "Where to read TrailGuard setup, privacy rules, and the rescue dashboard notes.",
    path: "/docs",
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-slate-100">
      <h1 className="text-3xl font-semibold tracking-tight">Docs</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">
        Start here. The signed-in About page repeats the product story for operators. The wiki is the longer engineering notes.
      </p>
      <ul className="mt-6 space-y-3 text-sm">
        <li><Link className="text-cyan-400" to="/">Homepage</Link> — what the landing page claims, after the copy fixes in this pack.</li>
        <li><Link className="text-cyan-400" to="/privacy">Privacy policy</Link> — account data, emergency sharing, and the prototype gap.</li>
        <li><Link className="text-cyan-400" to="/compliance">Certification status</Link> — CE, FCC, RoHS, and uptime.</li>
        <li>
          <a className="text-cyan-400" href="https://github.com/SWAGAT10241/Smart-Wearable/wiki" target="_blank" rel="noopener noreferrer">Project wiki</a>
          {" "}— architecture notes. That site is separate from this dashboard.
        </li>
      </ul>
      <h2 className="mt-8 text-lg font-semibold">Run it locally</h2>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-300">
        <li>API on port 3000. Dashboard on port 5173.</li>
        <li>Set <code>VITE_API_URL</code> to <code>http://localhost:3000/api</code>.</li>
        <li>Open the dashboard in a laptop browser. Use the companion app on the phone.</li>
      </ol>
    </main>
  );
}
