import { useEffect, useState } from "react";

/**
 * Delays updating the returned value until `delayMs` has elapsed
 * without a new change, avoiding redundant filtering or requests
 * on rapid user input.
 */
export function useDebounce(value, delayMs = 200) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    if (delayMs <= 0) {
      setDebouncedValue(value);
      return undefined;
    }

    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
