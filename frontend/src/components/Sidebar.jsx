import { useState, useEffect, useCallback } from "react";
import { NavLink, useNavigate, Link } from "react-router-dom";
import { prefetchRoute } from "../utils/prefetch";
import {
  HiOutlineSquares2X2,
  HiOutlineClock,
  HiOutlineCog6Tooth,
  HiOutlineDocumentText,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineExclamationTriangle,
  HiOutlineSun,
  HiOutlineMoon,
  HiOutlineArrowRightOnRectangle,
} from "react-icons/hi2";
import {
  IoWatchOutline,
  IoBatteryFullOutline,
  IoBatteryChargingOutline,
  IoCompassOutline,
} from "react-icons/io5";
import { triggerOnboardingTour } from "../lib/onboardingTour";

import { useDevices } from "../context/DeviceContext";
import { useLiveData } from "../context/LiveDataContext";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import useUpdatedTime from "../hooks/useUpdatedTime";
import loginBackground from "../assets/images/login-background.webp";
import SearchModal from "./common/SearchModal";

const OPERATIONS_NAV_ITEMS = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: HiOutlineSquares2X2,
    badge: "LIVE",
    hasAlertBadge: true,
  },
  {
    to: "/history",
    label: "Incident History",
    icon: HiOutlineClock,
    hasAlertBadge: false,
  },
];

const CONFIGURATION_NAV_ITEMS = [
  {
    to: "/settings",
    label: "Settings",
    icon: HiOutlineCog6Tooth,
    hasAlertBadge: false,
  },
  {
    to: "/about",
    label: "About",
    icon: HiOutlineDocumentText,
    hasAlertBadge: false,
  },
];

