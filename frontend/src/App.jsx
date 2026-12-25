import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { ThemeProvider } from "./context/ThemeContext";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider } from "./context/AuthContext";
import { DeviceProvider } from "./context/DeviceContext";
import { LiveDataProvider } from "./context/LiveDataContext";

import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/common/ErrorBoundary";
import ScrollManager from "./components/common/ScrollManager";
import SmoothScrollProvider from "./components/common/SmoothScrollProvider";
import PwaUpdateBanner from "./components/common/PwaUpdateBanner";
import { registerRouteLoaders, prefetchRoutes } from "./utils/prefetch";

const FallAlertModal = lazy(() => import("./components/FallAlertModal"));

// Dynamic route-based code splitting for minimal initial bundle size
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const OAuthSuccess = lazy(() => import("./pages/OAuthSuccess"));
const CompleteProfile = lazy(() => import("./pages/CompleteProfile"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Activity = lazy(() => import("./pages/Activity"));
const History = lazy(() => import("./pages/History"));
const Settings = lazy(() => import("./pages/Settings"));
const About = lazy(() => import("./pages/About"));
const Landing = lazy(() => import("./pages/Landing"));
const NotFound = lazy(() => import("./pages/NotFound"));

const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const Contact = lazy(() => import("./pages/Contact"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Docs = lazy(() => import("./pages/Docs"));
const Pilot = lazy(() => import("./pages/Pilot"));
const Compliance = lazy(() => import("./pages/Compliance"));

// Register route prefetch loaders at application root to avoid circular dependencies
registerRouteLoaders({
  "/": () => import("./pages/Landing"),
  "/dashboard": () => import("./pages/Dashboard"),
  "/activity": () => import("./pages/Activity"),
  "/history": () => import("./pages/History"),
  "/settings": () => import("./pages/Settings"),
  "/about": () => import("./pages/About"),
  "/pricing": () => import("./pages/Pricing"),
  "/docs": () => import("./pages/Docs"),
  "/login": () => import("./pages/Login"),
  "/register": () => import("./pages/Register"),
  "/contact": () => import("./pages/Contact"),
  "/privacy": () => import("./pages/Privacy"),
  "/terms": () => import("./pages/Terms"),
  "/pilot": () => import("./pages/Pilot"),
  "/compliance": () => import("./pages/Compliance"),
});

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-label="Loading TrailGuard module"
      className="relative flex min-h-svh items-center justify-center bg-[var(--color-bg)] text-[var(--color-text)]"
    >
      <div className="fixed inset-x-0 top-0 h-0.5 overflow-hidden bg-[var(--color-border)]">
        <div className="h-full w-1/2 animate-shimmer bg-[var(--action-primary)]" />
      </div>
      <div className="flex flex-col items-center gap-3 px-4 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--action-primary)] border-t-transparent" />
        <span className="font-mono text-xs font-semibold tracking-widest text-[var(--color-text-secondary)]">
          LOADING TRAILGUARD WORKSPACE…
        </span>
      </div>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    const path = typeof window !== "undefined" ? window.location.pathname : "/";
    const likelyNext =
      path === "/" || path === "/landing"
        ? ["/login", "/register", "/docs"]
        : ["/dashboard", "/history", "/settings"];
    const timer = setTimeout(() => prefetchRoutes(likelyNext), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
          <DeviceProvider>
            <LiveDataProvider>
              <BrowserRouter>
                <ScrollManager />
                <SmoothScrollProvider>
                  <Suspense fallback={null}>
                    <FallAlertModal />
                  </Suspense>
                  <PwaUpdateBanner />

                  <Suspense fallback={<RouteLoadingFallback />}>
                    <Routes>
                      <Route path="/" element={<Landing />} />
                      <Route path="/landing" element={<Landing />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/register" element={<Register />} />
                      <Route path="/oauth-success" element={<OAuthSuccess />} />
                      <Route path="/complete-profile" element={<CompleteProfile />} />

                      <Route path="/privacy" element={<Privacy />} />
                      <Route path="/terms" element={<Terms />} />
                      <Route path="/contact" element={<Contact />} />
                      <Route path="/pricing" element={<Pricing />} />
                      <Route path="/docs" element={<Docs />} />
                      <Route path="/pilot" element={<Pilot />} />
                      <Route path="/compliance" element={<Compliance />} />

                      <Route element={<ProtectedRoute />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/activity" element={<Activity />} />
                        <Route path="/history" element={<History />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/about" element={<About />} />
                      </Route>

                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </SmoothScrollProvider>
              </BrowserRouter>
            </LiveDataProvider>
          </DeviceProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
