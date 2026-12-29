import { TbArrowBackUp, TbHistory } from "react-icons/tb";
import { formatLocaleDate } from "../../utils/formatters";

/**
 * Displays saved configuration snapshots with 1-click rollback support.
 */
export default function VersionHistoryCard({
  versions = [],
  onRestoreVersion,
  title = "Configuration Version History",
}) {
  return (
    <section
      aria-label={title}
      className="rounded-(--card-radius) border border-(--border-default) bg-(--surface-card) p-4 text-xs shadow-(--shadow-card)"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TbHistory className="h-4 w-4 text-teal-600 dark:text-teal-400" strokeWidth={1.85} />
          <h3 className="text-sm font-bold text-(--text-primary)">{title}</h3>
        </div>
        <span className="font-mono text-xs text-(--text-muted)">
          {versions.length} {versions.length === 1 ? "snapshot" : "snapshots"}
        </span>
      </div>

      {versions.length === 0 ? (
        <p className="text-xs text-(--text-secondary)">
          No saved configuration snapshots recorded yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {versions.map((entry) => (
            <li
              key={entry.versionId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-(--radius-md) border border-(--border-default) bg-(--surface-elevated) px-3 py-2"
            >
              <div>
                <p className="font-semibold text-(--text-primary)">{entry.label}</p>
                <p className="font-mono text-xs text-(--text-muted)">
                  {formatLocaleDate(entry.savedAt)}
                </p>
              </div>
              {typeof onRestoreVersion === "function" && (
                <button
                  type="button"
                  onClick={() => onRestoreVersion(entry)}
                  title="Restore this configuration snapshot"
                  className="inline-flex min-h-8 items-center gap-1 rounded-(--btn-radius) border border-(--border-default) bg-(--surface-card) px-2.5 py-1 font-semibold text-(--text-primary) hover:bg-(--surface-hover) cursor-pointer"
                >
                  <TbArrowBackUp className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>Restore</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
