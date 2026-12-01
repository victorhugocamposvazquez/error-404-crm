"use client";

// Decide qué se ve antes de entrar al CRM:
//  - Sin Supabase configurado → modo local con datos de ejemplo (remote = null).
//  - Con Supabase → acceso, alta del espacio de trabajo y, ya dentro, la sesión.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { RemoteSession } from "@/lib/supabase/session";
import {
  FullScreenNote,
  LoginScreen,
  NewPasswordScreen,
  WorkspaceSetup,
} from "@/components/auth/AuthScreens";

type Gate =
  | { status: "local" }
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "recovery" }
  | { status: "needsWorkspace"; user: User }
  | { status: "error" }
  | { status: "ready"; session: RemoteSession };

export function AuthGate({
  children,
}: {
  children: (remote: RemoteSession | null) => React.ReactNode;
}) {
  const configured = isSupabaseConfigured();
  // El cliente solo existe en el navegador; en el servidor se pinta el estado de carga.
  const client = useMemo(
    () => (configured && typeof window !== "undefined" ? createClient() : null),
    [configured]
  );
  const [gate, setGate] = useState<Gate>(
    configured ? { status: "loading" } : { status: "local" }
  );
  // undefined = todavía no sabemos quién hay; null = nadie
  const userId = useRef<string | null | undefined>(undefined);
  const lastUser = useRef<User | null>(null);

  const signOut = useCallback(() => {
    void client?.auth.signOut();
  }, [client]);

  const resolve = useCallback(
    async (user: User | null) => {
      if (!client) return;
      if (!user) {
        setGate({ status: "signedOut" });
        return;
      }
      setGate({ status: "loading" });
      try {
        await client.rpc("accept_invites");
        const { data: members, error } = await client
          .from("workspace_members")
          .select("id, workspace_id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true })
          .limit(1);
        if (error) throw error;
        const member = members?.[0];
        if (!member) {
          setGate({ status: "needsWorkspace", user });
          return;
        }
        const { data: ws } = await client
          .from("workspaces")
          .select("name")
          .eq("id", member.workspace_id)
          .maybeSingle();
        setGate({
          status: "ready",
          session: {
            client,
            workspaceId: member.workspace_id as string,
            workspaceName: (ws?.name as string | undefined) ?? "",
            memberId: member.id as string,
            email: user.email ?? "",
            signOut,
          },
        });
      } catch {
        setGate({ status: "error" });
      }
    },
    [client, signOut]
  );

  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      lastUser.current = user;
      if (event === "PASSWORD_RECOVERY") {
        userId.current = user?.id ?? null;
        setGate({ status: "recovery" });
        return;
      }
      // Supabase repite SIGNED_IN al volver a la pestaña: solo reaccionamos si cambia la persona.
      if (userId.current === (user?.id ?? null)) return;
      userId.current = user?.id ?? null;
      // Fuera del callback: llamar a Supabase desde dentro puede bloquear el cliente.
      setTimeout(() => void resolve(user), 0);
    });
    return () => data.subscription.unsubscribe();
  }, [client, resolve]);

  if (gate.status === "local") return <>{children(null)}</>;
  if (gate.status === "loading" || !client) return <FullScreenNote>Cargando…</FullScreenNote>;

  switch (gate.status) {
    case "signedOut":
      return <LoginScreen client={client} />;
    case "recovery":
      return <NewPasswordScreen client={client} onDone={() => void resolve(lastUser.current)} />;
    case "needsWorkspace":
      return (
        <WorkspaceSetup
          client={client}
          email={gate.user.email ?? ""}
          defaultFullName={(gate.user.user_metadata?.full_name as string | undefined) ?? ""}
          onDone={() => void resolve(gate.user)}
          onSignOut={signOut}
        />
      );
    case "error":
      return (
        <FullScreenNote
          action={
            <button
              type="button"
              onClick={() => void resolve(lastUser.current)}
              className="font-medium text-[#18181B] underline decoration-[#D4D4D0] underline-offset-4"
            >
              Reintentar
            </button>
          }
        >
          No hemos podido conectar con el servidor.
        </FullScreenNote>
      );
    default:
      return <>{children(gate.session)}</>;
  }
}
