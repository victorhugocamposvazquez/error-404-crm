"use client";

import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, X } from "lucide-react";

const CLIENT_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || "";
const POLL_MS = 3 * 60 * 1000;

/**
 * Comprueba en segundo plano si hay un despliegue nuevo del CRM (útil especialmente
 * en PWA instalada en iOS/Android) y muestra un aviso discreto arriba para recargar.
 */
export function UpdateBanner() {
  const [hasUpdate, setHasUpdate] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [reloading, setReloading] = useState(false);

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
        setHasUpdate(true);
      }
    } catch {
      /* sin red o temporalmente inaccesible */
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void check(), 3500);
    const interval = window.setInterval(() => void check(), POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    const onFocus = () => void check();

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, [check]);

  const applyUpdate = async () => {
    setReloading(true);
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
    window.location.reload();
  };

  if (!hasUpdate || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex shrink-0 items-center justify-between gap-3 border-b border-line-subtle bg-div-soft px-4 py-2 text-[13.5px] text-div-ink md:px-6"
    >
      <div className="flex min-w-0 items-center gap-2">
        <RefreshCw className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate font-medium">Hay una nueva versión del CRM disponible.</span>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={reloading}
          onClick={() => void applyUpdate()}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-btn px-3 text-[13px] font-semibold text-btn-ink shadow-sm transition hover:bg-btn-hover disabled:opacity-60"
        >
          {reloading ? "Actualizando…" : "Actualizar"}
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Ocultar aviso de actualización"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-div-ink/75 transition hover:bg-hover hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
