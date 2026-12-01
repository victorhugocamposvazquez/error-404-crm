"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import {
  CLIENT_HEALTH_META,
  CLIENT_STATUS_META,
  LEAD_STAGE_META,
  PROJECT_STATUS_META,
  SERVICE_TYPE_META,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
} from "@/lib/format";
import {
  ClientHealth,
  ClientStatus,
  LeadStage,
  ProjectStatus,
  ServiceType,
  TaskPriority,
  TaskStatus,
  TeamMember,
} from "@/types/crm";

/**
 * Restrained SaaS inline tag (no puffy pastel pills)
 */
export function ServiceTag({ type }: { type: ServiceType }) {
  const meta = SERVICE_TYPE_META[type];
  return (
    <span className="inline-flex items-center rounded-md border border-[#E5E5E0] bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#52525B]">
      {meta.label}
    </span>
  );
}

export function StageDot({ stage }: { stage: LeadStage }) {
  const meta = LEAD_STAGE_META[stage];
  return (
    <span className="inline-flex items-center gap-2 text-[14.5px] font-medium text-[#3F3F46]">
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
      <span>{meta.label}</span>
    </span>
  );
}

export function ProjectStatusDot({ status }: { status: ProjectStatus }) {
  const meta = PROJECT_STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-2 text-[14.5px] font-medium text-[#3F3F46]">
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
      <span>{meta.label}</span>
    </span>
  );
}

export function TaskStatusText({ status }: { status: TaskStatus }) {
  const meta = TASK_STATUS_META[status];
  return (
    <span className="text-[13.5px] font-medium text-[#71717A]">
      {meta.label}
    </span>
  );
}

export function PriorityDot({ priority }: { priority: TaskPriority }) {
  const dotColor =
    priority === "alta"
      ? "bg-[#DC2626]"
      : priority === "media"
      ? "bg-[#D97706]"
      : "bg-[#A1A1AA]";
  const meta = TASK_PRIORITY_META[priority];
  return (
    <span className="inline-flex items-center gap-1.5 text-[13.5px] text-[#52525B]">
      <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
      <span>{meta.label}</span>
    </span>
  );
}

export function ClientStatusText({ status }: { status: ClientStatus }) {
  const meta = CLIENT_STATUS_META[status];
  const dot =
    status === "activo"
      ? "bg-[#16A34A]"
      : status === "onboarding"
      ? "bg-[#2563EB]"
      : "bg-[#A1A1AA]";
  return (
    <span className="inline-flex items-center gap-2 text-[14px] font-medium text-[#3F3F46]">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      <span>{meta.label}</span>
    </span>
  );
}

export function HealthIndicator({ health }: { health: ClientHealth }) {
  const meta = CLIENT_HEALTH_META[health];
  return (
    <span className="inline-flex items-center gap-2 text-[14px] text-[#52525B]">
      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
      <span>{meta.label}</span>
    </span>
  );
}

export function MemberAvatar({
  member,
  size = "md",
}: {
  member?: TeamMember;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "sm"
      ? "h-7 w-7 text-[11.5px]"
      : size === "lg"
      ? "h-10 w-10 text-[14px]"
      : "h-8 w-8 text-[12.5px]";

  return (
    <div
      title={member?.name || "Sin asignar"}
      className={`${dims} inline-flex shrink-0 items-center justify-center rounded-full border border-[#E4E4E0] bg-[#F4F4F0] font-semibold text-[#18181B]`}
    >
      {member?.initials || "—"}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div
        className="fixed inset-0 bg-[#18181B]/30 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-[#E4E4E0] bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EAEAE6] px-6 py-5">
          <div>
            <h2 className="text-[19px] font-semibold text-[#18181B]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-[14.5px] text-[#71717A]">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-[#71717A] transition hover:bg-[#F4F4F0] hover:text-[#18181B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
