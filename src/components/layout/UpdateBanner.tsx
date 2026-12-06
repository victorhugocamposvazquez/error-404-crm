"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, RefreshCw } from "lucide-react";

const CLIENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "";
export const APP_COMMIT = process.env.NEXT_PUBLIC_APP_COMMIT || "";
const SEEN_VERSION_KEY = "error404_seen_version";
const POLL_MS = 20 * 1000;
const NAV_THROTTLE_MS = 8 * 1000;

/** Devuelve la versión nueva del servidor si hay despliegue disponible, o null si ya estamos al día. */
export async function checkForUpdate(): Promise<string | null> {
  if (!CLIENT_VERSION || CLIENT_VERSION === "dev") return null;
  try {
    const res = await fetch(`/api/version?t=${Date.now()}`, {
      cache: "no-store",
      headers: { "Cache-Control": "no-cache" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { version?: string };
    if (data.version && data.version !== "dev" && data.version !== CLIENT_VERSION) {
      return data.version;
    }
  } catch {
    /* sin red o temporalmente inaccesible */
  }
  return null;
}

/** Limpia cachés del navegador/PWA y recarga preservando la ruta actual (#hash). */
export async function forceAppReload(versionTag?: string) {
  try {
    if ("caches" in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update()));
    }
  } catch {
    /* recargamos igualmente */
  }
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("_v", versionTag || String(Date.now()));
    window.location.replace(url.toString());
  } catch {
    window.location.reload();
  }
}

/**
 * Comprueba en segundo plano si hay un despliegue nuevo del CRM y muestra un aviso
 * flotante visible desde cualquier página, ficha, chat o panel lateral.
 * También avisa brevemente si iOS PWA recargó automáticamente a una versión nueva al reabrir.
 */
export function UpdateBanner() {
  const [serverVersion, setServerVersion] = useState<string | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [justUpdated, setJustUpdated] = useState(false);
  const [reloading, setReloading] = useState(false);
  const lastCheckRef = useRef(0);

  // Limpia ?_v= y detecta si acabamos de entrar en una versión nueva tras recarga fría de iOS PWA.
  useEffect(() => {
    let fromReload = false;
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("_v")) {
        fromReload = true;
        url.searchParams.delete("_v");
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      /* ignorar si history no está disponible */
    }

    if (!CLIENT_VERSION || CLIENT_VERSION === "dev") return;
    try {
      const prev = window.localStorage.getItem(SEEN_VERSION_KEY);
      if (fromReload || (prev && prev !== CLIENT_VERSION)) {
        setJustUpdated(true);
      }
      window.localStorage.setItem(SEEN_VERSION_KEY, CLIENT_VERSION);
    } catch {
      if (fromReload) setJustUpdated(true);
    }
  }, []);

  useEffect(() => {
    if (!justUpdated) return;
    const t = window.setTimeout(() => setJustUpdated(false), 15000);
    return () => window.clearTimeout(t);
  }, [justUpdated]);

  const check = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastCheckRef.current < NAV_THROTTLE_MS) return;
    lastCheckRef.current = now;
    const next = await checkForUpdate();
    if (next) {
      setJustUpdated(false);
      setServerVersion(next);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void check(true), 300);
    const interval = window.setInterval(() => void check(true), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check(true);
    };
    const onWake = () => void check(true);
    const onNavigate = () => void check(false);

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onWake);
    window.addEventListener("pageshow", onWake);
    window.addEventListener("online", onWake);
    window.addEventListener("hashchange", onNavigate);
    window.addEventListener("crm:check-update", onWake);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("pageshow", onWake);
      window.removeEventListener("online", onWake);
      window.removeEventListener("hashchange", onNavigate);
      window.removeEventListener("crm:check-update", onWake);
    };
  }, [check]);

  const applyUpdate = async () => {
    setReloading(true);
    await forceAppReload(serverVersion || undefined);
  };

  const showPending = !!serverVersion && dismissedVersion !== serverVersion;
  if (!showPending && !justUpdated) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-[max(64px,calc(env(safe-area-inset-bottom)+40px))] z-[80] flex items-center justify-between gap-2.5 rounded-2xl bg-btn px-3.5 py-2.5 text-[13.5px] text-btn-ink shadow-pop md:inset-x-auto md:bottom-5 md:right-5 md:gap-4 md:px-4"
    >
      {showPending ? (
        <>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-btn-ink/12 text-btn-ink">
              <RefreshCw className={reloading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">Nueva versión disponible</p>
              <p className="hidden truncate text-[12.5px] opacity-75 sm:block">
                Actualiza para ver los últimos cambios del CRM.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDismissedVersion(serverVersion)}
              className="inline-flex h-9 items-center rounded-[10px] px-2.5 text-[13px] font-medium text-btn-ink/75 transition hover:bg-btn-ink/10 hover:text-btn-ink"
            >
              Luego
            </button>
            <button
              type="button"
              disabled={reloading}
              onClick={() => void applyUpdate()}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-action px-3.5 text-[13px] font-semibold text-action-ink shadow-sm transition hover:bg-action-hover disabled:opacity-60"
            >
              {reloading ? "Actualizando…" : "Actualizar"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-action text-action-ink">
              <Check className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">
                App actualizada{APP_COMMIT && APP_COMMIT !== "dev" ? ` · ${APP_COMMIT}` : ""}
              </p>
              <p className="truncate text-[12.5px] opacity-75">Ya tienes la última versión del CRM.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setJustUpdated(false)}
            className="inline-flex h-9 shrink-0 items-center rounded-[10px] bg-btn-ink/15 px-3 text-[13px] font-semibold text-btn-ink transition hover:bg-btn-ink/25"
          >
            Entendido
          </button>
        </>
      )}
    </div>
  );
}
