import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  PiCaretRight,
  PiClock,
  PiCompass,
  PiDownloadSimple,
  PiGear,
  PiHeartbeat,
  PiMagnifyingGlass,
  PiMapPin,
  PiMoon,
  PiShieldCheck,
  PiSquaresFour,
  PiSun,
  PiWarningCircle,
  PiX,
} from "react-icons/pi";
import { triggerOnboardingTour } from "../../lib/onboardingTour";
import { useLiveData } from "../../context/LiveDataContext";
import { useDevices } from "../../context/DeviceContext";
import { useTheme } from "../../context/ThemeContext";

export default function SearchModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  // Safe context access for isolated test environments
  let liveData = {};
  try {
    liveData = useLiveData() || {};
  } catch {
    liveData = {};
  }
  const activeFall = liveData.activeFall;

  let deviceState = {};
  try {
    deviceState = useDevices() || {};
  } catch {
    deviceState = {};
  }
  const selectedDevice = deviceState.selectedDevice;

  let themeState = {};
  try {
    themeState = useTheme() || {};
  } catch {
    themeState = {};
  }
  const isDark = themeState.isDark ?? true;
  const toggleTheme = themeState.toggleTheme;

  // Auto-focus search input on open
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Global ESC key to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Search items definition
  const allItems = useMemo(() => {
    const items = [];

    // 1. Active Incident Alert if present
    if (activeFall) {
      items.push({
        id: "active-incident",
        category: "Emergency Alert",
        label: "Jump to Active Emergency Fall Incident",
        description: "Kinematic shock recorded — open live triage room",
        icon: PiWarningCircle,
        badge: "CRITICAL",
        badgeColor: "bg-rose-500/20 text-rose-400 border-rose-500/40",
        action: () => {
          navigate("/dashboard");
          onClose();
        },
      });
    }

    // 2. Primary Navigation
    items.push(
      {
        id: "nav-dashboard",
        category: "Navigation",
        label: "Mission Command Dashboard",
        description: "Live map, incident monitor, and compact vitals",
        icon: PiSquaresFour,
        action: () => {
          navigate("/dashboard");
          onClose();
        },
      },
      {
        id: "nav-activity",
        category: "Navigation",
        label: "Trail Activity Summary",
        description: "Daily distance, duration, elevation gain, and calories",
        icon: PiCompass,
        action: () => {
          navigate("/activity");
          onClose();
        },
      },
      {
        id: "nav-history",
        category: "Navigation",
        label: "Telemetry & Incident History",
        description: "Past hikes, sensor readings, and incident replay logs",
        icon: PiClock,
        action: () => {
          navigate("/history");
          onClose();
        },
      },
      {
        id: "nav-settings",
        category: "Navigation",
        label: "Hardware & Account Settings",
        description: "Sensor pairing, emergency contacts, profile configuration",
        icon: PiGear,
        action: () => {
          navigate("/settings");
          onClose();
        },
      },
      {
        id: "nav-about",
        category: "Navigation",
        label: "Architecture & Protocols",
        description: "4-tier architecture, Ed25519 auth, and emergency guidelines",
        icon: PiShieldCheck,
        action: () => {
          navigate("/about");
          onClose();
        },
      }
    );

    // 3. Quick Actions
    items.push(
      {
        id: "action-pair",
        category: "Tactical Actions",
        label: "Pair New ESP32-S3 Wearable",
        description: "Provision cryptographic Ed25519 sensor device",
        icon: PiHeartbeat,
        badge: selectedDevice ? "PAIRED" : "STANDBY",
        badgeColor: "bg-teal-500/20 text-teal-300 border-teal-500/30",
        action: () => {
          navigate("/settings");
          onClose();
        },
      },
      {
        id: "action-map",
        category: "Tactical Actions",
        label: "Open Fullscreen Tactical Map",
        description: "View MapLibre terrain and live GPS tracking trace",
        icon: PiMapPin,
        action: () => {
          navigate("/dashboard");
          onClose();
        },
      },
      {
        id: "action-theme",
        category: "Tactical Actions",
        label: isDark ? "Switch to Light Theme" : "Switch to Dark Theme",
        description: "Toggle high-contrast tactical display theme",
        icon: isDark ? PiSun : PiMoon,
        action: () => {
          toggleTheme?.();
          onClose();
        },
      },
      {
        id: "action-tour",
        category: "Tactical Actions",
        label: "Start Guided Control Tour",
        description: "Step-by-step interactive walkthrough of dashboard controls",
        icon: PiCompass,
        action: () => {
          onClose();
          triggerOnboardingTour("manual");
        },
      },
      {
        id: "action-export",
        category: "Tactical Actions",
        label: "Download Telemetry Audit Logs",
        description: "Export encrypted session records and incident traces",
        icon: PiDownloadSimple,
        action: () => {
          navigate("/history");
          onClose();
        },
      }
    );

    return items;
  }, [activeFall, selectedDevice, isDark, navigate, onClose, toggleTheme]);

  // Filter items based on user query
  const filteredItems = useMemo(() => {
    if (!query.trim()) return allItems;
    const q = query.toLowerCase();
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  // Keyboard navigation inside list
  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev === 0 ? Math.max(0, filteredItems.length - 1) : prev - 1
      );
    } else if (e.key === "Enter" && filteredItems[selectedIndex]) {
      e.preventDefault();
      filteredItems[selectedIndex].action();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Incident Search & Command Palette"
      className="fixed inset-0 z-[120] flex items-start justify-center p-4 pt-20 sm:pt-28 animate-fadeIn"
      onClick={onClose}
    >
      {/* Backdrop with Lenis scroll prevention */}
      <div
        data-lenis-prevent="true"
        className={`fixed inset-0 backdrop-blur-md transition-opacity ${
          isDark ? "bg-[oklch(0_0_0/0.70)]" : "bg-slate-900/40"
        }`}
        onClick={onClose}
      />

      {/* Modal Dialog Card (Adaptive Raycast/Linear Tactical Style) */}
      <div
        data-lenis-prevent="true"
        className={`relative z-10 w-full max-w-xl overflow-hidden rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--color-text)] shadow-2xl transition-all ${
          isDark
            ? "shadow-[0_24px_64px_oklch(0_0_0/0.7)]"
            : "shadow-[0_24px_64px_oklch(0.2_0.02_240/0.18)]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Search Input */}
        <div
          className={`flex items-center gap-3 border-b px-4 py-3.5 ${
            isDark
              ? "border-slate-800 bg-slate-900/40"
              : "border-slate-200 bg-slate-50/70"
          }`}
        >
          <PiMagnifyingGlass className="h-5 w-5 shrink-0 text-teal-400 dark:text-teal-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search incidents, tactical actions, or navigate…"
            className={`flex-1 bg-transparent text-sm font-medium outline-none ${
              isDark
                ? "text-white placeholder-slate-400"
                : "text-slate-900 placeholder-slate-500"
            }`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-[var(--btn-radius)] p-1 text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <PiX className="h-4 w-4" />
            </button>
          )}
          <kbd
            className={`hidden sm:inline-block rounded px-2 py-0.5 font-mono text-[10px] font-semibold border ${
              isDark
                ? "bg-slate-800 text-slate-400 border-slate-700"
                : "bg-slate-200 text-slate-600 border-slate-300"
            }`}
          >
            ESC
          </kbd>
        </div>

        {/* Results List with inner scroll preservation */}
        <div
          data-lenis-prevent="true"
          className="max-h-[380px] overflow-y-auto p-2 scrollbar-thin"
        >
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <PiMagnifyingGlass className="mx-auto h-8 w-8 text-slate-400 mb-2 opacity-60" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No matching incidents or actions found
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Try searching "dashboard", "fall", or "settings"
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredItems.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.action}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs transition cursor-pointer ${
                      isSelected
                        ? isDark
                          ? "bg-teal-500/15 border border-teal-500/35 text-white shadow-[0_0_12px_oklch(0.85_0.16_175/0.12)]"
                          : "bg-teal-50 border border-teal-400 text-teal-950 shadow-xs"
                        : isDark
                        ? "border border-transparent text-slate-300 hover:bg-slate-800/60 hover:text-white"
                        : "border border-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          isSelected
                            ? isDark
                              ? "border-teal-400/40 bg-teal-400/20 text-teal-300"
                              : "border-teal-500 bg-teal-500 text-white"
                            : isDark
                            ? "border-slate-800 bg-slate-900 text-slate-400"
                            : "border-slate-200 bg-slate-100 text-slate-600"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold truncate">{item.label}</span>
                          {item.badge && (
                            <span
                              className={`rounded border px-1.5 py-0.2 font-mono text-[9px] font-bold ${
                                item.badgeColor ||
                                (isDark
                                  ? "bg-slate-800 text-slate-300 border-slate-700"
                                  : "bg-slate-100 text-slate-700 border-slate-200")
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[11px] truncate mt-0.5 ${
                            isDark ? "text-slate-400" : "text-slate-500"
                          }`}
                        >
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <PiCaretRight
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        isSelected
                          ? "text-teal-500 translate-x-0.5"
                          : isDark
                          ? "text-slate-600"
                          : "text-slate-400"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Shortcut Bar */}
        <div
          className={`flex items-center justify-between border-t px-4 py-2 font-mono text-[10px] ${
            isDark
              ? "border-slate-800 bg-slate-900/60 text-slate-400"
              : "border-slate-200 bg-slate-50 text-slate-600"
          }`}
        >
          <div className="flex items-center gap-3">
            <span>
              <kbd
                className={`rounded px-1 py-0.5 border ${
                  isDark
                    ? "bg-slate-800 border-slate-700 text-slate-300"
                    : "bg-slate-200 border-slate-300 text-slate-700"
                }`}
              >
                ↑↓
              </kbd>{" "}
              Navigate
            </span>
            <span>
              <kbd
                className={`rounded px-1 py-0.5 border ${
                  isDark
                    ? "bg-slate-800 border-slate-700 text-slate-300"
                    : "bg-slate-200 border-slate-300 text-slate-700"
                }`}
              >
                ↵
              </kbd>{" "}
              Select
            </span>
          </div>
          <span className="text-teal-500 font-semibold">TrailGuard Command Palette</span>
        </div>
      </div>
    </div>
  );
}
