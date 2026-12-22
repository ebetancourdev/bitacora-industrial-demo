import React, { useMemo, useState } from 'react';
import { CalendarCheck, Check, Download, Receipt, ScanLine } from 'lucide-react';
import type { CorrectiveStage, Database, PlanId } from '../types/domain';
import {
  clientInvoiceBalance,
  clientInvoicePaid,
  clientInvoiceStatus,
  clientInvoiceTotal,
  clp,
  CORRECTIVE_STAGES,
  daysOverdue,
  exportCsv,
  formatDateShort,
} from '../utils/format';
import {
  ClientCategoryBadge,
  ClientInvoiceBadge,
  CorrectiveStageBadge,
  KpiCard,
  ModalShell,
  OtTypeTag,
  SupplierDocTypeLabel,
  TenantBadge,
} from './ui';

export function BillingView({
  db,
  activeTenantId,
  previewPlan,
  onOpenOt,
  onOpenOcr,
  onCreateClientInvoice,
  onRecordPayment,
  onToggleSupplierPaid,
  onUpdateCorrectiveStage,
  onToggleSecretaryDelivery,
}: {
  db: Database;
  activeTenantId: string;
  previewPlan: PlanId;
  onOpenOt: (id: string) => void;
  onOpenOcr: () => void;
  onCreateClientInvoice: (otIds: string[]) => void;
  onRecordPayment: (invoiceId: string, monto: number) => void;
  onToggleSupplierPaid: (id: string) => void;
  onUpdateCorrectiveStage: (otId: string, stage: CorrectiveStage) => void;
  onToggleSecretaryDelivery: (otId: string) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const isAiPlan = previewPlan === 'full';
  const [tab, setTab] = useState<'corte15' | 'correctivas' | 'venta' | 'compra'>('corte15');
  const [stageFilter, setStageFilter] = useState<'todas' | CorrectiveStage>('todas');
  const [agingFilter, setAgingFilter] = useState<'todas' | 'aldia' | '1-30' | '31-60' | '+60' | 'pagada'>('todas');
  const [payModalId, setPayModalId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');

  const scopedOts = useMemo(
    () =>
      isHolding
        ? db.workOrders
        : db.workOrders.filter((o) => o.tenantId === activeTenantId),
    [db.workOrders, activeTenantId, isHolding],
  );

  const scopedSales = useMemo(
    () =>
      isHolding
        ? db.clientInvoices
        : db.clientInvoices.filter((ci) => ci.tenantId === activeTenantId),
    [db.clientInvoices, activeTenantId, isHolding],
  );

  const scopedPurchases = useMemo(
    () =>
      isHolding
        ? db.supplierInvoices
        : db.supplierInvoices.filter((si) => si.tenantId === activeTenantId),
    [db.supplierInvoices, activeTenantId, isHolding],
  );

  const preventiveReady = scopedOts.filter((o) => o.tipo === 'preventiva' && o.estado === 'cerrada');
  const correctiveOts = scopedOts.filter((o) => o.tipo === 'correctiva');
  const filteredCorrectives = correctiveOts.filter((o) =>
    stageFilter === 'todas' ? true : (o.correctiveStage ?? 'detectada') === stageFilter,
  );
  const corte15Ots = scopedOts.filter((o) => o.estado === 'cerrada');
  const deliveredCount = corte15Ots.filter((o) => o.deliveredToSecretary).length;
  const pendingSecCount = corte15Ots.length - deliveredCount;

  const unbilledClosedOts = useMemo(
    () =>
      scopedOts.filter(
        (o) =>
          o.estado === 'cerrada' &&
          !db.clientInvoices.some((ci) => ci.workOrderIds.includes(o.id)),
      ),
    [scopedOts, db.clientInvoices],
  );

  const aging = useMemo(() => {
    const b = { aldia: 0, '1-30': 0, '31-60': 0, '+60': 0 };
    scopedSales.forEach((inv) => {
      const st = clientInvoiceStatus(inv);
      if (st === 'pagada' || st === 'borrador') return;
      const sal = clientInvoiceBalance(inv);
      const od = daysOverdue(inv.vence);
      if (od <= 0) b.aldia += sal;
      else if (od <= 30) b['1-30'] += sal;
      else if (od <= 60) b['31-60'] += sal;
      else b['+60'] += sal;
    });
    return b;
  }, [scopedSales]);

  const totalPorCobrar = aging.aldia + aging['1-30'] + aging['31-60'] + aging['+60'];
  const totalVencido = aging['1-30'] + aging['31-60'] + aging['+60'];
  const totalCobrado = scopedSales.reduce((s, inv) => s + clientInvoicePaid(inv), 0);

  const filteredSales = scopedSales.filter((inv) => {
    if (agingFilter === 'todas') return true;
    const st = clientInvoiceStatus(inv);
    if (agingFilter === 'pagada') return st === 'pagada';
    if (st === 'pagada' || st === 'borrador') return false;
    const od = daysOverdue(inv.vence);
    if (agingFilter === 'aldia') return od <= 0;
    if (agingFilter === '1-30') return od > 0 && od <= 30;
    if (agingFilter === '31-60') return od > 30 && od <= 60;
    return od > 60;
  });

  const payTarget = payModalId ? db.clientInvoices.find((i) => i.id === payModalId) : null;

  const exportCorte15 = () => {
    exportCsv('nomina-corte-dia-15-secretaria.csv', [
      ['OT', 'Tipo', 'Cliente', 'Categoria', 'Detalle', 'Neto CLP', 'Estado Correctiva', 'Facturada', 'Entregado a Secretaria'],
      ...corte15Ots.map((o) => {
        const b = db.buildings.find((x) => x.id === o.buildingId);
        return [
          o.code,
          o.tipo,
          b?.name ?? '',
          b?.clientCategory ?? '',
          o.title,
          o.presupuestoIngreso,
          o.correctiveStage ?? 'n/a',
          o.facturada ? 'SI' : 'NO',
          o.deliveredToSecretary ? 'SI' : 'PENDIENTE',
        ];
      }),
    ]);
  };

  return (
    <div className="space-y-6 animate-fade">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Facturación Diferenciada · Entrega Cada Día 15
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Facturación y <span className="italic text-[#B85A28]">Corte Día 15</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportCorte15}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Nómina Corte 15 CSV
          </button>
          {isAiPlan && (
            <button
              onClick={onOpenOcr}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B85A28] text-white text-xs font-semibold cursor-pointer"
            >
              <ScanLine className="w-3.5 h-3.5" /> Cargar factura OCR IA
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#E2DBD0] overflow-x-auto">
        {[
          ['corte15', `Corte Día 15 (${corte15Ots.length})`],
          ['correctivas', `Control Correctivas (${correctiveOts.length})`],
          ['venta', `Facturas Venta (${scopedSales.length})`],
          ['compra', `Compras / Boletas / Créditos (${scopedPurchases.length})`],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k as typeof tab)}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition cursor-pointer ${
              tab === k
                ? 'border-[#B85A28] text-[#B85A28]'
                : 'border-transparent text-[#6D6A63] hover:text-[#17191C]'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {/* CORTE DIA 15 TAB */}
      {tab === 'corte15' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Preventivas listas"
              value={String(preventiveReady.length)}
              sub="Flujo directo a factura"
              accent="#2A5C8F"
            />
            <KpiCard
              label="Correctivas en pipeline"
              value={String(correctiveOts.length)}
              sub="Control estricto por estado"
              accent="#B85A28"
            />
            <KpiCard
              label="Entregadas a secretaría"
              value={`${deliveredCount} / ${corte15Ots.length}`}
              sub="Nómina Corte Día 15"
              accent="#1A7F5A"
            />
            <KpiCard
              label="Pendientes entrega día 15"
              value={String(pendingSecCount)}
              sub={clp(corte15Ots.filter((o) => !o.deliveredToSecretary).reduce((s, o) => s + o.presupuestoIngreso, 0))}
              accent={pendingSecCount > 0 ? '#C43E3E' : '#1A7F5A'}
            />
          </div>

          <div className="rounded-2xl border border-[#EED3A1] bg-[#FBF0DC]/65 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#7D4A07]">
            <div className="flex items-start gap-2.5">
              <CalendarCheck className="w-5 h-5 flex-none mt-0.5 text-[#A6650D]" />
              <div>
                <strong>Recordatorio Corte Día 15:</strong> Cada 15 del mes debes entregar esta nómina ordenada a la secretaría. Las mantenciones <strong>preventivas</strong> terminadas pasan directo a factura; las <strong>correctivas</strong> muestran su etapa exacta para no perder ningún cobro.
              </div>
            </div>
            <button
              onClick={exportCorte15}
              className="px-3.5 py-2 rounded-lg bg-[#17191C] text-white font-semibold cursor-pointer whitespace-nowrap"
            >
              Exportar para secretaría
            </button>
          </div>

          <div className="card-work overflow-x-auto">
            <table className="w-full text-[13px] min-w-[860px]">
              <thead>
                <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                  <th className="py-3 px-4">OT</th>
                  <th className="py-3 px-3">Tipo</th>
                  <th className="py-3 px-3">Cliente / Trabajo</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 px-3 text-right">Neto CLP</th>
                  <th className="py-3 px-3 text-center">Facturación</th>
                  <th className="py-3 px-4 text-center">Entrega día 15 (Secretaría)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {corte15Ots.map((ot) => {
                  const b = db.buildings.find((x) => x.id === ot.buildingId);
                  return (
                    <tr key={ot.id} className="hover:bg-[#FAF8F3]">
                      <td className="py-3 px-4">
                        <button
                          onClick={() => onOpenOt(ot.id)}
                          className="font-mono-num text-xs font-bold text-[#B85A28] hover:underline cursor-pointer"
                        >
                          {ot.code}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <OtTypeTag tipo={ot.tipo} />
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[#17191C]">{ot.title}</div>
                        <div className="flex items-center gap-2 text-[11px] text-[#6D6A63] mt-0.5">
                          <span>{b?.name}</span>
                          {b && <ClientCategoryBadge category={b.clientCategory} />}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {ot.tipo === 'correctiva' ? (
                          <CorrectiveStageBadge stage={ot.correctiveStage} />
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-[#E8F0F8] text-[#1E4B7A] text-[10.5px] font-bold">
                            Directa a facturar
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold">
                        {clp(ot.presupuestoIngreso)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {ot.facturada ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#E4F3EC] text-[#15694A] text-[10.5px] font-bold">
                            Facturada
                          </span>
                        ) : (
                          <button
                            onClick={() => onCreateClientInvoice([ot.id])}
                            className="px-2.5 py-1 rounded-lg bg-[#1E334A] text-white text-[10.5px] font-semibold cursor-pointer"
                          >
                            Emitir FV
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => onToggleSecretaryDelivery(ot.id)}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                            ot.deliveredToSecretary
                              ? 'bg-[#E4F3EC] text-[#15694A]'
                              : 'bg-[#FBEAEA] text-[#A73131]'
                          }`}
                        >
                          {ot.deliveredToSecretary ? (
                            <>
                              <Check className="w-3 h-3" /> Entregada
                            </>
                          ) : (
                            'Pendiente'
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CONTROL DE CORRECTIVAS */}
      {tab === 'correctivas' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setStageFilter('todas')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                stageFilter === 'todas' ? 'bg-[#17191C] text-white border-[#17191C]' : 'bg-white text-[#5B6472] border-[#E2DBD0]'
              }`}
            >
              Todas ({correctiveOts.length})
            </button>
            {CORRECTIVE_STAGES.map((st) => {
              const cnt = correctiveOts.filter((o) => (o.correctiveStage ?? 'detectada') === st.id).length;
              return (
                <button
                  key={st.id}
                  onClick={() => setStageFilter(st.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    stageFilter === st.id
                      ? 'bg-[#B85A28] text-white border-[#B85A28]'
                      : 'bg-white text-[#5B6472] border-[#E2DBD0]'
                  }`}
                >
                  {st.label} ({cnt})
                </button>
              );
            })}
          </div>

          <div className="card-work overflow-x-auto">
            <table className="w-full text-[13px] min-w-[900px]">
              <thead>
                <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                  <th className="py-3 px-4">OT Correctiva</th>
                  <th className="py-3 px-3">Cliente</th>
                  <th className="py-3 px-3">Origen</th>
                  <th className="py-3 px-3 text-right">Cotización (HH+Mat.)</th>
                  <th className="py-3 px-3">Estado del flujo</th>
                  <th className="py-3 px-4 text-right">Acción rápida</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {filteredCorrectives.map((ot) => {
                  const b = db.buildings.find((x) => x.id === ot.buildingId);
                  const orig = ot.originPreventiveOtId
                    ? db.workOrders.find((x) => x.id === ot.originPreventiveOtId)
                    : null;
                  return (
                    <tr key={ot.id} className="hover:bg-[#FAF8F3]">
                      <td className="py-3 px-4">
                        <button
                          onClick={() => onOpenOt(ot.id)}
                          className="font-mono-num text-xs font-bold text-[#B85A28] hover:underline cursor-pointer"
                        >
                          {ot.code}
                        </button>
                        <div className="font-semibold text-[#17191C]">{ot.title}</div>
                      </td>
                      <td className="py-3 px-3 text-xs">
                        <div>{b?.name}</div>
                        {b && <div className="mt-1"><ClientCategoryBadge category={b.clientCategory} /></div>}
                      </td>
                      <td className="py-3 px-3 text-xs text-[#6D6A63]">
                        {orig ? `Detectada en ${orig.code}` : 'Solicitud cliente'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num">
                        <div className="font-bold">{clp(ot.quote?.totalNeto ?? ot.presupuestoIngreso)}</div>
                        {ot.quote && (
                          <div className="text-[10.5px] text-[#6D6A63]">
                            {ot.quote.hhEst}h + {ot.quote.materials.length} mat.
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          value={ot.correctiveStage ?? 'detectada'}
                          onChange={(e) => onUpdateCorrectiveStage(ot.id, e.target.value as CorrectiveStage)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold"
                        >
                          {CORRECTIVE_STAGES.map((st) => (
                            <option key={st.id} value={st.id}>{st.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!ot.facturada ? (
                          <button
                            onClick={() => onCreateClientInvoice([ot.id])}
                            className="px-2.5 py-1 rounded-lg bg-[#1E334A] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Emitir FV
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#1A7F5A]">Facturada ✓</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FACTURAS VENTA */}
      {tab === 'venta' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Por cobrar" value={clp(totalPorCobrar)} sub="Saldo pendiente c/IVA" accent="#2A5C8F" />
            <KpiCard label="Vencido" value={clp(totalVencido)} sub="Gestión prioritaria" accent="#C43E3E" />
            <KpiCard label="Cobrado" value={clp(totalCobrado)} sub="Abonos registrados" accent="#1A7F5A" />
            <KpiCard label="OTs por facturar" value={String(unbilledClosedOts.length)} sub="Cerradas sin FV" accent="#B85A28" />
          </div>

          {unbilledClosedOts.length > 0 && (
            <div className="card-work p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF8F3]">
              <div className="text-xs text-[#3B3E45]">
                Hay <strong>{unbilledClosedOts.length} visitas cerradas sin facturar</strong> por un neto de{' '}
                <strong className="font-mono-num">
                  {clp(unbilledClosedOts.reduce((s, o) => s + o.presupuestoIngreso, 0))}
                </strong>.
              </div>
              <button
                onClick={() => onCreateClientInvoice([unbilledClosedOts[0].id])}
                className="px-3.5 py-1.5 rounded-lg bg-[#1E334A] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Emitir FV de {unbilledClosedOts[0].code}
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {[
              ['todas', 'Todas'],
              ['aldia', `Al día (${clp(aging.aldia)})`],
              ['1-30', `1–30 d (${clp(aging['1-30'])})`],
              ['31-60', `31–60 d (${clp(aging['31-60'])})`],
              ['+60', `+60 d (${clp(aging['+60'])})`],
              ['pagada', 'Pagadas'],
            ].map(([k, l]) => (
              <button
                key={k}
                onClick={() => setAgingFilter(k as typeof agingFilter)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  agingFilter === k
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#5B6472] border-[#E2DBD0]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="card-work overflow-x-auto">
            <table className="w-full text-[13px] min-w-[820px]">
              <thead>
                <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                  <th className="py-3 px-4">Folio</th>
                  <th className="py-3 px-3">Cliente / Tipo</th>
                  <th className="py-3 px-3">Emisión</th>
                  <th className="py-3 px-3">Vence</th>
                  <th className="py-3 px-3 text-right">Total c/IVA</th>
                  <th className="py-3 px-3 text-right">Saldo</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {filteredSales.map((inv) => {
                  const st = clientInvoiceStatus(inv);
                  const bal = clientInvoiceBalance(inv);
                  const t = db.tenants.find((x) => x.id === inv.tenantId);
                  const b = db.buildings.find((x) => x.id === inv.buildingId);
                  return (
                    <tr key={inv.id} className="hover:bg-[#FAF8F3]">
                      <td className="py-3 px-4 font-mono-num font-bold text-[#1E334A]">{inv.folio}</td>
                      <td className="py-3 px-3">
                        <div className="font-semibold">{inv.client}</div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          {b && <ClientCategoryBadge category={b.clientCategory} />}
                          {isHolding && t && <TenantBadge name={t.shortName} accent={t.accent} />}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-xs">{formatDateShort(inv.emision)}</td>
                      <td className="py-3 px-3 font-mono-num text-xs">{formatDateShort(inv.vence)}</td>
                      <td className="py-3 px-3 text-right font-mono-num">{clp(clientInvoiceTotal(inv))}</td>
                      <td className="py-3 px-3 text-right font-mono-num font-bold">{clp(bal)}</td>
                      <td className="py-3 px-3"><ClientInvoiceBadge status={st} /></td>
                      <td className="py-3 px-4 text-right">
                        {st !== 'pagada' && st !== 'borrador' ? (
                          <button
                            onClick={() => {
                              setPayModalId(inv.id);
                              setPayAmount(String(bal));
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1A7F5A] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <Check className="w-3 h-3" /> Abonar
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#6D6A63]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* COMPRAS / BOLETAS / CREDITOS */}
      {tab === 'compra' && (
        <div className="card-work overflow-x-auto">
          <table className="w-full text-[13px] min-w-[920px]">
            <thead>
              <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                <th className="py-3 px-4">Folio / Boleta</th>
                <th className="py-3 px-3">Proveedor / Qué compró</th>
                <th className="py-3 px-3">Tipo</th>
                <th className="py-3 px-3">Modalidad</th>
                <th className="py-3 px-3">OT Imputada</th>
                <th className="py-3 px-3 text-right">Total c/IVA</th>
                <th className="py-3 px-4 text-center">Estado pago</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DC]">
              {scopedPurchases.map((doc) => {
                const ot = db.workOrders.find((o) => o.id === doc.workOrderId);
                const isCredit = doc.paymentModality === 'credito';
                const paidInst = (doc.installments ?? []).filter((i) => i.paid).length;
                return (
                  <tr key={doc.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3 px-4">
                      <div className="font-mono-num font-bold">{doc.folio}</div>
                      {doc.receiptFileName && (
                        <div className="text-[10px] text-[#6D6A63] truncate max-w-[140px]">
                          {doc.receiptFileName}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold">{doc.proveedor}</div>
                      <div className="text-[11px] text-[#6D6A63]">{doc.descripcion}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#5B6472]">{SupplierDocTypeLabel(doc.tipo)}</td>
                    <td className="py-3 px-3">
                      {isCredit ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#EDE9FE] text-[#5B21B6] text-[10.5px] font-bold whitespace-nowrap">
                          Crédito {paidInst}/{doc.installmentsCount ?? 1} cuotas
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#ECEEF1] text-[#5B6472] text-[10.5px] font-semibold">
                          Contado
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {ot ? (
                        <button
                          onClick={() => onOpenOt(ot.id)}
                          className="font-mono-num text-xs font-bold text-[#B85A28] hover:underline cursor-pointer"
                        >
                          {ot.code}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold">{clp(doc.total)}</td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => onToggleSupplierPaid(doc.id)}
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold cursor-pointer ${
                          doc.estadoPago === 'pagada'
                            ? 'bg-[#E4F3EC] text-[#15694A]'
                            : 'bg-[#FBF0DC] text-[#A6650D]'
                        }`}
                      >
                        {doc.estadoPago === 'pagada' ? 'Pagada' : 'Pendiente'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ModalShell
        open={payModalId !== null && payTarget !== null}
        onClose={() => setPayModalId(null)}
        title={`Registrar abono · ${payTarget?.folio ?? ''}`}
        subtitle={`Saldo actual: ${payTarget ? clp(clientInvoiceBalance(payTarget)) : ''}`}
        icon={<Receipt className="w-5 h-5 text-[#1A7F5A]" />}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!payTarget) return;
            const val = Number(payAmount);
            if (!val || val <= 0) return;
            onRecordPayment(payTarget.id, Math.min(val, clientInvoiceBalance(payTarget)));
            setPayModalId(null);
          }}
          className="p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold mb-1">Monto recibido (CLP)</label>
            <input
              type="number"
              required
              min={1000}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayModalId(null)} className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer">
              Cancelar
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#1A7F5A] text-white text-xs font-semibold cursor-pointer">
              Confirmar abono
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
