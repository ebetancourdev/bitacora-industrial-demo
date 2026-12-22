import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  MinusCircle,
  ScanLine,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import type { Database, OtStatus, PlanId } from '../types/domain';
import {
  clp,
  computeOtFinancials,
  derivedStatus,
  formatDateFull,
} from '../utils/format';
import {
  MarginBadge,
  OtStatusBadge,
  OtTypeTag,
  PriorityBadge,
  SupplierDocTypeLabel,
  TenantBadge,
} from './ui';

export function OtDrawer({
  db,
  otId,
  previewPlan,
  onClose,
  onUpdateStatus,
  onToggleChecklist,
  onOpenOcrForOt,
  onApplyAdditional,
  onCreateClientInvoice,
}: {
  db: Database;
  otId: string | null;
  previewPlan: PlanId;
  onClose: () => void;
  onUpdateStatus: (otId: string, estado: OtStatus) => void;
  onToggleChecklist: (otId: string, idx: number) => void;
  onOpenOcrForOt: (otId: string) => void;
  onApplyAdditional: (otId: string, additional: number) => void;
  onCreateClientInvoice: (otIds: string[]) => void;
}) {
  useEffect(() => {
    if (!otId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [otId, onClose]);

  if (!otId) return null;
  const ot = db.workOrders.find((o) => o.id === otId);
  if (!ot) return null;

  const building = db.buildings.find((b) => b.id === ot.buildingId);
  const asset = db.assets.find((a) => a.id === ot.assetId);
  const tech = db.technicians.find((t) => t.id === ot.techId);
  const tech2 = ot.tech2Id ? db.technicians.find((t) => t.id === ot.tech2Id) : undefined;
  const tenant = db.tenants.find((t) => t.id === ot.tenantId);
  const fin = computeOtFinancials(db, ot);
  const isAiPlan = previewPlan === 'ia';
  const suggestedAdjustment =
    fin.adicionalSugerido > 0
      ? fin.adicionalSugerido
      : Math.max(0, fin.desviacionCosto);

  const steps: { id: OtStatus; label: string }[] = [
    { id: 'programada', label: 'Programada' },
    { id: 'en-curso', label: 'En curso' },
    { id: 'en-espera', label: 'En espera' },
    { id: 'cerrada', label: 'Cerrada' },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex justify-end bg-[#0E1012]/55 backdrop-blur-[2px] animate-fade no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-[540px] h-full bg-[#F6F3EC] border-l border-[#E2DBD0] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-5 bg-white border-b border-[#E2DBD0]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-xs font-bold text-[#B85A28]">
                {ot.code}
              </span>
              <OtTypeTag tipo={ot.tipo} />
              <PriorityBadge priority={ot.prioridad} />
              <OtStatusBadge status={derivedStatus(ot)} />
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar panel"
              className="w-8 h-8 rounded-lg hover:bg-[#EFECE4] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <h2 className="font-serif-editorial text-2xl font-medium mt-2 leading-tight">
            {ot.title}
          </h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6D6A63] mt-1">
            <span>{building?.name}</span>
            {tenant && <TenantBadge name={tenant.shortName} accent={tenant.accent} />}
          </div>

          <div className="grid grid-cols-4 gap-1.5 mt-4">
            {steps.map((s) => (
              <button
                key={s.id}
                onClick={() => onUpdateStatus(ot.id, s.id)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  ot.estado === s.id
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#5B6472] border-[#E2DBD0] hover:border-[#B85A28]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto scroll-thin p-5 space-y-5">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
              <div className="text-[10px] uppercase font-bold text-[#6D6A63]">Fecha</div>
              <div className="font-semibold mt-0.5">{formatDateFull(ot.fecha)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
              <div className="text-[10px] uppercase font-bold text-[#6D6A63]">Activo</div>
              <div className="font-semibold mt-0.5">{asset?.name}</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
              <div className="text-[10px] uppercase font-bold text-[#6D6A63]">Técnico(s)</div>
              <div className="font-semibold mt-0.5">
                {tech?.name}
                {tech2 ? ` + ${tech2.name}` : ''}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
              <div className="text-[10px] uppercase font-bold text-[#6D6A63]">Horario</div>
              <div className="font-mono-num font-semibold mt-0.5">
                {ot.checkin ? `${ot.checkin} — ${ot.checkout ?? 'en terreno'}` : 'Sin iniciar'}
              </div>
            </div>
          </div>

          <p className="text-[13px] text-[#3B3E45] leading-relaxed">{ot.desc}</p>

          {(ot.diagnostico || ot.trabajoRealizado || ot.observaciones) && (
            <div className="rounded-xl bg-white border border-[#E2DBD0] p-4 space-y-2.5 text-xs">
              {ot.diagnostico && (
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#6D6A63] block">
                    Diagnóstico técnico
                  </span>
                  <p className="text-[#17191C] mt-0.5 leading-relaxed">{ot.diagnostico}</p>
                </div>
              )}
              {ot.trabajoRealizado && (
                <div className="pt-2 border-t border-[#ECE7DC]">
                  <span className="text-[10px] uppercase font-bold text-[#6D6A63] block">
                    Trabajo realizado
                  </span>
                  <p className="text-[#17191C] mt-0.5 leading-relaxed">{ot.trabajoRealizado}</p>
                </div>
              )}
              {ot.observaciones && (
                <div className="pt-2 border-t border-[#ECE7DC]">
                  <span className="text-[10px] uppercase font-bold text-[#6D6A63] block">
                    Observaciones
                  </span>
                  <p className="text-[#7D4A07] mt-0.5 leading-relaxed">{ot.observaciones}</p>
                </div>
              )}
            </div>
          )}

          {/* Financial Dossier (Internal Office View Only) */}
          <div className="rounded-xl bg-white border border-[#E2DBD0] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-sm">Consolidación financiera (uso interno)</h3>
              <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6D6A63]">Horas hombre ({fin.hhEfectivas} h)</span>
                <span className="font-mono-num">{clp(fin.costoHH)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6D6A63]">Facturas proveedor y subcontratos</span>
                <span className="font-mono-num">{clp(fin.facturasCompra + fin.subcontratos)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6D6A63]">Boletas en terreno</span>
                <span className="font-mono-num">{clp(fin.boletasTerreno)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#ECE7DC] font-semibold">
                <span>Costo total</span>
                <span className="font-mono-num">{clp(fin.costoTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6D6A63]">Ingreso pactado neto</span>
                <span className="font-mono-num font-semibold text-[#1E334A]">
                  {clp(fin.ingresoNeto)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1">
                <span>Beneficio neto</span>
                <span
                  className={`font-mono-num ${
                    fin.beneficioNeto >= 0 ? 'text-[#1A7F5A]' : 'text-[#C43E3E]'
                  }`}
                >
                  {clp(fin.beneficioNeto)}
                </span>
              </div>
            </div>

            {/* Linked supplier invoices */}
            {fin.docsCompra.length > 0 && (
              <div className="pt-3 border-t border-[#ECE7DC] space-y-1.5">
                <div className="text-[10.5px] uppercase font-bold text-[#6D6A63]">
                  Documentos imputados ({fin.docsCompra.length})
                </div>
                {fin.docsCompra.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between text-xs bg-[#FAF8F3] px-2.5 py-1.5 rounded-lg"
                  >
                    <div className="truncate pr-2">
                      <span className="font-mono-num font-bold mr-1">{doc.folio}</span>
                      <span className="text-[#6D6A63]">
                        {SupplierDocTypeLabel(doc.tipo)} · {doc.proveedor}
                      </span>
                    </div>
                    <span className="font-mono-num font-semibold flex-none">{clp(doc.neto)}</span>
                  </div>
                ))}
              </div>
            )}

            {fin.enRiesgo && (
              <div className="p-3 rounded-lg bg-[#FBEAEA] text-[#A73131] text-xs space-y-2">
                <div>
                  <strong>{isAiPlan ? 'Alerta IA:' : 'Desviación detectada:'}</strong>{' '}
                  {fin.causaRiesgo}.
                </div>
                {suggestedAdjustment > 0 && (
                  <button
                    onClick={() => onApplyAdditional(ot.id, suggestedAdjustment)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A7F5A] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <TrendingUp className="w-3 h-3" />
                    {fin.adicionalSugerido > 0
                      ? `Aplicar adicional sugerido (+${clp(suggestedAdjustment)})`
                      : `Recotizar sobrecosto (+${clp(suggestedAdjustment)})`}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Interactive Checklist */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ClipboardCheck className="w-4 h-4 text-[#1A7F5A]" />
              <h3 className="font-semibold text-sm">Checklist de terreno</h3>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DBD0] divide-y divide-[#ECE7DC] overflow-hidden">
              {ot.checklist.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => onToggleChecklist(ot.id, idx)}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF8F3] flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    {item.st === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#1A7F5A]" />
                    ) : item.st === 'fail' ? (
                      <XCircle className="w-4 h-4 text-[#C43E3E]" />
                    ) : (
                      <MinusCircle className="w-4 h-4 text-[#9B9890]" />
                    )}
                    <span>{item.label}</span>
                  </div>
                  <span className="text-[10.5px] text-[#6D6A63]">
                    {item.st === 'ok'
                      ? 'Conforme'
                      : item.st === 'fail'
                        ? 'Observado'
                        : item.st === 'na'
                          ? 'No aplica'
                          : 'Tocar'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        {(isAiPlan || (ot.estado === 'cerrada' && !fin.facturaVenta)) && (
          <div className="p-4 bg-white border-t border-[#E2DBD0] flex flex-wrap gap-2">
            {isAiPlan && (
              <button
                onClick={() => onOpenOcrForOt(ot.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" /> Escanear Factura IA
              </button>
            )}
            {ot.estado === 'cerrada' && !fin.facturaVenta && (
              <button
                onClick={() => onCreateClientInvoice([ot.id])}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#1E334A] text-white text-xs font-semibold cursor-pointer"
              >
                Facturar OT
              </button>
            )}
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}
