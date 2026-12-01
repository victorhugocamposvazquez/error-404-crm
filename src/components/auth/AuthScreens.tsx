"use client";

// Pantallas de acceso. Mismo lenguaje visual que el resto: lienzo claro,
// una sola columna estrecha, sin cajas flotantes.

import React, { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

const fieldCls =
  "h-11 w-full rounded-lg border border-[#EAEAE6] bg-white px-3.5 text-[15.5px] text-[#18181B] outline-none transition placeholder:text-[#A1A1AA] focus:border-[#18181B]";
const primaryCls =
  "h-11 w-full rounded-lg bg-[#18181B] text-[15.5px] font-medium text-white transition hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-50";
const linkCls =
  "font-medium text-[#18181B] underline decoration-[#D4D4D0] underline-offset-4 transition hover:decoration-[#18181B]";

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

function Shell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FDFDFC] px-6 py-12 text-[#18181B]">
      <div className="w-full max-w-[360px]">
        <p className="text-[14px] font-medium tracking-wide text-[#71717A]">Error 404 · CRM</p>
        <h1 className="mt-6 text-[27px] font-semibold leading-tight">{title}</h1>
        <p className="mt-2 text-[15.5px] text-[#52525B]">{subtitle}</p>
        <div className="mt-8">{children}</div>
        {footer && <div className="mt-6 text-[14.5px] text-[#52525B]">{footer}</div>}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[14px] font-medium text-[#52525B]">{label}</span>
      {children}
    </label>
  );
}

function Feedback({ error, notice }: { error: string | null; notice?: string | null }) {
  if (error)
    return (
      <p role="alert" className="text-[14.5px] text-[#B42318]">
        {error}
      </p>
    );
  if (notice) return <p className="text-[14.5px] text-[#166534]">{notice}</p>;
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
    <div className="flex h-screen flex-1 flex-col items-center justify-center gap-4 bg-[#FDFDFC] px-6 text-center text-[15.5px] text-[#71717A]">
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
      setError("Escribe tu correo y vuelve a pulsar.");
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
      title={creating ? "Crea tu cuenta" : "Entra en tu espacio"}
      subtitle={
        creating
          ? "Si te han invitado, usa el correo en el que recibiste la invitación."
          : "Captación, clientes y proyectos en un mismo sitio."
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
            ¿Primera vez?{" "}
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
              autoComplete="name"
              required
            />
          </Field>
        )}
        <Field label="Correo">
          <input
            className={fieldCls}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            autoFocus
            required
          />
        </Field>
        <Field label="Contraseña">
          <input
            className={fieldCls}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={creating ? "new-password" : "current-password"}
            minLength={creating ? 8 : undefined}
            required
          />
        </Field>
        <Feedback error={error} notice={notice} />
        <button type="submit" className={primaryCls} disabled={busy}>
          {busy ? "Un momento…" : creating ? "Crear cuenta" : "Entrar"}
        </button>
        {!creating && (
          <button
            type="button"
            onClick={recover}
            className="block text-[14.5px] text-[#71717A] transition hover:text-[#18181B]"
          >
            He olvidado la contraseña
          </button>
        )}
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
    <Shell title="Nueva contraseña" subtitle="Elige una contraseña de al menos 8 caracteres.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Contraseña nueva">
          <input
            className={fieldCls}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            autoFocus
            required
          />
        </Field>
        <Feedback error={error} />
        <button type="submit" className={primaryCls} disabled={busy}>
          {busy ? "Un momento…" : "Guardar y entrar"}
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
      subtitle="Serás su administrador y podrás invitar al resto del equipo."
      footer={
        <>
          ¿Esperabas una invitación? Pide a tu administrador que invite a{" "}
          <span className="font-medium text-[#18181B]">{email}</span> y vuelve a entrar.{" "}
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
            autoFocus
            required
          />
        </Field>
        <Field label="Tu nombre">
          <input
            className={fieldCls}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            required
          />
        </Field>
        <Feedback error={error} />
        <button type="submit" className={primaryCls} disabled={busy}>
          {busy ? "Un momento…" : "Crear espacio"}
        </button>
      </form>
    </Shell>
  );
}
