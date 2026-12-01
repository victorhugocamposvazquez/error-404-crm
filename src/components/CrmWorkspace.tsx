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
import { AuthGate } from "@/components/auth/AuthGate";
import { FullScreenNote } from "@/components/auth/AuthScreens";

function WorkspaceInner() {
  const { activeView, toastMessage, dataReady } = useCrm();

  return (
    <div className="flex h-screen overflow-hidden bg-[#FDFDFC] text-[#18181B]">
      {dataReady ? <Sidebar /> : <FullScreenNote>Cargando tu espacio…</FullScreenNote>}

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {dataReady && activeView === "inicio" && <InicioView />}
        {dataReady && activeView === "captacion" && <CaptacionView />}
        {dataReady && activeView === "clientes" && <ClientesView />}
        {dataReady && activeView === "proyectos" && <ProyectosView />}
        {dataReady && activeView === "mensajes" && <MensajesView />}
        {dataReady && activeView === "catalogo" && <CatalogoView />}
        {dataReady && activeView === "equipo" && <EquipoView />}
      </main>

      {dataReady && <CommandPalette />}

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg border border-[#27272A] bg-[#18181B] px-4 py-3 text-[14.5px] font-medium text-white shadow-lg">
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
