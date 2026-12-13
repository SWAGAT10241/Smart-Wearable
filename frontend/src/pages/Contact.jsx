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
      {() => {
        const inputCls =
          "mt-1 w-full rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]";

        return (
          <>
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)]">Contact</h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              For privacy requests or account help, write directly to{" "}
              <a
                href={`mailto:${EMAIL}`}
                className="font-medium text-[var(--action-primary)] underline"
              >
                {EMAIL}
              </a>
              . Submitting below opens your system mail app with a pre-filled draft.
            </p>
            <form onSubmit={submit} className="mt-8 space-y-4">
              <label className="block text-sm font-medium text-[var(--text-primary)]">
                Name
                <input
                  className={inputCls}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <label className="block text-sm font-medium text-[var(--text-primary)]">
                Email
                <input
                  type="email"
                  className={inputCls}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  required
                />
              </label>
              <label className="block text-sm font-medium text-[var(--text-primary)]">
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
                className="inline-flex min-h-[var(--btn-height)] items-center justify-center rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-5 py-2 text-sm font-bold text-[var(--text-on-action)] cursor-pointer transition-colors hover:border-[var(--action-primary-hover)] hover:bg-[var(--action-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
              >
                Open email draft
              </button>
              {drafted && (
                <p
                  role="status"
                  className="text-xs text-[var(--text-success)]"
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
