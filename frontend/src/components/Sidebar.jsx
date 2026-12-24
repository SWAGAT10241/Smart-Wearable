import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { FiLink, FiSettings, FiShield, FiX } from "react-icons/fi";
import { HiOutlineSquares2X2, HiOutlineInformationCircle } from "react-icons/hi2";
import { MdHistory } from "react-icons/md";

import { useDevices } from "../context/DeviceContext";
import loginBackground from "../assets/images/login-background.png";
import { maskDeviceId } from "../utils/masking";
import { BrandLogo } from "./BrandMark";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: HiOutlineSquares2X2 },
  { to: "/history", label: "History", icon: MdHistory },
  { to: "/settings", label: "Settings", icon: FiSettings },
  { to: "/about", label: "About", icon: HiOutlineInformationCircle },
];

function ModalHeader({ title, text, onClose }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-5 text-[var(--text-secondary)]">
          {text}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Close dialog"
        className="rounded-lg p-2 text-[var(--text-secondary)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]"
      >
        <FiX className="text-lg" />
      </button>
    </div>
  );
}

function ModalButtons({
  onCancel,
  onConfirm,
  cancelText,
  confirmText,
  disabled,
  danger = false,
}) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={onCancel}
        disabled={disabled}
        className="h-11 rounded-xl border border-[var(--border-default)] bg-[var(--surface-card)] px-4 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-elevated)] disabled:opacity-50"
      >
        {cancelText}
      </button>

      <button
        type="button"
        onClick={onConfirm}
        disabled={disabled}
        className={`h-11 rounded-xl px-4 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
          danger
            ? "bg-[var(--action-destructive)] hover:bg-[var(--action-destructive-hover)]"
            : "bg-[var(--action-primary)] hover:bg-[var(--action-primary-hover)]"
        }`}
      >
        {confirmText}
      </button>
    </div>
  );
}

export default function Sidebar() {
  const { selectedDevice, removeDevice } = useDevices();
  const navigate = useNavigate();

  const [showUnpairModal, setShowUnpairModal] = useState(false);
  const [unpairing, setUnpairing] = useState(false);

  const deviceName =
    selectedDevice?.deviceName || selectedDevice?.name || "TrailGuard Wearable";

  useEffect(() => {
    if (!showUnpairModal) return undefined;

    const onKeyDown = (event) => {
      if (event.key === "Escape") setShowUnpairModal(false);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showUnpairModal]);

  const handleUnpair = async () => {
    if (!selectedDevice?.deviceId) return;

    setUnpairing(true);

    try {
      await removeDevice(selectedDevice.deviceId);
      setShowUnpairModal(false);
    } catch (error) {
      console.error("Failed to unpair device:", error);
    } finally {
      setUnpairing(false);
    }
  };

  return (
    <>
      {/* SIDEBAR */}
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 overflow-hidden border-r border-white/[0.06] bg-[#061B2D] lg:flex lg:flex-col">
        {/* Atmospheric backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-cover bg-bottom opacity-70"
          style={{ backgroundImage: `url(${loginBackground})` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
          style={{
            background:
              "linear-gradient(to bottom, #061B2D 0%, rgba(6,27,45,0.96) 22%, rgba(6,27,45,0.82) 52%, rgba(6,27,45,0.62) 78%, rgba(6,27,45,0.86) 100%)",
          }}
        />

        <div className="relative z-10 flex h-full flex-col px-4 py-5">
          {/* Brand */}
          <Link
            to="/dashboard"
            className="mb-8 inline-flex items-center rounded-xl px-1 py-1 focus-visible:outline-white"
            aria-label="TrailGuard dashboard"
          >
            <BrandLogo size={38} onDark />
          </Link>

          {/* Navigation */}
          <nav aria-label="Sidebar navigation" className="flex flex-col gap-1">
            <span className="mb-1 px-3.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
              Workspace
            </span>

            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                    isActive
                      ? "bg-[#0E9C8C]/25 font-semibold text-[#5EEAD4] ring-1 ring-inset ring-teal-400/25"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  }`
                }
              >
                <Icon aria-hidden="true" className="shrink-0 text-[20px]" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex-1" />

          {/* Device + reassurance */}
          <div className="space-y-3">
            <div className="rounded-2xl border border-white/10 bg-[#0B2438]/85 p-4 backdrop-blur-sm">
              {selectedDevice ? (
                <>
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white">
                        Device paired
                      </p>
                      <p className="mt-1 truncate text-[11px] text-slate-300">
                        {deviceName}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                        {maskDeviceId(selectedDevice.deviceId)}
                      </p>
                    </div>

                    <FiLink
                      aria-hidden="true"
                      className="shrink-0 text-[18px] text-emerald-400"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowUnpairModal(true)}
                    className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
                  >
                    <FiLink aria-hidden="true" className="text-[14px]" />
                    Unpair device
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-500"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white">
                        No device paired
                      </p>
                      <p className="mt-1 text-[11px] leading-4 text-slate-400">
                        Pair with QR and Bluetooth in Settings.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/settings")}
                    className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2DD4BF] px-3 py-2 text-[11px] font-semibold text-[#06202D] transition hover:bg-[#5EEAD4]"
                  >
                    <FiLink aria-hidden="true" className="text-[14px]" />
                    Pair device
                  </button>
                </>
              )}
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-teal-300/20 bg-teal-400/10 text-teal-300">
                <FiShield aria-hidden="true" className="text-[17px]" />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-white">
                  Stay safe. Explore more.
                </p>
                <p className="mt-1 text-[11px] leading-4 text-slate-400">
                  TrailGuard is watching over you.
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Unpair confirmation */}
      {showUnpairModal && selectedDevice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unpair-dialog-title"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget && !unpairing) {
              setShowUnpairModal(false);
            }
          }}
        >
          <div className="w-full max-w-[440px] rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)] p-6 shadow-2xl">
            <div id="unpair-dialog-title">
              <ModalHeader
                title="Unpair device?"
                text="This will disconnect the wearable from your account."
                onClose={() => setShowUnpairModal(false)}
              />
            </div>

            <div className="mt-5 rounded-xl border border-[var(--border-default)] bg-[var(--surface-elevated)] px-4 py-3.5">
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                {deviceName}
              </div>
              <div className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                {selectedDevice.deviceId}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-[13px] font-medium leading-5 text-amber-700 dark:text-amber-300">
              Historical telemetry is preserved. Only the device pairing will be
              removed.
            </div>

            <ModalButtons
              onCancel={() => setShowUnpairModal(false)}
              onConfirm={handleUnpair}
              cancelText="Cancel"
              confirmText={unpairing ? "Unpairing…" : "Unpair device"}
              disabled={unpairing}
              danger
            />
          </div>
        </div>
      )}
    </>
  );
}
