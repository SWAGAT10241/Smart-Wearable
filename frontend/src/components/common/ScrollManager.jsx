import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Preserves window scroll positions per route key and restores them
 * on browser back/forward (POP) navigation while scrolling to top on
 * fresh PUSH/REPLACE navigations.
 */
export default function ScrollManager() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const positionsRef = useRef(new Map());
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    const positions = positionsRef.current;
    const prevPath = prevPathRef.current;
    if (prevPath !== pathname) {
      positions.set(prevPath, window.scrollY || 0);
      prevPathRef.current = pathname;
    }

    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target && typeof target.scrollIntoView === "function") {
        target.scrollIntoView({ behavior: "auto", block: "start" });
        return;
      }
    }

    if (navigationType === "POP" && positions.has(pathname)) {
      window.scrollTo(0, positions.get(pathname));
      return;
    }

    window.scrollTo(0, 0);
  }, [pathname, hash, navigationType]);

  return null;
}
