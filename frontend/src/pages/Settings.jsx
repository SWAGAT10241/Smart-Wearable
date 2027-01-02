import { useCallback, useEffect, useMemo, useRef, useState, lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import AppLayout from "../components/app/AppLayout";
import Field from "../components/auth/Field";
import Button from "../components/auth/Button";
import { useAuth } from "../context/AuthContext";
import { useDevices } from "../context/DeviceContext";
import { useLiveData } from "../context/LiveDataContext";
import { useDraftAutosave } from "../hooks/useDraftAutosave";
import { useDialogFocusRestore } from "../hooks/useDialogFocusRestore";
import { authApi } from "../lib/apiClient";
import PhoneField from "../components/auth/PhoneField";
import DeviceCard from "../components/devices/DeviceCard";
import { DeviceCardSkeleton, PairScannerSkeleton } from "../components/common/Skeleton";
import Row from "../components/common/InfoRow";
import TwoFactorCard from "../components/settings/TwoFactorCard";
import ActiveSessionsCard from "../components/settings/ActiveSessionsCard";
import HoldToConfirmButton from "../components/common/HoldToConfirmButton";
import {
  TbAlertTriangle,
  TbArrowBackUp,
  TbCircleCheck,
  TbDeviceDesktop,
  TbDeviceWatch,
  TbLogout,
  TbMoon,
  TbPalette,
  TbShieldCheck,
  TbSun,
  TbUser,
  TbX,
} from "react-icons/tb";

// Lazy-load heavy pairing panel (@zxing/browser) to accelerate initial settings render
const PairDevicePanel = lazy(() => import("../components/PairDevicePanel"));

export default function Settings() {
  const { user, logout, refreshUser } = useAuth();
  const {
    ingestTelemetryFrame,
    attachBleTelemetrySession,
    bleConnectionState,
    setBleConnectionState,
    deviceStatus,
    deviceStatusUpdatedAt,
  } = useLiveData();
  const { theme, systemTheme, setLightTheme, setDarkTheme, setSystemTheme } = useTheme();

  const {
    devices,
    selectedDevice,
    selectedDeviceId,
    selectDevice,
    renameDevice,
    updateDeviceStatus,
    removeDevice,
    refreshDevices,
    loading: devicesLoading,
  } = useDevices();

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab = ["account", "wearables", "preferences"].includes(tabParam)
    ? tabParam
    : "account";

  const handleTabChange = (newTab) => {
    setSearchParams({ tab: newTab }, { replace: true });
  };

  const [editingSafety, setEditingSafety] = useState(false);
  const [showAdvancedDiagnostics, setShowAdvancedDiagnostics] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [pendingDeviceConfirm, setPendingDeviceConfirm] = useState(null);
  useDialogFocusRestore(Boolean(pendingDeviceConfirm));
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [pendingUnpair, setPendingUnpair] = useState(null);
  const [undoBusy, setUndoBusy] = useState(false);
  const unpairTimerRef = useRef(null);

  const savedSafetyBaseline = useMemo(
    () => ({
      phoneNumber: user?.phoneNumber || "",
      emergencyContactName: user?.emergencyContactName || "",
      emergencyContactPhone: user?.emergencyContactPhone || "",
      height: user?.height ?? "",
      weight: user?.weight ?? "",
    }),
    [user],
  );

  const [form, setForm] = useState(savedSafetyBaseline);

  useEffect(() => {
    if (!user || editingSafety) return;
    setForm(savedSafetyBaseline);
  }, [user, editingSafety, savedSafetyBaseline]);

  const hasUnsavedSafetyChanges = useMemo(() => {
    if (!editingSafety) return false;
    return Object.keys(savedSafetyBaseline).some(
      (key) => String(form[key] ?? "").trim() !== String(savedSafetyBaseline[key] ?? "").trim(),
    );
  }, [editingSafety, form, savedSafetyBaseline]);

  const handleRestoreSafetyDraft = useCallback((draftValue) => {
    if (!draftValue || typeof draftValue !== "object") return;
    setForm((prev) => ({
      ...prev,
      phoneNumber: draftValue.phoneNumber ?? prev.phoneNumber,
      emergencyContactName: draftValue.emergencyContactName ?? prev.emergencyContactName,
      emergencyContactPhone: draftValue.emergencyContactPhone ?? prev.emergencyContactPhone,
      height: draftValue.height ?? prev.height,
      weight: draftValue.weight ?? prev.weight,
    }));
  }, []);

  const {
    hasRestoredDraft: hasRestoredSafetyDraft,
    clearDraft: clearSafetyDraft,
    restoreDraft: restoreSafetyDraft,
  } = useDraftAutosave({
    key: user?.id ? `settings:safety:${user.id}` : "settings:safety",
    value: form,
    enabled: editingSafety && hasUnsavedSafetyChanges,
  });

  useEffect(() => {
    if (!editingSafety) return;
    const saved = restoreSafetyDraft();
    if (saved) {
      handleRestoreSafetyDraft(saved);
    }
  }, [editingSafety, restoreSafetyDraft, handleRestoreSafetyDraft]);

  useEffect(() => {
    if (!hasUnsavedSafetyChanges) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedSafetyChanges]);

  // Auto-dismiss feedback message (longer window when an Undo action is offered)
  useEffect(() => {
    if (!feedback) return;
    const timeoutMs = feedback.onUndo ? 10000 : 5000;
    const timer = setTimeout(() => setFeedback(null), timeoutMs);
    return () => clearTimeout(timer);
  }, [feedback]);

  // Clear pending delayed-unpair countdown on unmount so no unexpected delete fires off-page
  useEffect(() => {
    return () => {
      if (unpairTimerRef.current) {
        clearInterval(unpairTimerRef.current);
        unpairTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!pendingDeviceConfirm) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !confirmBusy) {
        setPendingDeviceConfirm(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingDeviceConfirm, confirmBusy]);

  const onChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleUndoFeedback = async () => {
    if (!feedback?.onUndo || undoBusy) return;
    setUndoBusy(true);
    try {
      await feedback.onUndo();
    } catch (e) {
      setFeedback({
        type: "error",
        message: e?.response?.data?.message || "Could not undo the previous change.",
      });
    } finally {
      setUndoBusy(false);
    }
  };

  const cancelPendingUnpair = () => {
    if (unpairTimerRef.current) {
      clearInterval(unpairTimerRef.current);
      unpairTimerRef.current = null;
    }
    const name = pendingUnpair?.name || "Device";
    setPendingUnpair(null);
    setFeedback({
      type: "success",
      message: `Unpair cancelled — ${name} remains paired.`,
    });
  };

  const saveSafety = async () => {
    const previousSafety = {
      phoneNumber: user?.phoneNumber || "",
      emergencyContactName: user?.emergencyContactName || "",
      emergencyContactPhone: user?.emergencyContactPhone || "",
      height: user?.height ?? "",
      weight: user?.weight ?? "",
    };

    setBusy(true);
    setFeedback(null);

    try {
      await authApi.completeProfile({
        ...form,
        emergencyContactName: String(form.emergencyContactName || "").trim(),
        height: form.height === "" ? "" : Number(form.height),
        weight: form.weight === "" ? "" : Number(form.weight),
      });

      await refreshUser();
      clearSafetyDraft();
      setEditingSafety(false);
      setFeedback({
        type: "success",
        message: "Safety parameters and emergency contacts updated successfully.",
        undoLabel: "Undo",
        onUndo: async () => {
          await authApi.completeProfile({
            ...previousSafety,
            height: previousSafety.height === "" ? "" : Number(previousSafety.height),
            weight: previousSafety.weight === "" ? "" : Number(previousSafety.weight),
          });
          await refreshUser();
          setForm(previousSafety);
          setFeedback({
            type: "success",
            message: "Previous safety profile restored.",
          });
        },
      });
    } catch (e) {
      console.error("Failed to update safety information:", e);
      setFeedback({
        type: "error",
        message:
          e?.response?.data?.message ||
          "Failed to update safety information. Please check your connection.",
      });
    } finally {
      setBusy(false);
    }
  };

  const cancelSafety = () => {
    clearSafetyDraft();
    setForm(savedSafetyBaseline);
    setEditingSafety(false);
    setFeedback(null);
  };

  const toggleStatus = (deviceId, status) => {
    const nextStatus = status === "active" ? "inactive" : "active";
    const device = devices.find((d) => d.deviceId === deviceId);
    const name = device?.deviceName || device?.name || "this device";
    setPendingDeviceConfirm({ kind: "status", deviceId, name, nextStatus });
  };

  const remove = (deviceId) => {
    const device = devices.find((d) => d.deviceId === deviceId);
    const name = device?.deviceName || device?.name || "this device";
    setPendingDeviceConfirm({ kind: "remove", deviceId, name });
  };

  const executeDeviceConfirm = async () => {
    if (!pendingDeviceConfirm) return;
    setConfirmBusy(true);
    try {
      if (pendingDeviceConfirm.kind === "status") {
        const { deviceId, name, nextStatus } = pendingDeviceConfirm;
        const previousStatus = nextStatus === "active" ? "inactive" : "active";
        await updateDeviceStatus(deviceId, nextStatus);
        setPendingDeviceConfirm(null);
        setFeedback({
          type: "success",
          message: `${name} ${nextStatus === "inactive" ? "deactivated" : "activated"}.`,
          undoLabel: "Undo",
          onUndo: async () => {
            await updateDeviceStatus(deviceId, previousStatus);
            setFeedback({
              type: "success",
              message: `${name} restored to ${previousStatus}.`,
            });
          },
        });
      } else {
        const { deviceId, name } = pendingDeviceConfirm;
        setPendingDeviceConfirm(null);

        if (unpairTimerRef.current) {
          clearInterval(unpairTimerRef.current);
          unpairTimerRef.current = null;
        }

        const UNPAIR_GRACE_SECONDS = 6;
        let remaining = UNPAIR_GRACE_SECONDS;
        setPendingUnpair({ deviceId, name, secondsLeft: remaining });

        unpairTimerRef.current = setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            clearInterval(unpairTimerRef.current);
            unpairTimerRef.current = null;
            setPendingUnpair(null);
            Promise.resolve(removeDevice(deviceId))
              .then(() => {
                setFeedback({
                  type: "success",
                  message: `${name} unpaired from your account.`,
                });
              })
              .catch((e) => {
                setFeedback({
                  type: "error",
                  message: e?.response?.data?.message || `Failed to unpair ${name}.`,
                });
              });
          } else {
            setPendingUnpair({ deviceId, name, secondsLeft: remaining });
          }
        }, 1000);
      }
    } catch (e) {
      setFeedback({
        type: "error",
        message: e?.response?.data?.message || "Failed to update device settings. Please try again.",
      });
    } finally {
      setConfirmBusy(false);
    }
  };

  // Readiness Checklist Calculation
  const readinessChecks = [
    Boolean(user?.username),
    Boolean(user?.email),
    Boolean(user?.phoneNumber),
    Boolean(user?.emergencyContactName && user?.emergencyContactPhone),
    user?.height != null && user?.height !== "",
    user?.weight != null && user?.weight !== "",
  ];
  const readinessPercent = Math.round(
    (readinessChecks.filter(Boolean).length / readinessChecks.length) * 100
  );

  const phone = user?.phoneNumber || "Not provided";
  const emergency =
    user?.emergencyContactName && user?.emergencyContactPhone
      ? `${user.emergencyContactName} · ${user.emergencyContactPhone}`
      : "Not provided";

  const height = user?.height != null ? `${user.height} cm` : "Not provided";
  const weight = user?.weight != null ? `${user.weight} kg` : "Not provided";

  const cardStyle =
    "tg-concentric-card border border-(--color-border) bg-(--color-surface) shadow-(--shadow-card)";

  const themeOption = (active) =>
    `tg-concentric-tile flex-1 border p-2 pr-3 text-left transition-[color,background-color,border-color,opacity,transform,box-shadow] cursor-pointer ${
      active
        ? "border-teal-400/80 bg-teal-500/15 ring-2 ring-teal-400/20 shadow-xs"
        : "border-(--color-border) bg-(--color-surface-alt) hover:border-teal-400/40 hover:bg-(--color-surface)"
    }`;

  const tabs = [
    { id: "account", label: "Account & Safety", icon: TbShieldCheck },
    {
      id: "wearables",
      label: "Wearables & Hardware",
      icon: TbDeviceWatch,
      badge: devices.length,
    },
    { id: "preferences", label: "System & Theme", icon: TbPalette },
  ];

  const tabListRef = useRef(null);
  const tabButtonRefs = useRef({});
  const [pillRect, setPillRect] = useState(null);

  const measureActivePill = useCallback(() => {
    const activeBtn = tabButtonRefs.current[activeTab];
    const listEl = tabListRef.current;
    if (!activeBtn || !listEl) return;
    if (activeBtn.offsetWidth === 0) return;
    setPillRect({
      x: activeBtn.offsetLeft,
      y: activeBtn.offsetTop,
      w: activeBtn.offsetWidth,
      h: activeBtn.offsetHeight,
    });
  }, [activeTab]);

  useEffect(() => {
    measureActivePill();
    const listEl = tabListRef.current;
    if (!listEl || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(measureActivePill);
    ro.observe(listEl);
    Object.values(tabButtonRefs.current).forEach((el) => {
      if (el) ro.observe(el);
    });
    return () => ro.disconnect();
  }, [measureActivePill, devices.length]);

  const onTabKeyDown = (e, index) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIndex = (index + 1) % tabs.length;
      handleTabChange(tabs[nextIndex].id);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIndex = (index - 1 + tabs.length) % tabs.length;
      handleTabChange(tabs[prevIndex].id);
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-3xl space-y-6">
        {/* Page Header with Readiness Badge */}
        <header className="flex flex-col gap-3 pb-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black tracking-tight text-(--color-text) font-sans">
                Settings
              </h1>
              <span className="rounded-sm border border-teal-500/30 bg-teal-500/10 px-2.5 py-0.5 font-mono text-xs font-bold tracking-wider text-teal-700 dark:text-teal-400 uppercase">
                Operator Station
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-text-secondary font-medium">
              Manage your personal credentials, emergency dispatch parameters, and paired wearables.
            </p>
          </div>

          {/* Safety Readiness Progress Pill */}
          <div className="flex shrink-0 whitespace-nowrap items-center gap-2 self-start sm:self-auto rounded-sm border border-(--color-border) bg-(--color-surface-alt) px-3 py-1 text-xs font-semibold text-text-secondary">
            <span
              className={`h-2 w-2 rounded-full ${
                readinessPercent === 100 ? "bg-(--status-optimal)" : "bg-amber-500"
              }`}
            />
            <span>
              Safety Profile:{" "}
              <strong
                className={
                  readinessPercent === 100
                    ? "text-teal-700 dark:text-teal-400"
                    : "text-amber-700 dark:text-amber-400"
                }
              >
                {readinessPercent}%
              </strong>
            </span>
          </div>
        </header>

        {/* Delayed Unpair Undo Countdown */}
        {pendingUnpair && (
          <div
            role="alert"
            aria-live="polite"
            className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-(--radius-lg) border border-amber-500/35 bg-amber-500/10 p-4 text-xs font-medium text-amber-800 dark:text-amber-300 animate-undo-enter motion-reduce:animate-none"
          >
            <div
              aria-hidden="true"
              className="animate-undo-drain pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-amber-500"
              style={{ "--undo-duration": "6s" }}
            />
            <div className="flex items-center gap-2">
              <TbAlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.85} />
              <span className="tabular-nums">
                Unpairing <strong>{pendingUnpair.name}</strong> in {pendingUnpair.secondsLeft}s…
              </span>
            </div>
            <button
              type="button"
              onClick={cancelPendingUnpair}
              className="inline-flex min-h-11 sm:min-h-9 items-center gap-2 rounded-(--btn-radius) border border-amber-600/40 bg-(--surface-card) px-3 py-1.5 text-xs font-semibold text-(--color-text) transition-colors hover:bg-(--surface-hover) cursor-pointer"
            >
              <TbArrowBackUp className="h-3.5 w-3.5" strokeWidth={1.9} />
              <span>Undo Unpair</span>
            </button>
          </div>
        )}

        {/* Dynamic Toast / Feedback Alert with Optional Undo */}
        {feedback && (
          <div
            role="alert"
            className={`relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-(--radius-lg) border p-4 text-xs font-medium animate-undo-enter motion-reduce:animate-none ${
              feedback.type === "success"
                ? "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300"
                : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
            }`}
          >
            {feedback.onUndo && (
              <div
                aria-hidden="true"
                className="animate-undo-drain pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-(--action-primary)"
                style={{ "--undo-duration": "10s" }}
              />
            )}
            <div className="flex items-center gap-2">
              {feedback.type === "success" ? (
                <TbCircleCheck className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
              ) : (
                <TbAlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" strokeWidth={1.85} />
              )}
              <span>{feedback.message}</span>
            </div>
            <div className="flex items-center gap-2">
              {feedback.onUndo && (
                <button
                  type="button"
                  disabled={undoBusy}
                  onClick={handleUndoFeedback}
                  className="inline-flex min-h-11 sm:min-h-9 items-center gap-2 rounded-(--btn-radius) border border-(--border-strong) bg-(--surface-card) px-3 py-1.5 text-xs font-semibold text-(--color-text) transition-colors hover:bg-(--surface-hover) disabled:opacity-60 cursor-pointer"
                >
                  <TbArrowBackUp className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>{undoBusy ? "Undoing…" : feedback.undoLabel || "Undo"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-(--btn-radius) text-text-secondary hover:bg-(--surface-hover) hover:text-(--color-text) cursor-pointer text-sm font-bold"
                aria-label="Dismiss message"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Tab Navigation with WAI-ARIA, Keyboard Arrow support & Sliding Pill */}
        <div className="overflow-x-auto pb-1 -mx-1 px-1">
          <div
            ref={tabListRef}
            className="tg-tab-pill-shell relative inline-flex min-w-full sm:min-w-0 items-center gap-1 p-1"
            role="tablist"
            aria-label="Settings sections"
          >
            {pillRect && (
              <span
                aria-hidden="true"
                className="tg-tab-pill-thumb pointer-events-none absolute top-0 left-0"
                style={{
                  width: `${pillRect.w}px`,
                  height: `${pillRect.h}px`,
                  transform: `translate3d(${pillRect.x}px, ${pillRect.y}px, 0)`,
                }}
              />
            )}
            {tabs.map((tab, idx) => {
              const active = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabButtonRefs.current[tab.id] = el;
                  }}
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={active}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={active ? 0 : -1}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  onKeyDown={(e) => onTabKeyDown(e, idx)}
                  className={`relative z-10 flex min-h-11 sm:min-h-10 shrink-0 items-center justify-center gap-2 rounded-(--btn-radius) px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--action-primary) ${
                    active
                      ? `${pillRect ? "bg-transparent" : "bg-(--action-primary)"} text-(--text-on-action)`
                      : "text-text-secondary hover:text-(--color-text)"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.85} />
                  <span>{tab.label}</span>
                  {tab.badge != null && (
                    <>
                      {" "}
                      <span
                        className={`ml-0.5 rounded-sm px-2 py-0.5 text-xs font-mono font-bold tabular-nums ${
                          active
                            ? "bg-[oklch(1_0_0/0.2)] text-(--text-on-action)"
                            : "bg-(--surface-card) text-text-muted border border-(--border-default)"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: Account & Safety Information */}
        {activeTab === "account" && (
          <div
            id="panel-account"
            role="tabpanel"
            aria-labelledby="tab-account"
            className="space-y-6 animate-surface-in"
          >
            {/* Account Profile Card */}
            <section className={cardStyle}>
              <div className="mb-4 px-2 pt-2 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-(--radius-md) border border-(--border-default) bg-(--surface-elevated) text-teal-600 dark:text-teal-400">
                  <TbUser className="h-4 w-4" strokeWidth={1.85} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-(--color-text)">
                    Operator Account
                  </h2>
                  <p className="text-xs text-text-secondary">
                    Identity and authentication credentials
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <Row label="Username" value={user?.username || "Not provided"} />
                <Row label="Email address" value={user?.email || "Not provided"} />
                <Row
                  label="Sign-in method"
                  value={user?.authProvider === "google" ? "Google OAuth" : "Email & Password"}
                  badge={user?.authProvider === "google" ? "SECURE OAUTH" : undefined}
                />
              </div>
            </section>

            {/* Safety Parameters & Emergency Contact Card */}
            <section className={cardStyle}>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-(--radius-md) border border-(--border-default) bg-(--surface-elevated) text-teal-600 dark:text-teal-400">
                    <TbShieldCheck className="h-4 w-4" strokeWidth={1.85} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-(--color-text)">
                      Safety & Incident Dispatch
                    </h2>
                    <p className="text-xs text-text-secondary">
                      Autonomous notification parameters during fall triage
                    </p>
                  </div>
                </div>

                {!editingSafety && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingSafety(true)}
                    className="whitespace-nowrap shrink-0 min-h-10 sm:min-h-8"
                  >
                    Edit Info
                  </Button>
                )}
              </div>

              {!editingSafety ? (
                <div className="space-y-3">
                  <Row label="Phone number" value={phone} />
                  <Row label="Emergency contact" value={emergency} />
                  <Row label="Height" value={height} />
                  <Row label="Weight" value={weight} />
                </div>
              ) : (
                <div className="space-y-4 pt-1">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <PhoneField
                      label="Operator phone number"
                      name="phoneNumber"
                      value={form.phoneNumber}
                      onChange={onChange}
                      defaultCountry="IN"
                    />
                    <Field
                      label="Emergency contact name"
                      name="emergencyContactName"
                      value={form.emergencyContactName}
                      onChange={onChange}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <PhoneField
                      label="Emergency contact phone"
                      name="emergencyContactPhone"
                      value={form.emergencyContactPhone}
                      onChange={onChange}
                      defaultCountry="IN"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Field
                        label="Height (cm)"
                        name="height"
                        type="number"
                        value={form.height}
                        onChange={onChange}
                      />
                      <Field
                        label="Weight (kg)"
                        name="weight"
                        type="number"
                        value={form.weight}
                        onChange={onChange}
                      />
                    </div>
                  </div>
                  {(hasUnsavedSafetyChanges || hasRestoredSafetyDraft) && (
                    <div
                      role="status"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-(--radius-md) border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200"
                    >
                      <span>
                        {hasUnsavedSafetyChanges
                          ? "You have unsaved changes. Save before leaving this page."
                          : "Saved local draft restored."}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Button
                      size="md"
                      onClick={saveSafety}
                      disabled={busy || !hasUnsavedSafetyChanges}
                      title={
                        busy
                          ? "Saving your safety profile..."
                          : !hasUnsavedSafetyChanges
                            ? "Change at least one field above to enable saving."
                            : undefined
                      }
                      aria-describedby={
                        busy || !hasUnsavedSafetyChanges ? "safety-save-reason" : undefined
                      }
                    >
                      {busy ? "Saving…" : "Save changes"}
                    </Button>
                    <Button variant="tertiary" size="md" onClick={cancelSafety} disabled={busy}>
                      Cancel
                    </Button>
                    {(busy || !hasUnsavedSafetyChanges) && (
                      <span id="safety-save-reason" className="text-xs text-text-secondary">
                        {busy
                          ? "Saving changes…"
                          : "Edit at least one field above to enable Save changes."}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: Wearables & Hardware Devices */}
        {activeTab === "wearables" && (
          <div
            id="panel-wearables"
            role="tabpanel"
            aria-labelledby="tab-wearables"
            className="space-y-6 animate-surface-in"
          >
            {/* Pair New Device Card (Lazy loaded with skeleton fallback) */}
            <section className={cardStyle}>
              <div className="mb-4 px-2 pt-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-(--radius-md) border border-(--border-default) bg-(--surface-elevated) text-teal-600 dark:text-teal-400">
                    <TbDeviceWatch className="h-4 w-4" strokeWidth={1.85} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-(--color-text)">
                      Pair New Wearable
                    </h2>
                    <p className="text-xs text-text-secondary">
                      Connect ESP32-S3 sensor band via Web Bluetooth or QR code
                    </p>
                  </div>
                </div>
              </div>

              <Suspense fallback={<PairScannerSkeleton />}>
                <PairDevicePanel
                  onPaired={refreshDevices}
                  onTelemetry={ingestTelemetryFrame}
                  onTelemetrySession={attachBleTelemetrySession}
                  onConnectionState={setBleConnectionState}
                />
              </Suspense>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 tg-concentric-tile border-(--color-border) bg-(--color-surface-alt) p-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-text-secondary">
                    Bluetooth link status:
                  </span>{" "}
                  <span className="font-mono font-bold uppercase text-teal-700 dark:text-teal-400">
                    {bleConnectionState.toLowerCase().replaceAll("_", " ")}
                  </span>
                </div>
                <button
                  type="button"
                  aria-expanded={showAdvancedDiagnostics}
                  onClick={() => setShowAdvancedDiagnostics((prev) => !prev)}
                  className="rounded-(--btn-radius) border border-(--border-default) bg-(--surface-card) px-2.5 py-1 text-xs font-semibold text-(--color-text) hover:bg-(--surface-hover) cursor-pointer"
                >
                  {showAdvancedDiagnostics ? "Hide Advanced Diagnostics" : "Show Advanced Diagnostics"}
                </button>
              </div>
              {showAdvancedDiagnostics && (
                <div className="mt-2 rounded-md border border-(--color-border) bg-(--color-surface-alt) p-3 text-xs">
                  {bleConnectionState === "STALE" && (
                    <p className="text-xs text-amber-400 font-medium">
                      Warning: Telemetry stale for more than 60 seconds.
                    </p>
                  )}
                  {bleConnectionState === "UNAUTHORIZED" && (
                    <p className="text-xs text-rose-400 font-medium">
                      Error: Device cryptographic authorization failed.
                    </p>
                  )}
                  {bleConnectionState !== "STALE" && bleConnectionState !== "UNAUTHORIZED" && (
                    <p className="text-xs text-text-secondary">
                      Transport framing, BLE heart-rate characteristic, and nonce clock skew checks active.
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Hardware Telemetry Snapshot (Advanced Diagnostics, progressive disclosure) */}
            {showAdvancedDiagnostics && deviceStatus && (
              <section className={cardStyle}>
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-(--color-text)">
                      Live Hardware Telemetry
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Diagnostic report from active on-body sensor
                    </p>
                  </div>
                  {deviceStatusUpdatedAt && (
                    <span className="font-mono text-xs text-text-muted">
                      Sync {new Date(deviceStatusUpdatedAt).toLocaleTimeString()}
                    </span>
                  )}
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs pt-1">
                  <div className="rounded-md border border-(--color-border) bg-(--color-surface-alt) p-3">
                    <dt className="text-text-secondary text-xs uppercase font-bold tracking-wider">Device State</dt>
                    <dd className="mt-1 font-bold text-sm text-(--color-text)">
                      {deviceStatus.deviceState}
                    </dd>
                  </div>
                  <div className="rounded-md border border-(--color-border) bg-(--color-surface-alt) p-3">
                    <dt className="text-text-secondary text-xs uppercase font-bold tracking-wider">Firmware</dt>
                    <dd className="mt-1 font-bold text-sm text-(--color-text)">
                      {deviceStatus.firmwareVersion}
                    </dd>
                  </div>
                  <div className="rounded-md border border-(--color-border) bg-(--color-surface-alt) p-3">
                    <dt className="text-text-secondary text-xs uppercase font-bold tracking-wider">Battery Health</dt>
                    <dd className="mt-1 font-bold text-sm text-teal-700 dark:text-teal-400">
                      {deviceStatus.batteryHealth === "not_integrated"
                        ? "N/A"
                        : deviceStatus.batteryPercent === null
                          ? "Unavailable"
                          : `${deviceStatus.batteryPercent}%`}
                    </dd>
                  </div>
                  <div className="rounded-md border border-(--color-border) bg-(--color-surface-alt) p-3">
                    <dt className="text-text-secondary text-xs uppercase font-bold tracking-wider">Edge Risk Engine</dt>
                    <dd className="mt-1 font-bold text-sm text-(--color-text)">
                      {deviceStatus.riskEngineStatus}
                    </dd>
                  </div>
                </dl>
              </section>
            )}

            {/* Paired Devices Management */}
            <section className={cardStyle}>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-(--color-text)">
                    Paired Wearables
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Authorized sensor bands linked to this account
                  </p>
                </div>
                <span className="rounded-full bg-(--color-surface-alt) px-2.5 py-0.5 font-mono text-xs font-bold text-teal-700 dark:text-teal-400 border border-(--color-border)">
                  {devices.length} {devices.length === 1 ? "device" : "devices"}
                </span>
              </div>

              {devicesLoading ? (
                <div className="space-y-3" role="status" aria-label="Loading paired devices">
                  <DeviceCardSkeleton />
                  <DeviceCardSkeleton />
                </div>
              ) : devices.length === 0 ? (
                <div className="tg-concentric-tile border-dashed border-(--color-border) bg-(--color-surface-alt) p-6 text-center">
                  <div className="text-xs font-semibold text-(--color-text)">
                    No wearables paired yet
                  </div>
                  <p className="mt-1 text-xs text-text-secondary">
                    Scan a device above using Web Bluetooth or the QR pairing code to link your first wearable.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {devices.map((device) => (
                    <DeviceCard
                      key={device.deviceId}
                      device={device}
                      selected={device.deviceId === selectedDeviceId}
                      onSelect={selectDevice}
                      onRename={renameDevice}
                      onStatusChange={toggleStatus}
                      onRemove={remove}
                    />
                  ))}
                </div>
              )}

              {/* Active Selected Device Pill */}
              {selectedDevice && (
                <div className="mt-4 rounded-md border border-teal-500/30 bg-teal-500/5 px-4 py-3">
                  <div className="font-mono text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                    Active Primary Sensor
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-(--color-text) truncate">
                    {selectedDevice.deviceName || selectedDevice.name || "TrailGuard Wearable"}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-text-muted truncate">
                    {selectedDevice.deviceId}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: Preferences & System */}
        {activeTab === "preferences" && (
          <div
            id="panel-preferences"
            role="tabpanel"
            aria-labelledby="tab-preferences"
            className="space-y-6 animate-surface-in"
          >
            {/* Appearance Theme Selector Card */}
            <section className={cardStyle}>
              <div className="mb-4 px-2 pt-2">
                <h2 className="text-base font-bold text-(--color-text)">
                  Console Theme
                </h2>
                <p className="text-xs text-text-secondary">
                  Choose Light, Dark, or follow your device System appearance
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={setLightTheme}
                  className={themeOption(theme === "light")}
                  aria-pressed={theme === "light"}
                >
                  <div className="flex items-center gap-3">
                    <div className="tg-concentric-slot flex h-10 w-10 shrink-0 items-center justify-center border border-amber-400/30 bg-amber-400/10 text-amber-600 dark:text-amber-400">
                      <TbSun className="h-5 w-5" strokeWidth={1.85} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-(--color-text) leading-tight">Light Mode</p>
                      <p className="mt-0.5 text-xs text-text-secondary">High contrast daylight</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={setDarkTheme}
                  className={themeOption(theme === "dark")}
                  aria-pressed={theme === "dark"}
                >
                  <div className="flex items-center gap-3">
                    <div className="tg-concentric-slot flex h-10 w-10 shrink-0 items-center justify-center border border-teal-400/30 bg-teal-400/10 text-teal-600 dark:text-teal-300">
                      <TbMoon className="h-5 w-5" strokeWidth={1.85} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-(--color-text) leading-tight">Dark Mode</p>
                      <p className="mt-0.5 text-xs text-text-secondary">Low light tactical night</p>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={setSystemTheme}
                  className={themeOption(theme === "system")}
                  aria-pressed={theme === "system"}
                >
                  <div className="flex items-center gap-3">
                    <div className="tg-concentric-slot flex h-10 w-10 shrink-0 items-center justify-center border border-(--color-border) bg-(--color-surface) text-(--color-text)">
                      <TbDeviceDesktop className="h-5 w-5" strokeWidth={1.85} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-(--color-text) leading-tight">System</p>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        Auto · Matches OS ({systemTheme === "dark" ? "Dark" : "Light"})
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            </section>

            <TwoFactorCard initialEnabled={Boolean(user?.twoFactorEnabled)} cardStyle={cardStyle} />

            <ActiveSessionsCard cardStyle={cardStyle} />

            {/* Session & Station Security Card */}
            <section className={cardStyle}>
              <div className="mb-3 px-2 pt-2 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-(--radius-md) border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <TbLogout className="h-4 w-4" strokeWidth={1.85} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-(--color-text)">
                    Operator Session
                  </h2>
                  <p className="text-xs text-text-secondary">
                    Workstation session security and token cache control
                  </p>
                </div>
              </div>

              <p className="mb-4 px-2 text-xs text-text-secondary leading-relaxed">
                Ending your session immediately terminates local cryptographic tokens, revokes the single-use ticket buffer, and locks this workstation.
              </p>

              <div className="pt-1">
                <Button variant="danger" onClick={logout} className="w-full sm:w-auto">
                  Log Out of Station
                </Button>
              </div>
            </section>
          </div>
        )}
      </div>

      {pendingDeviceConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="device-confirm-title"
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close confirmation dialog backdrop"
            disabled={confirmBusy}
            onClick={() => !confirmBusy && setPendingDeviceConfirm(null)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm cursor-default"
          />
          <div
            className="relative z-10 w-full max-w-md rounded-(--card-radius) border border-(--border-default) bg-(--surface-card) p-4 shadow-2xl animate-card-entrance motion-reduce:animate-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-(--radius-md) border border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <TbAlertTriangle className="h-5 w-5" strokeWidth={1.85} />
                </div>
                <div>
                  <h3 id="device-confirm-title" className="text-sm font-bold text-(--color-text)">
                    {pendingDeviceConfirm.kind === "remove"
                      ? `Unpair ${pendingDeviceConfirm.name}?`
                      : `${pendingDeviceConfirm.nextStatus === "inactive" ? "Deactivate" : "Activate"} ${pendingDeviceConfirm.name}?`}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                    {pendingDeviceConfirm.kind === "remove"
                      ? "This device will stop telemetry links and emergency alerts until you pair it again."
                      : pendingDeviceConfirm.nextStatus === "inactive"
                        ? "Telemetry alerts from this wearable will pause until you reactivate it."
                        : "This wearable will resume telemetry monitoring and SOS forwarding."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-label="Close confirmation dialog"
                title="Close confirmation dialog (Esc)"
                disabled={confirmBusy}
                onClick={() => setPendingDeviceConfirm(null)}
                className="flex h-11 w-11 sm:h-9 sm:w-9 -mr-1.5 -mt-1.5 shrink-0 items-center justify-center rounded-(--btn-radius) text-text-secondary hover:bg-(--surface-hover) hover:text-(--color-text) transition-colors cursor-pointer"
              >
                <TbX className="h-4 w-4" strokeWidth={1.85} />
              </button>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={confirmBusy}
                onClick={() => setPendingDeviceConfirm(null)}
                className="w-auto px-4"
              >
                Cancel
              </Button>
              {pendingDeviceConfirm.kind === "remove" ? (
                <HoldToConfirmButton
                  variant="danger"
                  holdMs={1000}
                  disabled={confirmBusy}
                  onConfirm={executeDeviceConfirm}
                  ariaLabel="Unpair Device (hold 1 second to confirm)"
                  className="px-4"
                >
                  {confirmBusy ? "Updating…" : "Hold 1s · Unpair"}
                </HoldToConfirmButton>
              ) : (
                <Button
                  type="button"
                  variant={
                    pendingDeviceConfirm.nextStatus === "inactive"
                      ? "danger"
                      : "primary"
                  }
                  disabled={confirmBusy}
                  onClick={executeDeviceConfirm}
                  className="w-auto px-4"
                >
                  {confirmBusy
                    ? "Updating…"
                    : pendingDeviceConfirm.nextStatus === "inactive"
                      ? "Deactivate"
                      : "Activate"}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
