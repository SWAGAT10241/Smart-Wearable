import { useEffect, useRef } from "react";

/**
 * Captures the currently focused trigger element when a dialog opens and restores
 * focus to it when the dialog closes or unmounts.
 */
export function useDialogFocusRestore(isOpen) {
  const triggerRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      triggerRef.current =
        typeof document !== "undefined" ? document.activeElement : null;
    }

    if (!isOpen && wasOpenRef.current) {
      const target = triggerRef.current;
      triggerRef.current = null;
      if (target && typeof target.focus === "function" && target.isConnected !== false) {
        target.focus({ preventScroll: true });
      }
    }

    wasOpenRef.current = Boolean(isOpen);
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (!wasOpenRef.current) return;
      const target = triggerRef.current;
      triggerRef.current = null;
      if (target && typeof target.focus === "function" && target.isConnected !== false) {
        target.focus({ preventScroll: true });
      }
    };
  }, []);
}

export default useDialogFocusRestore;
