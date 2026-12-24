import { useEffect, useState } from "react";
import { FiEdit2, FiLogOut, FiMoon, FiSun } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";
import AppLayout from "../components/app/AppLayout";
import PageHeader from "../components/app/PageHeader";
import Field from "../components/auth/Field";
import Button from "../components/auth/Button";
import { useAuth } from "../context/AuthContext";
import { useDevices } from "../context/DeviceContext";
import { useLiveData } from "../context/LiveDataContext";
import { authApi } from "../lib/apiClient";
import PhoneField from "../components/auth/PhoneField";
import PairDevicePanel from "../components/PairDevicePanel";
import DeviceCard from "../components/devices/DeviceCard";
import Row from "../components/common/InfoRow";

const CARD =
  "rounded-[22px] border border-[var(--border-default)] bg-[var(--surface-card)] p-5 shadow-[var(--shadow-card)] sm:p-6";

function SectionHeading({ title, description, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm leading-5 text-[var(--text-secondary)]">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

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
  const { theme, setLightTheme, setDarkTheme } = useTheme();

  const {
    devices,
    selectedDeviceId,
    selectDevice,
    renameDevice,
    updateDeviceStatus,
    removeDevice,
    refreshDevices,
    loading: devicesLoading,
  } = useDevices();

  const [editingSafety, setEditingSafety] = useState(false);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    phoneNumber: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    height: "",
    weight: "",
  });

  useEffect(() => {
    if (!user) return;

    setForm({
      phoneNumber: user.phoneNumber || "",
      emergencyContactName: user.emergencyContactName || "",
      emergencyContactPhone: user.emergencyContactPhone || "",
      height: user.height ?? "",
      weight: user.weight ?? "",
    });
  }, [user]);

  const onChange = (e) =>
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));

  const saveSafety = async () => {
    setBusy(true);

    try {
      await authApi.completeProfile({
        ...form,
        height: form.height === "" ? "" : Number(form.height),
        weight: form.weight === "" ? "" : Number(form.weight),
      });

      await refreshUser();
      setEditingSafety(false);
    } catch (e) {
      console.error("Failed to update safety information:", e);
    } finally {
      setBusy(false);
    }
  };

  const cancelSafety = () => {
    setForm({
      phoneNumber: user?.phoneNumber || "",
      emergencyContactName: user?.emergencyContactName || "",
      emergencyContactPhone: user?.emergencyContactPhone || "",
      height: user?.height ?? "",
      weight: user?.weight ?? "",
    });
    setEditingSafety(false);
  };

  const toggleStatus = async (deviceId, status) => {
    const next = status === "active" ? "inactive" : "active";
    const device = devices.find((d) => d.deviceId === deviceId);
    const name = device?.deviceName || device?.name || "this device";

    if (!window.confirm(`${next === "inactive" ? "Deactivate" : "Activate"} ${name}?`)) return;

    await updateDeviceStatus(deviceId, next);
  };

  const remove = async (deviceId) => {
    const device = devices.find((d) => d.deviceId === deviceId);
    const name = device?.deviceName || device?.name || "this device";

    if (!window.confirm(`Unpair ${name} from your account?`)) return;

    await removeDevice(deviceId);
  };

  const phone = user?.phoneNumber || "Not provided";

  const emergency =
    user?.emergencyContactName && user?.emergencyContactPhone
      ? `${user.emergencyContactName} · ${user.emergencyContactPhone}`
      : "Not provided";

  const height = user?.height != null ? `${user.height} cm` : "Not provided";
  const weight = user?.weight != null ? `${user.weight} kg` : "Not provided";

  const themeOption = (active) =>
    `flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition ${
      active
        ? "border-[var(--border-accent)] bg-[var(--surface-accent)] ring-1 ring-[var(--border-accent)]"
        : "border-[var(--border-default)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)]"
    }`;

  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-5xl space-y-5">
        <PageHeader
          title="Settings"
          subtitle="Manage your account, safety information, and TrailGuard devices."
        />

        {/* Appearance */}
        <section className={CARD}>
          <SectionHeading
            title="Appearance"
            description="Choose how TrailGuard looks on this device."
          />

          <div
            role="group"
            aria-label="Theme"
            className="grid gap-3 sm:grid-cols-2"
          >
            <button
              type="button"
              onClick={setLightTheme}
              aria-pressed={theme === "light"}
              className={themeOption(theme === "light")}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    theme === "light"
                      ? "bg-[var(--surface-card)] text-[var(--text-warning)]"
                      : "bg-[var(--surface-card)] text-[var(--text-secondary)]"
                  }`}
                >
                  <FiSun aria-hidden="true" className="text-[19px]" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-[var(--text-primary)]">
                    Light
                  </span>
                  <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                    Bright surfaces for daylight
                  </span>
                </span>
              </span>

              <span
                aria-hidden="true"
                className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                  theme === "light"
                    ? "border-[var(--action-primary)]"
                    : "border-[var(--border-strong)]"
                }`}
              >
                {theme === "light" && (
                  <span className="h-2 w-2 rounded-full bg-[var(--action-primary)]" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={setDarkTheme}
              aria-pressed={theme === "dark"}
              className={themeOption(theme === "dark")}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    theme === "dark"
                      ? "bg-[var(--surface-card)] text-[var(--text-accent)]"
                      : "bg-[var(--surface-card)] text-[var(--text-secondary)]"
                  }`}
                >
                  <FiMoon aria-hidden="true" className="text-[19px]" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-[var(--text-primary)]">
                    Dark
                  </span>
                  <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                    Low-glare for night trails
                  </span>
                </span>
              </span>

              <span
                aria-hidden="true"
                className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 ${
                  theme === "dark"
                    ? "border-[var(--action-primary)]"
                    : "border-[var(--border-strong)]"
                }`}
              >
                {theme === "dark" && (
                  <span className="h-2 w-2 rounded-full bg-[var(--action-primary)]" />
                )}
              </span>
            </button>
          </div>
        </section>

        {/* Account */}
        <section className={CARD}>
          <SectionHeading title="Account" />

          <div className="space-y-3">
            <Row label="Username" value={user?.username || "Not provided"} />
            <Row label="Email" value={user?.email || "Not provided"} />
            <Row
              label="Sign-in method"
              value={user?.authProvider === "google" ? "Google" : "Email & password"}
              badge={user?.authProvider === "google" ? "Connected" : undefined}
            />
          </div>
        </section>

        {/* Safety */}
        <section className={CARD}>
          <SectionHeading
            title="Safety info"
            description="Used to reach you and your emergency contact during an alert."
            action={
              !editingSafety && (
                <Button
                  variant="secondary"
                  className="!h-10 !w-auto px-4 text-[13px]"
                  onClick={() => setEditingSafety(true)}
                >
                  <FiEdit2 aria-hidden="true" className="text-[15px]" />
                  Edit safety info
                </Button>
              )
            }
          />

          {!editingSafety ? (
            <div className="space-y-3">
              <Row label="Phone number" value={phone} />
              <Row label="Emergency contact" value={emergency} />
              <Row label="Height" value={height} />
              <Row label="Weight" value={weight} />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <PhoneField
                  label="Phone number"
                  name="phoneNumber"
                  value={form.phoneNumber}
                  onChange={onChange}
                  defaultCountry="IN"
                />
                <Field
                  label="Height (cm)"
                  name="height"
                  type="number"
                  inputMode="numeric"
                  value={form.height}
                  onChange={onChange}
                />
                <Field
                  label="Emergency contact name"
                  name="emergencyContactName"
                  value={form.emergencyContactName}
                  onChange={onChange}
                />
                <Field
                  label="Weight (kg)"
                  name="weight"
                  type="number"
                  inputMode="decimal"
                  value={form.weight}
                  onChange={onChange}
                />
              </div>

              <PhoneField
                label="Emergency contact phone"
                name="emergencyContactPhone"
                value={form.emergencyContactPhone}
                onChange={onChange}
                defaultCountry="IN"
              />

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button
                  variant="secondary"
                  className="!w-auto px-5"
                  onClick={cancelSafety}
                  disabled={busy}
                >
                  Cancel
                </Button>
                <Button
                  className="!w-auto px-5"
                  onClick={saveSafety}
                  disabled={busy}
                >
                  {busy ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Devices */}
        <section className={CARD}>
          <SectionHeading
            title="Devices"
            description="Connect and manage your TrailGuard wearables."
            action={
              <span className="rounded-full border border-[var(--border-default)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                {devices.length} {devices.length === 1 ? "device" : "devices"}
              </span>
            }
          />

          <PairDevicePanel
            onPaired={refreshDevices}
            onTelemetry={ingestTelemetryFrame}
            onTelemetrySession={attachBleTelemetrySession}
            onConnectionState={setBleConnectionState}
          />

          <p
            className="mb-4 text-xs leading-5 text-[var(--text-secondary)]"
            role="status"
            aria-live="polite"
          >
            <span className="font-semibold text-[var(--text-primary)]">
              BLE connection:
            </span>{" "}
            {bleConnectionState.toLowerCase().replaceAll("_", " ")}
            {bleConnectionState === "STALE" &&
              " — no valid telemetry has arrived for 60 seconds; displayed readings may be outdated."}
            {bleConnectionState === "UNAUTHORIZED" &&
              " — device authorization was rejected. Re-pair or verify device access."}
          </p>

          {deviceStatus && (
            <div
              className="mb-4 rounded-2xl border border-[var(--border-default)] bg-[var(--surface-elevated)] p-4"
              aria-label="Device status"
            >
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Device status
                </h3>
                {deviceStatusUpdatedAt && (
                  <span className="text-xs text-[var(--text-muted)]">
                    Updated {new Date(deviceStatusUpdatedAt).toLocaleTimeString()}
                  </span>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-3">
                <div>
                  <dt className="text-[var(--text-secondary)]">Device state</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {deviceStatus.deviceState}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">Device connection</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {deviceStatus.connectionStatus.toLowerCase()}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">Firmware</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {deviceStatus.firmwareVersion}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">Uptime</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {Math.floor(deviceStatus.uptimeSeconds / 3600)}h{" "}
                    {Math.floor((deviceStatus.uptimeSeconds % 3600) / 60)}m
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">Battery</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {deviceStatus.batteryHealth === "not_integrated"
                      ? "Not integrated"
                      : deviceStatus.batteryPercent === null
                        ? "Unavailable"
                        : `${deviceStatus.batteryPercent}%`}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">Charging</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {deviceStatus.charging === null
                      ? "Unavailable"
                      : deviceStatus.charging
                        ? "Charging"
                        : "Not charging"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">Signal strength</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {deviceStatus.rssiDbm === null
                      ? "Unavailable in this browser"
                      : `${deviceStatus.rssiDbm} dBm`}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--text-secondary)]">Risk engine</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {deviceStatus.riskEngineStatus}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 border-t border-[var(--border-default)] pt-3 text-xs">
                <div className="font-medium text-[var(--text-secondary)]">
                  Sensor health
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[var(--text-primary)]">
                  {Object.entries(deviceStatus.sensorHealth).map(([sensor, health]) => (
                    <span key={sensor}>
                      {sensor}: {health.replaceAll("_", " ")}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {devicesLoading ? (
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface-elevated)] p-6 text-center text-sm text-[var(--text-secondary)]">
              Loading devices…
            </div>
          ) : devices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--surface-elevated)] p-6 text-center">
              <div className="text-sm font-semibold text-[var(--text-primary)]">
                No devices connected
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Use the QR scanner above to pair a wearable over Bluetooth.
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
        </section>

        {/* Session */}
        <section className={CARD}>
          <SectionHeading
            title="Session"
            description="Signing out ends your session on this browser. Your device stays paired."
          />

          <Button
            variant="ghost"
            className="!w-auto px-5"
            onClick={logout}
          >
            <FiLogOut aria-hidden="true" className="text-[16px]" />
            Log out
          </Button>
        </section>
      </div>
    </AppLayout>
  );
}
