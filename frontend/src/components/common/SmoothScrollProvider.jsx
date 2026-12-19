import { createContext, useContext, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const LenisContext = createContext(null);

export function useLenis() {
  return useContext(LenisContext);
}

/**
 * SmoothScrollProvider
 * Provides buttery-smooth inertial scrolling on public marketing routes only.
 * Dashboard, History, Settings, and Auth routes use native browser scrolling
 * to eliminate unnecessary Lenis bundle loading and RAF loop overhead.
 * Gracefully degrades if Lenis is unavailable or reduced motion is preferred.
 */
const SMOOTH_SCROLL_ROUTES = new Set([
  "/",
  "/landing",
  "/about",
  "/pricing",
  "/docs",
  "/pilot",
  "/compliance",
]);

export default function SmoothScrollProvider({ children }) {
  const lenisRef = useRef(null);
  const location = useLocation();
  const isSmoothRoute = SMOOTH_SCROLL_ROUTES.has(location.pathname);

  useEffect(() => {
    // Only enable Lenis on public marketing routes and respect reduced motion
    if (!isSmoothRoute) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;

    if (prefersReducedMotion) {
      return;
    }

    let isMounted = true;
    let rafId = null;

    async function initLenis() {
      try {
        const pkg = "lenis";
        const LenisModule = await import(/* @vite-ignore */ pkg);
        const Lenis = LenisModule.default || LenisModule;

        if (!isMounted) return;

        const lenis = new Lenis({
          duration: 1.2,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: "vertical",
          gestureOrientation: "vertical",
          smoothWheel: true,
          wheelMultiplier: 1,
          touchMultiplier: 1.2,
          infinite: false,
        });

        lenisRef.current = lenis;

        function raf(time) {
          lenis.raf(time);
          rafId = requestAnimationFrame(raf);
        }

        rafId = requestAnimationFrame(raf);
      } catch {
        // Fallback gracefully if package is not yet added to node_modules
      }
    }

    let idleTimer = null;
    if (typeof window !== "undefined" && typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(() => initLenis(), { timeout: 600 });
      idleTimer = () => window.cancelIdleCallback(idleId);
    } else {
      const timeoutId = setTimeout(initLenis, 250);
      idleTimer = () => clearTimeout(timeoutId);
    }

    return () => {
      isMounted = false;
      if (idleTimer) idleTimer();
      if (rafId) cancelAnimationFrame(rafId);
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };
  }, [isSmoothRoute]);

  // Smooth scroll reset on route changes
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      try {
        window.scrollTo(0, 0);
      } catch {
        // Safe jsdom fallback
      }
    }
  }, [location.pathname]);

  return (
    <LenisContext.Provider value={lenisRef.current}>
      {children}
    </LenisContext.Provider>
  );
}
