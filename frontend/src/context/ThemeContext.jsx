import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { flushSync } from "react-dom";

const ThemeContext = createContext();

const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

function getSystemPrefersDark() {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    return window.matchMedia(DARK_MEDIA_QUERY).matches;
  }
  return true;
}

function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark" || savedTheme === "light" || savedTheme === "system") {
      return savedTheme;
    }
  } catch {
    // Ignore storage access errors
  }
  return "system";
}

const INK_SPLASH_MASK_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cdefs%3E%3Cfilter id='ink' x='-30%25' y='-30%25' width='160%25' height='160%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.024' numOctaves='3' seed='7' result='noise'/%3E%3CfeDisplacementMap in='SourceGraphic' in2='noise' scale='28' xChannelSelector='R' yChannelSelector='G' result='splat'/%3E%3CfeGaussianBlur in='splat' stdDeviation='3.2'/%3E%3C/filter%3E%3C/defs%3E%3Cg filter='url(%23ink)' fill='white'%3E%3Ccircle cx='100' cy='100' r='68'/%3E%3Ccircle cx='58' cy='78' r='22'/%3E%3Ccircle cx='144' cy='86' r='20'/%3E%3Ccircle cx='120' cy='144' r='21'/%3E%3Ccircle cx='74' cy='140' r='18'/%3E%3Ccircle cx='102' cy='48' r='17'/%3E%3C/g%3E%3C/svg%3E\")";

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [systemPrefersDark, setSystemPrefersDark] = useState(getSystemPrefersDark);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }
    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY);
    setSystemPrefersDark(mediaQuery.matches);

    const handleChange = (event) => {
      setSystemPrefersDark(event.matches);
    };

    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
    if (typeof mediaQuery.addListener === "function") {
      mediaQuery.addListener(handleChange);
      return () => mediaQuery.removeListener(handleChange);
    }
    return undefined;
  }, []);

  const resolvedTheme =
    theme === "system" ? (systemPrefersDark ? "dark" : "light") : theme;
  const isDark = resolvedTheme === "dark";

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(resolvedTheme);
    root.style.backgroundColor = "";
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme, resolvedTheme]);

  const applyThemeTransition = useCallback(
    (nextTheme, originEvent) => {
      const nextResolved =
        nextTheme === "system" ? (systemPrefersDark ? "dark" : "light") : nextTheme;

      const root = document.documentElement;
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const canAnimate =
        typeof document !== "undefined" &&
        typeof document.startViewTransition === "function" &&
        !prefersReducedMotion &&
        nextResolved !== resolvedTheme;

      if (!canAnimate) {
        setTheme(nextTheme);
        return;
      }

      const x =
        typeof originEvent?.clientX === "number" && originEvent.clientX > 0
          ? originEvent.clientX
          : typeof window !== "undefined"
            ? window.innerWidth - 48
            : 0;
      const y =
        typeof originEvent?.clientY === "number" && originEvent.clientY > 0
          ? originEvent.clientY
          : 36;
      const maxRadius = Math.hypot(
        Math.max(x, (typeof window !== "undefined" ? window.innerWidth : x) - x),
        Math.max(y, (typeof window !== "undefined" ? window.innerHeight : y) - y)
      );

      root.style.setProperty("--theme-reveal-x", `${x}px`);
      root.style.setProperty("--theme-reveal-y", `${y}px`);
      root.style.setProperty("--theme-reveal-radius", `${Math.ceil(maxRadius)}px`);
      root.classList.add("theme-transitioning");

      const transition = document.startViewTransition(() => {
        flushSync(() => {
          setTheme(nextTheme);
        });
        root.classList.remove("light", "dark");
        root.classList.add(nextResolved);
      });

      // Organic liquid ink-splash mask expanding visibly from the click point
      if (transition.ready && typeof root.animate === "function") {
        transition.ready
          .then(() => {
            const endSize = Math.ceil(maxRadius * 3.1);
            root.animate(
              {
                maskImage: [INK_SPLASH_MASK_URI, INK_SPLASH_MASK_URI],
                maskRepeat: ["no-repeat", "no-repeat"],
                maskPosition: [`${x}px ${y}px`, `${x - endSize / 2}px ${y - endSize / 2}px`],
                maskSize: ["0px 0px", `${endSize}px ${endSize}px`],
                webkitMaskImage: [INK_SPLASH_MASK_URI, INK_SPLASH_MASK_URI],
                webkitMaskRepeat: ["no-repeat", "no-repeat"],
                webkitMaskPosition: [
                  `${x}px ${y}px`,
                  `${x - endSize / 2}px ${y - endSize / 2}px`,
                ],
                webkitMaskSize: ["0px 0px", `${endSize}px ${endSize}px`],
              },
              {
                duration: 1100,
                easing: "cubic-bezier(0.32, 0.72, 0, 1)",
                pseudoElement: "::view-transition-new(root)",
                fill: "forwards",
              }
            );
          })
          .catch(() => {
            // Safe fallback if animation pseudo-element is unavailable
          });
      }

      transition.finished.finally(() => {
        root.classList.remove("theme-transitioning");
      });
    },
    [resolvedTheme, systemPrefersDark]
  );

  const toggleTheme = (event) => {
    applyThemeTransition(isDark ? "light" : "dark", event);
  };

  const setLightTheme = (event) => applyThemeTransition("light", event);
  const setDarkTheme = (event) => applyThemeTransition("dark", event);
  const setSystemTheme = (event) => applyThemeTransition("system", event);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themeMode: theme,
        resolvedTheme,
        systemTheme: systemPrefersDark ? "dark" : "light",
        setTheme,
        toggleTheme,
        setLightTheme,
        setDarkTheme,
        setSystemTheme,
        isDark,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme({ optional = false } = {}) {
  const context = useContext(ThemeContext);
  if (!context && !optional) {
    throw new Error("useTheme must be used inside a ThemeProvider");
  }
  return context;
}
