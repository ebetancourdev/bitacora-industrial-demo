import React, { useMemo, useState } from 'react';
import { Check, Download, Receipt, ScanLine } from 'lucide-react';
import type { Database, PlanId } from '../types/domain';
import {
  clientInvoiceBalance,
  clientInvoicePaid,
  clientInvoiceStatus,
  clientInvoiceTotal,
  clp,
  daysOverdue,
  exportCsv,
  formatDateShort,
} from '../utils/format';
import {
  ClientInvoiceBadge,
  KpiCard,
  ModalShell,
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
}: {
  db: Database;
  activeTenantId: string;
  previewPlan: PlanId;
  onOpenOt: (id: string) => void;
  onOpenOcr: () => void;
  onCreateClientInvoice: (otIds: string[]) => void;
  onRecordPayment: (invoiceId: string, monto: number) => void;
  onToggleSupplierPaid: (id: string) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const isAiPlan = previewPlan === 'ia';
  const [tab, setTab] = useState<'venta' | 'compra'>('venta');
  const [agingFilter, setAgingFilter] = useState<'todas' | 'aldia' | '1-30' | '31-60' | '+60' | 'pagada'>('todas');
  const [payModalId, setPayModalId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');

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

  const unbilledClosedOts = useMemo(
    () =>
      db.workOrders.filter(
        (o) =>
          o.estado === 'cerrada' &&
          !db.clientInvoices.some((ci) => ci.workOrderIds.includes(o.id)) &&
          (isHolding || o.tenantId === activeTenantId),
      ),
    [db.workOrders, db.clientInvoices, activeTenantId, isHolding],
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

  const payTarget = payModalId
    ? db.clientInvoices.find((i) => i.id === payModalId)
    : null;

  return (
    <div className="space-y-6 animate-fade">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Facturación y Documentos
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Facturas de <span className="italic text-[#B85A28]">venta y compra</span>
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() =>
              exportCsv('facturas-cobranza.csv', [
                ['Folio', 'Cliente', 'Emision', 'Vence', 'Neto', 'Total c/IVA', 'Saldo', 'Estado'],
                ...scopedSales.map((inv) => [
                  inv.folio,
                  inv.client,
                  inv.emision,
                  inv.vence,
                  inv.neto,
                  clientInvoiceTotal(inv),
                  clientInvoiceBalance(inv),
                  clientInvoiceStatus(inv),
                ]),
              ])
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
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
      <div className="flex gap-2 border-b border-[#E2DBD0]">
        <button
          onClick={() => setTab('venta')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
            tab === 'venta'
              ? 'border-[#B85A28] text-[#B85A28]'
              : 'border-transparent text-[#6D6A63] hover:text-[#17191C]'
          }`}
        >
          Facturas de Venta y Cobranza ({scopedSales.length})
        </button>
        <button
          onClick={() => setTab('compra')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
            tab === 'compra'
              ? 'border-[#B85A28] text-[#B85A28]'
              : 'border-transparent text-[#6D6A63] hover:text-[#17191C]'
          }`}
        >
          Facturas de Proveedores y Gastos ({scopedPurchases.length})
        </button>
      </div>

      {tab === 'venta' ? (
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

          {/* Aging filter chips */}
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
                  <th className="py-3 px-3">Cliente / Empresa</th>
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
                  return (
                    <tr key={inv.id} className="hover:bg-[#FAF8F3]">
                      <td className="py-3 px-4 font-mono-num font-bold text-[#1E334A]">
                        {inv.folio}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold">{inv.client}</div>
                        {isHolding && t && (
                          <div className="mt-0.5">
                            <TenantBadge name={t.shortName} accent={t.accent} />
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-xs">{formatDateShort(inv.emision)}</td>
                      <td className="py-3 px-3 font-mono-num text-xs">{formatDateShort(inv.vence)}</td>
                      <td className="py-3 px-3 text-right font-mono-num">{clp(clientInvoiceTotal(inv))}</td>
                      <td className="py-3 px-3 text-right font-mono-num font-bold">{clp(bal)}</td>
                      <td className="py-3 px-3">
                        <ClientInvoiceBadge status={st} />
                      </td>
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
      ) : (
        <div className="card-work overflow-x-auto">
          <table className="w-full text-[13px] min-w-[880px]">
            <thead>
              <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                <th className="py-3 px-4">Folio</th>
                <th className="py-3 px-3">Proveedor / Detalle</th>
                <th className="py-3 px-3">Tipo</th>
                <th className="py-3 px-3">OT Imputada</th>
                <th className="py-3 px-3">Origen</th>
                <th className="py-3 px-3 text-right">Neto</th>
                <th className="py-3 px-3 text-right">Total c/IVA</th>
                <th className="py-3 px-4 text-center">Estado pago</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DC]">
              {scopedPurchases.map((doc) => {
                const ot = db.workOrders.find((o) => o.id === doc.workOrderId);
                return (
                  <tr key={doc.id} className="hover:bg-[#FAF8F3]">
                    <td className="py-3 px-4 font-mono-num font-bold">{doc.folio}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold">{doc.proveedor}</div>
                      <div className="text-[11px] text-[#6D6A63]">{doc.descripcion}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#5B6472]">
                      {SupplierDocTypeLabel(doc.tipo)}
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
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isAiPlan && doc.origen === 'ocr_ia'
                            ? 'bg-[#F9ECE5] text-[#B85A28]'
                            : 'bg-[#ECEEF1] text-[#5B6472]'
                        }`}
                      >
                        {isAiPlan && doc.origen === 'ocr_ia' ? 'OCR IA' : 'Manual'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num">{clp(doc.neto)}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold">
                      {clp(doc.total)}
                    </td>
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
            <button
              type="button"
              onClick={() => setPayModalId(null)}
              className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#1A7F5A] text-white text-xs font-semibold cursor-pointer"
            >
              Confirmar abono
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
