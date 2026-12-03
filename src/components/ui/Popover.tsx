"use client";

// Globo que se abre junto a lo que se ha pulsado (una nota, una fecha, una «i») y
// siempre queda dentro de la pantalla. Esc, pulsar fuera o mover la página lo cierran.

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useOverlay } from "@/components/ui/kit";

export function Popover({
  anchor,
  onClose,
  label,
  width = 320,
  children,
}: {
  /** lo que se ha pulsado; el globo se coloca debajo, o encima si abajo no cabe */
  anchor: HTMLElement | null;
  onClose: () => void;
  /** nombre accesible, p. ej. «Por qué tiene esta nota» */
  label: string;
  width?: number;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useOverlay(true);

  useLayoutEffect(() => {
    const el = box.current;
    if (!anchor || !el) return;
    const place = () => {
      const a = anchor.getBoundingClientRect();
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const edge = 12;
      const gap = 8;
      const left = Math.max(edge, Math.min(a.left, window.innerWidth - w - edge));
      const below = a.bottom + gap;
      const above = a.top - gap - h;
      const top = below + h <= window.innerHeight - edge ? below : above >= edge ? above : Math.max(edge, window.innerHeight - h - edge);
      setPos({ left, top });
    };
    place();
    // Si cambia de tamaño lo de dentro (otro mes, más motivos), se recoloca.
    const watch = new ResizeObserver(place);
    watch.observe(el);
    window.addEventListener("resize", place);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [anchor]);

  useEffect(() => {
    const inside = (target: EventTarget | null) => !!target && (box.current?.contains(target as Node) || !!anchor?.contains(target as Node));
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!inside(e.target)) close.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      e.preventDefault();
      close.current();
    };
    // Al mover la lista de debajo, el globo ya no apuntaría a su sitio.
    const onScroll = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) close.current();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onScroll, true);
    box.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", onScroll, true);
      anchor?.focus({ preventScroll: true });
    };
  }, [anchor]);

  return createPortal(
    <div
      ref={box}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      // Lo de debajo (una fila, una ficha) no debe enterarse de lo que se pulsa aquí.
      onClick={(e) => e.stopPropagation()}
      className="fixed z-[70] max-h-[calc(100dvh-24px)] max-w-[calc(100vw-24px)] overflow-y-auto rounded-2xl bg-surface shadow-pop focus:outline-none"
      style={{ width, left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? "visible" : "hidden" }}
    >
      {children}
    </div>,
    document.body
  );
}
