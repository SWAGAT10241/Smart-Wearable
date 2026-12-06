import { PiWarningCircle } from "react-icons/pi";

export default function ErrorMessage({
  title = "Error",
  message,
  onRetry,
  className = "",
}) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-red-400 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <PiWarningCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h4 className="text-sm font-semibold text-red-200">{title}</h4>
            <p className="mt-1 text-xs text-red-300/80">{message}</p>
          </div>
        </div>
        {onRetry && (
          <button
            onClick={onRetry}
            className="shrink-0 rounded-lg border-[1.5px] border-red-400 bg-transparent px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500 hover:border-red-500 hover:text-white transition-colors"
          >
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
