import { useEffect, useRef } from "react";
import { GOOGLE_CLIENT_ID } from "../../config/env";
import { authApi } from "../../lib/apiClient";
import { useAuth } from "../../context/AuthContext";

const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let gsiScriptPromise = null;
let cachedServerClientId = null;

function loadGoogleIdentityScript() {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(true);
  }
  if (gsiScriptPromise) {
    return gsiScriptPromise;
  }

  gsiScriptPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`);
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(Boolean(window.google?.accounts?.id)), {
        once: true,
      });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

async function resolveGoogleClientId() {
  if (GOOGLE_CLIENT_ID) {
    return GOOGLE_CLIENT_ID;
  }
  if (cachedServerClientId !== null) {
    return cachedServerClientId;
  }
  try {
    const data = await authApi.googleConfig();
    cachedServerClientId = data?.enabled && data?.clientId ? String(data.clientId) : "";
    return cachedServerClientId;
  } catch {
    return "";
  }
}

/**
 * Triggers Google Identity Services (GIS) One Tap prompt on Auth screens.
 * Silently no-ops if no Google Client ID is configured or if blocked by browser privacy extensions.
 */
export default function GoogleOneTap({
  context = "signin",
  disabled = false,
  onStart,
  onSuccess,
  onError,
}) {
  const { user, loginWithGoogleOneTap } = useAuth({ optional: true }) || {};
  const callbacksRef = useRef({
    loginWithGoogleOneTap,
    onStart,
    onSuccess,
    onError,
  });
  callbacksRef.current = {
    loginWithGoogleOneTap,
    onStart,
    onSuccess,
    onError,
  };

  useEffect(() => {
    if (disabled || user || !callbacksRef.current.loginWithGoogleOneTap) {
      return undefined;
    }

    let cancelled = false;

    const initOneTap = async () => {
      const [clientId, scriptReady] = await Promise.all([
        resolveGoogleClientId(),
        loadGoogleIdentityScript(),
      ]);

      if (cancelled || !clientId || !scriptReady || !window.google?.accounts?.id) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        context,
        auto_select: false,
        cancel_on_tap_outside: true,
        itp_support: true,
        use_fedcm_for_prompt: true,
        callback: async (response) => {
          const credential = response?.credential;
          if (!credential || cancelled) return;
          callbacksRef.current.onStart?.();
          try {
            const authenticatedUser =
              await callbacksRef.current.loginWithGoogleOneTap?.(credential);
            if (!cancelled) {
              callbacksRef.current.onSuccess?.(authenticatedUser);
            }
          } catch (err) {
            if (!cancelled) {
              callbacksRef.current.onError?.(
                err?.message || "Google One Tap sign-in failed. Please try Continue with Google.",
              );
            }
          }
        },
      });

      window.google.accounts.id.prompt();
    };

    initOneTap();

    return () => {
      cancelled = true;
      window.google?.accounts?.id?.cancel?.();
    };
  }, [context, disabled, user]);

  return null;
}

export function __resetGoogleOneTapCacheForTests() {
  gsiScriptPromise = null;
  cachedServerClientId = null;
}
