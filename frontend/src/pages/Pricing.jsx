import { Link } from "react-router-dom";
import usePageMeta from "../hooks/usePageMeta";

export default function Pricing() {
  usePageMeta({
    title: "Pricing — TrailGuard",
    description: "TrailGuard has no published price and no hardware checkout. Operator registration is free in this build.",
    path: "/pricing",
  });

  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-slate-100">
      <h1 className="text-3xl font-semibold tracking-tight">Pricing</h1>
      <p className="mt-4 text-sm leading-relaxed text-slate-300">
        There is no paid plan on this website. Registering an operator does not ask for a card and does not reserve a wearable.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-white/10 p-5">
          <h2 className="text-lg font-semibold">Operator account</h2>
          <p className="mt-2 text-3xl font-semibold">No charge</p>
          <p className="mt-2 text-sm text-slate-300">Web dashboard on a laptop or tablet. You still need the API running for a real login.</p>
          <Link to="/register" className="mt-4 inline-block text-sm text-cyan-400">Create account</Link>
        </section>
        <section className="rounded-2xl border border-white/10 p-5">
          <h2 className="text-lg font-semibold">Hardware kit</h2>
          <p className="mt-2 text-3xl font-semibold">Not for sale here</p>
          <p className="mt-2 text-sm text-slate-300">
            A 14-day mailed pilot is not a product on this site. When a kit exists, this card should show the price, what is in the box, and the return rule.
          </p>
        </section>
      </div>
    </main>
  );
}
