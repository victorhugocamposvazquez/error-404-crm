// Ganchos de la actividad de una oportunidad: el acceso a datos y la lista de una ficha.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCrm } from "@/context/CrmContext";
import { ActivityKind, CallOutcome, LeadActivity } from "@/lib/activity";
import { ActivitiesApi, createActivitiesApi } from "@/lib/data/activities";

export function useActivitiesApi(): ActivitiesApi {
  const { remoteSession } = useCrm();
  return useMemo(() => createActivitiesApi(remoteSession), [remoteSession]);
}

/** Apunta una actividad a nombre de quien está usando la app. */
export function useLogActivity() {
  const { currentUser } = useCrm();
  const api = useActivitiesApi();
  return useCallback(
    (entry: { leadId: string; kind: ActivityKind; outcome?: CallOutcome; summary: string }) =>
      api.add({ ...entry, memberId: currentUser.id, memberName: currentUser.name }),
    [api, currentUser.id, currentUser.name]
  );
}

/** La actividad de una oportunidad, al día mientras la ficha está abierta. */
export function useLeadActivities(leadId: string) {
  const api = useActivitiesApi();
  const [items, setItems] = useState<LeadActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .list(leadId)
        .then((list) => {
          if (!alive) return;
          setItems(list);
          setError("");
        })
        .catch((e) => alive && setError(e instanceof Error ? e.message : "No se pudo leer la actividad"))
        .finally(() => alive && setLoading(false));
    setItems([]);
    setLoading(true);
    load();
    const off = api.onChange(load);
    return () => {
      alive = false;
      off();
    };
  }, [api, leadId]);
  return { items, loading, error };
}