export default function Sidebar() {
  const { selectedDevice } = useDevices();
  const navigate = useNavigate();

  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Collapsible mini-rail state with local preference persistence
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem("trailguard_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("trailguard_sidebar_collapsed", String(next));
      } catch {
        // Safe storage fallback
      }
      return next;
    });
  }, []);

  // Keyboard shortcut: Press "[" to toggle sidebar collapse, and "⌘K" / "Ctrl+K" for Global Command Palette
  useEffect(() => {
    const handleKeyDown = (e) => {
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      if (
        activeTag === "input" ||
        activeTag === "textarea" ||
        document.activeElement?.isContentEditable
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleCollapse();
      }
    };
    const handleOpenSearch = () => setIsSearchOpen(true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("trailguard:open-search", handleOpenSearch);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("trailguard:open-search", handleOpenSearch);
    };
  }, [toggleCollapse]);

  // Safe Context Access (Zero throw when rendered in test environments without all providers)
  let auth = {};
  try {
    auth = useAuth() || {};
  } catch {
    auth = {};
  }
  const user = auth.user;
  const logout = auth.logout || (() => {});

  let themeState = { isDark: true, toggleTheme: () => {} };
  try {
    const t = useTheme();
    if (t) themeState = t;
  } catch {
    themeState = { isDark: true, toggleTheme: () => {} };
  }
  const { isDark, toggleTheme } = themeState;

  let liveData = {};
  try {
    liveData = useLiveData() || {};
  } catch {
    liveData = {};
  }
  const connected = !!liveData.connected;
  const bleConnected = !!liveData.bleConnected;
  const activeFall = liveData.activeFall;
  const deviceStatus = liveData.deviceStatus;
  const vitals = liveData.vitals;

  // Extract battery & charging status
  const batteryPercent =
    deviceStatus?.batteryPercent ??
    vitals?.batteryPercent ??
    selectedDevice?.batteryPercent ??
    selectedDevice?.batteryLevel ??
    null;
  const isCharging = deviceStatus?.charging ?? vitals?.charging ?? false;

  const isDeviceOnline = bleConnected || connected;
  const connectionLabel = bleConnected
    ? "BLE Connected"
    : connected
    ? "Cloud Linked"
    : "Standby";

  const rawDeviceName =
    selectedDevice?.deviceName || selectedDevice?.name || "TrailGuard Wearable";
  const deviceName =
    rawDeviceName.length > 15 ? `${rawDeviceName.slice(0, 15)}...` : rawDeviceName;

  // Derive user initials & info without fake demo fallbacks
  const userName = user?.name || user?.fullName || user?.username || "Operator";
  const userEmail = user?.email || "";
  const userInitials = userName
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  return (
    <aside
      role="navigation"
      aria-label="Main Navigation"
      className={`sticky top-0 h-screen shrink-0 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] border-r border-white/[0.08] bg-gradient-to-b from-[var(--brand-navy-deep)] via-[var(--brand-navy)] to-[var(--brand-navy-deep)] shadow-[4px_0_24px_oklch(0_0_0/0.4)] z-30 hidden lg:flex lg:flex-col ${
        isCollapsed ? "w-[72px]" : "w-[268px]"
      }`}
    >
      {/* ATMOSPHERIC BACKGROUND WITH AUTHENTIC MOUNTAIN SILHOUETTE */}
      <div className="absolute inset-0 bg-gradient-to-b from-[var(--brand-navy-deep)]/95 via-[var(--brand-navy)]/90 to-[var(--brand-navy-deep)]/95" />

      {/* TACTICAL RADIAL GLOW AT TOP (Bound to --brand-teal-glow) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,var(--brand-teal-glow),transparent)]" />

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] bg-cover bg-bottom opacity-75 transition-opacity"
        style={{ backgroundImage: `url(${loginBackground})` }}
      />

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[65%]"
        style={{
          background:
            "linear-gradient(to bottom, var(--brand-navy-deep) 0%, oklch(0.18 0.04 235 / 0.97) 20%, oklch(0.18 0.04 235 / 0.88) 45%, oklch(0.18 0.04 235 / 0.62) 72%, oklch(0.18 0.04 235 / 0.85) 100%)",
        }}
      />

      <div className="pointer-events-none absolute inset-0 bg-[var(--brand-navy-deep)]/10" />

      {/* CONTENT (Compact Proportional Padding with Non-Clipping Scroll) */}
      <div className="relative z-10 flex h-full flex-col p-3 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {/* =========================================================
            HEADER: BRAND & RESCUE BADGE + MINI-RAIL TOGGLE
            ======================================================= */}
        <div className="mb-3 flex items-center justify-between gap-1 px-1 pt-1">
          <Link
            to="/"
            title="TrailGuard Safety System"
            className="flex items-center gap-2 group overflow-hidden"
          >
            {/* Precision Geometric Alpine Shield Crest */}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-lg)] border border-teal-400/40 bg-teal-500/15 text-[var(--brand-teal)] shadow-[0_0_12px_oklch(0.85_0.16_175/0.25)] ring-1 ring-teal-400/20 transition-all group-hover:scale-105">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2L3 7v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5z" />
                <path d="M8 14.5l4-5.5 4 5.5" />
                <path d="M12 9v6" />
              </svg>
            </span>

            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[17px] font-bold tracking-tight text-white font-sans leading-tight">
                    TrailGuard
                  </span>
                  <span className="rounded-[var(--radius-xs)] border border-teal-400/40 bg-teal-500/15 px-1 py-0.2 font-mono text-[8px] font-bold text-teal-300 tracking-wider">
                    RESCUE
                  </span>
                </div>
                <span className="text-[10px] font-sans text-slate-400 font-medium leading-tight">
                  Safety System
                </span>
              </div>
            )}
          </Link>

          {/* Mini-Rail Collapse Toggle */}
          <button
            type="button"
            onClick={toggleCollapse}
            title={isCollapsed ? "Expand sidebar ( [ )" : "Collapse sidebar ( [ )"}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-white/10 bg-white/5 text-slate-300 shadow-[inset_0_1px_0_0_oklch(1_0_0/0.05)] transition hover:border-teal-400/50 hover:bg-teal-500/10 hover:text-teal-300 cursor-pointer"
          >
            {isCollapsed ? (
              <HiOutlineChevronRight className="h-4 w-4 text-[var(--brand-teal)]" />
            ) : (
              <HiOutlineChevronLeft className="h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>

        {/* =========================================================
            HARDWARE WEARABLE STATUS CARD (Directly Under Header)
            ======================================================= */}
        <div className="mb-3" data-tour="wearable-status">
          {selectedDevice ? (
            <div
              className={`rounded-xl border border-white/[0.09] bg-[var(--brand-navy-card-bg)] p-2.5 shadow-[inset_0_1px_0_0_oklch(1_0_0/0.08),0_4px_12px_oklch(0_0_0/0.2)] backdrop-blur-md transition-all ${
                isCollapsed ? "flex justify-center p-2" : "flex items-center justify-between gap-2"
              }`}
            >
              {isCollapsed ? (
                <Link
                  to="/settings"
                  title={`Paired Wearable: ${rawDeviceName} | Status: ${connectionLabel} | Battery: ${
                    batteryPercent != null ? `${batteryPercent}%` : "N/A"
                  }`}
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-500/15 border border-teal-500/30 text-[var(--brand-teal)] hover:scale-105 transition"
                >
                  <IoWatchOutline className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-teal-500/30 bg-teal-500/15 text-[var(--brand-teal)]">
                      <IoWatchOutline className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white leading-tight">
                        {deviceName}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                        {isDeviceOnline ? (
                          <span className="relative flex h-2 w-2 shrink-0">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_6px_oklch(0.85_0.22_155/0.8)]" />
                          </span>
                        ) : (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-slate-500" />
                        )}
                        <span className="truncate">
                          {connectionLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Battery Pill Badge */}
                  <div
                    className="flex shrink-0 items-center gap-1 rounded-full border border-teal-400/30 bg-teal-400/10 px-2 py-0.5 font-mono text-[10px] font-bold text-teal-300 shadow-[0_0_6px_oklch(0.85_0.16_175/0.15)]"
                    title={
                      batteryPercent != null
                        ? `Battery Level: ${batteryPercent}%${isCharging ? " (Charging)" : ""}`
                        : "Battery telemetry pending"
                    }
                  >
                    {isCharging ? (
                      <IoBatteryChargingOutline className="h-3 w-3 text-teal-300 animate-pulse" />
                    ) : (
                      <IoBatteryFullOutline className="h-3 w-3 text-teal-300" />
                    )}
                    <span>{batteryPercent != null ? `${batteryPercent}%` : "--"}</span>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div
              className={`rounded-xl border border-dashed border-white/15 bg-white/5 p-2.5 ${
                isCollapsed ? "flex justify-center p-2" : "flex items-center justify-between gap-2"
              }`}
            >
              {isCollapsed ? (
                <Link
                  to="/settings"
                  title="Pair ESP32-S3 Wearable Sensor"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-[var(--brand-teal)] transition"
                >
                  <IoWatchOutline className="h-4 w-4 opacity-50 hover:opacity-100" />
                </Link>
              ) : (
                <>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-slate-200 block truncate">
                      No Device Paired
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      Pair ESP32-S3 sensor
                    </span>
                  </div>
                  <Link
                    to="/settings"
                    className="shrink-0 rounded-lg bg-[var(--brand-teal)] px-2.5 py-1 text-[10px] font-bold text-[var(--brand-navy-text)] transition hover:bg-[var(--brand-teal-hover)]"
                  >
                    Pair
                  </Link>
                </>
              )}
            </div>
          )}
        </div>

        {/* =========================================================
            ACTIVE EMERGENCY INCIDENT BEACON (CROSS-PAGE ALERT)
            ======================================================= */}
        {activeFall && (
          <Link
            to="/dashboard"
            title="Active Emergency Fall Detected - Click for live rescue triage"
            className={`mb-3 block rounded-xl border border-rose-500/70 bg-rose-950/60 p-2.5 shadow-[0_0_15px_oklch(0.65_0.24_25/0.3)] transition hover:border-rose-400 animate-pulse ${
              isCollapsed ? "text-center" : ""
            }`}
          >
            <div className="flex items-center gap-2 font-mono text-xs font-bold text-rose-400">
              <HiOutlineExclamationTriangle className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span>ACTIVE INCIDENT DETECTED</span>}
            </div>
            {!isCollapsed && (
              <p className="mt-1 text-[10px] text-slate-300 leading-tight">
                Kinematic shock recorded. Live triage active.
              </p>
            )}
          </Link>
        )}

        {/* =========================================================
            SECTION: OPERATIONS
            ======================================================= */}
        {!isCollapsed && (
          <div className="px-2 pt-1 pb-1.5 font-mono text-[10px] font-bold tracking-widest text-slate-400/80 uppercase">
            OPERATIONS
          </div>
        )}
        <nav data-tour="navigation-controls" className="flex flex-col gap-1">
          {OPERATIONS_NAV_ITEMS.map(({ to, label, icon: Icon, badge, hasAlertBadge }) => (
            <NavLink
              key={to}
              to={to}
              viewTransition
              onMouseEnter={() => prefetchRoute(to)}
              onFocus={() => prefetchRoute(to)}
              title={isCollapsed ? label : undefined}
              className={({ isActive }) =>
                `relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-150 ${
                  isCollapsed ? "justify-center px-2" : ""
                } ${
                  isActive
                    ? "border border-teal-500/30 bg-teal-500/15 text-teal-300 font-semibold shadow-[0_0_12px_oklch(0.85_0.16_175/0.12)]"
                    : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                }`
              }
            >
              <div className="relative shrink-0 flex items-center justify-center">
                <Icon className="text-[18px]" />
                {hasAlertBadge && activeFall && (
                  <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[var(--brand-navy)] animate-ping" />
                )}
              </div>

              {!isCollapsed && (
                <div className="flex flex-1 items-center justify-between min-w-0">
                  <span className="truncate">{label}</span>
                  {badge && (
                    <span className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.2 font-mono text-[8px] font-bold text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {badge}
                    </span>
                  )}
                </div>
              )}
            </NavLink>
          ))}
        </nav>

        {/* =========================================================
            SECTION: CONFIGURATION
            ======================================================= */}
        {!isCollapsed && (
          <div className="px-2 pt-3 pb-1.5 font-mono text-[10px] font-bold tracking-widest text-slate-400/80 uppercase">
            CONFIGURATION
          </div>
        )}
        <nav className="flex flex-col gap-1">
          {CONFIGURATION_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              viewTransition
              onMouseEnter={() => prefetchRoute(to)}
              onFocus={() => prefetchRoute(to)}
              title={isCollapsed ? label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-150 ${
                  isCollapsed ? "justify-center px-2" : ""
                } ${
                  isActive
                    ? "border border-teal-500/30 bg-teal-500/15 text-teal-300 font-semibold shadow-[0_0_12px_oklch(0.85_0.16_175/0.12)]"
                    : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                }`
              }
            >
              <Icon className="text-[18px] shrink-0" />
              {!isCollapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* =========================================================
            PERSISTENT OPERATOR ACCOUNT & ACTIONS FOOTER
            ======================================================= */}
        <div className="mt-auto pt-3 border-t border-white/[0.08]">
          <div className="flex items-center justify-between gap-2">
            <div
              className={`flex items-center gap-2.5 min-w-0 ${
                isCollapsed ? "justify-center w-full" : ""
              }`}
            >
              <div
                title={`${userName}`}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-teal-500/30 bg-teal-500/20 font-mono text-xs font-bold text-teal-300 shadow-sm cursor-default"
              >
                {userInitials || "OP"}
              </div>

              {!isCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="truncate text-xs font-semibold text-white leading-tight">
                    {userName}
                  </span>
                  <span className="truncate text-[10px] text-slate-400 font-mono leading-tight">
                    {userEmail}
                  </span>
                </div>
              )}
            </div>

            {!isCollapsed && (
              <div className="flex items-center gap-1 shrink-0">
                {/* Replay Interactive Control Guide */}
                <button
                  type="button"
                  onClick={() => triggerOnboardingTour("manual")}
                  title="Replay Interactive Control Guide"
                  aria-label="Replay Guided Tour"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-teal-300 transition hover:border-teal-400/40 hover:bg-teal-500/15 hover:text-teal-200 cursor-pointer"
                >
                  <IoCompassOutline className="h-3.5 w-3.5" />
                </button>

                {/* 1-Click Theme Switcher */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  title={isDark ? "Switch to Light Theme" : "Switch to Dark Theme"}
                  aria-label="Toggle Theme"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-teal-400/40 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  {isDark ? (
                    <HiOutlineSun className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <HiOutlineMoon className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                  )}
                </button>

                {/* Quick Logout Button */}
                <button
                  type="button"
                  onClick={logout}
                  title="Sign out of console"
                  aria-label="Sign out"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                >
                  <HiOutlineArrowRightOnRectangle className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Global Interactive Command & Incident Search Palette */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </aside>
  );
}
