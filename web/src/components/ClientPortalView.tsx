import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, FileText, Plus, Receipt } from 'lucide-react';
import type { Database, OtPriority } from '../types/domain';
import { clientInvoiceStatus, clientInvoiceTotal, clp, formatDateShort } from '../utils/format';
import { ClientInvoiceBadge, ModalShell } from './ui';

export function ClientPortalView({
  db,
  activeTenantId,
  onOpenOt,
  onCreatePortalRequest,
}: {
  db: Database;
  activeTenantId: string;
  onOpenOt: (id: string) => void;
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
            Vista de solo lectura que ve tu mandante: sin costos internos ni márgenes, con descarga de informes y creación de solicitudes.
          </p>
        </div>
        <select
          value={building?.id ?? ''}
          onChange={(e) => setBuildingId(e.target.value)}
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

          {/* Completed Visit Reports */}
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
                    onClick={() => onOpenOt(o.id)}
                    className="w-full text-left p-3 rounded-xl border border-[#ECE7DC] bg-[#FAF8F3] hover:bg-white flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{o.title}</div>
                      <div className="text-[11px] text-[#6D6A63] font-mono-num">
                        {formatDateShort(o.fecha)} · Recibe: {o.recibidoPor ?? 'Administración'}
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
              {invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="p-3 rounded-xl border border-[#ECE7DC] bg-[#FAF8F3] flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-mono-num text-xs font-bold">{inv.folio}</div>
                    <div className="text-[11px] font-mono-num text-[#6D6A63]">
                      {clp(clientInvoiceTotal(inv))} · Vence {formatDateShort(inv.vence)}
                    </div>
                  </div>
                  <ClientInvoiceBadge status={clientInvoiceStatus(inv)} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ModalShell
        open={reqOpen}
        onClose={() => setReqOpen(false)}
        title="Nueva solicitud de cliente"
        subtitle={`Se creará una orden correctiva real en ${building?.name ?? ''}`}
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
