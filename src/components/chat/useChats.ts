// Los chats de equipo que me tocan: uno por proyecto, con lo último que se dijo y lo que tengo sin leer.

import { useMemo } from "react";
import { useCrm } from "@/context/CrmContext";
import { useScope } from "@/components/views/scope";
import { teamOf, threadKey, unreadOf } from "@/lib/chat";
import { ChatMessage, Client, Project } from "@/types/crm";

export interface ChatSummary {
  project: Project;
  client?: Client;
  /** último mensaje o aviso del chat */
  last?: ChatMessage;
  unread: number;
  mentioned: boolean;
}

/** Mensajes del chat de equipo de un proyecto, del más antiguo al más reciente. */
export function teamMessages(messages: ChatMessage[], projectId: string): ChatMessage[] {
  return messages
    .filter((m) => m.entityType === "project" && m.entityId === projectId && m.channel === "interno")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/**
 * Proyectos de la división en la que se está en cuyo equipo estoy (Dirección los ve todos),
 * con actividad reciente primero.
 */
export function useChats(): ChatSummary[] {
  const { projects, clients, tasks, messages, currentUser, chatReads, chatReadsReady } = useCrm();
  const { division } = useScope();
  const divisionId = division?.id;
  return useMemo(() => {
    const mine = projects.filter(
      (p) =>
        (!divisionId || p.divisionId === divisionId) &&
        (currentUser.role === "admin" || teamOf(p, tasks).includes(currentUser.id))
    );
    return mine
      .map((project) => {
        const list = teamMessages(messages, project.id);
        const { count, mentioned } = chatReadsReady
          ? unreadOf(list, currentUser.id, chatReads[threadKey("project", project.id)])
          : { count: 0, mentioned: false };
        return {
          project,
          client: clients.find((c) => c.id === project.clientId),
          last: [...list].reverse().find((m) => !m.deleted),
          unread: count,
          mentioned,
        };
      })
      .sort((a, b) => {
        if (a.last && b.last) return b.last.createdAt.localeCompare(a.last.createdAt);
        if (a.last || b.last) return a.last ? -1 : 1;
        return a.project.name.localeCompare(b.project.name);
      });
  }, [projects, clients, tasks, messages, currentUser, chatReads, chatReadsReady, divisionId]);
}
