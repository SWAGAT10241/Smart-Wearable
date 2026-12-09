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
    <div
      className={`min-h-screen transition-colors duration-300 ${
        isDark ? "bg-[#070D1B] text-slate-100" : "bg-[#F8FAFC] text-slate-900"
      }`}
    >
      {/* Top Bar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          isDark
            ? "border-slate-800/90 bg-[#070D1B]/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-medium min-w-0">
            <Link
              to="/"
              onMouseEnter={() => prefetchRoute("/")}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] px-2.5 sm:px-3 py-1.5 font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                isDark
                  ? "border-slate-600 bg-transparent text-slate-100 hover:border-white hover:bg-white hover:text-[#070D1B]"
                  : "border-slate-400 bg-transparent text-slate-900 hover:border-slate-900 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <PiArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>
            <nav aria-label="Documentation links" className="flex flex-wrap items-center gap-1.5 sm:gap-3">
              <Link
                to="/dashboard"
                onMouseEnter={() => prefetchRoute("/dashboard")}
                className={`transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded px-1.5 py-1 whitespace-nowrap ${
                  isDark ? "text-slate-300 hover:text-cyan-300" : "text-slate-700 hover:text-cyan-700"
                }`}
              >
                Dashboard
              </Link>
              <Link
                to="/privacy"
                onMouseEnter={() => prefetchRoute("/privacy")}
                className={`transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded px-1.5 py-1 whitespace-nowrap ${
                  isDark ? "text-slate-300 hover:text-cyan-300" : "text-slate-700 hover:text-cyan-700"
                }`}
              >
                Privacy Policy
              </Link>
              <Link
                to="/compliance"
                onMouseEnter={() => prefetchRoute("/compliance")}
                className={`transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded px-1.5 py-1 whitespace-nowrap ${
                  isDark ? "text-slate-300 hover:text-cyan-300" : "text-slate-700 hover:text-cyan-700"
                }`}
              >
                Compliance
              </Link>
            </nav>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-[var(--btn-radius)] border-[1.5px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
              isDark
                ? "border-slate-600 bg-transparent text-slate-100 hover:border-white hover:bg-white hover:text-[#070D1B]"
                : "border-slate-400 bg-transparent text-slate-900 hover:border-slate-900 hover:bg-slate-900 hover:text-white"
            }`}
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
          <h1
            className={`text-3xl font-semibold tracking-tight sm:text-4xl ${
              isDark ? "text-white" : "text-slate-900"
            }`}
          >
            TrailGuard Engineering RFCs &amp; Architecture Docs
          </h1>
          <p
            className={`mt-3 text-sm leading-relaxed sm:text-base ${
              isDark ? "text-slate-300" : "text-slate-700"
            }`}
          >
            Technical specifications, Architecture Decision Records (ADRs), rejected alternatives,
            and production bottlenecks eliminated across the ESP32 wearable, mobile companion,
            Node/Go/Rust/Python backend pipeline, and Rescue Web console.
          </p>
        </section>

        {/* System Invariants Summary Grid */}
        <section aria-labelledby="invariants-heading" className="mt-8">
          <h2
            id="invariants-heading"
            className={`text-sm font-semibold uppercase tracking-wide ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Verified Retention &amp; Security Invariants
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SYSTEM_INVARIANTS_SUMMARY.map((item) => (
              <div
                key={item.label}
                className={`rounded-xl border p-4 ${
                  isDark
                    ? "border-slate-800 bg-[#0c1017]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div
                  className={`text-xs font-medium ${
                    isDark ? "text-slate-400" : "text-slate-600"
                  }`}
                >
                  {item.label}
                </div>
                <div
                  className={`mt-1 text-xl font-semibold tabular-nums ${
                    isDark ? "text-cyan-300" : "text-cyan-800"
                  }`}
                >
                  {item.value}
                </div>
                <p
                  className={`mt-1.5 text-xs leading-relaxed ${
                    isDark ? "text-slate-400" : "text-slate-600"
                  }`}
                >
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Search & Domain Filter Controls */}
        <section
          aria-label="Filter engineering documents"
          className={`mt-8 flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            isDark
              ? "border-slate-800 bg-[#0c1017]"
              : "border-slate-200 bg-white"
          }`}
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
                  className={`rounded-[var(--btn-radius)] border-[1.5px] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                    active
                      ? isDark
                        ? "border-cyan-400 bg-cyan-400 text-[#070D1B]"
                        : "border-slate-900 bg-slate-900 text-white"
                      : isDark
                      ? "border-slate-700 bg-transparent text-slate-300 hover:border-white hover:bg-white hover:text-[#070D1B]"
                      : "border-slate-300 bg-transparent text-slate-700 hover:border-slate-900 hover:bg-slate-900 hover:text-white"
                  }`}
                >
                  {domain}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <PiMagnifyingGlass
              className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search RFC, bottleneck, stack..."
              aria-label="Search engineering RFCs and ADRs"
              className={`w-full rounded-lg border py-2 pl-9 pr-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isDark
                  ? "border-slate-700 bg-[#070D1B] text-slate-100 placeholder:text-slate-500"
                  : "border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-500"
              }`}
            />
          </div>
        </section>

        {/* RFC / ADR Explorer */}
        <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Index */}
          <aside className="space-y-2.5 lg:col-span-4" aria-label="RFC and ADR index">
            {filteredDocs.length === 0 ? (
              <div
                className={`rounded-xl border p-5 text-center text-xs ${
                  isDark
                    ? "border-slate-800 bg-[#0c1017] text-slate-400"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                <p>No engineering documents match &ldquo;{query}&rdquo;.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 rounded-lg border border-cyan-500/50 px-3 py-1.5 font-medium text-cyan-400 hover:bg-cyan-950/40 cursor-pointer"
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
                    className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      isSelected
                        ? isDark
                          ? "border-cyan-500/70 bg-[#101827]"
                          : "border-cyan-700 bg-cyan-50/60"
                        : isDark
                        ? "border-slate-800 bg-[#0c1017] hover:border-slate-700"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          isSelected
                            ? isDark
                              ? "text-cyan-300"
                              : "text-cyan-800"
                            : isDark
                            ? "text-slate-400"
                            : "text-slate-600"
                        }`}
                      >
                        {doc.id} &middot; {doc.kind}
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${getStatusBadgeClass(
                          doc.status,
                          isDark
                        )}`}
                      >
                        {doc.status}
                      </span>
                    </div>
                    <h3
                      className={`mt-1.5 text-sm font-semibold leading-snug ${
                        isDark ? "text-slate-100" : "text-slate-900"
                      }`}
                    >
                      {doc.title}
                    </h3>
                    <div
                      className={`mt-2 text-[11px] font-medium ${
                        isDark ? "text-slate-400" : "text-slate-600"
                      }`}
                    >
                      Domain: {doc.domain}
                    </div>
                  </button>
                );
              })
            )}
          </aside>

          {/* Right Document Reader */}
          <article
            className={`rounded-2xl border p-6 sm:p-7 lg:col-span-8 ${
              isDark
                ? "border-slate-800 bg-[#0c1017]"
                : "border-slate-200 bg-white"
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-3 border-b pb-5 ${
                isDark ? "border-slate-800" : "border-slate-200"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${
                    isDark
                      ? "border-cyan-500/40 bg-cyan-950/50 text-cyan-200"
                      : "border-cyan-700/30 bg-cyan-50 text-cyan-900"
                  }`}
                >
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
                <span
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    isDark
                      ? "border-slate-700 bg-[#070D1B] text-slate-300"
                      : "border-slate-200 bg-slate-100 text-slate-700"
                  }`}
                >
                  {activeDoc.domain}
                </span>
              </div>
              <span
                className={`text-xs font-medium ${
                  isDark ? "text-slate-400" : "text-slate-600"
                }`}
              >
                {activeDoc.kind}
              </span>
            </div>

            <h2
              className={`mt-5 text-xl font-semibold tracking-tight sm:text-2xl ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              {activeDoc.title}
            </h2>
            <p
              className={`mt-2.5 text-sm leading-relaxed ${
                isDark ? "text-slate-300" : "text-slate-700"
              }`}
            >
              {activeDoc.summary}
            </p>

            {/* Technology Stack */}
            <div className="mt-5">
              <div
                className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${
                  isDark ? "text-slate-400" : "text-slate-600"
                }`}
              >
                <PiStack className="h-4 w-4 text-cyan-400" />
                <span>Stack &amp; Components</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {activeDoc.stack.map((tech) => (
                  <span
                    key={tech}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-xs ${
                      isDark
                        ? "border-slate-800 bg-[#070D1B] text-slate-200"
                        : "border-slate-200 bg-slate-50 text-slate-800"
                    }`}
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Context & Decision */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div
                className={`rounded-xl border p-4 ${
                  isDark
                    ? "border-slate-800 bg-[#070D1B]"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <h3
                  className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${
                    isDark ? "text-slate-200" : "text-slate-800"
                  }`}
                >
                  <PiGitBranch className="h-4 w-4 text-cyan-400" />
                  <span>Context &amp; Why This Architecture</span>
                </h3>
                <p
                  className={`mt-2 text-xs leading-relaxed sm:text-sm ${
                    isDark ? "text-slate-300" : "text-slate-700"
                  }`}
                >
                  {activeDoc.context}
                </p>
              </div>

              <div
                className={`rounded-xl border p-4 ${
                  isDark
                    ? "border-slate-800 bg-[#070D1B]"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <h3
                  className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${
                    isDark ? "text-slate-200" : "text-slate-800"
                  }`}
                >
                  <PiCheckCircle className="h-4 w-4 text-emerald-400" />
                  <span>Decision &amp; Protocol</span>
                </h3>
                <p
                  className={`mt-2 text-xs leading-relaxed sm:text-sm ${
                    isDark ? "text-slate-300" : "text-slate-700"
                  }`}
                >
                  {activeDoc.decision}
                </p>
              </div>
            </div>

            {/* Bottleneck Mitigated */}
            <div
              className={`mt-5 rounded-xl border p-4 sm:p-5 ${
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
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                    isDark
                      ? "border-amber-500/40 bg-[#070D1B] text-amber-200"
                      : "border-amber-600/30 bg-white text-amber-900"
                  }`}
                >
                  {activeDoc.bottleneck.verifiedMetric}
                </span>
              </div>
              <dl className="mt-3 space-y-2 text-xs leading-relaxed sm:text-sm">
                <div>
                  <dt
                    className={`inline font-semibold ${
                      isDark ? "text-slate-100" : "text-slate-900"
                    }`}
                  >
                    Bottleneck:{" "}
                  </dt>
                  <dd
                    className={`inline ${
                      isDark ? "text-slate-300" : "text-slate-700"
                    }`}
                  >
                    {activeDoc.bottleneck.problem}
                  </dd>
                </div>
                <div>
                  <dt
                    className={`inline font-semibold ${
                      isDark ? "text-slate-100" : "text-slate-900"
                    }`}
                  >
                    Mitigation:{" "}
                  </dt>
                  <dd
                    className={`inline ${
                      isDark ? "text-slate-300" : "text-slate-700"
                    }`}
                  >
                    {activeDoc.bottleneck.mitigation}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Rejected Alternatives */}
            <div className="mt-5">
              <h3
                className={`flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide ${
                  isDark ? "text-slate-300" : "text-slate-700"
                }`}
              >
                <PiXCircle className="h-4 w-4 text-rose-400" />
                <span>Alternatives Considered &amp; Rejected</span>
              </h3>
              <ul className="mt-2.5 space-y-2">
                {activeDoc.alternativesRejected.map((alt) => (
                  <li
                    key={alt}
                    className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed sm:text-sm ${
                      isDark
                        ? "border-slate-800 bg-[#070D1B] text-slate-300"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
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
            <PiShieldCheck className="h-5 w-5 text-cyan-400" />
            <h2
              id="roadmap-heading"
              className={`text-lg font-semibold tracking-tight ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              Open Engineering Roadmap &amp; Known Audit Gaps
            </h2>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
            {REMAINING_ROADMAP_ITEMS.map((item) => (
              <div
                key={item.id}
                className={`rounded-xl border p-4 ${
                  isDark
                    ? "border-slate-800 bg-[#0c1017]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-xs font-semibold ${
                      isDark ? "text-cyan-300" : "text-cyan-800"
                    }`}
                  >
                    {item.id}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                      isDark
                        ? "border-slate-700 bg-[#070D1B] text-slate-300"
                        : "border-slate-200 bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <h3
                  className={`mt-2 text-sm font-semibold ${
                    isDark ? "text-white" : "text-slate-900"
                  }`}
                >
                  {item.title}
                </h3>
                <p
                  className={`mt-1.5 text-xs leading-relaxed ${
                    isDark ? "text-slate-400" : "text-slate-600"
                  }`}
                >
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Run Locally & Reference Links */}
        <section
          aria-labelledby="local-setup-heading"
          className={`mt-10 rounded-2xl border p-6 ${
            isDark
              ? "border-slate-800 bg-[#0c1017]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div>
              <h2
                id="local-setup-heading"
                className={`flex items-center gap-2 text-base font-semibold ${
                  isDark ? "text-white" : "text-slate-900"
                }`}
              >
                <PiTerminalWindow className="h-4 w-4 text-cyan-400" />
                <span>Run It Locally</span>
              </h2>
              <ol
                className={`mt-3 list-decimal space-y-1.5 pl-5 text-xs sm:text-sm ${
                  isDark ? "text-slate-300" : "text-slate-700"
                }`}
              >
                <li>API on port <code className="font-mono">3000</code>. Dashboard on port <code className="font-mono">5173</code>.</li>
                <li>
                  Set <code className="font-mono">VITE_API_URL</code> to{" "}
                  <code className="font-mono">http://localhost:3000/api</code>.
                </li>
                <li>Open the dashboard in a laptop browser. Use the companion app on the phone.</li>
              </ol>
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <div
                className={`font-semibold ${
                  isDark ? "text-slate-200" : "text-slate-800"
                }`}
              >
                Related References
              </div>
              <ul className="space-y-1.5">
                <li>
                  <Link
                    to="/privacy"
                    className={`hover:underline ${
                      isDark ? "text-cyan-300" : "text-cyan-700"
                    }`}
                  >
                    Privacy policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/compliance"
                    className={`hover:underline ${
                      isDark ? "text-cyan-300" : "text-cyan-700"
                    }`}
                  >
                    Certification status
                  </Link>
                </li>
                <li>
                  <a
                    href="https://github.com/SWAGAT10241/Smart-Wearable/wiki"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1 hover:underline ${
                      isDark ? "text-cyan-300" : "text-cyan-700"
                    }`}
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
