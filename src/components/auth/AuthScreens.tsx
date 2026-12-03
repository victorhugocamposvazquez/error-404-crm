"use client";

// Pantallas de acceso: diseño tecnológico a dos columnas en escritorio y limpio en móvil.
// Usa exclusivamente los tokens de color y sombras del sistema visual (compatible con tema claro y oscuro).

import React, { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderKanban,
  Layers,
  Lock,
  MessageSquare,
  Radio,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const fieldCls =
  "h-11 w-full rounded-[10px] bg-hover px-3.5 text-[15px] text-ink outline-none transition placeholder:text-ink-4 focus:bg-surface focus:ring-2 focus:ring-line-strong";
const primaryCls =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-btn px-4 text-[15px] font-medium text-btn-ink shadow-sm transition hover:bg-btn-hover disabled:cursor-not-allowed disabled:opacity-50";
const linkCls =
  "font-medium text-ink underline decoration-line-strong underline-offset-4 transition hover:decoration-ink";

function authError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Correo o contraseña incorrectos.";
  if (m.includes("already") && m.includes("registered"))
    return "Ya existe una cuenta con ese correo. Entra con tu contraseña.";
  if (m.includes("not confirmed"))
    return "Aún no has confirmado tu correo. Revisa tu bandeja de entrada.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Demasiados intentos. Espera un minuto y vuelve a probar.";
  if (m.includes("password")) return "La contraseña debe tener al menos 8 caracteres.";
  return "No se ha podido completar. Inténtalo de nuevo.";
}

