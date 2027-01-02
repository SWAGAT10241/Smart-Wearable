import { useEffect, useState } from "react";
import { TbArrowBackUp } from "react-icons/tb";
import Field from "../auth/Field";
import Button from "../auth/Button";

export default function DeviceCard({
  device,
  selected,
  onSelect,
  onRename,
  onStatusChange,
  onRemove,
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(device.deviceName || device.name || "TrailGuard Wearable");
  const [busy, setBusy] = useState(false);
  const [undoRename, setUndoRename] = useState(null);

  useEffect(() => {
    setName(device.deviceName || device.name || "TrailGuard Wearable");
  }, [device.deviceName, device.name]);

  useEffect(() => {
    if (!undoRename) return undefined;
    const timer = setTimeout(() => setUndoRename(null), 10000);
    return () => clearTimeout(timer);
  }, [undoRename]);

  const deviceName = device.deviceName || device.name || "TrailGuard Wearable";
  const isActive = device.status === "active";

  const saveName = async () => {
    const value = name.trim();
    if (!value) return;
    if (value === deviceName) {
      setEditing(false);
      return;
    }
    const previousName = deviceName;
    setBusy(true);
    try {
      await onRename(device.deviceId, value);
      setUndoRename({ previousName, nextName: value });
      setEditing(false);
    } finally {
      setBusy(false);
    }
  };

  const handleUndoRename = async () => {
    if (!undoRename || busy) return;
    const { previousName } = undoRename;
    setBusy(true);
    try {
      await onRename(device.deviceId, previousName);
      setName(previousName);
      setUndoRename(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`rounded-[var(--tile-radius)] border p-4 transition ${
        selected
          ? "border-teal-400/60 bg-teal-400/5 shadow-sm"
          : "border-[var(--color-border)] bg-[var(--color-surface-alt)]"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="space-y-3">
              <Field
                label="Device name"
                name="deviceName"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />

              <div className="flex gap-2">
                <Button size="sm" onClick={saveName} disabled={busy || !name.trim()}>
                  {busy ? "Saving…" : "Save"}
                </Button>
                <Button
                  variant="tertiary"
                  size="sm"
                  onClick={() => {
                    setName(deviceName);
                    setEditing(false);
                  }}
                  disabled={busy}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <h4 className="truncate text-base font-semibold text-[var(--color-text)]">
                  {deviceName}
                </h4>

                {selected && (
                  <span className="rounded-full border border-teal-600/25 dark:border-teal-400/25 bg-teal-500/10 px-2 py-0.5 text-xs font-bold uppercase text-teal-700 dark:text-teal-400">
                    Selected
                  </span>
                )}
              </div>

              <p className="mt-1 font-mono text-xs text-[var(--color-text-muted)]">
                {device.deviceId}
              </p>

              {undoRename && (
                <div
                  role="status"
                  className="relative mt-2 inline-flex flex-wrap items-center gap-2 overflow-hidden rounded-[var(--radius-sm)] border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 text-xs font-medium text-teal-700 dark:text-teal-300 animate-undo-enter motion-reduce:animate-none"
                >
                  <div
                    aria-hidden="true"
                    className="animate-undo-drain pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-[var(--action-primary)]"
                    style={{ "--undo-duration": "10s" }}
                  />
                  <span>Renamed to &ldquo;{undoRename.nextName}&rdquo;</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleUndoRename}
                    className="inline-flex min-h-8 items-center gap-1 rounded-[var(--btn-radius)] border border-[var(--border-strong)] bg-[var(--surface-card)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--surface-hover)] cursor-pointer"
                  >
                    <TbArrowBackUp className="h-3 w-3" strokeWidth={1.9} />
                    <span>Undo</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {!editing && (
          <span
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
              isActive
                ? "bg-emerald-400/10 text-emerald-400"
                : "bg-[var(--color-surface)] text-[var(--color-text-muted)]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isActive ? "bg-emerald-400" : "bg-slate-400"
              }`}
            />
            {isActive ? "Active" : "Inactive"}
          </span>
        )}
      </div>

      {!editing && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {isActive && !selected && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onSelect(device.deviceId)}
            >
              Select
            </Button>
          )}

          <Button
            variant="tertiary"
            size="sm"
            onClick={() => setEditing(true)}
          >
            Rename
          </Button>

          <Button
            variant="tertiary"
            size="sm"
            onClick={() => onStatusChange(device.deviceId, device.status)}
          >
            {isActive ? "Deactivate" : "Activate"}
          </Button>

          {onRemove && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onRemove(device.deviceId)}
            >
              Unpair
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
