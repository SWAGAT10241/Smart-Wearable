import { useEffect, useRef } from "react";

/**
 * Captures the currently focused trigger element when a dialog opens and restores
 * focus to it when the dialog closes or unmounts, unless suppressed via `skipRestoreRef`.
 */
export function useDialogFocusRestore(isOpen, options = {}) {
  const { skipRestoreRef } = options;
  const triggerRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      if (skipRestoreRef) {
        skipRestoreRef.current = false;
      }
      triggerRef.current =
        typeof document !== "undefined" ? document.activeElement : null;
    }

    if (!isOpen && wasOpenRef.current) {
      const target = triggerRef.current;
      triggerRef.current = null;
      const shouldSkip = Boolean(skipRestoreRef?.current);
      if (skipRestoreRef) {
        skipRestoreRef.current = false;
      }
      if (
        !shouldSkip &&
        target &&
        typeof target.focus === "function" &&
        target.isConnected !== false
      ) {
        target.focus({ preventScroll: true });
      }
    }

    wasOpenRef.current = Boolean(isOpen);
  }, [isOpen, skipRestoreRef]);

  useEffect(() => {
    return () => {
      if (!wasOpenRef.current) return;
      wasOpenRef.current = false;
      const target = triggerRef.current;
      triggerRef.current = null;
      const shouldSkip = Boolean(skipRestoreRef?.current);
      if (skipRestoreRef) {
        skipRestoreRef.current = false;
      }
      if (
        !shouldSkip &&
        target &&
        typeof target.focus === "function" &&
        target.isConnected !== false
      ) {
        target.focus({ preventScroll: true });
      }
    };
  }, [skipRestoreRef]);
}

export default useDialogFocusRestore;
