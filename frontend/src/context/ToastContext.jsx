import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  PiCheckCircle,
  PiInfo,
  PiWarningCircle,
  PiX,
  PiXCircle,
} from "react-icons/pi";

const ToastContext = createContext(null);

const MAX_TOASTS = 4;
const DEFAULT_DURATION_MS = 5000;

const VARIANT_STYLES = {
  success: {
    Icon: PiCheckCircle,
    border: "border-[var(--border-success)]",
    iconColor: "text-[var(--text-success)]",
  },
  error: {
    Icon: PiXCircle,
    border: "border-[var(--border-error)]",
    iconColor: "text-[var(--text-error)]",
  },
  warning: {
    Icon: PiWarningCircle,
    border: "border-[var(--status-warning)]",
    iconColor: "text-[var(--status-warning)]",
  },
  info: {
    Icon: PiInfo,
    border: "border-[var(--border-strong)]",
    iconColor: "text-[var(--action-primary)]",
  },
};

function ToastItem({ toast, onDismiss }) {
  const variant = VARIANT_STYLES[toast.type] || VARIANT_STYLES.info;
  const { Icon } = variant;
  const isError = toast.type === "error";

  const handleAction = () => {
    toast.onAction?.();
    onDismiss(toast.id);
  };

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`pointer-events-auto flex w-full items-start gap-2.5 rounded-[var(--radius-md)] border ${variant.border} bg-[var(--surface-card)] px-3.5 py-3 shadow-lg transition-[opacity,transform] duration-200 motion-reduce:transition-none`}
    >
      <Icon
        aria-hidden="true"
        className={`mt-0.5 h-4 w-4 shrink-0 ${variant.iconColor}`}
      />
      <div className="min-w-0 flex-1">
        {toast.title && (
          <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug">
            {toast.title}
          </p>
        )}
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-words">
          {toast.message}
        </p>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={handleAction}
            className="mt-1.5 inline-flex items-center rounded-[var(--radius-xs)] px-1.5 py-0.5 text-xs font-semibold text-[var(--action-primary)] underline underline-offset-2 transition-[color,transform] active:scale-[0.98] hover:text-[var(--action-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
          >
            {toast.actionLabel}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-xs)] text-[var(--text-secondary)] transition-[color,background-color,transform] active:scale-[0.98] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--action-primary)] cursor-pointer"
      >
        <PiX aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const nextIdRef = useRef(1);

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      message,
      title = "",
      type = "info",
      durationMs = DEFAULT_DURATION_MS,
      actionLabel = "",
      onAction = null,
    } = {}) => {
      if (!message) return null;
      const id = `toast-${nextIdRef.current++}`;
      const entry = { id, message, title, type, actionLabel, onAction };

      setToasts((prev) => {
        const next = [...prev, entry];
        if (next.length > MAX_TOASTS) {
          const evicted = next.shift();
          const evictedTimer = timersRef.current.get(evicted.id);
          if (evictedTimer) {
            clearTimeout(evictedTimer);
            timersRef.current.delete(evicted.id);
          }
        }
        return next;
      });

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({
      toasts,
      showToast,
      dismissToast,
    }),
    [toasts, showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
