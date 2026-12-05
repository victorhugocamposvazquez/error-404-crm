"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

const CLIENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "";
export const APP_COMMIT = process.env.NEXT_PUBLIC_APP_COMMIT || "";
const POLL_MS = 60 * 1000;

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
 * Comprueba en segundo plano si hay un despliegue nuevo del CRM (útil especialmente
 * en PWA instalada en iOS/Android) y muestra un aviso discreto arriba para recargar.
 */
export function UpdateBanner() {
  const [serverVersion, setServerVersion] = useState<string | null>(null);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [reloading, setReloading] = useState(false);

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

  const check = useCallback(async () => {
    if (!CLIENT_VERSION || CLIENT_VERSION === "dev") return;
    try {
      const res = await fetch(`/api/version?t=${Date.now()}`, {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { version?: string };
      if (data.version && data.version !== "dev" && data.version !== CLIENT_VERSION) {
        setServerVersion(data.version);
      }
    } catch {
      /* sin red o temporalmente inaccesible */
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void check(), 300);
    const interval = window.setInterval(() => void check(), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    const onWake = () => void check();

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onWake);
    window.addEventListener("pageshow", onWake);
    window.addEventListener("online", onWake);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onWake);
      window.removeEventListener("pageshow", onWake);
      window.removeEventListener("online", onWake);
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
      className="flex shrink-0 items-center justify-between gap-2.5 border-b border-line-subtle bg-div-soft px-3.5 py-2 text-[13.5px] text-div-ink md:px-6"
    >
      <div className="flex min-w-0 items-center gap-2">
        <RefreshCw className={reloading ? "h-3.5 w-3.5 shrink-0 animate-spin" : "h-3.5 w-3.5 shrink-0"} />
        <span className="truncate font-medium sm:hidden">Nueva versión disponible</span>
        <span className="hidden truncate font-medium sm:inline">Hay una nueva versión del CRM disponible.</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDismissedVersion(serverVersion)}
          className="inline-flex h-8 items-center rounded-lg px-2.5 text-[13px] font-medium text-div-ink/80 transition hover:bg-hover hover:text-ink"
        >
          Luego
        </button>
        <button
          type="button"
          disabled={reloading}
          onClick={() => void applyUpdate()}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-btn px-3 text-[13px] font-semibold text-btn-ink shadow-sm transition hover:bg-btn-hover disabled:opacity-60"
        >
          {reloading ? "Actualizando…" : "Actualizar"}
        </button>
      </div>
    </div>
  );
}
