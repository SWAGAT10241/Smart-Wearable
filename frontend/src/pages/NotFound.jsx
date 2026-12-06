import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { TbArrowLeft, TbCompass, TbMapPin } from "react-icons/tb";
import { useAuth } from "../context/AuthContext";
import ghostImg from "../assets/images/ghost-404.png";

function GhostIllustration() {
  return (
    <div className="tg-ghost-body relative flex h-32 w-28 items-center justify-center select-none sm:h-44 sm:w-36 md:h-52 md:w-44">
      <img
        src={ghostImg}
        alt="Floating ghost illustration"
        width={202}
        height={248}
        draggable={false}
        className="h-full w-full object-contain drop-shadow-[0_14px_22px_oklch(0.15_0.02_240/0.16)] dark:drop-shadow-[0_14px_26px_oklch(0.65_0.19_155/0.22)]"
      />

      {/* Soft ground shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2.5 h-2.5 w-20 rounded-full bg-slate-900/12 blur-[4px] sm:w-28 dark:bg-teal-400/15"
      />
    </div>
  );
}

export default function NotFound() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [show404Info, setShow404Info] = useState(false);

  const homeTarget = user ? "/dashboard" : "/";
  const waypoints = [
    { to: user ? "/dashboard" : "/login", label: "Dashboard" },
    { to: "/history", label: "History" },
    { to: "/about", label: "About SWAAS" },
    { to: "/settings", label: "Settings" },
  ];

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--color-bg)] px-4 py-12 text-[var(--color-text)] transition-colors duration-200">
      <div
        className="pointer-events-none fixed inset-0 z-0 tg-topographic-mesh"
        aria-hidden="true"
      />

      <div className="tg-ghost-enter relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        {/* 4 [Ghost] 4 Hero */}
        <div
          className="mb-8 flex items-center justify-center gap-5 sm:mb-10 sm:gap-8"
          aria-label="Error 404"
        >
          <span className="tg-ghost-digit-left select-none text-[108px] font-bold leading-none tracking-tight text-[oklch(0.56_0.01_255)] dark:text-[oklch(0.94_0.005_255)] sm:text-[152px] md:text-[180px]">
            4
          </span>
          <GhostIllustration />
          <span className="tg-ghost-digit-right select-none text-[108px] font-bold leading-none tracking-tight text-[oklch(0.56_0.01_255)] dark:text-[oklch(0.94_0.005_255)] sm:text-[152px] md:text-[180px]">
            4
          </span>
        </div>

        <h1 className="text-4xl font-extrabold tracking-tight text-[var(--color-text)] sm:text-5xl md:text-6xl">
          Boo! Page missing!
        </h1>

        <p className="mt-4 max-w-lg text-base text-[var(--color-text-secondary)] sm:text-xl">
          Whoops! This page must be a ghost - it&apos;s not here!
        </p>

        {/* Primary Action */}
        <div className="mt-9">
          <Link
            to={homeTarget}
            className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[var(--color-text)] bg-[var(--color-text)] px-9 py-3.5 text-base font-medium text-[var(--color-bg)] transition-transform duration-150 hover:scale-[1.03]"
          >
            Find shelter
          </Link>
        </div>

        {/* Explanation & Trail Recovery Disclosure */}
        <div className="mt-10 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setShow404Info((prev) => !prev)}
            aria-expanded={show404Info}
            className="text-xs font-medium text-[var(--color-text-muted)] underline underline-offset-4 transition-colors hover:text-[var(--color-text)] cursor-pointer"
          >
            What means 404?
          </button>

          {show404Info && (
            <div className="mt-4 w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-4 text-xs leading-relaxed text-[var(--color-text-secondary)]">
              <p>
                HTTP 404 means route{" "}
                <span className="font-mono font-semibold text-[var(--color-text)]">
                  {location.pathname}
                </span>{" "}
                does not match any active page in TrailGuard.
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-medium text-[var(--color-text)] transition-colors hover:border-[var(--color-text)] cursor-pointer"
                >
                  <TbArrowLeft className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>Go Back</span>
                </button>
                <span className="inline-flex items-center gap-1 text-[var(--color-text-muted)]">
                  <TbMapPin className="h-3.5 w-3.5 text-[var(--action-primary)]" strokeWidth={1.85} />
                </span>
                {waypoints.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--action-primary)] hover:text-[var(--color-text)]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-8 flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)] opacity-80">
          <TbCompass className="h-3.5 w-3.5 text-[var(--action-primary)]" strokeWidth={1.85} />
          <span>TrailGuard · Smart Wearable Assistance &amp; Alert System</span>
        </div>
      </div>
    </main>
  );
}
