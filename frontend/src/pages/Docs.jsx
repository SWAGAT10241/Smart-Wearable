import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  PiArrowLeft,
  PiArrowSquareOut,
  PiCheckCircle,
  PiFileText,
  PiGauge,
  PiGitBranch,
  PiMagnifyingGlass,
  PiMoon,
  PiShieldCheck,
  PiStack,
  PiSun,
  PiTerminalWindow,
  PiXCircle,
} from "react-icons/pi";
import { useTheme } from "../context/ThemeContext";
import usePageMeta from "../hooks/usePageMeta";
import {
  ENGINEERING_DOCS,
  REMAINING_ROADMAP_ITEMS,
  SYSTEM_INVARIANTS_SUMMARY,
} from "../lib/engineeringRfcs";
import { prefetchRoute } from "../utils/prefetch";

const DOMAINS = ["All", "Architecture", "Privacy", "Security", "Performance", "Reliability"];

function getStatusBadgeClass(status, isDark) {
  if (status === "Accepted" || status === "Active") {
    return isDark
      ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-300"
      : "border-emerald-700/30 bg-emerald-50 text-emerald-800";
  }
  return isDark
    ? "border-amber-500/40 bg-amber-950/50 text-amber-300"
    : "border-amber-700/30 bg-amber-50 text-amber-800";
}

