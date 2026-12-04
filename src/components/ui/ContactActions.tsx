"use client";

// Con quién se habla en una empresa y cómo llegar a esa persona con un toque:
// llamar, WhatsApp (si el número es móvil) y correo. Va arriba en las fichas.

import React from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { isMobile, telUrl, whatsappUrl } from "@/lib/prospects";

const pill =
  "inline-flex h-10 min-w-0 items-center gap-2 rounded-[10px] bg-surface px-3.5 text-[14px] font-medium text-ink shadow-sm transition hover:bg-hover hover:shadow-md";

export function ContactActions({ name, phone = "", email = "" }: { name?: string; phone?: string; email?: string }) {
  const tel = telUrl(phone);
  const whatsapp = isMobile(phone) ? whatsappUrl(phone) : "";
  const mail = /^[^\s@]+@[^\s@]+$/.test(email.trim()) ? `mailto:${email.trim()}` : "";
  if (!name && !tel && !mail) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {name && <span className="mr-1 text-[15px] font-medium text-ink-2">{name}</span>}
      {tel && (
        <a href={tel} className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-action px-3.5 text-[14px] font-semibold tabular-nums text-action-ink shadow-sm transition hover:bg-action-hover">
          <Phone className="h-4 w-4 shrink-0" />
          {phone}
        </a>
      )}
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noreferrer" className={pill}>
          <MessageCircle className="h-4 w-4 shrink-0" />
          WhatsApp
        </a>
      )}
      {/* en el móvil el correo comparte línea con WhatsApp y se recorta si no cabe; entero está en los datos de la ficha */}
      {mail && (
        <a href={mail} title={email.trim()} className={`${pill} max-md:flex-1 max-md:basis-[150px]`}>
          <Mail className="h-4 w-4 shrink-0" />
          <span className="truncate">{email.trim()}</span>
        </a>
      )}
    </div>
  );
}
