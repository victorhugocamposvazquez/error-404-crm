import type { SupabaseClient } from "@supabase/supabase-js";

/** Sesión iniciada contra Supabase. Si es null, la app trabaja en modo local. */
export interface RemoteSession {
  client: SupabaseClient;
  workspaceId: string;
  workspaceName: string;
  /** id de la fila de workspace_members de quien ha entrado */
  memberId: string;
  email: string;
  signOut: () => void;
}
