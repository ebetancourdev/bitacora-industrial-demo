import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  MinusCircle,
  Plus,
  Printer,
  Receipt,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { Database, OtPriority } from '../types/domain';
import {
  clientInvoiceBalance,
  clientInvoicePaid,
  clientInvoiceStatus,
  clientInvoiceTotal,
  clp,
  durationLabel,
  formatDateFull,
  formatDateShort,
} from '../utils/format';
import { ClientInvoiceBadge, ModalShell, OtTypeTag } from './ui';

export function ClientPortalView({
  db,
  activeTenantId,
  onCreatePortalRequest,
}: {
  db: Database;
  activeTenantId: string;
  onCreatePortalRequest: (p: {
    buildingId: string;
    title: string;
    prioridad: OtPriority;
    desc: string;
  }) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const buildings = useMemo(
    () =>
      isHolding
        ? db.buildings
        : db.buildings.filter((b) => b.tenantId === activeTenantId),
    [db.buildings, activeTenantId, isHolding],
  );
  const [buildingId, setBuildingId] = useState(buildings[0]?.id ?? db.buildings[0].id);
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);
  const [reqOpen, setReqOpen] = useState(false);
  const [rTitle, setRTitle] = useState('');
  const [rPri, setRPri] = useState<OtPriority>('P2');
  const [rDesc, setRDesc] = useState('');

  const building = buildings.find((b) => b.id === buildingId) ?? buildings[0];
  const tenant = db.tenants.find((t) => t.id === building?.tenantId);
  const ots = db.workOrders.filter((o) => o.buildingId === building?.id);
  const closed = ots.filter((o) => o.estado === 'cerrada');
  const upcoming = ots.filter((o) => o.estado !== 'cerrada' && o.fecha);
  const invoices = db.clientInvoices.filter(
    (ci) => ci.buildingId === building?.id && ci.base !== 'borrador',
  );

  const selectedVisit = selectedVisitId
    ? closed.find((o) => o.id === selectedVisitId) ?? null
    : null;
  const selectedAsset = selectedVisit
    ? db.assets.find((a) => a.id === selectedVisit.assetId)
    : undefined;
  const selectedTech = selectedVisit
    ? db.technicians.find((t) => t.id === selectedVisit.techId)
    : undefined;
  const selectedTech2 = selectedVisit?.tech2Id
    ? db.technicians.find((t) => t.id === selectedVisit.tech2Id)
    : undefined;
  const selectedInvoice = selectedVisit
    ? db.clientInvoices.find(
        (ci) => ci.base !== 'borrador' && ci.workOrderIds.includes(selectedVisit.id),
      ) ?? null
    : null;

  return (
    <div className="space-y-6 animate-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Experiencia de Transparencia para tus Clientes
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Portal <span className="italic text-[#B85A28]">cliente</span>
          </h1>
          <p className="text-sm text-[#6D6A63] mt-1">
            Vista exclusiva para tu mandante: intervención realizada, fecha, horas hombre utilizadas, factura asociada y estado de pago.
          </p>
        </div>
        <select
          value={building?.id ?? ''}
          onChange={(e) => {
            setBuildingId(e.target.value);
            setSelectedVisitId(null);
          }}
          className="px-3.5 py-2 rounded-xl bg-white border border-[#E2DBD0] text-xs font-semibold"
        >
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} · {b.client}
            </option>
          ))}
        </select>
      </div>

      {/* Editorial Client Portal Card */}
      <div className="card-work overflow-hidden">
        <div className="bg-[#13161A] text-[#F5F2EB] p-7 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="text-[10.5px] uppercase tracking-[0.18em] text-[#E29362] font-bold">
              {tenant?.name} · Portal de {building?.client}
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1.5">
              {building?.name}
            </h2>
            <p className="text-xs text-[#A9A69E] mt-1">
              {building?.comuna} · SLA P1: {building?.contract.slaP1} · Contrato vigente hasta{' '}
              {formatDateShort(building?.contract.hasta ?? null)}
            </p>
          </div>
          <button
            onClick={() => setReqOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C86D3B] hover:bg-[#D77A46] text-white text-xs font-semibold cursor-pointer self-start md:self-center"
          >
            <Plus className="w-4 h-4" /> Solicitar intervención
          </button>
        </div>

        <div className="p-6 sm:p-7 grid lg:grid-cols-3 gap-6">
          {/* Upcoming Visits */}
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold mb-3">
              <Calendar className="w-4 h-4 text-[#2A5C8F]" /> Próximas visitas
            </div>
            <div className="space-y-2.5">
              {upcoming.length === 0 ? (
                <div className="text-xs text-[#6D6A63]">Sin visitas agendadas por ahora.</div>
              ) : (
                upcoming.map((o) => (
                  <div key={o.id} className="p-3 rounded-xl border border-[#ECE7DC] bg-[#FAF8F3]">
                    <div className="text-xs font-semibold">{o.title}</div>
                    <div className="text-[11px] text-[#6D6A63] mt-0.5 font-mono-num">
                      {formatDateShort(o.fecha)} · {o.hora} h
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Completed Visit Reports — opens Client-Only Modal */}
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold mb-3">
              <CheckCircle2 className="w-4 h-4 text-[#1A7F5A]" /> Informes de visitas realizadas
            </div>
            <div className="space-y-2.5">
              {closed.length === 0 ? (
                <div className="text-xs text-[#6D6A63]">Sin informes emitidos todavía.</div>
              ) : (
                closed.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => setSelectedVisitId(o.id)}
                    className="w-full text-left p-3 rounded-xl border border-[#ECE7DC] bg-[#FAF8F3] hover:bg-white hover:border-[#1A7F5A]/50 transition flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{o.title}</div>
                      <div className="text-[11px] text-[#6D6A63] font-mono-num mt-0.5">
                        {formatDateShort(o.fecha)} · {o.hhReal ?? o.hhEst} h · Recibe: {o.recibidoPor ?? 'Administración'}
                      </div>
                    </div>
                    <FileText className="w-4 h-4 text-[#1A7F5A] flex-none" />
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Invoices */}
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold mb-3">
              <Receipt className="w-4 h-4 text-[#B85A28]" /> Facturas emitidas
            </div>
            <div className="space-y-2.5">
              {invoices.map((inv) => {
                const paid = clientInvoicePaid(inv);
                return (
                  <div
                    key={inv.id}
                    className="p-3 rounded-xl border border-[#ECE7DC] bg-[#FAF8F3] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-mono-num text-xs font-bold">{inv.folio}</div>
                      <div className="text-[11px] font-mono-num text-[#6D6A63]">
                        Total {clp(clientInvoiceTotal(inv))} · Vence {formatDateShort(inv.vence)}
                      </div>
                      {paid > 0 && (
                        <div className="text-[10.5px] font-mono-num text-[#1A7F5A] font-medium">
                          Pagado: {clp(paid)}
                        </div>
                      )}
                    </div>
                    <ClientInvoiceBadge status={clientInvoiceStatus(inv)} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Client-Only Visit Report Modal (strictly NO internal costs, suppliers, margins or benefits) */}
      <ModalShell
        open={selectedVisit !== null}
        onClose={() => setSelectedVisitId(null)}
        wide
        title={selectedVisit?.title ?? 'Informe de visita'}
        subtitle={
          selectedVisit
            ? `${selectedVisit.code} · ${building?.name ?? ''} (${building?.client ?? ''})`
            : undefined
        }
        icon={<FileText className="w-5 h-5 text-[#1A7F5A]" />}
      >
        {selectedVisit && (
          <div className="p-6 space-y-6">
            {/* Top summary badges */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-xs font-bold text-[#B85A28]">
                  {selectedVisit.code}
                </span>
                <OtTypeTag tipo={selectedVisit.tipo} />
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#E4F3EC] text-[#15694A]">
                  <CheckCircle2 className="w-3 h-3" /> Realizada
                </span>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Descargar / Imprimir PDF
              </button>
            </div>

            {/* Key Visit Info */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-white border border-[#E2DBD0] p-3.5">
                <div className="text-[10px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                  Fecha de visita
                </div>
                <div className="text-xs font-semibold mt-1">
                  {formatDateFull(selectedVisit.fecha)}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-[#E2DBD0] p-3.5">
                <div className="text-[10px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                  Horas hombre utilizadas
                </div>
                <div className="text-sm font-mono-num font-bold text-[#1E334A] mt-1">
                  {selectedVisit.hhReal ?? selectedVisit.hhEst} h
                </div>
                <div className="text-[10.5px] font-mono-num text-[#6D6A63]">
                  {selectedVisit.checkin ?? '—'} — {selectedVisit.checkout ?? '—'} (
                  {durationLabel(selectedVisit.checkin, selectedVisit.checkout)})
                </div>
              </div>
              <div className="rounded-xl bg-white border border-[#E2DBD0] p-3.5">
                <div className="text-[10px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                  Activo intervenido
                </div>
                <div className="text-xs font-semibold mt-1">
                  {selectedAsset?.name ?? 'Equipo general'}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-[#E2DBD0] p-3.5">
                <div className="text-[10px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                  Equipo técnico
                </div>
                <div className="text-xs font-semibold mt-1">
                  {selectedTech?.name ?? 'Técnico asignado'}
                  {selectedTech2 ? ` + ${selectedTech2.name}` : ''}
                </div>
                <div className="text-[10.5px] text-[#6D6A63] inline-flex items-center gap-1 mt-0.5">
                  <Camera className="w-3 h-3" /> {selectedVisit.fotos} fotos
                </div>
              </div>
            </div>

            {/* Intervention Performed */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-white border border-[#E2DBD0] p-4">
                <div className="text-[10.5px] uppercase tracking-[0.1em] font-bold text-[#6D6A63] mb-1.5">
                  Diagnóstico técnico
                </div>
                <p className="text-[13px] text-[#17191C] leading-relaxed">
                  {selectedVisit.diagnostico ?? selectedVisit.desc}
                </p>
              </div>
              <div className="rounded-xl bg-white border border-[#E2DBD0] p-4">
                <div className="text-[10.5px] uppercase tracking-[0.1em] font-bold text-[#6D6A63] mb-1.5">
                  Intervención realizada
                </div>
                <p className="text-[13px] text-[#17191C] leading-relaxed">
                  {selectedVisit.trabajoRealizado ?? selectedVisit.desc}
                </p>
              </div>
            </div>

            {selectedVisit.observaciones && (
              <div className="rounded-xl border border-[#EED3A1] bg-[#FBF0DC]/60 px-4 py-3 text-xs text-[#7D4A07]">
                <strong>Observaciones:</strong> {selectedVisit.observaciones}
              </div>
            )}

            {/* Associated Sales Invoice & Payment Status (Client View Only) */}
            <div className="rounded-xl bg-white border border-[#E2DBD0] p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Receipt className="w-4 h-4 text-[#B85A28]" />
                  Factura asociada y estado de pago
                </div>
                {selectedInvoice ? (
                  <ClientInvoiceBadge status={clientInvoiceStatus(selectedInvoice)} />
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECEEF1] text-[#5B6472]">
                    En proceso de facturación
                  </span>
                )}
              </div>

              {selectedInvoice ? (
                <div className="grid sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#FAF8F3]">
                    <div className="text-[#6D6A63]">Folio factura</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">
                      {selectedInvoice.folio}
                    </div>
                    <div className="text-[10.5px] text-[#6D6A63]">
                      Emisión {formatDateShort(selectedInvoice.emision)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF8F3]">
                    <div className="text-[#6D6A63]">Total facturado (c/IVA)</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">
                      {clp(clientInvoiceTotal(selectedInvoice))}
                    </div>
                    <div className="text-[10.5px] text-[#6D6A63]">
                      Vence {formatDateShort(selectedInvoice.vence)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#E4F3EC]/60">
                    <div className="text-[#15694A]">Monto pagado</div>
                    <div className="font-mono-num font-bold text-sm text-[#15694A] mt-0.5">
                      {clp(clientInvoicePaid(selectedInvoice))}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF8F3]">
                    <div className="text-[#6D6A63]">Saldo pendiente</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">
                      {clp(clientInvoiceBalance(selectedInvoice))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#FAF8F3]">
                    <div className="text-[#6D6A63]">Valor servicio (neto)</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">
                      {clp(selectedVisit.presupuestoIngreso)}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF8F3]">
                    <div className="text-[#6D6A63]">Total estimado (c/IVA)</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">
                      {clp(Math.round(selectedVisit.presupuestoIngreso * 1.19))}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#FAF8F3]">
                    <div className="text-[#6D6A63]">Pagado</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">$0</div>
                  </div>
                </div>
              )}
            </div>

            {/* Read-only Checklist */}
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold mb-2.5">
                <ClipboardCheck className="w-4 h-4 text-[#1A7F5A]" />
                Pauta de verificación ejecutada
              </div>
              <div className="rounded-xl border border-[#E2DBD0] bg-white divide-y divide-[#ECE7DC] overflow-hidden">
                {selectedVisit.checklist.map((item, idx) => (
                  <div
                    key={idx}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      {item.st === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1A7F5A] flex-none" />
                      ) : item.st === 'fail' ? (
                        <XCircle className="w-4 h-4 text-[#C43E3E] flex-none" />
                      ) : (
                        <MinusCircle className="w-4 h-4 text-[#6B7280] flex-none" />
                      )}
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#6D6A63]">
                      {item.st === 'ok'
                        ? 'Conforme'
                        : item.st === 'fail'
                          ? 'Observado'
                          : 'No aplica'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Reception */}
            <div className="rounded-xl border border-[#E2DBD0] bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#E4F3EC] text-[#15694A] flex items-center justify-center flex-none">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.1em] font-bold text-[#6D6A63]">
                    Recepción conforme
                  </div>
                  <div className="text-sm font-semibold">
                    {selectedVisit.recibidoPor ?? 'Administración en sitio'}
                  </div>
                  <div className="text-xs text-[#6D6A63]">
                    {selectedVisit.cargoReceptor ?? 'Responsable de edificio'}
                  </div>
                </div>
              </div>
              {selectedVisit.firmaDataUrl ? (
                <img
                  src={selectedVisit.firmaDataUrl}
                  alt="Firma conforme cliente"
                  className="h-12 w-36 object-contain border border-[#E2DBD0] rounded-lg px-2 bg-[#FAF8F3]"
                />
              ) : (
                <span className="text-[11px] font-mono-num text-[#1A7F5A] bg-[#E4F3EC] px-3 py-1.5 rounded-lg font-semibold">
                  Firma registrada
                </span>
              )}
            </div>
          </div>
        )}
      </ModalShell>

      <ModalShell
        open={reqOpen}
        onClose={() => setReqOpen(false)}
        title="Nueva solicitud de cliente"
        subtitle={`Se creará una orden correctiva en ${building?.name ?? ''}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!building || !rTitle.trim()) return;
            onCreatePortalRequest({
              buildingId: building.id,
              title: rTitle.trim(),
              prioridad: rPri,
              desc: rDesc.trim(),
            });
            setRTitle('');
            setRDesc('');
            setReqOpen(false);
          }}
          className="p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">¿Qué problema o requerimiento reportas?</label>
            <input
              required
              value={rTitle}
              onChange={(e) => setRTitle(e.target.value)}
              placeholder="Ej: Filtración de agua en bandeja piso 4"
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Prioridad estimada</label>
            <select
              value={rPri}
              onChange={(e) => setRPri(e.target.value as OtPriority)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            >
              <option value="P1">P1 · Emergencia crítica</option>
              <option value="P2">P2 · Alta prioridad</option>
              <option value="P3">P3 · Normal</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Detalle adicional</label>
            <textarea
              rows={3}
              value={rDesc}
              onChange={(e) => setRDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReqOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer"
            >
              Enviar solicitud
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
