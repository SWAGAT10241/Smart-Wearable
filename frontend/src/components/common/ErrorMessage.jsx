import { PiWarningCircle } from "react-icons/pi";

export default function ErrorMessage({
  title = "Error",
  message,
  onRetry,
  retrying = false,
  className = "",
}) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-red-700 dark:text-red-300 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <PiWarningCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
          <div>
            <h4 className="text-sm font-semibold text-red-900 dark:text-red-200">{title}</h4>
            <p className="mt-1 text-xs text-red-800/85 dark:text-red-300/85">{message}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="shrink-0 rounded-[var(--btn-radius)] border-[1.5px] border-red-500/60 bg-transparent px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-200 hover:bg-red-500 hover:border-red-500 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            {retrying ? "Retrying..." : "Retry"}
          </button>
        )}
      </div>
    </div>
  );
}
