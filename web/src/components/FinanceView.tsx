import React, { useMemo, useState } from 'react';
import { Check, CreditCard, Download, Plus, Printer } from 'lucide-react';
import type { Database, SupplierInvoice } from '../types/domain';
import {
  buildInstallments,
  clp,
  computeCreditSummary,
  computeOtFinancials,
  CURRENT_MONTH,
  exportCsv,
  monthLabel,
  pct,
  TODAY_ISO,
} from '../utils/format';
import { KpiCard, ModalShell } from './ui';

export function FinanceView({
  db,
  activeTenantId,
  onToggleInstallmentPaid,
  onAddSupplierInvoice,
  onOpenOt,
}: {
  db: Database;
  activeTenantId: string;
  onToggleInstallmentPaid: (invoiceId: string, installmentNumber: number) => void;
  onAddSupplierInvoice: (inv: Omit<SupplierInvoice, 'id'>) => void;
  onOpenOt: (id: string) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const tenants = isHolding
    ? db.tenants
    : db.tenants.filter((t) => t.id === activeTenantId);

  const [tab, setTab] = useState<'creditos' | 'eerr'>('creditos');
  const [targetMonth, setTargetMonth] = useState(CURRENT_MONTH);
  const [groupBy, setGroupBy] = useState<'general' | 'cliente' | 'presupuesto'>('general');
  const [originFilter, setOriginFilter] = useState<'todas' | 'este_mes' | 'mes_anterior'>('todas');
  const [creditModalOpen, setCreditModalOpen] = useState(false);

  const scopedOts = useMemo(
    () =>
      isHolding ? db.workOrders : db.workOrders.filter((o) => o.tenantId === activeTenantId),
    [db.workOrders, activeTenantId, isHolding],
  );
  const scopedTechs = useMemo(
    () =>
      isHolding ? db.technicians : db.technicians.filter((t) => t.tenantId === activeTenantId),
    [db.technicians, activeTenantId, isHolding],
  );

  // New credit purchase form
  const [cOtId, setCOtId] = useState(scopedOts[0]?.id ?? db.workOrders[0]?.id ?? '');
  const [cTechId, setCTechId] = useState(scopedTechs[0]?.id ?? db.technicians[0]?.id ?? '');
  const [cProv, setCProv] = useState('');
  const [cCreditProvider, setCCreditProvider] = useState('Tarjeta Empresa Visa');
  const [cDesc, setCDesc] = useState('');
  const [cFolio, setCFolio] = useState('');
  const [cBoleta, setCBoleta] = useState('');
  const [cNeto, setCNeto] = useState('');
  const [cCuotas, setCCuotas] = useState('3');
  const [cFecha, setCFecha] = useState(TODAY_ISO);

  const credit = useMemo(
    () => computeCreditSummary(db, activeTenantId, targetMonth),
    [db, activeTenantId, targetMonth],
  );

  const filteredRows = credit.rows.filter((r) =>
    originFilter === 'todas' ? true : r.origin === originFilter,
  );

  const groupedByClient = useMemo(() => {
    const map = new Map<string, { name: string; thisMonth: number; prevMonth: number; total: number; count: number }>();
    for (const r of filteredRows) {
      const k = r.buildingId ?? r.buildingName;
      const prev = map.get(k) ?? { name: r.buildingName, thisMonth: 0, prevMonth: 0, total: 0, count: 0 };
      prev.total += r.amount;
      prev.count += 1;
      if (r.origin === 'este_mes') prev.thisMonth += r.amount;
      else prev.prevMonth += r.amount;
      map.set(k, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredRows]);

  const groupedByOt = useMemo(() => {
    const map = new Map<string, { otId: string; code: string; title: string; client: string; thisMonth: number; prevMonth: number; total: number; count: number }>();
    for (const r of filteredRows) {
      const prev = map.get(r.workOrderId) ?? {
        otId: r.workOrderId,
        code: r.workOrderCode,
        title: r.workOrderTitle,
        client: r.buildingName,
        thisMonth: 0,
        prevMonth: 0,
        total: 0,
        count: 0,
      };
      prev.total += r.amount;
      prev.count += 1;
      if (r.origin === 'este_mes') prev.thisMonth += r.amount;
      else prev.prevMonth += r.amount;
      map.set(r.workOrderId, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredRows]);

  const report = useMemo(() => {
    const fins = scopedOts.map((o) => computeOtFinancials(db, o));
    const ingresos = fins.reduce((s, f) => s + f.ingresoNeto, 0);
    const costoHH = fins.reduce((s, f) => s + f.costoHH, 0);
    const costoFacturas = fins.reduce((s, f) => s + f.facturasCompra + f.subcontratos, 0);
    const costoBoletas = fins.reduce((s, f) => s + f.boletasTerreno, 0);
    const costoDirecto = costoHH + costoFacturas + costoBoletas;
    const margenBruto = ingresos - costoDirecto;

    const fixed = tenants.reduce(
      (acc, t) => ({
        sueldosAdmin: acc.sueldosAdmin + t.fixedCosts.sueldosAdmin,
        arriendoBodega: acc.arriendoBodega + t.fixedCosts.arriendoBodega,
        vehiculosCombustible: acc.vehiculosCombustible + t.fixedCosts.vehiculosCombustible,
        segurosLicencias: acc.segurosLicencias + t.fixedCosts.segurosLicencias,
        softwareContabilidad: acc.softwareContabilidad + t.fixedCosts.softwareContabilidad,
      }),
      {
        sueldosAdmin: 0,
        arriendoBodega: 0,
        vehiculosCombustible: 0,
        segurosLicencias: 0,
        softwareContabilidad: 0,
      },
    );
    const fixedTotal = Object.values(fixed).reduce((a, b) => a + b, 0);
    const resultado = margenBruto - fixedTotal;
    const totalHH = fins.reduce((s, f) => s + f.hhEfectivas, 0);

    return {
      ingresos,
      costoHH,
      costoFacturas,
      costoBoletas,
      costoDirecto,
      margenBruto,
      fixed,
      fixedTotal,
      resultado,
      totalHH,
      count: scopedOts.length,
    };
  }, [db, scopedOts, tenants]);

  const handleCreditsCsv = () => {
    exportCsv(`planilla-creditos-${targetMonth}.csv`, [
      ['Mes Cuota', 'Origen', 'Folio', 'Boleta', 'Fecha Compra', 'Tecnico', 'Proveedor', 'Cliente', 'Presupuesto OT', 'Cuota', 'Monto Cuota', 'Estado'],
      ...filteredRows.map((r) => [
        r.dueMonth,
        r.origin === 'este_mes' ? 'Este mes' : 'Mes anterior',
        r.folio,
        r.receiptFileName ?? '',
        r.fechaCompra,
        r.techName,
        r.proveedor,
        r.buildingName,
        r.workOrderCode,
        `${r.installmentNumber}/${r.installmentsCount}`,
        r.amount,
        r.paid ? 'PAGADA' : 'PENDIENTE',
      ]),
    ]);
  };

  const handleCreateCreditPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    const neto = Number(cNeto) || 0;
    const ot = db.workOrders.find((o) => o.id === cOtId) ?? db.workOrders[0];
    if (!ot || neto <= 0 || !cDesc.trim()) return;
    const total = Math.round(neto * 1.19);
    const count = Math.max(1, Number(cCuotas) || 3);
    onAddSupplierInvoice({
      tenantId: ot.tenantId,
      buildingId: ot.buildingId,
      workOrderId: ot.id,
      purchasedByTechId: cTechId || ot.techId,
      tipo: 'boleta_terreno',
      folio: cFolio.trim() || `C-${Math.floor(10000 + Math.random() * 89999)}`,
      proveedor: cProv.trim() || 'Proveedor comercial',
      rutProveedor: '76.555.444-3',
      fecha: cFecha || TODAY_ISO,
      descripcion: cDesc.trim(),
      items: [cDesc.trim()],
      neto,
      iva: total - neto,
      total,
      estadoPago: 'pendiente',
      origen: 'manual',
      paymentModality: 'credito',
      creditProvider: cCreditProvider.trim() || 'Crédito empresa',
      installmentsCount: count,
      installments: buildInstallments(cFecha || TODAY_ISO, total, count, 0),
      receiptFileName: cBoleta.trim() || `boleta-${Date.now()}.jpg`,
    });
    setCDesc('');
    setCProv('');
    setCFolio('');
    setCBoleta('');
    setCNeto('');
    setCreditModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade">
      <div className="flex flex-wrap items-end justify-between gap-3 no-print">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Finanzas, Centro de Costos y Créditos
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Finanzas y <span className="italic text-[#B85A28]">planillas de crédito</span>
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === 'creditos' ? (
            <>
              <button
                onClick={handleCreditsCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Exportar Planilla CSV
              </button>
              <button
                onClick={() => setCreditModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B85A28] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Registrar compra a crédito
              </button>
            </>
          ) : (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#17191C] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#E2DBD0] no-print">
        <button
          onClick={() => setTab('creditos')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
            tab === 'creditos' ? 'border-[#B85A28] text-[#B85A28]' : 'border-transparent text-[#6D6A63]'
          }`}
        >
          Planilla de Créditos y Cuotas
        </button>
        <button
          onClick={() => setTab('eerr')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
            tab === 'eerr' ? 'border-[#B85A28] text-[#B85A28]' : 'border-transparent text-[#6D6A63]'
          }`}
        >
          Estado de Resultados Mensual
        </button>
      </div>

      {tab === 'creditos' && (
        <div className="space-y-5">
          {/* Credit KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label={`Crédito del mes (${monthLabel(targetMonth)})`}
              value={clp(credit.creditoDelMes)}
              sub={`Pendiente: ${clp(credit.pendienteDelMes)}`}
              accent="#5B21B6"
            />
            <KpiCard
              label="Comprado este mes"
              value={clp(credit.compradoEsteMes)}
              sub="Cuota 1 de compras del mes"
              accent="#B85A28"
            />
            <KpiCard
              label="Viene de meses anteriores"
              value={clp(credit.vieneDeAntes)}
              sub="Cuotas arrastradas"
              accent="#2A5C8F"
            />
            <KpiCard
              label="Saldo cuotas futuras"
              value={clp(credit.saldoCuotasFuturas)}
              sub={`Vencimientos posteriores a ${monthLabel(targetMonth)}`}
              accent="#1A7F5A"
            />
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={targetMonth}
                onChange={(e) => setTargetMonth(e.target.value)}
                className="px-3 py-2 rounded-lg bg-white border border-[#E2DBD0] text-xs font-semibold"
              >
                <option value="2026-10">Octubre 2026</option>
                <option value="2026-11">Noviembre 2026</option>
                <option value="2026-12">Diciembre 2026</option>
                <option value="2027-01">Enero 2027</option>
                <option value="2027-02">Febrero 2027</option>
              </select>

              <div className="inline-flex rounded-xl border border-[#E2DBD0] bg-white p-1">
                {(
                  [
                    ['general', 'General'],
                    ['cliente', 'Por Cliente'],
                    ['presupuesto', 'Por Presupuesto / OT'],
                  ] as const
                ).map(([k, l]) => (
                  <button
                    key={k}
                    onClick={() => setGroupBy(k)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                      groupBy === k ? 'bg-[#17191C] text-white' : 'text-[#5B6472]'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                ['todas', 'Todas las cuotas'],
                ['este_mes', 'Comprado este mes'],
                ['mes_anterior', 'Viene de antes'],
              ].map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setOriginFilter(k as typeof originFilter)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    originFilter === k
                      ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                      : 'bg-white text-[#5B6472] border-[#E2DBD0]'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {groupBy === 'general' && (
            <div className="card-work overflow-x-auto">
              <table className="w-full text-[13px] min-w-[940px]">
                <thead>
                  <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                    <th className="py-3 px-4">Origen</th>
                    <th className="py-3 px-3">Boleta / Compra</th>
                    <th className="py-3 px-3">Técnico / Medio</th>
                    <th className="py-3 px-3">Cliente</th>
                    <th className="py-3 px-3">Presupuesto / OT</th>
                    <th className="py-3 px-3 text-center">Cuota</th>
                    <th className="py-3 px-3 text-right">Monto cuota</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE7DC]">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-xs text-[#6D6A63]">
                        No hay cuotas de crédito con vencimiento en {monthLabel(targetMonth)}.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((r) => (
                      <tr key={`${r.invoiceId}-${r.installmentNumber}`} className="hover:bg-[#FAF8F3]">
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                              r.origin === 'este_mes'
                                ? 'bg-[#FBF1EB] text-[#B85A28]'
                                : 'bg-[#E8F0F8] text-[#1E4B7A]'
                            }`}
                          >
                            {r.origin === 'este_mes' ? 'Este mes' : 'Viene de antes'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#17191C]">{r.descripcion}</div>
                          <div className="text-[11px] text-[#6D6A63] font-mono-num">
                            {r.folio} · {r.proveedor} · {r.receiptFileName ?? 'sin adjunto'}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <div className="font-medium">{r.techName}</div>
                          <div className="text-[11px] text-[#6D6A63]">{r.creditProvider}</div>
                        </td>
                        <td className="py-3 px-3 text-xs font-medium">{r.buildingName}</td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => onOpenOt(r.workOrderId)}
                            className="font-mono-num text-xs font-bold text-[#B85A28] hover:underline cursor-pointer"
                          >
                            {r.workOrderCode}
                          </button>
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num text-xs font-bold">
                          {r.installmentNumber}/{r.installmentsCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-bold">
                          {clp(r.amount)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => onToggleInstallmentPaid(r.invoiceId, r.installmentNumber)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold cursor-pointer ${
                              r.paid
                                ? 'bg-[#E4F3EC] text-[#15694A]'
                                : 'bg-[#FBF0DC] text-[#A6650D]'
                            }`}
                          >
                            {r.paid ? <><Check className="w-3 h-3" /> Pagada</> : 'Pendiente'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {groupBy === 'cliente' && (
            <div className="card-work overflow-x-auto">
              <table className="w-full text-[13px] min-w-[640px]">
                <thead>
                  <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                    <th className="py-3 px-4">Cliente (Condominio / MP)</th>
                    <th className="py-3 px-3 text-center">Cuotas</th>
                    <th className="py-3 px-3 text-right">Comprado este mes</th>
                    <th className="py-3 px-3 text-right">Viene de antes</th>
                    <th className="py-3 px-4 text-right">Total crédito mes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE7DC]">
                  {groupedByClient.map((g) => (
                    <tr key={g.name}>
                      <td className="py-3 px-4 font-semibold">{g.name}</td>
                      <td className="py-3 px-3 text-center font-mono-num">{g.count}</td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#B85A28]">{clp(g.thisMonth)}</td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#1E4B7A]">{clp(g.prevMonth)}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold">{clp(g.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {groupBy === 'presupuesto' && (
            <div className="card-work overflow-x-auto">
              <table className="w-full text-[13px] min-w-[700px]">
                <thead>
                  <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                    <th className="py-3 px-4">Presupuesto / OT</th>
                    <th className="py-3 px-3">Cliente</th>
                    <th className="py-3 px-3 text-center">Cuotas</th>
                    <th className="py-3 px-3 text-right">Este mes</th>
                    <th className="py-3 px-3 text-right">Viene de antes</th>
                    <th className="py-3 px-4 text-right">Total mes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE7DC]">
                  {groupedByOt.map((g) => (
                    <tr key={g.otId}>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => onOpenOt(g.otId)}
                          className="font-mono-num text-xs font-bold text-[#B85A28] hover:underline cursor-pointer"
                        >
                          {g.code}
                        </button>
                        <div className="text-xs text-[#17191C] font-medium">{g.title}</div>
                      </td>
                      <td className="py-3 px-3 text-xs">{g.client}</td>
                      <td className="py-3 px-3 text-center font-mono-num">{g.count}</td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#B85A28]">{clp(g.thisMonth)}</td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#1E4B7A]">{clp(g.prevMonth)}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold">{clp(g.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'eerr' && (
        <article className="card-work print-surface p-7 sm:p-10 space-y-8">
          <div className="border-b-2 border-[#17191C] pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-[10.5px] uppercase tracking-[0.2em] text-[#B85A28] font-bold">
                {isHolding
                  ? `${db.holding.name} · Consolidado de ${tenants.length} empresas`
                  : `${tenants[0]?.name} · RUT ${tenants[0]?.rut}`}
              </div>
              <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1.5">
                Estado de Resultados <span className="italic">Diciembre 2026</span>
              </h2>
              <p className="text-xs text-[#6D6A63] mt-1">
                Generado automáticamente desde {report.count} órdenes de trabajo y sus compras (contado y crédito) · valores netos en CLP
              </p>
            </div>
            <div className="text-left md:text-right">
              <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#6D6A63] font-bold">
                Resultado operacional
              </div>
              <div className={`font-mono-num text-3xl font-bold mt-1 ${report.resultado >= 0 ? 'text-[#1A7F5A]' : 'text-[#C43E3E]'}`}>
                {clp(report.resultado)}
              </div>
              <div className="text-xs text-[#6D6A63]">
                {report.ingresos > 0 ? pct((report.resultado / report.ingresos) * 100) : '0%'} sobre ingresos
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-10">
            <div>
              <h3 className="font-serif-editorial text-xl font-medium mb-4">Detalle de ingresos y costos directos</h3>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-[#ECE7DC]">
                  <tr>
                    <td className="py-2.5 font-medium">Ingresos devengados (OTs)</td>
                    <td className="py-2.5 text-right font-mono-num font-bold">{clp(report.ingresos)}</td>
                  </tr>
                  <tr className="text-[#6D6A63] text-xs">
                    <td className="py-2 pl-4">Costo Horas Hombre ({report.totalHH} h)</td>
                    <td className="py-2 text-right font-mono-num">−{clp(report.costoHH)}</td>
                  </tr>
                  <tr className="text-[#6D6A63] text-xs">
                    <td className="py-2 pl-4">Facturas de compra y subcontratos</td>
                    <td className="py-2 text-right font-mono-num">−{clp(report.costoFacturas)}</td>
                  </tr>
                  <tr className="text-[#6D6A63] text-xs">
                    <td className="py-2 pl-4">Boletas y gastos menores de terreno</td>
                    <td className="py-2 text-right font-mono-num">−{clp(report.costoBoletas)}</td>
                  </tr>
                  <tr className="font-bold text-[#1A7F5A]">
                    <td className="py-3">
                      Margen bruto ({report.ingresos > 0 ? pct((report.margenBruto / report.ingresos) * 100) : '0%'})
                    </td>
                    <td className="py-3 text-right font-mono-num">{clp(report.margenBruto)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="font-serif-editorial text-xl font-medium mb-4">Gastos fijos y administración</h3>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-[#ECE7DC]">
                  <tr>
                    <td className="py-2 text-[#6D6A63]">Sueldos administración</td>
                    <td className="py-2 text-right font-mono-num">−{clp(report.fixed.sueldosAdmin)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-[#6D6A63]">Arriendo bodega y oficina</td>
                    <td className="py-2 text-right font-mono-num">−{clp(report.fixed.arriendoBodega)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-[#6D6A63]">Vehículos y combustible</td>
                    <td className="py-2 text-right font-mono-num">−{clp(report.fixed.vehiculosCombustible)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-[#6D6A63]">Seguros y licencias</td>
                    <td className="py-2 text-right font-mono-num">−{clp(report.fixed.segurosLicencias)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-[#6D6A63]">Software y contabilidad</td>
                    <td className="py-2 text-right font-mono-num">−{clp(report.fixed.softwareContabilidad)}</td>
                  </tr>
                  <tr className="font-bold">
                    <td className="py-3">Total gastos fijos</td>
                    <td className="py-3 text-right font-mono-num">−{clp(report.fixedTotal)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </article>
      )}

      {/* Modal Registrar compra a crédito */}
      <ModalShell
        open={creditModalOpen}
        onClose={() => setCreditModalOpen(false)}
        title="Registrar compra a crédito en cuotas"
        subtitle="Se imputa al presupuesto/OT y genera automáticamente las cuotas en la planilla de Finanzas"
        icon={<CreditCard className="w-5 h-5 text-[#5B21B6]" />}
      >
        <form onSubmit={handleCreateCreditPurchase} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Presupuesto / OT</label>
              <select value={cOtId} onChange={(e) => setCOtId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                {scopedOts.map((o) => (
                  <option key={o.id} value={o.id}>{o.code} · {o.title.slice(0, 32)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Técnico que compra</label>
              <select value={cTechId} onChange={(e) => setCTechId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                {scopedTechs.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">¿Qué se compró?</label>
            <input required value={cDesc} onChange={(e) => setCDesc(e.target.value)} placeholder="Ej: Repuestos bomba y válvula check" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Proveedor</label>
              <input value={cProv} onChange={(e) => setCProv(e.target.value)} placeholder="Sodimac / Imperial" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Medio de crédito</label>
              <input value={cCreditProvider} onChange={(e) => setCCreditProvider(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Monto neto (CLP)</label>
              <input type="number" required value={cNeto} onChange={(e) => setCNeto(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">N° cuotas</label>
              <input type="number" min={1} max={24} value={cCuotas} onChange={(e) => setCCuotas(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha compra</label>
              <input type="date" value={cFecha} onChange={(e) => setCFecha(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Folio boleta / factura</label>
              <input value={cFolio} onChange={(e) => setCFolio(e.target.value)} placeholder="B-99401" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Archivo boleta adjunta</label>
              <input value={cBoleta} onChange={(e) => setCBoleta(e.target.value)} placeholder="boleta-compra.jpg" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setCreditModalOpen(false)} className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer">
              Cancelar
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#5B21B6] text-white text-xs font-semibold cursor-pointer">
              Guardar compra en cuotas
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
