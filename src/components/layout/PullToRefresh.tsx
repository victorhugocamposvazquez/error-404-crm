"use client";

import React, { useEffect, useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { checkForUpdate, forceAppReload } from "@/components/layout/UpdateBanner";

const THRESHOLD = 62;
const MAX_PULL = 94;
const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

function isAtTop(target: EventTarget | null): boolean {
  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== document.body) {
    if (el.dataset.noPtr !== undefined) return false;
    const style = window.getComputedStyle(el);
    const oy = style.overflowY;
    if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 2) {
      if (el.scrollTop > 2) return false;
    }
    el = el.parentElement;
  }
  return window.scrollY <= 2;
}

/**
 * Deslizar hacia abajo para actualizar en móvil/PWA:
 * - Si hay una nueva versión desplegada, recarga la app al instante.
 * - Si ya estamos en la última versión, recarga los datos desde Supabase y las listas activas.
 */
export function PullToRefresh() {
  const { reloadData, showToast } = useCrm();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const refreshingRef = useRef(false);
  const reloadRef = useRef(reloadData);
  const toastRef = useRef(showToast);
  useEffect(() => {
    reloadRef.current = reloadData;
    toastRef.current = showToast;
  }, [reloadData, showToast]);

  useEffect(() => {
    let tracking = false;
    let startX = 0;
    let startY = 0;
    let currentPull = 0;

    const reset = () => {
      tracking = false;
      currentPull = 0;
      setPull(0);
    };

    const onStart = (e: TouchEvent) => {
      if (refreshingRef.current) return;
      if (window.innerWidth >= 768) return;
      if (e.touches.length !== 1) return;
      if (document.body.dataset.overlay) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || EDITABLE_TAGS.has(target.tagName))) return;
      if (!isAtTop(target)) return;

      tracking = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      currentPull = 0;
    };

    const onMove = (e: TouchEvent) => {
      if (!tracking || refreshingRef.current) return;
      if (e.touches.length !== 1) {
        reset();
        return;
      }
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      // Si el gesto es hacia arriba o horizontal (p. ej. tablero Kanban o pestañas), soltamos el gesto.
      if (dy <= 0 || (currentPull === 0 && Math.abs(dx) > Math.abs(dy))) {
        reset();
        return;
      }

      if (dy < 8) return;
      currentPull = Math.min(MAX_PULL, Math.pow(dy - 8, 0.84));
      setPull(currentPull);
    };

    const onEnd = () => {
      if (!tracking) return;
      const pulled = currentPull;
      tracking = false;
      currentPull = 0;

      if (pulled < THRESHOLD || refreshingRef.current) {
        setPull(0);
        return;
      }

      refreshingRef.current = true;
      setRefreshing(true);
      setPull(THRESHOLD);

      void (async () => {
        const started = Date.now();
        try {
          const nextVersion = await checkForUpdate();
          if (nextVersion) {
            await forceAppReload(nextVersion);
            return;
          }
          window.dispatchEvent(new CustomEvent("crm:refresh"));
          await reloadRef.current();
          const elapsed = Date.now() - started;
          if (elapsed < 450) {
            await new Promise((r) => window.setTimeout(r, 450 - elapsed));
          }
          toastRef.current("Actualizado");
        } finally {
          refreshingRef.current = false;
          setRefreshing(false);
          setPull(0);
        }
      })();
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    window.addEventListener("touchcancel", reset, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", reset);
    };
  }, []);

  if (!refreshing && pull < 10) return null;

  const progress = Math.min(1, pull / THRESHOLD);
  const ready = pull >= THRESHOLD;
  const translateY = refreshing ? 14 : Math.round(pull * 0.55) - 24;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top)+72px)] z-[55] -translate-x-1/2 md:hidden"
      style={{
        transform: `translate3d(-50%, ${translateY}px, 0)`,
        opacity: refreshing ? 1 : Math.min(1, progress * 1.3),
        transition: refreshing ? "transform 180ms ease-out, opacity 150ms ease-out" : "none",
      }}
    >
      <div className="flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink shadow-raised">
        <RefreshCw
          className={
            refreshing
              ? "h-4 w-4 animate-spin text-div-ink"
              : ready
              ? "h-4 w-4 text-div-ink transition-transform"
              : "h-4 w-4 text-ink-3"
          }
          style={!refreshing ? { transform: `rotate(${Math.round(progress * 260)}deg)` } : undefined}
        />
        <span>
          {refreshing
            ? "Actualizando…"
            : ready
            ? "Suelta para actualizar"
            : "Desliza para actualizar"}
        </span>
      </div>
    </div>
  );
}
