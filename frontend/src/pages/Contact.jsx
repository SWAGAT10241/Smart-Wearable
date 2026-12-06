import { useState } from "react";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

const EMAIL = "contact@teaminfinitylabs.tech";

export default function Contact() {
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [message, setMessage] = useState("");
  const [drafted, setDrafted] = useState(false);

  usePageMeta({
    title: "Contact — TrailGuard",
    description: "Write to the TrailGuard operators about accounts, privacy, or the dashboard.",
    path: "/contact",
  });

  function submit(event) {
    event.preventDefault();
    const subject = encodeURIComponent(`TrailGuard note from ${name || "website"}`);
    const body = encodeURIComponent(`${message}\n\nFrom: ${from}`);
    setDrafted(true);
    window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${body}`;
  }

  return (
    <PublicPageLayout maxWidth="max-w-xl">
      {({ isDark }) => {
        const inputCls = `mt-1 w-full rounded-xl border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
          isDark
            ? "border-slate-700 bg-[#0c1017] text-slate-100 placeholder:text-slate-500"
            : "border-slate-300 bg-white text-slate-900 placeholder:text-slate-500"
        }`;

        return (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
            <p className={`mt-3 text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-700"}`}>
              For privacy requests or account help, write directly to{" "}
              <a
                href={`mailto:${EMAIL}`}
                className={isDark ? "text-cyan-400 underline" : "text-cyan-700 underline"}
              >
                {EMAIL}
              </a>
              . Submitting below opens your system mail app with a pre-filled draft.
            </p>
            <form onSubmit={submit} className="mt-8 space-y-4">
              <label className="block text-sm font-medium">
                Name
                <input
                  className={inputCls}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <label className="block text-sm font-medium">
                Email
                <input
                  type="email"
                  className={inputCls}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  required
                />
              </label>
              <label className="block text-sm font-medium">
                Message
                <textarea
                  className={inputCls}
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </label>
              <button
                type="submit"
                className={`rounded-lg border-[1.5px] px-5 py-2 text-sm font-bold cursor-pointer transition-colors ${
                  isDark
                    ? "border-cyan-400 bg-cyan-400 text-[#070D1B] hover:border-white hover:bg-white"
                    : "border-slate-900 bg-slate-900 text-white hover:bg-transparent hover:text-slate-900"
                }`}
              >
                Open email draft
              </button>
              {drafted && (
                <p
                  role="status"
                  className={`text-xs ${isDark ? "text-emerald-400" : "text-emerald-700"}`}
                >
                  Mail draft opened for {EMAIL}. If no mail app launched, copy {EMAIL} directly.
                </p>
              )}
            </form>
          </>
        );
      }}
    </PublicPageLayout>
  );
}
