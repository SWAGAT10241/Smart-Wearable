import { useState } from "react";
import usePageMeta from "../hooks/usePageMeta";

const EMAIL = "contact@teaminfinitylabs.tech";

export default function Contact() {
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [message, setMessage] = useState("");

  usePageMeta({
    title: "Contact — TrailGuard",
    description: "Write to the TrailGuard operators about accounts, privacy, or the dashboard.",
    path: "/contact",
  });

  function submit(event) {
    event.preventDefault();
    const subject = encodeURIComponent(`TrailGuard note from ${name || "website"}`);
    const body = encodeURIComponent(`${message}\n\nFrom: ${from}`);
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-slate-100">
      <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        For privacy requests, account help, or a correction on the website, email {EMAIL}.
        This form only opens your mail app. It does not store the message on the server.
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block text-sm">
          Name
          <input className="mt-1 w-full rounded-xl border border-slate-700 bg-transparent px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="block text-sm">
          Email
          <input type="email" className="mt-1 w-full rounded-xl border border-slate-700 bg-transparent px-3 py-2" value={from} onChange={(e) => setFrom(e.target.value)} required />
        </label>
        <label className="block text-sm">
          Message
          <textarea className="mt-1 w-full rounded-xl border border-slate-700 bg-transparent px-3 py-2" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} required />
        </label>
        <button type="submit" className="rounded-full bg-[#00D4FF] px-5 py-2 text-sm font-bold text-[#070D1B]">
          Open email
        </button>
      </form>
    </main>
  );
}
