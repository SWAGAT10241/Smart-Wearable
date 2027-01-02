import { useEffect, useRef, useState } from "react";
import { TbCheck, TbCircleCheck, TbCopy, TbMail } from "react-icons/tb";
import PublicPageLayout from "../components/common/PublicPageLayout";
import usePageMeta from "../hooks/usePageMeta";

const EMAIL = "contact@teaminfinitylabs.tech";

export default function Contact() {
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const [message, setMessage] = useState("");
  const [drafted, setDrafted] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  usePageMeta({
    title: "Contact — TrailGuard",
    description: "Write to the TrailGuard operators about accounts, privacy, or the dashboard.",
    path: "/contact",
  });

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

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
          "mt-1.5 w-full rounded-[var(--input-radius)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--action-primary)] focus:bg-[var(--surface-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]/25";

        return (
          <>
            <header>
              <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                Contact
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                For privacy requests or account help, write directly to our operators. Submitting the form opens your system mail app with a pre-filled draft.
              </p>
            </header>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--action-primary)]">
                  <TbMail className="h-4 w-4" strokeWidth={1.85} />
                </div>
                <a
                  href={`mailto:${EMAIL}`}
                  className="truncate text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--action-primary)] hover:underline"
                >
                  {EMAIL}
                </a>
              </div>
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label={copied ? "Email address copied" : "Copy email address"}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-default)] bg-[var(--surface-elevated)] px-2.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
              >
                {copied ? (
                  <>
                    <TbCheck className="h-3.5 w-3.5 text-[var(--text-success)]" strokeWidth={2.2} />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <TbCopy className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <form
              onSubmit={submit}
              className="mt-6 space-y-4 rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6"
            >
              <label className="block text-sm font-medium text-[var(--text-primary)]">
                Name
                <input
                  className={inputCls}
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <label className="block text-sm font-medium text-[var(--text-primary)]">
                Email
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  className={inputCls}
                  placeholder="you@example.com"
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
                  placeholder="How can we help?"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </label>
              <div className="pt-1">
                <button
                  type="submit"
                  className="inline-flex min-h-[var(--btn-height)] w-full items-center justify-center gap-2 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--action-primary)] bg-[var(--action-primary)] px-5 py-2 text-sm font-bold text-[var(--text-on-action)] cursor-pointer transition-colors hover:border-[var(--action-primary-hover)] hover:bg-[var(--action-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] sm:w-auto"
                >
                  <TbMail className="h-4 w-4" strokeWidth={2} />
                  <span>Open email draft</span>
                </button>
              </div>
              {drafted && (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--border-success)] bg-[var(--surface-accent)] px-3 py-2 text-xs font-medium text-[var(--text-success)]"
                >
                  <TbCircleCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                  <span>
                    Mail draft opened for {EMAIL}. If no mail app launched, copy the address above directly.
                  </span>
                </p>
              )}
            </form>
          </>
        );
      }}
    </PublicPageLayout>
  );
}
