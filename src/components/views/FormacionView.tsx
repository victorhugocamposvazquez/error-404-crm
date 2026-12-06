"use client";

// Formación de una división: guiones, objeciones, producto y procesos para el equipo comercial.

import React from "react";
import { FileText, Plus, Trash2 } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { formatDateES } from "@/lib/format";
import { TrainingDoc } from "@/types/crm";
import { Area, Btn, DetailPage, Dot, Empty, Field, Group, GroupedList, Menu, Prop, SlideOver, ViewHeader } from "@/components/ui/kit";
import { TRAINING_KINDS, divisionOptions, trainingKindOptions } from "@/components/ui/status";
import { useScope } from "@/components/views/scope";

export function FormacionView() {
  const { trainingDocs, detailId, closeDetail } = useCrm();
  const doc = trainingDocs.find((d) => d.id === detailId);
  return (
    <>
      <DocList />
      <SlideOver
        open={Boolean(doc)}
        onClose={closeDetail}
        label={doc ? `Formación · ${doc.title || "Documento"}` : "Formación"}
      >
        {doc && <DocPage doc={doc} />}
      </SlideOver>
    </>
  );
}

function DocList() {
  const { trainingDocs, divisions, addTrainingDoc, openDetail } = useCrm();
  const { division, inScope } = useScope();
  const scoped = inScope(trainingDocs);
  const groups: Group<TrainingDoc>[] = TRAINING_KINDS.map((k) => ({
    key: k.value,
    label: k.plural,
    items: scoped.filter((d) => d.kind === k.value),
  }));
  const target = division ?? divisions[0];
  const create = () => {
    if (!target) return;
    const doc = addTrainingDoc(target.id);
    openDetail("formacion", doc.id, target.id);
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col max-md:overflow-y-auto max-md:overscroll-y-contain md:overflow-hidden">
      <ViewHeader scope={division?.name ?? "Todas las divisiones"} title="Formación">
        <Btn variant="primary" onClick={create} disabled={!target}>
          <Plus className="h-3.5 w-3.5" />
          Nuevo documento
        </Btn>
      </ViewHeader>
      <GroupedList
        groups={groups}
        onOpen={(d) => openDetail("formacion", d.id)}
        row={(d) => (
          <>
            <FileText className="h-3.5 w-3.5 shrink-0 text-ink-3" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-semibold text-ink">{d.title || "Sin título"}</span>
              <span className="truncate text-[13.5px] text-ink-3">{d.body.split("\n")[0]}</span>
            </span>
            {!division && (
              <span className="w-24 shrink-0 truncate text-[12px] text-ink-3">
                {divisions.find((x) => x.id === d.divisionId)?.name}
              </span>
            )}
            <span className="w-14 shrink-0 text-right text-[12px] tabular-nums text-ink-3">{formatDateES(d.updatedAt)}</span>
          </>
        )}
        empty={
          <Empty
            action={
              target && (
                <Btn variant="outline" onClick={create}>
                  Escribir el primero
                </Btn>
              )
            }
          >
            {`Aún no hay formación${division ? ` para ${division.name}` : ""}. Aquí van los guiones de llamada, las respuestas a objeciones y lo que hay que saber del producto.`}
          </Empty>
        }
      />
    </div>
  );
}

function DocPage({ doc }: { doc: TrainingDoc }) {
  const { updateTrainingDoc, deleteTrainingDoc, closeDetail, divisions } = useCrm();
  const set = (patch: Partial<TrainingDoc>) => updateTrainingDoc(doc.id, patch);
  const division = divisions.find((d) => d.id === doc.divisionId);
  const kind = TRAINING_KINDS.find((k) => k.value === doc.kind);

  return (
    <DetailPage
      crumbs={[division ? `${division.name}: formación` : "Formación", doc.title || "Sin título"]}
      onBack={closeDetail}
      actions={
        <Btn
          variant="danger"
          onClick={() => {
            if (window.confirm("¿Eliminar este documento?")) {
              deleteTrainingDoc(doc.id);
              closeDetail();
            }
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Eliminar
        </Btn>
      }
      aside={
        <>
          <Prop label="Tipo">
            <Menu value={doc.kind} options={trainingKindOptions} onChange={(v) => set({ kind: v })} label="Tipo">
              <span className="truncate">{kind?.label}</span>
            </Menu>
          </Prop>
          <Prop label="División">
            <Menu value={doc.divisionId} options={divisionOptions(divisions)} onChange={(v) => set({ divisionId: v })} label="División">
              {division && <Dot tone={division.tone} />}
              <span className="truncate">{division?.name ?? "Sin división"}</span>
            </Menu>
          </Prop>
          <Prop label="Actualizado">
            <span className="px-2 text-[13.5px] text-ink-3">{formatDateES(doc.updatedAt)}</span>
          </Prop>
        </>
      }
    >
      <Area
        oneLine
        label="Título"
        value={doc.title}
        placeholder="Título del documento"
        onCommit={(v) => set({ title: v.trim() })}
        className="-ml-2 !py-1 !text-[22px] font-semibold !leading-tight !text-ink md:!text-[26px]"
      />
      <Area
        label="Contenido"
        value={doc.body}
        placeholder="Escribe aquí el guion, las respuestas o la explicación."
        onCommit={(v) => set({ body: v })}
        className="-ml-2 mt-3 min-h-[360px] text-[14px] leading-[1.7]"
      />
    </DetailPage>
  );
}
