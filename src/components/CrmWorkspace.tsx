"use client";

import React from "react";
import { Check } from "lucide-react";
import { CrmProvider, useCrm } from "@/context/CrmContext";
import { MobileTabs, MobileTopBar, Sidebar } from "@/components/layout/Sidebar";
import { PullToRefresh } from "@/components/layout/PullToRefresh";
import { useScope } from "@/components/views/scope";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { InicioView } from "@/components/views/InicioView";
import { ProspeccionView } from "@/components/views/ProspeccionView";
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

const DIVISION_KEY = "error404_division";

const SHORTCUTS: [string[], string][] = [
  [["C"], "Crear en la vista actual"],
  [["⌘", "K"], "Buscar y saltar a cualquier cosa"],
  [["/"], "Filtrar la lista"],
  [["J"], "Bajar por la lista (también ↓)"],
  [["K"], "Subir por la lista (también ↑)"],
  [["↵"], "Abrir el registro señalado"],
  [["Esc"], "Volver a la lista o cerrar"],
  [["G", "I"], "Ir a Hoy"],
  [["G", "M"], "Ir a Chat"],
  [["G", "R"], "Ir a Prospección"],
  [["G", "C"], "Ir a Oportunidades"],
  [["G", "L"], "Ir a Clientes"],
  [["G", "P"], "Ir a Proyectos"],
  [["G", "F"], "Ir a Formación"],
  [["?"], "Ver esta ayuda"],
];

const CHAT_SHORTCUTS: [string[], string][] = [
  [["↵"], "Enviar (Mayús + ↵ salta de línea)"],
  [["@"], "Nombrar a una persona"],
  [["#"], "Enlazar cliente, proyecto, tarea u oportunidad"],
  [["/"], "Órdenes: /tarea, /recordar, /estado, /fijar"],
  [["↑"], "Con la caja vacía, editar tu último mensaje"],
  [["↑", "↓"], "Fuera de la caja, señalar un mensaje"],
  [["R"], "Responder al mensaje señalado"],
  [["T"], "Crear una tarea con él"],
  [["F"], "Fijarlo o soltarlo"],
  [["E"], "Editarlo, si es tuyo"],
  [["Alt", "↓"], "Chat siguiente (Alt + ↑, el anterior)"],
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
    <Dialog open={open} onClose={() => setOpen(false)} label="Atajos de teclado" width={460}>
      <div className="max-h-[76vh] overflow-y-auto p-5">
        {(
          [
            ["Atajos de teclado", SHORTCUTS],
            ["En el chat", CHAT_SHORTCUTS],
          ] as [string, [string[], string][]][]
        ).map(([title, list]) => (
          <section key={title} className="mb-5 last:mb-0">
            <h2 className="mb-3 text-[15px] font-semibold text-ink">{title}</h2>
            <dl className="space-y-2">
              {list.map(([keys, what]) => (
                <div key={what} className="flex items-center gap-3 text-[14px]">
                  <dt className="flex w-20 shrink-0 gap-1">
                    {keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </dt>
                  <dd className="text-ink-2">{what}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}

function WorkspaceInner() {
  const { activeView, toastMessage, dataReady, divisions, divisionId, setActiveView } = useCrm();
  const { division } = useScope();

  // Al entrar sin ruta se vuelve a la última división en la que se estuvo.
  const restored = React.useRef(false);
  React.useEffect(() => {
    if (!dataReady) return;
    if (!restored.current) {
      restored.current = true;
      if (!window.location.hash) {
        try {
          const last = window.localStorage.getItem(DIVISION_KEY);
          if (last && divisions.some((d) => d.id === last)) setActiveView("inicio", last);
        } catch {
          // sin almacenamiento: se entra en «Todas»
        }
      }
      return;
    }
    try {
      window.localStorage.setItem(DIVISION_KEY, divisionId ?? "");
    } catch {
      // sin almacenamiento: no se recuerda
    }
  }, [dataReady, divisions, divisionId, setActiveView]);

  return (
    // data-div tiñe el menú y lo seleccionado con el color de la división en la que se está
    <div data-div={division?.tone ?? "all"} className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink md:flex-row">
      {dataReady ? (
        <>
          <Sidebar />
          <MobileTopBar />
        </>
      ) : (
        <FullScreenNote>Cargando tu espacio…</FullScreenNote>
      )}

      <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {dataReady && activeView === "inicio" && <InicioView />}
        {dataReady && activeView === "prospeccion" && <ProspeccionView />}
        {dataReady && activeView === "captacion" && <CaptacionView />}
        {dataReady && activeView === "clientes" && <ClientesView />}
        {dataReady && activeView === "proyectos" && <ProyectosView />}
        {dataReady && activeView === "mensajes" && <MensajesView />}
        {dataReady && activeView === "catalogo" && <CatalogoView />}
        {dataReady && activeView === "formacion" && <FormacionView />}
        {dataReady && activeView === "equipo" && <EquipoView />}
      </main>
      {dataReady && <MobileTabs />}
      {dataReady && <PullToRefresh />}

      {dataReady && <CommandPalette />}
      {dataReady && <CreateDialog />}
      <ShortcutsHelp />

      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-xl bg-btn px-4 py-2.5 text-[14px] font-semibold text-btn-ink shadow-raised md:bottom-5 md:left-auto md:right-5 md:translate-x-0">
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
