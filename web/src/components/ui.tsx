import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type {
  ClientCategory,
  CorrectiveStage,
  DerivedOtStatus,
  OtPriority,
  OtType,
  SupplierDocType,
} from '../types/domain';
import { correctiveStageMeta, type ClientInvoiceStatus } from '../utils/format';

export const OT_STATUS_META: Record<
  DerivedOtStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  programada: { label: 'Programada', bg: 'bg-[#ECEEF1]', text: 'text-[#4B5563]', dot: 'bg-[#6B7280]' },
  'en-curso': { label: 'En curso', bg: 'bg-[#E8F0F8]', text: 'text-[#2A5C8F]', dot: 'bg-[#2A5C8F]' },
  'en-espera': { label: 'En espera', bg: 'bg-[#FBF0DC]', text: 'text-[#A6650D]', dot: 'bg-[#C67A13]' },
  cerrada: { label: 'Cerrada', bg: 'bg-[#E4F3EC]', text: 'text-[#15694A]', dot: 'bg-[#1A7F5A]' },
  vencida: { label: 'Vencida', bg: 'bg-[#FBEAEA]', text: 'text-[#A73131]', dot: 'bg-[#C43E3E]' },
};

export function OtStatusBadge({ status }: { status: DerivedOtStatus }) {
  const meta = OT_STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${meta.bg} ${meta.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: OtPriority }) {
  const styles: Record<OtPriority, string> = {
    P1: 'bg-[#C43E3E] text-white',
    P2: 'bg-[#FBF0DC] text-[#A6650D] border border-[#EED3A1]',
    P3: 'bg-[#E8F0F8] text-[#2A5C8F]',
    P4: 'bg-[#ECEEF1] text-[#5B6472]',
  };
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-num tracking-wide ${styles[priority]}`}>
      {priority}
    </span>
  );
}

export function OtTypeTag({ tipo }: { tipo: OtType }) {
  return (
    <span
      className={`text-[10px] font-bold uppercase tracking-[0.08em] ${
        tipo === 'preventiva' ? 'text-[#2A5C8F]' : 'text-[#B85A28]'
      }`}
    >
      {tipo === 'preventiva' ? 'Preventiva' : 'Correctiva'}
    </span>
  );
}

export function ClientInvoiceBadge({ status }: { status: ClientInvoiceStatus }) {
  const meta: Record<ClientInvoiceStatus, { label: string; cls: string }> = {
    emitida: { label: 'Emitida', cls: 'bg-[#E8F0F8] text-[#2A5C8F]' },
    parcial: { label: 'Parcial', cls: 'bg-[#FBF0DC] text-[#A6650D]' },
    vencida: { label: 'Vencida', cls: 'bg-[#FBEAEA] text-[#A73131]' },
    pagada: { label: 'Pagada', cls: 'bg-[#E4F3EC] text-[#15694A]' },
    borrador: { label: 'Borrador', cls: 'bg-[#ECEEF1] text-[#5B6472]' },
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${meta[status].cls}`}>
      {meta[status].label}
    </span>
  );
}

export function SupplierDocTypeLabel(tipo: SupplierDocType): string {
  if (tipo === 'factura_compra') return 'Factura compra';
  if (tipo === 'boleta_terreno') return 'Boleta terreno';
  return 'Subcontrato';
}

export function MarginBadge({ margin, target }: { margin: number; target: number }) {
  const healthy = margin >= target;
  const critical = margin < target - 10;
  const cls = healthy
    ? 'bg-[#E4F3EC] text-[#15694A]'
    : critical
      ? 'bg-[#FBEAEA] text-[#A73131]'
      : 'bg-[#FBF0DC] text-[#A6650D]';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold font-mono-num whitespace-nowrap ${cls}`}>
      {Math.round(margin)}%
    </span>
  );
}

export function TenantBadge({ name, accent }: { name: string; accent: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold border whitespace-nowrap"
      style={{
        borderColor: `${accent}35`,
        backgroundColor: `${accent}12`,
        color: accent,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: accent }} />
      {name}
    </span>
  );
}

export function ClientCategoryBadge({ category }: { category: ClientCategory }) {
  const isMp = category === 'mercado_publico';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap ${
        isMp
          ? 'bg-[#E8F0F8] text-[#1E4B7A] border border-[#BFD3EA]'
          : 'bg-[#F4F0E8] text-[#5C4B38] border border-[#E2DBD0]'
      }`}
    >
      {isMp ? 'Mercado Público' : 'Condominio'}
    </span>
  );
}

export function CorrectiveStageBadge({ stage }: { stage?: CorrectiveStage }) {
  const meta = correctiveStageMeta(stage);
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap ${meta.bg} ${meta.text}`}>
      {meta.label}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  accent = '#B85A28',
  badge,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="card-work relative overflow-hidden p-4 pl-5 animate-rise">
      <div
        className="absolute left-0 top-0 bottom-0 w-[3px]"
        style={{ backgroundColor: accent }}
      />
      <div className="text-[10.5px] font-bold uppercase tracking-[0.11em] text-[#6D6A63]">
        {label}
      </div>
      <div className="mt-1.5 text-[18px] xl:text-[20px] font-bold font-mono-num text-[#17191C] tracking-tight leading-tight whitespace-nowrap">
        {value}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[11.5px] text-[#6D6A63]">
        <span className="truncate">{sub}</span>
        {badge}
      </div>
    </div>
  );
}

export function ModalShell({
  open,
  onClose,
  title,
  subtitle,
  icon,
  wide = false,
  dark = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  wide?: boolean;
  dark?: boolean;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0E1012]/65 backdrop-blur-xs animate-fade no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${wide ? 'max-w-4xl' : 'max-w-xl'} max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
          dark
            ? 'bg-[#15181C] border-white/12 text-[#F5F2EB]'
            : 'bg-[#F6F3EC] border-[#E2DBD0] text-[#17191C]'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-3 px-5 py-4 border-b ${
            dark ? 'border-white/10 bg-[#1B1F25]' : 'border-[#E2DBD0] bg-white'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {icon}
            <div className="min-w-0">
              <h3 className="font-serif-editorial text-xl font-medium leading-tight truncate">
                {title}
              </h3>
              {subtitle && (
                <p className={`text-xs truncate ${dark ? 'text-[#9B9890]' : 'text-[#6D6A63]'}`}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition ${
              dark
                ? 'hover:bg-white/10 text-[#9B9890] hover:text-white'
                : 'hover:bg-[#EFECE4] text-[#6D6A63] hover:text-[#17191C]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto scroll-thin flex-1">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
