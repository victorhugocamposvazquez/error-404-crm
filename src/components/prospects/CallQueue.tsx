"use client";

// La cola de llamadas del día, dentro de Hoy: las empresas que te han repartido y toca
// llamar, de una en una. Al apuntar el resultado de una, se abre la siguiente.

import React, { useCallback, useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { Outcome, Prospect } from "@/lib/prospects";
import { Btn, Empty } from "@/components/ui/kit";
import { ProspectCard } from "@/components/prospects/ProspectCard";
import { ProspectPane, ProspectRow } from "@/components/prospects/parts";
import { MyCalls } from "@/components/prospects/useProspects";
import { useScope } from "@/components/views/scope";

export function CallQueue({ calls }: { calls: MyCalls }) {
  const { api, divisionOf, queue, loading } = calls;
  const { setActiveView, divisionId } = useCrm();
  const { division } = useScope();
  const [selected, setSelected] = useState<Prospect | null>(null);
  const close = useCallback(() => setSelected(null), []);
  useEffect(() => setSelected(null), [division?.id]);

  const index = selected ? queue.findIndex((p) => p.id === selected.id) : -1;
  const after = (id: string) => {
    const i = queue.findIndex((p) => p.id === id);
    const rest = queue.filter((p) => p.id !== id);
    return rest.length ? rest[Math.min(Math.max(i, 0), rest.length - 1)] : null;
  };
  const skip = () => {
    if (index < 0 || queue.length < 2) return;
    setSelected(queue[(index + 1) % queue.length]);
  };
  // Tras una llamada se pasa a la siguiente; si le interesa, la ficha se queda para ir a la oportunidad.
  const logged = (p: Prospect, outcome: Outcome) => {
    if (outcome !== "interested") setSelected(after(p.id));
  };

  const withTime = queue.filter((p) => p.nextActionAt).length;
  const fresh = queue.length - withTime;

  return (
    <div className="relative flex min-h-0 flex-1">
      <div className="@container min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pb-8 md:px-8">
        {loading ? (
          <p className="px-1 py-10 text-[15px] text-ink-3">Preparando tu cola…</p>
        ) : queue.length === 0 ? (
          <Empty
            action={
              <Btn variant="outline" onClick={() => setActiveView("prospeccion", divisionId)}>
                Ir a Prospección
              </Btn>
            }
          >
            No tienes llamadas para hoy{division ? ` en ${division.name}` : ""}. Cuando te repartan empresas en Prospección aparecerán aquí, de una en una.
          </Empty>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-surface p-4 shadow-card md:p-5">
              <div className="min-w-0 flex-1 basis-[220px]">
                <p className="text-[17px] font-semibold text-ink">
                  {queue.length === 1 ? "Tienes 1 llamada para hoy" : `Tienes ${queue.length.toLocaleString("es-ES")} llamadas para hoy`}
                </p>
                <p className="mt-0.5 text-[14px] text-ink-3">
                  {[
                    withTime ? `${withTime} ${withTime === 1 ? "es una rellamada" : "son rellamadas"}, que van primero` : "",
                    fresh ? `${fresh} sin llamar todavía, de más a menos nota` : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <Btn variant="action" className="!h-12 !px-5 !text-[15px]" onClick={() => setSelected(queue[0])}>
                <Phone className="h-4 w-4" />
                Empezar a llamar
              </Btn>
            </div>
            <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
              {queue.map((p) => (
                <ProspectRow key={p.id} prospect={p} queue current={p.id === selected?.id} onOpen={() => setSelected(p)} />
              ))}
            </div>
          </>
        )}
      </div>
      <ProspectPane open={!!selected} onClose={close}>
        {selected && (
          <ProspectCard
            prospect={selected}
            api={api}
            divisionOf={divisionOf}
            onChange={setSelected}
            onClose={close}
            onLogged={logged}
            queue={index >= 0 ? { index, total: queue.length, onSkip: skip } : undefined}
          />
        )}
      </ProspectPane>
    </div>
  );
}
