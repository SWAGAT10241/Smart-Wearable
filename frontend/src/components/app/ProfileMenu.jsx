import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown, FiLogOut, FiSettings, FiInfo } from "react-icons/fi";
import { useAuth } from "../../context/AuthContext";

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const username = user?.username || "User";
  const email = user?.email || "";
  const initial = username.charAt(0).toUpperCase();

  const menuItemClass =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)]";

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Account menu for ${username}`}
        className="flex items-center gap-2.5 rounded-full border border-[var(--border-default)] bg-[var(--surface-card)] py-1.5 pl-1.5 pr-2.5 shadow-sm transition hover:border-[var(--border-strong)]"
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-700 text-[13px] font-bold text-white"
        >
          {initial}
        </span>

        <span className="hidden text-left sm:block">
          <span className="block max-w-[130px] truncate text-[13px] font-semibold leading-4 text-[var(--text-primary)]">
            {username}
          </span>
          <span className="block max-w-[130px] truncate text-[11px] leading-4 text-[var(--text-muted)]">
            {email}
          </span>
        </span>

        <FiChevronDown
          aria-hidden="true"
          className={`text-[var(--text-muted)] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-60 overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--surface-card)] p-2 shadow-[var(--shadow-card-lg)]">
          <div className="border-b border-[var(--border-default)] px-3 pb-3 pt-2">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-700 text-sm font-bold text-white"
              >
                {initial}
              </span>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                  {username}
                </p>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {email}
                </p>
              </div>
            </div>
          </div>

          <div className="py-1.5">
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className={menuItemClass}
            >
              <FiSettings aria-hidden="true" className="text-[17px]" />
              Settings
            </Link>

            <Link
              to="/about"
              onClick={() => setOpen(false)}
              className={menuItemClass}
            >
              <FiInfo aria-hidden="true" className="text-[17px]" />
              About TrailGuard
            </Link>
          </div>

          <div className="border-t border-[var(--border-default)] pt-1.5">
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-error)] transition hover:bg-[var(--surface-error)]"
            >
              <FiLogOut aria-hidden="true" className="text-[17px]" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
