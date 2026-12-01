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
  "rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-[15px] text-[#18181B] focus:border-[#18181B] focus:outline-none";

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
    <div className="flex h-full flex-col overflow-y-auto bg-[#FDFDFC]">
      <header className="border-b border-[#EAEAE6] bg-white px-8 py-5">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B]">Equipo</h1>
        <p className="mt-0.5 text-[15px] text-[#71717A]">
          Quién trabaja en este espacio y con qué rol.
        </p>
      </header>

      <div className="w-full max-w-[760px] px-8 py-8">
        <h2 className="text-[16px] font-semibold text-[#18181B]">
          Personas <span className="ml-1 font-normal tabular-nums text-[#71717A]">{team.length}</span>
        </h2>
        <ul className="mt-3 divide-y divide-[#EAEAE6] border-y border-[#EAEAE6]">
          {team.map((m) => (
            <li key={m.id} className="flex items-center gap-3.5 py-4">
              <MemberAvatar member={m} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15.5px] font-medium text-[#18181B]">
                  {m.name}
                  {m.id === currentUser.id && (
                    <span className="ml-2 text-[14px] font-normal text-[#71717A]">tú</span>
                  )}
                </p>
                <p className="truncate text-[14.5px] text-[#71717A]">{m.email}</p>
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
                <span className="text-[15px] text-[#52525B]">{m.roleLabel}</span>
              )}
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-[16px] font-semibold text-[#18181B]">Invitar</h2>
        {!isRemote ? (
          <p className="mt-2 text-[15px] text-[#71717A]">
            Estás viendo datos de ejemplo. Las invitaciones se activan al conectar la base de datos.
          </p>
        ) : !isAdmin ? (
          <p className="mt-2 text-[15px] text-[#71717A]">
            Solo Dirección puede invitar a más personas.
          </p>
        ) : (
          <>
            <p className="mt-2 text-[15px] text-[#71717A]">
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
                className="min-w-[240px] flex-1 rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2 text-[15px] focus:border-[#18181B] focus:outline-none"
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
                className="rounded-lg bg-[#18181B] px-4 py-2 text-[15px] font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50"
              >
                Invitar
              </button>
            </form>
            {error && (
              <p role="alert" className="mt-2 text-[14.5px] text-[#B42318]">
                {error}
              </p>
            )}

            {invites.length > 0 && (
              <ul className="mt-6 divide-y divide-[#EAEAE6] border-y border-[#EAEAE6]">
                {invites.map((inv) => (
                  <li key={inv.id} className="flex items-center gap-3 py-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15.5px] text-[#18181B]">{inv.email}</p>
                      <p className="text-[14.5px] text-[#71717A]">
                        Pendiente · {ROLES.find((r) => r.value === inv.role)?.label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void revoke(inv)}
                      className="text-[14.5px] text-[#71717A] underline decoration-[#D4D4D0] underline-offset-4 transition hover:text-[#18181B]"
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
