// Ganchos de la prospección: el acceso a datos, qué verticales se ven desde la división
// actual, la lista por páginas y la cola de llamadas de una persona.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCrm } from "@/context/CrmContext";
import { fold } from "@/lib/chat";
import { ProspectsApi, Vertical, createProspectsApi } from "@/lib/data/prospects";
import { Prospect, ProspectFilters } from "@/lib/prospects";
import { useScope } from "@/components/views/scope";

export const PAGE = 50;

export function useProspectsApi(): ProspectsApi {
  const { remoteSession } = useCrm();
  return useMemo(() => createProspectsApi(remoteSession), [remoteSession]);
}

/** Una vertical («inmobiliarias») pertenece a la división que se llama parecido («Inmobiliaria»). */
const sameFamily = (slug: string, divisionName: string) => fold(slug).slice(0, 6) === fold(divisionName).slice(0, 6);

/**
 * Verticales que se ven desde la división en la que se está. `scope` es null en
 * «Todas las divisiones» y una lista (quizá vacía) dentro de una división.
 */
export function useVerticalScope(api: ProspectsApi) {
  const { divisions } = useCrm();
  const { division } = useScope();
  const [verticals, setVerticals] = useState<Vertical[] | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .verticals()
        .then((v) => alive && setVerticals(v))
        .catch(() => alive && setVerticals([]));
    load();
    const off = api.onChange(load, "verticals");
    return () => {
      alive = false;
      off();
    };
  }, [api]);
  const scope = useMemo(
    () => (division && verticals ? verticals.filter((v) => sameFamily(v.slug, division.name)).map((v) => v.id) : null),
    [division, verticals]
  );
  /** División a la que va una oportunidad nacida de un prospecto de esa vertical. */
  const divisionOf = useCallback(
    (verticalId: string) => {
      const vertical = verticals?.find((v) => v.id === verticalId);
      const match = vertical && divisions.find((d) => sameFamily(vertical.slug, d.name));
      return (match ?? division ?? divisions[0])?.id ?? "";
    },
    [verticals, divisions, division]
  );
  return { ready: verticals !== null, scope, divisionOf };
}

/** La lista con los filtros puestos, de más a menos nota, por páginas de 50. */
export function useProspectList(api: ProspectsApi, filters: ProspectFilters, scope: string[] | null, ready: boolean) {
  const [rows, setRows] = useState<Prospect[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const key = JSON.stringify([filters, scope]);
  const run = useRef(0);

  // Con otros filtros se vuelve a la primera página.
  const shownKey = useRef(key);
  if (shownKey.current !== key) {
    shownKey.current = key;
    if (page !== 1) setPage(1);
  }

  const load = useCallback(
    async () => {
      if (!ready) return;
      const mine = ++run.current;
      setLoading(true);
      try {
        const result = await api.list(filters, scope, (page - 1) * PAGE, PAGE);
        if (mine !== run.current) return;
        setRows(result.rows);
        setTotal(result.total);
        setError("");
      } catch (e) {
        if (mine === run.current) setError(e instanceof Error ? e.message : "No se pudo leer la lista");
      } finally {
        if (mine === run.current) setLoading(false);
      }
    },
    // key resume filtros y alcance
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [api, key, ready, page]
  );

  useEffect(() => {
    void load();
    // Al cambiar algo (una llamada, un reparto) o al deslizar para actualizar se vuelve a pedir la página.
    const off = api.onChange(() => void load());
    const onRefresh = () => void load();
    window.addEventListener("crm:refresh", onRefresh);
    return () => {
      off();
      window.removeEventListener("crm:refresh", onRefresh);
    };
  }, [api, load]);

  const pages = Math.max(1, Math.ceil(total / PAGE));
  // Si la página en la que se estaba deja de existir (se descartaron las últimas), se va a la última.
  useEffect(() => {
    if (!loading && page > pages) setPage(pages);
  }, [loading, page, pages]);

  return { rows, total, loading, error, page, pages, setPage };
}

/** La cola de llamadas de hoy de una persona, dentro de la división en la que se está. */
export function useCallQueue(api: ProspectsApi, memberId: string, scope: string[] | null, ready: boolean) {
  const [queue, setQueue] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(scope);
  const load = useCallback(async () => {
    if (!ready) return;
    try {
      const all = await api.queue(memberId, new Date());
      setQueue(scope ? all.filter((p) => scope.includes(p.verticalId)) : all);
    } catch {
      setQueue([]);
    } finally {
      setLoading(false);
    }
    // key resume el alcance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, memberId, key, ready]);
  useEffect(() => {
    void load();
    const off = api.onChange(() => void load());
    const onRefresh = () => void load();
    window.addEventListener("crm:refresh", onRefresh);
    return () => {
      off();
      window.removeEventListener("crm:refresh", onRefresh);
    };
  }, [api, load]);
  return { queue, loading };
}

/** Todo lo que necesita la cola de llamadas de quien está usando la app. */
export function useMyCalls() {
  const { currentUser } = useCrm();
  const api = useProspectsApi();
  const { ready, scope, divisionOf } = useVerticalScope(api);
  const { queue, loading } = useCallQueue(api, currentUser.id, scope, ready);
  return { api, divisionOf, queue, loading: loading || !ready };
}
export type MyCalls = ReturnType<typeof useMyCalls>;
