"use client";

import React, { useEffect, useState } from "react";
import { Building2, Check, KeyRound, LogOut, Mail, Moon, RefreshCw, Sun, User } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { Btn, Dialog, cx } from "@/components/ui/kit";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Theme, applyTheme, currentTheme } from "@/lib/theme";
import { APP_COMMIT, checkForUpdate, forceAppReload } from "@/components/layout/UpdateBanner";

export type SettingsTab = "perfil" | "seguridad" | "espacio";

// Los colores de avatar son un dato de la persona, fijos en claro y en oscuro; su marca, también.
const SWATCH_INK = "#18181B";
const AVATAR_SWATCHES = [
  "#E3EFEA",
  "#F3E8DF",
  "#E8EBF5",
  "#EFEAE2",
  "#F4E4E4",
  "#E4ECF4",
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "US";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AccountSettingsDialog({
  open,
  initialTab = "perfil",
  onClose,
}: {
  open: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
}) {
  const {
    currentUser,
    isRemote,
    remoteSession,
    workspaceName,
    renameWorkspace,
    updateMyProfile,
    signOut,
    showToast,
  } = useCrm();

  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [theme, setTheme] = useState<Theme>("light");

  // Perfil
  const [fullName, setFullName] = useState(currentUser.name);
  const [roleLabel, setRoleLabel] = useState(currentUser.roleLabel);
  const [avatarBg, setAvatarBg] = useState(currentUser.avatarBg || AVATAR_SWATCHES[0]);
  const [savingProfile, setSavingProfile] = useState(false);

  // Seguridad (correo y contraseña)
  const [newEmail, setNewEmail] = useState(remoteSession?.email || currentUser.email);
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passMsg, setPassMsg] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  // Espacio / Empresa
  const [wsName, setWsName] = useState(workspaceName || "Error 404");
  const [savingWs, setSavingWs] = useState(false);
  const [wsErr, setWsErr] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateNote, setUpdateNote] = useState<string | null>(null);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateNote(null);
    const next = await checkForUpdate();
    if (next) {
      await forceAppReload(next);
      return;
    }
    setCheckingUpdate(false);
    setUpdateNote(
      APP_COMMIT && APP_COMMIT !== "dev"
        ? `Ya estás en la última versión (${APP_COMMIT}).`
        : "Ya estás en la última versión."
    );
  };

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setTheme(currentTheme());
    setUpdateNote(null);
    setFullName(currentUser.name);
    setRoleLabel(currentUser.roleLabel);
    setAvatarBg(currentUser.avatarBg || AVATAR_SWATCHES[0]);
    setNewEmail(remoteSession?.email || currentUser.email);
    setWsName(workspaceName || "Error 404");
    setEmailMsg(null);
    setPassMsg(null);
    setWsErr(null);
    setNewPassword("");
    setConfirmPassword("");
  }, [open, initialTab, currentUser, remoteSession, workspaceName]);

  const isAdmin = currentUser.role === "admin";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || savingProfile) return;
    setSavingProfile(true);
    try {
      await updateMyProfile({
        name: fullName.trim(),
        roleLabel: roleLabel.trim(),
        avatarBg,
        initials: computeInitials(fullName),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@") || savingEmail) return;
    setEmailMsg(null);

    if (!isRemote || !remoteSession) {
      await updateMyProfile({ email: cleaned });
      setEmailMsg({ tone: "ok", text: "Correo actualizado en modo local." });
      return;
    }

    setSavingEmail(true);
    try {
      const { error } = await remoteSession.client.auth.updateUser({
        email: cleaned,
      });
      if (error) {
        setEmailMsg({ tone: "err", text: error.message });
      } else {
        setEmailMsg({
          tone: "ok",
          text: "Hemos enviado un enlace de confirmación al nuevo correo para completar el cambio.",
        });
        showToast("Revisa tu correo para confirmar el cambio");
      }
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (newPassword.length < 6) {
      setPassMsg({ tone: "err", text: "La contraseña debe tener al menos 6 caracteres." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassMsg({ tone: "err", text: "Las contraseñas no coinciden." });
      return;
    }
    if (!isRemote || !remoteSession) {
      setPassMsg({
        tone: "err",
        text: "El cambio de contraseña solo está disponible con sesión de Supabase.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await remoteSession.client.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setPassMsg({ tone: "err", text: error.message });
      } else {
        setNewPassword("");
        setConfirmPassword("");
        setPassMsg({ tone: "ok", text: "Contraseña actualizada correctamente." });
        showToast("Contraseña actualizada");
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim() || savingWs) return;
    setWsErr(null);
    setSavingWs(true);
    try {
      const err = await renameWorkspace(wsName.trim());
      if (err) setWsErr(err);
    } finally {
      setSavingWs(false);
    }
  };

  const switchTheme = (next: Theme) => {
    applyTheme(next);
    setTheme(next);
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "perfil", label: "Perfil", icon: User },
    { id: "seguridad", label: "Cuenta y clave", icon: KeyRound },
    { id: "espacio", label: "Empresa", icon: Building2 },
  ];

  return (
    <Dialog open={open} onClose={onClose} label="Ajustes de cuenta y espacio" width={540}>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* Cabecera y pestañas */}
        <div className="shrink-0 border-b border-line-subtle px-5 pt-5">
          <h2 className="text-[17.5px] font-semibold text-ink">Ajustes</h2>
          <p className="mt-0.5 text-[13.5px] text-ink-3">
            Gestiona tu perfil, credenciales de acceso y el nombre de tu empresa.
          </p>
          <div className="mt-4 flex gap-1">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cx(
                    "inline-flex items-center gap-2 border-b-2 px-3 py-2 text-[14px] font-medium transition",
                    active
                      ? "border-ink text-ink"
                      : "border-transparent text-ink-3 hover:text-ink"
                  )}
                >
                  <t.icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenido */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[max(24px,env(safe-area-inset-bottom))]">
          {tab === "perfil" && (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex items-center gap-3.5">
                <MemberAvatar
                  member={{
                    ...currentUser,
                    name: fullName || currentUser.name,
                    initials: computeInitials(fullName || currentUser.name),
                    avatarBg,
                  }}
                  size="lg"
                />
                <div>
                  <p className="text-[14.5px] font-semibold text-ink">
                    {fullName || currentUser.name}
                  </p>
                  <p className="text-[13px] text-ink-3">
                    {remoteSession?.email || currentUser.email}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-[13.5px] font-medium text-ink-2">
                  Nombre completo
                </label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Tu nombre"
                  className="mt-1.5 h-10 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-medium text-ink-2">
                  Cargo o rol visible
                </label>
                <input
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  placeholder="Ej. Dirección, Comercial, PM..."
                  className="mt-1.5 h-10 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-medium text-ink-2">
                  Color del avatar
                </label>
                <div className="mt-2 flex items-center gap-2">
                  {AVATAR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setAvatarBg(swatch)}
                      aria-label={`Color ${swatch}`}
                      style={{ backgroundColor: swatch }}
                      className={cx(
                        "flex h-8 w-8 items-center justify-center rounded-full border transition",
                        avatarBg === swatch
                          ? "border-ink ring-2 ring-line-strong"
                          : "border-line-subtle hover:scale-105"
                      )}
                    >
                      {avatarBg === swatch && <Check className="h-3.5 w-3.5" style={{ color: SWATCH_INK }} />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Btn variant="outline" onClick={onClose}>
                  Cerrar
                </Btn>
                <Btn variant="primary" type="submit" disabled={!fullName.trim() || savingProfile}>
                  {savingProfile ? "Guardando…" : "Guardar perfil"}
                </Btn>
              </div>
            </form>
          )}

          {tab === "seguridad" && (
            <div className="space-y-6">
              {/* Cambiar correo */}
              <form onSubmit={handleSaveEmail} className="space-y-3 border-b border-line-subtle pb-5">
                <div className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
                  <Mail className="h-4 w-4 text-ink-3" />
                  <span>Correo de acceso</span>
                </div>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="tu@empresa.com"
                  className="h-10 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
                />
                {emailMsg && (
                  <p
                    className={cx(
                      "text-[13.5px]",
                      emailMsg.tone === "err" ? "text-danger" : "text-ok"
                    )}
                  >
                    {emailMsg.text}
                  </p>
                )}
                <div className="flex justify-end">
                  <Btn variant="outline" type="submit" disabled={savingEmail || !newEmail.trim()}>
                    {savingEmail ? "Actualizando…" : "Actualizar correo"}
                  </Btn>
                </div>
              </form>

              {/* Cambiar contraseña */}
              <form onSubmit={handleSavePassword} className="space-y-3">
                <div className="flex items-center gap-2 text-[14.5px] font-semibold text-ink">
                  <KeyRound className="h-4 w-4 text-ink-3" />
                  <span>Cambiar contraseña</span>
                </div>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nueva contraseña (mín. 6 caracteres)"
                  autoComplete="new-password"
                  className="h-10 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  autoComplete="new-password"
                  className="h-10 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
                />
                {passMsg && (
                  <p
                    className={cx(
                      "text-[13.5px]",
                      passMsg.tone === "err" ? "text-danger" : "text-ok"
                    )}
                  >
                    {passMsg.text}
                  </p>
                )}
                <div className="flex items-center justify-between pt-1">
                  {signOut ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        signOut();
                      }}
                      className="inline-flex items-center gap-1.5 text-[14px] font-medium text-danger hover:underline"
                    >
                      <LogOut className="h-4 w-4" />
                      Cerrar sesión
                    </button>
                  ) : (
                    <span />
                  )}
                  <Btn
                    variant="primary"
                    type="submit"
                    disabled={savingPassword || !newPassword || !confirmPassword}
                  >
                    {savingPassword ? "Guardando…" : "Cambiar contraseña"}
                  </Btn>
                </div>
              </form>
            </div>
          )}

          {tab === "espacio" && (
            <div className="space-y-6">
              <form onSubmit={handleSaveWorkspace} className="space-y-3 border-b border-line-subtle pb-5">
                <label className="block text-[14px] font-medium text-ink">
                  Nombre de la empresa / espacio
                </label>
                <p className="text-[13.5px] text-ink-3">
                  Se muestra en la esquina superior de la barra lateral para todo tu equipo.
                </p>
                <input
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  disabled={isRemote && !isAdmin}
                  placeholder="Ej. Error 404"
                  className="h-10 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong disabled:opacity-60"
                />
                {isRemote && !isAdmin && (
                  <p className="text-[13px] text-ink-3">
                    Solo un administrador del espacio puede cambiar el nombre de la empresa.
                  </p>
                )}
                {wsErr && <p className="text-[13.5px] text-danger">{wsErr}</p>}
                <div className="flex justify-end">
                  <Btn
                    variant="primary"
                    type="submit"
                    disabled={!wsName.trim() || savingWs || (isRemote && !isAdmin)}
                  >
                    {savingWs ? "Guardando…" : "Guardar nombre"}
                  </Btn>
                </div>
              </form>

              <div className="space-y-2.5 border-b border-line-subtle pb-5">
                <p className="text-[14px] font-medium text-ink">Apariencia</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => switchTheme("light")}
                    className={cx(
                      "flex flex-1 items-center justify-center gap-2 rounded-[10px] border py-2.5 text-[14px] font-medium transition",
                      theme === "light"
                        ? "border-ink bg-surface text-ink"
                        : "border-line-subtle bg-hover text-ink-3 hover:text-ink"
                    )}
                  >
                    <Sun className="h-4 w-4" />
                    Claro
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTheme("dark")}
                    className={cx(
                      "flex flex-1 items-center justify-center gap-2 rounded-[10px] border py-2.5 text-[14px] font-medium transition",
                      theme === "dark"
                        ? "border-ink bg-surface text-ink"
                        : "border-line-subtle bg-hover text-ink-3 hover:text-ink"
                    )}
                  >
                    <Moon className="h-4 w-4" />
                    Oscuro
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-medium text-ink">Versión de la app</p>
                    <p className="text-[13px] text-ink-3">
                      {APP_COMMIT && APP_COMMIT !== "dev" ? `Compilación ${APP_COMMIT}` : "Entorno local"}
                    </p>
                  </div>
                  <Btn
                    variant="outline"
                    disabled={checkingUpdate}
                    onClick={() => void handleCheckUpdate()}
                  >
                    <RefreshCw className={cx("h-3.5 w-3.5", checkingUpdate && "animate-spin")} />
                    {checkingUpdate ? "Comprobando…" : "Buscar actualización"}
                  </Btn>
                </div>
                {updateNote && <p className="text-[13px] text-ink-3">{updateNote}</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
