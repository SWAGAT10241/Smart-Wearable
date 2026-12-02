import { useState } from "react";
import { Link } from "react-router-dom";
import {
  IoArrowForwardOutline,
  IoCheckmarkCircleOutline,
  IoCodeSlashOutline,
  IoGitBranchOutline,
  IoLayersOutline,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";
import { ENGINEERING_DOCS } from "../lib/engineeringRfcs";
import { prefetchRoute } from "../utils/prefetch";

const DOMAINS = ["All", "Architecture", "Privacy", "Security", "Performance", "Reliability"];

/**
 * Big-tech style Engineering RFC & Architecture Decision Record (ADR) showcase
 * embedded on the Landing page, exposing bottlenecks, rejected options, and links to /docs.
 */
export default function EngineeringRfcSection({ isDark = true }) {
  const [selectedDomain, setSelectedDomain] = useState("All");
  const [selectedDocId, setSelectedDocId] = useState(ENGINEERING_DOCS[0].id);

  const filteredDocs =
    selectedDomain === "All"
      ? ENGINEERING_DOCS
      : ENGINEERING_DOCS.filter((doc) => doc.domain === selectedDomain);

  const activeDoc =
    filteredDocs.find((doc) => doc.id === selectedDocId) ||
    filteredDocs[0] ||
    ENGINEERING_DOCS[0];

  return (
    <section
      id="engineering"
      className={`relative z-10 border-b px-4 py-20 sm:px-6 sm:py-24 lg:px-8 transition-colors duration-500 ${
        isDark ? "border-white/[0.06]" : "border-slate-200/80"
      }`}
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2
              className={`text-2xl sm:text-3xl font-semibold tracking-tight ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              Engineering RFCs &amp; Architecture Decision Records
            </h2>
            <p
              className={`mt-2.5 text-sm leading-relaxed ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}
            >
              Why TrailGuard uses a 4-tier polyglot pipeline across Go, Rust, Python, Node.js, and
              SQLCipher — including rejected alternatives and production bottlenecks we engineered out.
            </p>
          </div>

          <Link
            to={`/docs?doc=${encodeURIComponent(activeDoc.id)}`}
            onMouseEnter={() => prefetchRoute("/docs")}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              isDark
                ? "border-slate-700 bg-[#0c1017] text-cyan-300 hover:border-cyan-500/60 hover:text-cyan-200"
                : "border-slate-300 bg-white text-cyan-800 hover:border-cyan-600 hover:bg-slate-50"
            }`}
          >
            <IoCodeSlashOutline className="h-4 w-4" />
            <span>Open Full Engineering Docs</span>
            <IoArrowForwardOutline className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Domain Filter Pills */}
        <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Filter RFCs by domain">
          {DOMAINS.map((domain) => {
            const active = selectedDomain === domain;
            return (
              <button
                key={domain}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedDomain(domain);
                  const nextList =
                    domain === "All"
                      ? ENGINEERING_DOCS
                      : ENGINEERING_DOCS.filter((d) => d.domain === domain);
                  if (nextList.length > 0 && !nextList.some((d) => d.id === selectedDocId)) {
                    setSelectedDocId(nextList[0].id);
                  }
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  active
                    ? isDark
                      ? "border-cyan-500/70 bg-cyan-950/60 text-cyan-200"
                      : "border-cyan-700 bg-cyan-50 text-cyan-900"
                    : isDark
                      ? "border-slate-800 bg-[#0c1017] text-slate-400 hover:border-slate-700 hover:text-slate-200"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
                }`}
              >
                {domain}
              </button>
            );
          })}
        </div>

        {/* Interactive Split RFC/ADR Reader */}
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Index */}
          <div className="space-y-2.5 lg:col-span-5">
            {filteredDocs.map((doc) => {
              const isSelected = doc.id === activeDoc.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setSelectedDocId(doc.id)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    isSelected
                      ? isDark
                        ? "border-cyan-500/70 bg-[#101826]"
                        : "border-cyan-700 bg-white shadow-sm"
                      : isDark
                        ? "border-slate-800 bg-[#0c1017] hover:border-slate-700"
                        : "border-slate-200 bg-white/80 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className={isDark ? "text-cyan-300 font-semibold" : "text-cyan-800 font-semibold"}>
                      {doc.id} · {doc.domain}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] ${
                        isDark
                          ? "bg-emerald-950/70 text-emerald-300"
                          : "bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {doc.status}
                    </span>
                  </div>
                  <h3
                    className={`mt-1.5 text-sm font-semibold leading-snug ${
                      isDark ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {doc.title}
                  </h3>
                  <p
                    className={`mt-1 text-xs leading-relaxed ${
                      isDark ? "text-slate-400" : "text-slate-600"
                    }`}
                  >
                    {doc.summary}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right RFC Detail Panel */}
          <article
            className={`rounded-2xl border p-6 sm:p-7 lg:col-span-7 ${
              isDark
                ? "border-slate-800 bg-[#0c1017] text-slate-100"
                : "border-slate-200 bg-white text-slate-900 shadow-sm"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4 border-slate-800/40">
              <div className="flex items-center gap-2 font-mono text-xs">
                <IoLayersOutline className={isDark ? "h-4 w-4 text-cyan-400" : "h-4 w-4 text-cyan-700"} />
                <span className="font-semibold">{activeDoc.id}</span>
                <span className={isDark ? "text-slate-500" : "text-slate-400"}>/</span>
                <span className={isDark ? "text-slate-300" : "text-slate-700"}>{activeDoc.domain}</span>
              </div>
              <Link
                to={`/docs?doc=${encodeURIComponent(activeDoc.id)}`}
                onMouseEnter={() => prefetchRoute("/docs")}
                className={`font-mono text-xs font-medium hover:underline ${
                  isDark ? "text-cyan-300" : "text-cyan-800"
                }`}
              >
                Read full record →
              </Link>
            </div>

            <h3
              className={`mt-4 text-lg sm:text-xl font-semibold tracking-tight ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              {activeDoc.title}
            </h3>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {activeDoc.stack.map((tech) => (
                <span
                  key={tech}
                  className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${
                    isDark
                      ? "border-slate-800 bg-[#070D1B] text-slate-300"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {tech}
                </span>
              ))}
            </div>

            <div className="mt-5 space-y-4 text-xs sm:text-sm leading-relaxed">
              <div>
                <h4 className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}>
                  Context &amp; Why We Changed It
                </h4>
                <p className={`mt-1 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                  {activeDoc.context}
                </p>
              </div>

              <div>
                <h4 className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}>
                  Architecture Decision
                </h4>
                <p className={`mt-1 ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                  {activeDoc.decision}
                </p>
              </div>

              <div
                className={`rounded-lg border p-4 ${
                  isDark
                    ? "border-slate-800 bg-[#070D1B]"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-500">
                  <IoGitBranchOutline className="h-3.5 w-3.5" />
                  <span>Bottleneck Mitigated</span>
                </div>
                <p className={`mt-1.5 text-xs font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>
                  {activeDoc.bottleneck.problem}
                </p>
                <p className={`mt-1 text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                  {activeDoc.bottleneck.mitigation}
                </p>
                <div className={`mt-2.5 flex items-center gap-1.5 font-mono text-[11px] ${
                  isDark ? "text-emerald-300" : "text-emerald-800"
                }`}>
                  <IoCheckmarkCircleOutline className="h-3.5 w-3.5 shrink-0" />
                  <span className="tabular-nums">{activeDoc.bottleneck.verifiedMetric}</span>
                </div>
              </div>

              <div>
                <h4 className={`flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${
                  isDark ? "text-slate-400" : "text-slate-500"
                }`}>
                  <IoShieldCheckmarkOutline className="h-3.5 w-3.5" />
                  <span>Alternatives Rejected</span>
                </h4>
                <ul className={`mt-1.5 list-disc space-y-1 pl-4 text-xs ${
                  isDark ? "text-slate-400" : "text-slate-600"
                }`}>
                  {activeDoc.alternativesRejected.map((alt) => (
                    <li key={alt}>{alt}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
