"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useCrm } from "@/context/CrmContext";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Invite, MemberRole, TeamMember } from "@/types/crm";

const ROLES: { value: MemberRole; label: string }[] = [
  { value: "admin", label: "Dirección" },
  { value: "comercial", label: "Captación y cuentas" },
  { value: "pm", label: "Gestión de proyectos" },
  { value: "dev", label: "Desarrollo" },
];

const selectCls =
  "h-10 rounded-[10px] bg-surface px-3 text-[14.5px] text-ink shadow-sm focus:outline-none focus:ring-2 focus:ring-line-strong";

export function EquipoView() {
  const { team, currentUser, isRemote, remoteSession, reloadData, showToast } = useCrm();
  const isAdmin = currentUser.role === "admin";
  const canManage = Boolean(remoteSession) && isAdmin;

  const [invites, setInvites] = useState<Invite[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("comercial");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadInvites = useCallback(async () => {
    if (!remoteSession || !isAdmin) return;
    const { data } = await remoteSession.client
      .from("workspace_invites")
      .select("id, email, role")
      .eq("workspace_id", remoteSession.workspaceId)
      .order("created_at", { ascending: true });
    setInvites((data ?? []) as Invite[]);
  }, [remoteSession, isAdmin]);

  useEffect(() => {
    void loadInvites();
  }, [loadInvites]);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remoteSession) return;
    const clean = email.trim().toLowerCase();
    setError(null);
    if (team.some((m) => m.email.toLowerCase() === clean)) {
      setError("Esa persona ya forma parte del equipo.");
      return;
    }
    if (invites.some((i) => i.email.toLowerCase() === clean)) {
      setError("Ese correo ya tiene una invitación pendiente.");
      return;
    }
    setBusy(true);
    const { error: err } = await remoteSession.client
      .from("workspace_invites")
      .insert({ workspace_id: remoteSession.workspaceId, email: clean, role });
    setBusy(false);
    if (err) {
      setError("No se ha podido enviar la invitación. Inténtalo de nuevo.");
      return;
    }
    setEmail("");
    showToast(`Invitación preparada para ${clean}`);
    void loadInvites();
  };

  const revoke = async (inv: Invite) => {
    if (!remoteSession) return;
    await remoteSession.client.from("workspace_invites").delete().eq("id", inv.id);
    void loadInvites();
  };

  const changeRole = async (member: TeamMember, next: MemberRole) => {
    if (!remoteSession) return;
    const { error: err } = await remoteSession.client
      .from("workspace_members")
      .update({ role: next, role_label: "" })
      .eq("id", member.id);
    if (err) showToast("No se ha podido cambiar el rol");
    else {
      showToast(`Rol de ${member.name} actualizado`);
      await reloadData();
    }
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-canvas">
      <header className="px-4 pb-2 pt-4 md:px-8 md:pt-8">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[30px]">Equipo</h1>
        <p className="mt-0.5 text-[13.5px] text-ink-3">
          Quién trabaja en este espacio y con qué rol.
        </p>
      </header>

      <div className="w-full max-w-[760px] px-4 py-4 md:px-8 md:py-6">
        <h2 className="text-[14px] font-semibold text-ink">
          Personas <span className="ml-1 font-normal tabular-nums text-ink-3">{team.length}</span>
        </h2>
        <ul className="mt-3 divide-y divide-line-subtle rounded-2xl bg-surface px-4 shadow-card">
          {team.map((m) => (
            <li key={m.id} className="flex items-center gap-3.5 py-2.5">
              <MemberAvatar member={m} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium text-ink">
                  {m.name}
                  {m.id === currentUser.id && (
                    <span className="ml-2 text-[13px] font-normal text-ink-3">tú</span>
                  )}
                </p>
                <p className="truncate text-[13px] text-ink-3">{m.email}</p>
              </div>
              {canManage && m.id !== currentUser.id ? (
                <select
                  aria-label={`Rol de ${m.name}`}
                  value={m.role}
                  onChange={(e) => void changeRole(m, e.target.value as MemberRole)}
                  className={selectCls}
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[13.5px] text-ink-2">{m.roleLabel}</span>
              )}
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-[14px] font-semibold text-ink">Invitar</h2>
        {!isRemote ? (
          <p className="mt-2 text-[13.5px] text-ink-3">
            Estás viendo datos de ejemplo. Las invitaciones se activan al conectar la base de datos.
          </p>
        ) : !isAdmin ? (
          <p className="mt-2 text-[13.5px] text-ink-3">
            Solo Dirección puede invitar a más personas.
          </p>
        ) : (
          <>
            <p className="mt-2 text-[13.5px] text-ink-3">
              La persona crea su cuenta con ese mismo correo y entra directamente en este espacio.
            </p>
            <form onSubmit={invite} className="mt-4 flex flex-wrap items-center gap-2.5">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@empresa.com"
                aria-label="Correo de la persona"
                className="h-10 min-w-[240px] flex-1 rounded-[10px] bg-surface px-3 text-[14.5px] shadow-sm focus:outline-none focus:ring-2 focus:ring-line-strong"
              />
              <select
                aria-label="Rol"
                value={role}
                onChange={(e) => setRole(e.target.value as MemberRole)}
                className={selectCls}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-[10px] bg-btn px-4 text-[14.5px] font-semibold text-btn-ink shadow-sm transition hover:bg-btn-hover disabled:opacity-50"
              >
                Invitar
              </button>
            </form>
            {error && (
              <p role="alert" className="mt-2 text-[13px] text-danger">
                {error}
              </p>
            )}

            {invites.length > 0 && (
              <ul className="mt-6 divide-y divide-line-subtle rounded-2xl bg-surface px-4 shadow-card">
                {invites.map((inv) => (
                  <li key={inv.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] text-ink">{inv.email}</p>
                      <p className="text-[13px] text-ink-3">
                        Pendiente · {ROLES.find((r) => r.value === inv.role)?.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void revoke(inv)}
                      className="text-[13px] text-ink-3 underline decoration-line-strong underline-offset-4 transition hover:text-ink"
                    >
                      Retirar
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