export default function Docs() {
  const { isDark, toggleTheme } = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedDomain, setSelectedDomain] = useState("All");
  const [query, setQuery] = useState("");

  const requestedDocId = searchParams.get("doc");

  const filteredDocs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return ENGINEERING_DOCS.filter((doc) => {
      if (selectedDomain !== "All" && doc.domain !== selectedDomain) {
        return false;
      }
      if (!normalized) return true;
      const haystack = [
        doc.id,
        doc.kind,
        doc.domain,
        doc.title,
        doc.summary,
        doc.context,
        doc.decision,
        doc.bottleneck.problem,
        doc.bottleneck.mitigation,
        doc.stack.join(" "),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [selectedDomain, query]);

  const activeDoc = useMemo(() => {
    if (requestedDocId) {
      const exact = filteredDocs.find((doc) => doc.id === requestedDocId);
      if (exact) return exact;
      const globalMatch = ENGINEERING_DOCS.find((doc) => doc.id === requestedDocId);
      if (globalMatch && selectedDomain === "All" && !query.trim()) {
        return globalMatch;
      }
    }
    return filteredDocs[0] || ENGINEERING_DOCS[0];
  }, [filteredDocs, requestedDocId, selectedDomain, query]);

  usePageMeta({
    title: `${activeDoc.id}: ${activeDoc.title} — TrailGuard Docs`,
    description:
      "Engineering RFCs, Architecture Decision Records (ADRs), bottleneck mitigations, and verified privacy invariants for TrailGuard / SWAAS.",
    path: "/docs",
  });

  const handleSelectDoc = (docId) => {
    setSearchParams({ doc: docId }, { replace: true });
  };

  const resetFilters = () => {
    setSelectedDomain("All");
    setQuery("");
  };

  return (
    <div className="min-h-svh bg-[var(--surface-canvas)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--surface-canvas)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3 text-xs font-medium">
            <Link
              to="/"
              onMouseEnter={() => prefetchRoute("/")}
              className="inline-flex min-h-11 sm:min-h-0 shrink-0 items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-2.5 sm:px-3 py-1.5 font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
            >
              <PiArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <nav aria-label="Documentation links" className="flex items-center gap-1 sm:gap-3 overflow-x-auto">
              <Link
                to="/dashboard"
                onMouseEnter={() => prefetchRoute("/dashboard")}
                className="inline-flex min-h-11 sm:min-h-0 items-center whitespace-nowrap rounded-[var(--radius-xs)] px-1.5 py-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--action-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
              >
                Dashboard
              </Link>
              <Link
                to="/privacy"
                onMouseEnter={() => prefetchRoute("/privacy")}
                className="inline-flex min-h-11 sm:min-h-0 items-center whitespace-nowrap rounded-[var(--radius-xs)] px-1.5 py-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--action-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
              >
                <span className="sm:hidden">Privacy</span>
                <span className="hidden sm:inline">Privacy Policy</span>
              </Link>
              <Link
                to="/compliance"
                onMouseEnter={() => prefetchRoute("/compliance")}
                className="inline-flex min-h-11 sm:min-h-0 items-center whitespace-nowrap rounded-[var(--radius-xs)] px-1.5 py-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--action-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
              >
                Compliance
              </Link>
            </nav>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Light Mode, switch theme" : "Dark Mode, switch theme"}
            className="inline-flex min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 justify-center shrink-0 items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] border-[var(--border-strong)] bg-transparent px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer transition-colors hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
          >
            {isDark ? (
              <>
                <PiSun className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Light Mode</span>
              </>
            ) : (
              <>
                <PiMoon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {/* Title & Summary */}
        <section className="max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            TrailGuard Engineering RFCs &amp; Architecture Docs
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Technical specifications, Architecture Decision Records (ADRs), rejected alternatives,
            and production bottlenecks eliminated across the ESP32 wearable, mobile companion,
            Node/Go/Rust/Python backend pipeline, and Rescue Web console.
          </p>
        </section>

        {/* System Invariants Summary Grid */}
        <section aria-labelledby="invariants-heading" className="mt-8">
          <h2
            id="invariants-heading"
            className="text-sm font-semibold uppercase tracking-wide text-[var(--text-muted)]"
          >
            Verified Retention &amp; Security Invariants
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SYSTEM_INVARIANTS_SUMMARY.map((item) => (
              <div
                key={item.label}
                className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
              >
                <div className="text-xs font-medium text-[var(--text-muted)]">
                  {item.label}
                </div>
                <div className="mt-1 text-xl font-semibold tabular-nums text-[var(--action-primary)]">
                  {item.value}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Search & Domain Filter Controls */}
        <section
          aria-label="Filter engineering documents"
          className="mt-8 flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter RFCs by domain">
            {DOMAINS.map((domain) => {
              const active = selectedDomain === domain;
              return (
                <button
                  key={domain}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedDomain(domain)}
                  className={`rounded-[var(--btn-radius)] border-[1.5px] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] ${
                    active
                      ? "border-[var(--action-primary)] bg-[var(--action-primary)] text-[var(--text-on-action)]"
                      : "border-[var(--border-strong)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)]"
                  }`}
                >
                  {domain}
                </button>
              );
            })}
          </div>

          <div className="group relative w-full sm:w-72">
            <PiMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)] transition-[color,transform,scale] duration-150 group-focus-within:scale-110 group-focus-within:text-[var(--action-primary)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search RFC, bottleneck, stack..."
              aria-label="Search engineering RFCs and ADRs"
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)]"
            />
            <span
              aria-hidden="true"
              className="tg-search-rail pointer-events-none absolute inset-x-2 bottom-0 h-[1.5px] rounded-full bg-[var(--action-primary)]"
            />
          </div>
        </section>

        {/* RFC / ADR Explorer */}
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Index */}
          <aside className="space-y-2.5 lg:col-span-4" aria-label="RFC and ADR index">
            {filteredDocs.length === 0 ? (
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 text-center text-xs text-[var(--text-muted)]">
                <p>No engineering documents match &ldquo;{query}&rdquo;.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 rounded-[var(--btn-radius)] border border-[var(--action-primary)] px-3 py-1.5 font-medium text-[var(--action-primary)] hover:bg-[var(--surface-accent)] cursor-pointer"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredDocs.map((doc) => {
                const isSelected = activeDoc.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => handleSelectDoc(doc.id)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`w-full rounded-[var(--radius-lg)] border p-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] ${
                      isSelected
                        ? "border-[var(--action-primary)] bg-[var(--surface-elevated)]"
                        : "border-[var(--border-default)] bg-[var(--surface-card)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isSelected
                            ? "text-[var(--action-primary)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {doc.id} &middot; {doc.kind}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-xs font-medium ${getStatusBadgeClass(
                          doc.status,
                          isDark
                        )}`}
                      >
                        {doc.status}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold leading-snug text-[var(--text-primary)]">
                      {doc.title}
                    </h3>
                    <div className="mt-2 text-xs font-medium text-[var(--text-muted)]">
                      Domain: {doc.domain}
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right Document Reader */}
          <article className="rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6 sm:p-7 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-success)]/40 bg-[var(--surface-accent)] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[var(--action-primary)]">
                  <PiFileText className="h-3.5 w-3.5" />
                  {activeDoc.id}
                </span>
                <span
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${getStatusBadgeClass(
                    activeDoc.status,
                    isDark
                  )}`}
                >
                  {activeDoc.status}
                </span>
                <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                  {activeDoc.domain}
                </span>
              </div>
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {activeDoc.kind}
              </span>
            </div>

            <h2 className="mt-5 text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              {activeDoc.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              {activeDoc.summary}
            </p>

            {/* Technology Stack */}
            <div className="mt-5">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <PiStack className="h-4 w-4 text-[var(--action-primary)]" />
                <span>Stack &amp; Components</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {activeDoc.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Context & Decision */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-primary)]">
                  <PiGitBranch className="h-4 w-4 text-[var(--action-primary)]" />
                  <span>Context &amp; Why This Architecture</span>
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {activeDoc.context}
                </p>
              </div>

              <div className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-primary)]">
                  <PiCheckCircle className="h-4 w-4 text-emerald-500" />
                  <span>Decision &amp; Protocol</span>
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                  {activeDoc.decision}
                </p>
              </div>
            </div>

            {/* Bottleneck Mitigated */}
            <div
              className={`mt-5 rounded-[var(--radius-lg)] border p-4 sm:p-5 ${
                isDark
                  ? "border-amber-500/30 bg-amber-950/20"
                  : "border-amber-600/30 bg-amber-50/70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${
                    isDark ? "text-amber-300" : "text-amber-900"
                  }`}
                >
                  <PiGauge className="h-4 w-4" />
                  <span>Production Bottleneck Mitigated</span>
                </h3>
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-xs font-medium tabular-nums ${
                    isDark
                      ? "border-amber-500/40 bg-[var(--surface-canvas)] text-amber-200"
                      : "border-amber-600/30 bg-[var(--surface-card)] text-amber-900"
                  }`}
                >
                  {activeDoc.bottleneck.verifiedMetric}
                </span>
              </div>
              <dl className="mt-3 space-y-2 text-xs leading-relaxed sm:text-sm">
                <div>
                  <dt className="inline font-semibold text-[var(--text-primary)]">
                    Bottleneck:{" "}
                  </dt>
                  <dd className="inline text-[var(--text-secondary)]">
                    {activeDoc.bottleneck.problem}
                  </dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-[var(--text-primary)]">
                    Mitigation:{" "}
                  </dt>
                  <dd className="inline text-[var(--text-secondary)]">
                    {activeDoc.bottleneck.mitigation}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Rejected Alternatives */}
            <div className="mt-5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                <PiXCircle className="h-4 w-4 text-rose-500 dark:text-rose-400" />
                <span>Alternatives Considered &amp; Rejected</span>
              </h3>
              <ul className="mt-2.5 space-y-2">
                {activeDoc.alternativesRejected.map((alt) => (
                  <li
                    key={alt}
                    className="rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm"
                  >
                    {alt}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </section>

        {/* Remaining Open Roadmap */}
        <section aria-labelledby="roadmap-heading" className="mt-10">
          <div className="flex items-center gap-2">
            <PiShieldCheck className="h-5 w-5 text-[var(--action-primary)]" />
            <h2
              id="roadmap-heading"
              className="text-lg font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Open Engineering Roadmap &amp; Known Audit Gaps
            </h2>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
            {REMAINING_ROADMAP_ITEMS.map((item) => (
              <div
                key={item.id}
                className="rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--action-primary)]">
                    {item.id}
                  </span>
                  <span className="rounded-md border border-[var(--border-default)] bg-[var(--surface-canvas)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                    {item.status}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Run Locally & Reference Links */}
        <section
          aria-labelledby="local-setup-heading"
          className="mt-10 rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] p-6"
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div>
              <h2
                id="local-setup-heading"
                className="flex items-center gap-2 text-base font-semibold text-[var(--text-primary)]"
              >
                <PiTerminalWindow className="h-4 w-4 text-[var(--action-primary)]" />
                <span>Run It Locally</span>
              </h2>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-xs text-[var(--text-secondary)] sm:text-sm">
                <li>API on port <code className="font-mono">3000</code>. Dashboard on port <code className="font-mono">5173</code>.</li>
                <li>
                  Set <code className="font-mono">VITE_API_URL</code> to{" "}
                  <code className="font-mono">http://localhost:3000/api</code>.
                </li>
                <li>Open the dashboard in a laptop browser. Use the companion app on the phone.</li>
              </ol>
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <div className="font-semibold text-[var(--text-primary)]">
                Related References
              </div>
              <ul className="space-y-1.5">
                <li>
                  <Link
                    to="/privacy"
                    className="font-medium text-[var(--action-primary)] hover:underline"
                  >
                    Privacy policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/compliance"
                    className="font-medium text-[var(--action-primary)] hover:underline"
                  >
                    Certification status
                  </Link>
                </li>
                <li>
                  <a
                    href="https://github.com/SWAGAT10241/Smart-Wearable/wiki"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[var(--action-primary)] hover:underline"
                  >
                    <span>Project wiki</span>
                    <PiArrowSquareOut className="h-3.5 w-3.5" />
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
