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

function WorkspaceInner() {
  const { activeView, toastMessage } = useCrm();

  return (
    <div className="flex h-screen overflow-hidden bg-[#FDFDFC] text-[#18181B]">
      <Sidebar />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {activeView === "inicio" && <InicioView />}
        {activeView === "captacion" && <CaptacionView />}
        {activeView === "clientes" && <ClientesView />}
        {activeView === "proyectos" && <ProyectosView />}
        {activeView === "mensajes" && <MensajesView />}
        {activeView === "catalogo" && <CatalogoView />}
      </main>

      <CommandPalette />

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
    <CrmProvider>
      <WorkspaceInner />
    </CrmProvider>
  );
}