/** Panel derecho tecnológico: arquitectura visual con rejilla SVG y telemetría viva del CRM. */
function TechShowcasePanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-rail md:flex md:flex-col md:justify-between md:p-8 lg:p-12 xl:p-16">
      {/* Rejilla técnica sutil en SVG (respeta tema claro y oscuro) */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-line-strong opacity-45"
      >
        <defs>
          <pattern id="auth-tech-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="currentColor" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#auth-tech-grid)" />
      </svg>

      {/* Halo radial suave */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-div-soft opacity-80 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-info-soft opacity-70 blur-3xl"
      />

      {/* Cabecera tecnológica */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5 rounded-full bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-2 shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ok" />
          </span>
          <span>Error 404 · Studio OS</span>
        </div>
        <span className="font-mono text-[12.5px] text-ink-3">v2.0 · Realtime</span>
      </div>

      {/* Mensaje central + tarjeta de producto en vivo */}
      <div className="relative z-10 my-auto py-10">
        <h2 className="max-w-md text-[30px] font-semibold leading-[1.15] tracking-tight text-ink xl:text-[34px]">
          Tu operativa comercial y tus proyectos en un solo sistema.
        </h2>
        <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-ink-2">
          Captura leads, organiza divisiones, controla entregas y coordina al equipo con chat contextual en tiempo real.
        </p>

        {/* Preview interactivo de telemetría del CRM */}
        <div className="mt-8 space-y-3 rounded-2xl bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between border-b border-line-subtle pb-3">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Layers className="h-4 w-4 text-div-ink" />
              <span>Flujo operativo en vivo</span>
            </div>
            <span className="rounded-md bg-div-soft px-2 py-0.5 font-mono text-[12px] font-medium text-div-ink">
              Sincronizado
            </span>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-hover px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-div-ink shadow-sm">
                  <FolderKanban className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-ink">CRM Pacientes · Clínica Aura</p>
                  <p className="truncate text-[12.5px] text-ink-3">CRM a medida · 4/6 tareas</p>
                </div>
              </div>
              <span className="shrink-0 rounded-md bg-ok-soft px-2 py-0.5 text-[12px] font-medium tabular-nums text-ok">
                67%
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-hover px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-info shadow-sm">
                  <MessageSquare className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-ink">Chat de equipo · Norte Inmo</p>
                  <p className="truncate text-[12.5px] text-ink-3">«Migración de 420 propiedades lista»</p>
                </div>
              </div>
              <span className="shrink-0 rounded-md bg-info-soft px-2 py-0.5 text-[12px] font-medium text-info">
                Ahora
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-hover px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-ok shadow-sm">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-ink">Cola de llamadas · Hoy</p>
                  <p className="truncate text-[12.5px] text-ink-3">Seguimientos priorizados por división</p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-[12px] tabular-nums text-ink-3">3 hoy</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pie técnico con 3 pilares */}
      <div className="relative z-10 grid grid-cols-3 gap-3 border-t border-line-subtle pt-5 text-[12.5px] text-ink-2">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 shrink-0 text-ok" />
          <span>Tiempo real</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-div-ink" />
          <span>Acceso RLS</span>
        </div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 shrink-0 text-info" />
          <span>Multi-división</span>
        </div>
      </div>
    </aside>
  );
}

function Shell({
  title,
  subtitle,
  topSlot,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  topSlot?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-canvas text-ink md:grid-cols-2">
      {/* Columna izquierda: formulario */}
      <div className="flex min-h-screen flex-col justify-between px-5 py-6 sm:px-8 sm:py-8 lg:px-14">
        {/* Cabecera de marca (siempre visible, compacta en móvil) */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-btn text-[13px] font-semibold tracking-tight text-btn-ink shadow-sm">
              E4
            </span>
            <div>
              <p className="text-[15px] font-semibold leading-none text-ink">Error 404</p>
              <p className="mt-0.5 text-[12.5px] text-ink-3">Studio CRM</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[12.5px] font-medium text-ink-3 shadow-sm md:hidden">
            <span className="h-1.5 w-1.5 rounded-full bg-ok" />
            <span>Tiempo real</span>
          </span>
        </header>

        {/* Tarjeta central del formulario */}
        <main className="mx-auto my-8 w-full max-w-[430px]">
          <div className="rounded-2xl bg-surface p-6 shadow-card sm:p-8">
            {topSlot && <div className="mb-6">{topSlot}</div>}
            <h1 className="text-[24px] font-semibold leading-tight tracking-tight text-ink sm:text-[26px]">
              {title}
            </h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{subtitle}</p>
            <div className="mt-6">{children}</div>
            {footer && (
              <div className="mt-6 border-t border-line-subtle pt-5 text-center text-[13.5px] text-ink-2">
                {footer}
              </div>
            )}
          </div>
        </main>

        {/* Pie discreto */}
        <footer className="flex items-center justify-between text-[12.5px] text-ink-4">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" />
            <span>Conexión cifrada · Supabase Auth</span>
          </span>
          <span>Error 404</span>
        </footer>
      </div>

      {/* Columna derecha: panel tecnológico en escritorio */}
      <TechShowcasePanel />
    </div>
  );
}

function Field({
  label,
  right,
  children,
}: {
  label: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-[13.5px] font-medium text-ink-2">
        <span>{label}</span>
        {right}
      </span>
      {children}
    </label>
  );
}

function PasswordInput({
  value,
  onChange,
  autoComplete,
  minLength,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  minLength?: number;
  autoFocus?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        className={`${fieldCls} pr-11`}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        minLength={minLength}
        autoFocus={autoFocus}
        placeholder="••••••••"
        required
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-3 transition hover:bg-surface hover:text-ink"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function Feedback({ error, notice }: { error: string | null; notice?: string | null }) {
  if (error)
    return (
      <p role="alert" className="rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[13.5px] font-medium text-danger">
        {error}
      </p>
    );
  if (notice)
    return (
      <p className="rounded-[10px] bg-ok-soft px-3.5 py-2.5 text-[13.5px] font-medium text-ok">
        {notice}
      </p>
    );
  return null;
}

export function FullScreenNote({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex h-screen flex-1 flex-col items-center justify-center gap-4 bg-canvas px-6 text-center text-[14.5px] text-ink-3">
      <p>{children}</p>
      {action}
    </div>
  );
}

export function LoginScreen({ client }: { client: SupabaseClient }) {
  const [mode, setMode] = useState<"entrar" | "crear">("entrar");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: "entrar" | "crear") => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "entrar") {
        const { error: err } = await client.auth.signInWithPassword({ email, password });
        if (err) setError(authError(err.message));
      } else {
        const { data, error: err } = await client.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (err) setError(authError(err.message));
        else if (!data.session)
          setNotice("Te hemos enviado un correo para confirmar la cuenta. Ábrelo y vuelve aquí.");
      }
    } finally {
      setBusy(false);
    }
  };

  const recover = async () => {
    setError(null);
    setNotice(null);
    if (!email) {
      setError("Escribe tu correo arriba y vuelve a pulsar.");
      return;
    }
    const { error: err } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    if (err) setError(authError(err.message));
    else setNotice("Si ese correo tiene cuenta, recibirás un enlace para cambiar la contraseña.");
  };

  const creating = mode === "crear";

  return (
    <Shell
      topSlot={
        <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-hover p-1">
          <button
            type="button"
            onClick={() => switchMode("entrar")}
            className={`h-9 rounded-lg text-[14px] font-medium transition ${
              !creating ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => switchMode("crear")}
            className={`h-9 rounded-lg text-[14px] font-medium transition ${
              creating ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink"
            }`}
          >
            Crear cuenta
          </button>
        </div>
      }
      title={creating ? "Crea tu cuenta" : "Bienvenido de nuevo"}
      subtitle={
        creating
          ? "Si te han invitado, usa el mismo correo donde recibiste la invitación."
          : "Accede a tu espacio para seguir oportunidades, proyectos y chats."
      }
      footer={
        creating ? (
          <>
            ¿Ya tienes cuenta?{" "}
            <button type="button" className={linkCls} onClick={() => switchMode("entrar")}>
              Entrar
            </button>
          </>
        ) : (
          <>
            ¿Primera vez aquí?{" "}
            <button type="button" className={linkCls} onClick={() => switchMode("crear")}>
              Crear cuenta
            </button>
          </>
        )
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {creating && (
          <Field label="Nombre y apellidos">
            <input
              className={fieldCls}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ej. Hugo Campos"
              autoComplete="name"
              required
            />
          </Field>
        )}
        <Field label="Correo electrónico">
          <input
            className={fieldCls}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@empresa.es"
            autoComplete="email"
            autoFocus
            required
          />
        </Field>
        <Field
          label="Contraseña"
          right={
            !creating && (
              <button
                type="button"
                onClick={recover}
                className="text-[12.5px] font-normal text-ink-3 transition hover:text-ink"
              >
                ¿La olvidaste?
              </button>
            )
          }
        >
          <PasswordInput
            value={password}
            onChange={setPassword}
            autoComplete={creating ? "new-password" : "current-password"}
            minLength={creating ? 8 : undefined}
          />
        </Field>
        <Feedback error={error} notice={notice} />
        <button type="submit" className={primaryCls} disabled={busy}>
          <span>{busy ? "Un momento…" : creating ? "Crear cuenta" : "Entrar al espacio"}</span>
          {!busy && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </Shell>
  );
}

export function NewPasswordScreen({
  client,
  onDone,
}: {
  client: SupabaseClient;
  onDone: () => void;
}) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await client.auth.updateUser({ password });
    setBusy(false);
    if (err) setError(authError(err.message));
    else onDone();
  };

  return (
    <Shell title="Nueva contraseña" subtitle="Elige una contraseña segura de al menos 8 caracteres.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Contraseña nueva">
          <PasswordInput
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            minLength={8}
            autoFocus
          />
        </Field>
        <Feedback error={error} />
        <button type="submit" className={primaryCls} disabled={busy}>
          <span>{busy ? "Guardando…" : "Guardar y entrar"}</span>
          {!busy && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </Shell>
  );
}

export function WorkspaceSetup({
  client,
  email,
  defaultFullName,
  onDone,
  onSignOut,
}: {
  client: SupabaseClient;
  email: string;
  defaultFullName: string;
  onDone: () => void;
  onSignOut: () => void;
}) {
  const [company, setCompany] = useState("");
  const [fullName, setFullName] = useState(defaultFullName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await client.rpc("create_workspace", {
      p_name: company.trim(),
      p_full_name: fullName.trim(),
    });
    setBusy(false);
    if (err) setError("No se ha podido crear el espacio. Inténtalo de nuevo.");
    else onDone();
  };

  return (
    <Shell
      title="Crea el espacio de tu empresa"
      subtitle="Serás su administrador y podrás invitar al resto del equipo en cualquier momento."
      footer={
        <>
          ¿Esperabas una invitación? Pide a tu administrador que invite a{" "}
          <span className="font-medium text-ink">{email}</span> y vuelve a entrar.{" "}
          <button type="button" className={linkCls} onClick={onSignOut}>
            Cerrar sesión
          </button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nombre de la empresa">
          <input
            className={fieldCls}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Ej. Error 404 Studio"
            autoFocus
            required
          />
        </Field>
        <Field label="Tu nombre">
          <input
            className={fieldCls}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nombre y apellidos"
            autoComplete="name"
            required
          />
        </Field>
        <Feedback error={error} />
        <button type="submit" className={primaryCls} disabled={busy}>
          <span>{busy ? "Creando espacio…" : "Crear espacio"}</span>
          {!busy && <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </Shell>
  );
}
