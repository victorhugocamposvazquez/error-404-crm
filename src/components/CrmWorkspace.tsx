"use client";

import React from "react";
import { Check } from "lucide-react";
import { CrmProvider, useCrm } from "@/context/CrmContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { InicioView } from "@/components/views/InicioView";
import { CaptacionView } from "@/components/views/CaptacionView";
import { ClientesView } from "@/components/views/ClientesView";
import { ProyectosView } from "@/components/views/ProyectosView";
import { MensajesView } from "@/components/views/MensajesView";
import { CatalogoView } from "@/components/views/CatalogoView";
import { EquipoView } from "@/components/views/EquipoView";
import { FormacionView } from "@/components/views/FormacionView";
import { CreateDialog } from "@/components/CreateDialog";
import { Dialog, Kbd, keysBlocked } from "@/components/ui/kit";
import { AuthGate } from "@/components/auth/AuthGate";
import { FullScreenNote } from "@/components/auth/AuthScreens";

const SHORTCUTS: [string[], string][] = [
  [["C"], "Crear en la vista actual"],
  [["⌘", "K"], "Buscar y saltar a cualquier cosa"],
  [["/"], "Filtrar la lista"],
  [["J"], "Bajar por la lista (también ↓)"],
  [["K"], "Subir por la lista (también ↑)"],
  [["↵"], "Abrir el registro señalado"],
  [["Esc"], "Volver a la lista o cerrar"],
  [["G", "I"], "Ir a Mi trabajo"],
  [["G", "M"], "Ir a Bandeja"],
  [["G", "C"], "Ir a Oportunidades"],
  [["G", "L"], "Ir a Clientes"],
  [["G", "P"], "Ir a Proyectos"],
  [["G", "F"], "Ir a Formación"],
  [["?"], "Ver esta ayuda"],
];

/** Ayuda de atajos: se abre con «?». */
function ShortcutsHelp() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "?" && !keysBlocked(e)) setOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <Dialog open={open} onClose={() => setOpen(false)} label="Atajos de teclado" width={420}>
      <div className="p-4">
        <h2 className="mb-3 text-[13.5px] font-medium text-ink">Atajos de teclado</h2>
        <dl className="space-y-1.5">
          {SHORTCUTS.map(([keys, what]) => (
            <div key={what} className="flex items-center gap-3 text-[13px]">
              <dt className="flex w-16 shrink-0 gap-1">
                {keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </dt>
              <dd className="text-ink-2">{what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Dialog>
  );
}

function WorkspaceInner() {
  const { activeView, toastMessage, dataReady } = useCrm();

  return (
    <div className="flex h-screen overflow-hidden bg-canvas text-ink">
      {dataReady ? <Sidebar /> : <FullScreenNote>Cargando tu espacio…</FullScreenNote>}

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {dataReady && activeView === "inicio" && <InicioView />}
        {dataReady && activeView === "captacion" && <CaptacionView />}
        {dataReady && activeView === "clientes" && <ClientesView />}
        {dataReady && activeView === "proyectos" && <ProyectosView />}
        {dataReady && activeView === "mensajes" && <MensajesView />}
        {dataReady && activeView === "catalogo" && <CatalogoView />}
        {dataReady && activeView === "formacion" && <FormacionView />}
        {dataReady && activeView === "equipo" && <EquipoView />}
      </main>

      {dataReady && <CommandPalette />}
      {dataReady && <CreateDialog />}
      <ShortcutsHelp />

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-md border border-btn-hover bg-btn px-3 py-2 text-[13px] font-medium text-btn-ink shadow-lg">
          <Check className="h-4 w-4 text-[#4ADE80]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export function CrmWorkspace() {
  return (
    <AuthGate>
      {(remote) => (
        <CrmProvider remote={remote} key={remote?.workspaceId ?? "local"}>
          <WorkspaceInner />
        </CrmProvider>
      )}
    </AuthGate>
  );
}
