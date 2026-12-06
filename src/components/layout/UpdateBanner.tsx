"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

const CLIENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "";
export const APP_COMMIT = process.env.NEXT_PUBLIC_APP_COMMIT || "";
const POLL_MS = 45 * 1000;
const NAV_THROTTLE_MS = 15 * 1000;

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
 */
export function UpdateBanner() {
  const [serverVersion, setServerVersion] = useState<string | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);
  const lastCheckRef = useRef(0);

  // Limpia el parámetro de recarga forzada si venimos de aplicar una actualización.
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("_v")) {
        url.searchParams.delete("_v");
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
      }
    } catch {
      /* ignorar si history no está disponible */
    }
  }, []);

  const check = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastCheckRef.current < NAV_THROTTLE_MS) return;
    lastCheckRef.current = now;
    const next = await checkForUpdate();
    if (next) setServerVersion(next);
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

  if (!serverVersion || dismissedVersion === serverVersion) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-[calc(max(4px,env(safe-area-inset-bottom)-24px)+56px)] z-[60] flex items-center justify-between gap-2.5 rounded-2xl bg-surface px-3.5 py-2.5 text-[13.5px] text-ink shadow-pop md:inset-x-auto md:bottom-5 md:right-5 md:gap-4 md:px-4"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-div-soft text-div-ink">
          <RefreshCw className={reloading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">Nueva versión disponible</p>
          <p className="hidden truncate text-[12.5px] text-ink-3 sm:block">
            Actualiza para ver los últimos cambios del CRM.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDismissedVersion(serverVersion)}
          className="inline-flex h-9 items-center rounded-[10px] px-2.5 text-[13px] font-medium text-ink-3 transition hover:bg-hover hover:text-ink"
        >
          Luego
        </button>
        <button
          type="button"
          disabled={reloading}
          onClick={() => void applyUpdate()}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-btn px-3.5 text-[13px] font-semibold text-btn-ink shadow-sm transition hover:bg-btn-hover disabled:opacity-60"
        >
          {reloading ? "Actualizando…" : "Actualizar"}
        </button>
      </div>
    </div>
  );
}
