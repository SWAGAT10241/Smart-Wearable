import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  TbAlertTriangle,
  TbChevronRight,
  TbClock,
  TbCompass,
  TbDeviceWatch,
  TbFileText,
  TbLayoutDashboard,
  TbMoon,
  TbSearch,
  TbSettings,
  TbShieldCheck,
  TbSun,
  TbUserCheck,
  TbX,
} from "react-icons/tb";
import { triggerOnboardingTour } from "../../lib/onboardingTour";
import { useLiveData } from "../../context/LiveDataContext";
import { useDevices } from "../../context/DeviceContext";
import { useTheme } from "../../context/ThemeContext";
import { useDebounce } from "../../hooks/useDebounce";
import { useDialogFocusRestore } from "../../hooks/useDialogFocusRestore";

const CATEGORY_ORDER = [
  "Emergency Alert",
  "Navigation",
  "Settings & Safety",
  "Quick Actions",
];

const FILTER_CHIPS = [
  { id: "All", label: "All" },
  { id: "Emergency Alert", label: "Emergency" },
  { id: "Navigation", label: "Navigate" },
  { id: "Settings & Safety", label: "Settings" },
  { id: "Quick Actions", label: "Actions" },
];

export default function SearchModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const debouncedQuery = useDebounce(query, 150);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const itemRefs = useRef([]);
  const skipFocusRestoreRef = useRef(false);
  useDialogFocusRestore(isOpen, { skipRestoreRef: skipFocusRestoreRef });

  // Safe context access for isolated test environments
  const liveData = useLiveData({ optional: true }) || {};
  const activeFall = liveData.activeFall;

  const deviceState = useDevices({ optional: true }) || {};
  const selectedDevice = deviceState.selectedDevice;

  const themeState = useTheme({ optional: true }) || {};
  const isDark = themeState.isDark ?? false;
  const toggleTheme = themeState.toggleTheme;

  // Auto-focus search input and reset index on open
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setActiveCategory("All");
      setSelectedIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 40);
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

  const allItems = useMemo(() => {
    const items = [];

    if (activeFall) {
      items.push({
        id: "active-incident",
        category: "Emergency Alert",
        label: "Active Emergency Alert",
        description: "Open live triage and impact assessment on Dashboard",
        icon: TbAlertTriangle,
        badge: "ACTIVE",
        badgeTone: "alert",
        action: () => {
          navigate("/dashboard");
          onClose();
        },
      });
    }

    items.push(
      {
        id: "nav-dashboard",
        category: "Navigation",
        label: "Dashboard",
        description: "Live GPS map, incident monitor, and vitals",
        icon: TbLayoutDashboard,
        action: () => {
          navigate("/dashboard");
          onClose();
        },
      },
      {
        id: "nav-history",
        category: "Navigation",
        label: "Incident History",
        description: "Telemetry replays, route history, and fall timeline",
        icon: TbClock,
        action: () => {
          navigate("/history");
          onClose();
        },
      },
      {
        id: "nav-settings",
        category: "Navigation",
        label: "Settings",
        description: "Account profile, paired devices, and preferences",
        icon: TbSettings,
        action: () => {
          navigate("/settings");
          onClose();
        },
      },
      {
        id: "nav-about",
        category: "Navigation",
        label: "About TrailGuard",
        description: "System architecture and emergency protocol guide",
        icon: TbFileText,
        action: () => {
          navigate("/about");
          onClose();
        },
      },
      {
        id: "settings-wearables",
        category: "Settings & Safety",
        label: "Pair or Manage Wearables",
        description: "Connect ESP32-S3 device and verify pairing status",
        icon: TbDeviceWatch,
        badge: selectedDevice ? "PAIRED" : "SETUP",
        badgeTone: "accent",
        action: () => {
          navigate("/settings?tab=wearables");
          onClose();
        },
      },
      {
        id: "settings-contacts",
        category: "Settings & Safety",
        label: "Profile & Emergency Contacts",
        description: "Manage SOS alert phone numbers and wearer identity",
        icon: TbUserCheck,
        action: () => {
          navigate("/settings?tab=account");
          onClose();
        },
      },
      {
        id: "settings-preferences",
        category: "Settings & Safety",
        label: "Safety & Display Preferences",
        description: "Adjust alerts, units, and data preferences",
        icon: TbShieldCheck,
        action: () => {
          navigate("/settings?tab=preferences");
          onClose();
        },
      },
      {
        id: "action-theme",
        category: "Quick Actions",
        label: isDark ? "Switch to Light Theme" : "Switch to Dark Theme",
        description: "Toggle Light and Dark interface appearance",
        icon: isDark ? TbSun : TbMoon,
        action: () => {
          toggleTheme?.();
          onClose();
        },
      },
      {
        id: "action-tour",
        category: "Quick Actions",
        label: "Start Guided Control Tour",
        description: "Interactive walkthrough of key dashboard controls",
        icon: TbCompass,
        action: () => {
          skipFocusRestoreRef.current = true;
          onClose();
          triggerOnboardingTour("manual");
        },
      },
    );

    return items;
  }, [activeFall, selectedDevice, isDark, navigate, onClose, toggleTheme]);

  const filteredItems = useMemo(() => {
    const trimmed = debouncedQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (activeCategory !== "All" && item.category !== activeCategory) {
        return false;
      }
      if (!trimmed) return true;
      return (
        item.label.toLowerCase().includes(trimmed) ||
        item.description.toLowerCase().includes(trimmed) ||
        item.category.toLowerCase().includes(trimmed)
      );
    });
  }, [allItems, debouncedQuery, activeCategory]);

  const groupedSections = useMemo(() => {
    const byCategory = new Map();
    filteredItems.forEach((item, flatIndex) => {
      if (!byCategory.has(item.category)) {
        byCategory.set(item.category, []);
      }
      byCategory.get(item.category).push({ ...item, flatIndex });
    });

    return CATEGORY_ORDER.filter((cat) => byCategory.has(cat)).map((cat) => ({
      category: cat,
      items: byCategory.get(cat),
    }));
  }, [filteredItems]);

  // Keep active keyboard selection scrolled into view cleanly
  useEffect(() => {
    if (!isOpen) return;
    const activeEl = itemRefs.current[selectedIndex];
    activeEl?.scrollIntoView?.({ block: "nearest" });
  }, [selectedIndex, isOpen]);

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev === 0 ? Math.max(0, filteredItems.length - 1) : prev - 1,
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
      className="fixed inset-0 z-[120] flex items-start justify-center p-4 pt-16 sm:pt-24"
    >
      {/* Backdrop */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close search modal"
        data-lenis-prevent="true"
        className="animate-search-scrim fixed inset-0 bg-[oklch(0_0_0/0.60)] backdrop-blur-sm cursor-default"
        onClick={onClose}
      />

      {/* Matte Command Palette Container */}
      <div
        data-lenis-prevent="true"
        className="animate-search-expand relative z-10 w-full max-w-lg overflow-hidden rounded-[var(--card-radius)] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--color-text)] shadow-2xl"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 border-b border-[var(--border-default)] bg-[var(--surface-elevated)]/40 px-4 py-3.5 focus-within:ring-2 focus-within:ring-[var(--border-focus)]/50 focus-within:ring-inset">
          <TbSearch
            className="h-4.5 w-4.5 shrink-0 text-teal-600 dark:text-teal-400"
            strokeWidth={1.85}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search pages, wearables, or actions…"
            className="flex-1 bg-transparent text-sm font-medium text-[var(--color-text)] placeholder-[var(--color-text-muted)] focus-visible:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              aria-label="Clear search query"
              className="flex h-9 w-9 -my-2 shrink-0 items-center justify-center rounded-[var(--btn-radius)] text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)] transition-colors cursor-pointer"
            >
              <TbX className="h-3.5 w-3.5" strokeWidth={1.85} />
            </button>
          )}
          <kbd className="hidden sm:inline-block rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--surface-card)] px-1.5 py-0.5 font-mono text-xs font-semibold text-[var(--color-text-muted)]">
            ESC
          </kbd>
        </div>

        {/* Category Filter Chips */}
        <div
          className="animate-search-follow flex flex-wrap items-center gap-1.5 border-b border-[var(--border-default)] bg-[var(--surface-elevated)]/25 px-4 py-2"
          role="group"
          aria-label="Filter search results by category"
        >
          {FILTER_CHIPS.map((chip) => {
            const isActive = activeCategory === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setActiveCategory(chip.id);
                  setSelectedIndex(0);
                }}
                className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? "border-[oklch(0.58_0.17_155/0.45)] bg-[oklch(0.58_0.17_155/0.14)] text-[var(--color-primary-700)] dark:text-[var(--color-primary-300)]"
                    : "border-[var(--border-default)] bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Grouped Results List */}
        <div
          data-lenis-prevent="true"
          className="animate-search-follow max-h-[360px] overflow-y-auto p-2 scrollbar-thin space-y-3"
        >
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center">
              <TbSearch
                className="mx-auto mb-2 h-7 w-7 text-[var(--color-text-muted)] opacity-60"
                strokeWidth={1.75}
              />
              <p className="text-sm font-semibold text-[var(--color-text)]">
                No results for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                Try &ldquo;history&rdquo;, &ldquo;wearable&rdquo;, &ldquo;contacts&rdquo;, or &ldquo;theme&rdquo;
              </p>
            </div>
          ) : (
            groupedSections.map((section) => (
              <div key={section.category}>
                <div className="px-3 pb-1 pt-0.5 font-mono text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {section.category}
                </div>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isSelected = item.flatIndex === selectedIndex;

                    const badgeStyle =
                      item.badgeTone === "alert"
                        ? {
                            color: "oklch(0.62 0.22 25)",
                            background: "oklch(0.62 0.22 25 / 0.14)",
                            borderColor: "oklch(0.62 0.22 25 / 0.35)",
                          }
                        : {
                            color: "oklch(0.58 0.17 155)",
                            background: "oklch(0.58 0.17 155 / 0.14)",
                            borderColor: "oklch(0.58 0.17 155 / 0.35)",
                          };

                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[item.flatIndex] = el;
                        }}
                        type="button"
                        onClick={item.action}
                        onMouseEnter={() => setSelectedIndex(item.flatIndex)}
                        className={`flex w-full items-center justify-between gap-3 rounded-[var(--btn-radius)] border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? "border-teal-500/40 bg-[var(--surface-elevated)] text-[var(--color-text)]"
                            : "border-transparent text-[var(--color-text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--color-text)]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border ${
                              isSelected
                                ? "border-teal-500/40 bg-[var(--surface-card)] text-teal-600 dark:text-teal-400"
                                : "border-[var(--border-default)] bg-[var(--surface-elevated)] text-[var(--color-text-secondary)]"
                            }`}
                          >
                            <Icon className="h-4 w-4" strokeWidth={1.85} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[var(--color-text)] truncate">
                                {item.label}
                              </span>
                              {item.badge && (
                                <span
                                  className="rounded-[var(--radius-xs)] border px-1.5 py-0.5 font-mono text-xs font-bold"
                                  style={badgeStyle}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        <TbChevronRight
                          className={`h-4 w-4 shrink-0 transition-transform ${
                            isSelected
                              ? "text-teal-600 dark:text-teal-400 translate-x-0.5"
                              : "text-[var(--color-text-muted)] opacity-50"
                          }`}
                          strokeWidth={1.85}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Shortcut Strip */}
        <div className="flex items-center justify-between border-t border-[var(--border-default)] bg-[var(--surface-elevated)]/40 px-4 py-2 font-mono text-xs text-[var(--color-text-muted)]">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--surface-card)] px-1 py-0.5 text-[var(--color-text-secondary)]">
                ↑↓
              </kbd>{" "}
              Navigate
            </span>
            <span>
              <kbd className="rounded-[var(--radius-xs)] border border-[var(--border-default)] bg-[var(--surface-card)] px-1 py-0.5 text-[var(--color-text-secondary)]">
                ↵
              </kbd>{" "}
              Open
            </span>
          </div>
          <span>Quick Jump · ⌘K</span>
        </div>
      </div>
    </div>
  );
}
