import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  Landmark,
  Package,
  Receipt,
  ScanLine,
  Sparkles,
} from 'lucide-react';
import type { AppView, Database, PlanId } from '../types/domain';
import {
  clientInvoiceBalance,
  clientInvoiceStatus,
  clp,
  clpMM,
  computeCreditSummary,
  computeOtFinancials,
  CURRENT_MONTH,
  derivedStatus,
  formatDateShort,
  pct,
} from '../utils/format';
import { KpiCard, MarginBadge, OtStatusBadge, PriorityBadge, TenantBadge } from './ui';

export function DashboardView({
  db,
  activeTenantId,
  previewPlan,
  setActiveTenantId,
  setActiveView,
  onOpenOt,
  onOpenOcr,
}: {
  db: Database;
  activeTenantId: string;
  previewPlan: PlanId;
  setActiveTenantId: (id: string) => void;
  setActiveView: (v: AppView) => void;
  onOpenOt: (id: string) => void;
  onOpenOcr: () => void;
}) {
  const isAiPlan = previewPlan === 'full';
  const isHolding = activeTenantId === 'holding';
  const activeTenant = db.tenants.find((t) => t.id === activeTenantId);

  const scopedOts = useMemo(
    () =>
      isHolding
        ? db.workOrders
        : db.workOrders.filter((o) => o.tenantId === activeTenantId),
    [db.workOrders, activeTenantId, isHolding],
  );

  const scopedInvoices = useMemo(
    () =>
      isHolding
        ? db.clientInvoices
        : db.clientInvoices.filter((i) => i.tenantId === activeTenantId),
    [db.clientInvoices, activeTenantId, isHolding],
  );

  const scopedSupplierDocs = useMemo(
    () =>
      isHolding
        ? db.supplierInvoices
        : db.supplierInvoices.filter((i) => i.tenantId === activeTenantId),
    [db.supplierInvoices, activeTenantId, isHolding],
  );

  const scopedBuildings = useMemo(
    () =>
      isHolding
        ? db.buildings
        : db.buildings.filter((b) => b.tenantId === activeTenantId),
    [db.buildings, activeTenantId, isHolding],
  );

  const scopedInventory = useMemo(
    () =>
      isHolding
        ? db.inventory
        : db.inventory.filter((i) => i.tenantId === activeTenantId),
    [db.inventory, activeTenantId, isHolding],
  );

  const operationalSummary = useMemo(() => {
    const condoCount = scopedBuildings.filter((b) => b.clientCategory === 'condominio').length;
    const mpCount = scopedBuildings.filter((b) => b.clientCategory === 'mercado_publico').length;
    const pendingDay15Count = scopedOts.filter(
      (o) => o.estado === 'cerrada' && !o.deliveredToSecretary,
    ).length;
    const creditSummary = computeCreditSummary(db, activeTenantId, CURRENT_MONTH);
    const lowStockCount = scopedInventory.filter((i) => i.stock <= i.min).length;
    return { condoCount, mpCount, pendingDay15Count, creditSummary, lowStockCount };
  }, [db, activeTenantId, scopedBuildings, scopedOts, scopedInventory]);

  const stats = useMemo(() => {
    const finList = scopedOts.map((o) => ({ ot: o, fin: computeOtFinancials(db, o) }));
    const ingresoTotal = finList.reduce((s, x) => s + x.fin.ingresoNeto, 0);
    const costoTotal = finList.reduce((s, x) => s + x.fin.costoTotal, 0);
    const beneficioTotal = ingresoTotal - costoTotal;
    const margenPromedio = ingresoTotal > 0 ? (beneficioTotal / ingresoTotal) * 100 : 0;
    const facturasGastoNeto = scopedSupplierDocs.reduce((s, d) => s + d.neto, 0);
    const porCobrar = scopedInvoices
      .filter((ci) => !['pagada', 'borrador'].includes(clientInvoiceStatus(ci)))
      .reduce((s, ci) => s + clientInvoiceBalance(ci), 0);
    const riskOts = finList.filter((x) => x.fin.enRiesgo);
    const closedCount = scopedOts.filter((o) => o.estado === 'cerrada').length;
    const openCount = scopedOts.length - closedCount;
    return {
      ingresoTotal,
      costoTotal,
      beneficioTotal,
      margenPromedio,
      facturasGastoNeto,
      porCobrar,
      riskOts,
      closedCount,
      openCount,
    };
  }, [db, scopedOts, scopedInvoices, scopedSupplierDocs]);

  // 6-month combined series
  const historySeries = useMemo(() => {
    const tenantIds = isHolding ? db.tenants.map((t) => t.id) : [activeTenantId];
    const base = db.monthlyHistory[tenantIds[0]] ?? [];
    return base.map((point, idx) => {
      let ingresos = 0;
      let costos = 0;
      for (const tid of tenantIds) {
        const pt = db.monthlyHistory[tid]?.[idx];
        if (pt) {
          ingresos += pt.ingresos;
          costos += pt.costos;
        }
      }
      return {
        label: point.label.slice(0, 3),
        ingresos,
        costos,
        beneficio: ingresos - costos,
      };
    });
  }, [db.monthlyHistory, db.tenants, activeTenantId, isHolding]);

  const maxBar = Math.max(1, ...historySeries.map((h) => h.ingresos));

  // Holding comparison table
  const tenantRows = useMemo(
    () =>
      db.tenants.map((t) => {
        const ots = db.workOrders.filter((o) => o.tenantId === t.id);
        const fins = ots.map((o) => computeOtFinancials(db, o));
        const ing = fins.reduce((s, f) => s + f.ingresoNeto, 0);
        const cost = fins.reduce((s, f) => s + f.costoTotal, 0);
        const ben = ing - cost;
        const mg = ing > 0 ? (ben / ing) * 100 : 0;
        const risk = fins.filter((f) => f.enRiesgo).length;
        const docs = db.supplierInvoices.filter((d) => d.tenantId === t.id).length;
        return { tenant: t, count: ots.length, ing, cost, ben, mg, risk, docs };
      }),
    [db],
  );

  return (
    <div className="space-y-6 animate-fade">
      {/* Editorial Header */}
      <section className="card-work p-6 sm:p-7 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
              {isHolding
                ? `${db.holding.name} · Consolidado Multi-Empresa`
                : `${activeTenant?.rut} · ${activeTenant?.giro}`}
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                isAiPlan
                  ? 'bg-[#FBF1EB] text-[#9E4B20] border-[#E6C9B5]'
                  : 'bg-[#E4F3EC] text-[#15694A] border-[#9CD1BA]'
              }`}
            >
              {isAiPlan
                ? 'Versión Completa + IA ($1.40M · +IA y PWA)'
                : 'Plan Base MVP ($800k · 2 empresas · Web)'}
            </span>
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1.5 leading-tight">
            {isHolding ? (
              <>
                Resumen <span className="italic text-[#B85A28]">ejecutivo del Holding</span>
              </>
            ) : (
              <>
                Operación de <span className="italic text-[#B85A28]">{activeTenant?.shortName}</span>
              </>
            )}
          </h1>
          <p className="text-sm text-[#6D6A63] mt-1.5">
            {stats.openCount} órdenes activas · {stats.closedCount} visitas realizadas en historial ·{' '}
            {scopedSupplierDocs.length} facturas de gasto imputadas
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setActiveView('facturacion')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] text-xs font-semibold cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5 text-[#B85A28]" />
            Corte Día 15
          </button>
          <button
            onClick={() => setActiveView('finanzas')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] text-xs font-semibold cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5 text-[#1A7F5A]" />
            Créditos y Cuotas
          </button>
          <button
            onClick={() => setActiveView('consolidacion')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#1A7F5A]" />
            Consolidación OT
          </button>
          <button
            onClick={() => setActiveView('historial')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] text-xs font-semibold cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#2A5C8F]" />
            Historial visitas
          </button>
          {isAiPlan && (
            <button
              onClick={onOpenOcr}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
            >
              <ScanLine className="w-3.5 h-3.5" />
              Imputar Factura IA
            </button>
          )}
        </div>
      </section>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Ingresos OT"
          value={clpMM(stats.ingresoTotal)}
          sub={`${scopedOts.length} intervenciones`}
          accent="#1E334A"
        />
        <KpiCard
          label="Costos totales"
          value={clpMM(stats.costoTotal)}
          sub={`HH + ${scopedSupplierDocs.length} docs gasto`}
          accent="#C67A13"
        />
        <KpiCard
          label="Beneficio neto"
          value={clpMM(stats.beneficioTotal)}
          sub="Margen consolidado"
          accent="#1A7F5A"
        />
        <KpiCard
          label="Margen promedio"
          value={pct(stats.margenPromedio)}
          sub={isHolding ? 'Meta holding 36%' : `Meta ${activeTenant?.metaMargenPct ?? 35}%`}
          accent={stats.margenPromedio >= 35 ? '#1A7F5A' : '#C43E3E'}
        />
        <KpiCard
          label="Por cobrar"
          value={clpMM(stats.porCobrar)}
          sub="Facturas clientes c/IVA"
          accent="#2A5C8F"
        />
        <KpiCard
          label={isAiPlan ? 'Alertas margen IA' : 'OTs bajo meta'}
          value={String(stats.riskOts.length)}
          sub="OTs bajo meta"
          accent={stats.riskOts.length > 0 ? '#C43E3E' : '#1A7F5A'}
        />
      </div>

      {/* Operational Quick Summary Strip aligned with final quote */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <button
          onClick={() => setActiveView('edificios')}
          className="text-left card-work p-4 hover:border-[#2A5C8F]/50 transition cursor-pointer flex items-start gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#E8F0F8] text-[#2A5C8F] flex items-center justify-center flex-none">
            <Landmark className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6D6A63]">
              Condominios y Mercado Público
            </div>
            <div className="text-sm font-bold text-[#17191C] mt-0.5 font-mono-num">
              {operationalSummary.condoCount} condominios · {operationalSummary.mpCount} MP
            </div>
            <div className="text-[11px] text-[#2A5C8F] font-semibold mt-0.5">
              Ver cartera e inventario →
            </div>
          </div>
        </button>

        <button
          onClick={() => setActiveView('facturacion')}
          className="text-left card-work p-4 hover:border-[#B85A28]/50 transition cursor-pointer flex items-start gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#FBF1EB] text-[#B85A28] flex items-center justify-center flex-none">
            <Receipt className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6D6A63]">
              Corte Día 15 (Secretaría)
            </div>
            <div className="text-sm font-bold text-[#17191C] mt-0.5 font-mono-num">
              {operationalSummary.pendingDay15Count} pendientes de entrega
            </div>
            <div className="text-[11px] text-[#B85A28] font-semibold mt-0.5">
              Abrir nómina de facturación →
            </div>
          </div>
        </button>

        <button
          onClick={() => setActiveView('finanzas')}
          className="text-left card-work p-4 hover:border-[#1A7F5A]/50 transition cursor-pointer flex items-start gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#E4F3EC] text-[#1A7F5A] flex items-center justify-center flex-none">
            <CreditCard className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6D6A63]">
              Crédito del mes (Finanzas)
            </div>
            <div className="text-sm font-bold text-[#17191C] mt-0.5 font-mono-num">
              {clp(operationalSummary.creditSummary.creditoDelMes)}
            </div>
            <div className="text-[11px] text-[#1A7F5A] font-semibold mt-0.5">
              Pendiente: {clp(operationalSummary.creditSummary.pendienteDelMes)} →
            </div>
          </div>
        </button>

        <button
          onClick={() => setActiveView('inventario')}
          className="text-left card-work p-4 hover:border-[#C67A13]/50 transition cursor-pointer flex items-start gap-3"
        >
          <div className="w-9 h-9 rounded-xl bg-[#FDF4E5] text-[#C67A13] flex items-center justify-center flex-none">
            <Package className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6D6A63]">
              Bodega y camionetas
            </div>
            <div className="text-sm font-bold text-[#17191C] mt-0.5 font-mono-num">
              {operationalSummary.lowStockCount} alertas stock mínimo
            </div>
            <div className="text-[11px] text-[#C67A13] font-semibold mt-0.5">
              Revisar existencias →
            </div>
          </div>
        </button>
      </div>

      {/* Holding Multi-Company Comparison */}
      {isHolding && (
        <section className="card-work overflow-hidden">
          <div className="px-6 py-4 border-b border-[#ECE7DC] flex items-center justify-between gap-4">
            <div>
              <h2 className="font-serif-editorial text-xl font-medium">
                Comparativa por razón social (Multi-Tenant)
              </h2>
              <p className="text-xs text-[#6D6A63]">
                Haz clic en una empresa para filtrar todo el sistema por su RUT y operación aislada
              </p>
            </div>
            <Building2 className="w-5 h-5 text-[#B85A28]" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead>
                <tr className="bg-[#EFECE4]/60 text-[10.5px] uppercase tracking-[0.11em] text-[#6D6A63] text-left">
                  <th className="py-3 px-6">Empresa / RUT</th>
                  <th className="py-3 px-4 text-right">OTs</th>
                  <th className="py-3 px-4 text-right">Docs gasto</th>
                  <th className="py-3 px-4 text-right">Ingreso neto</th>
                  <th className="py-3 px-4 text-right">Costo total</th>
                  <th className="py-3 px-4 text-right">Beneficio neto</th>
                  <th className="py-3 px-4 text-center">Margen</th>
                  <th className="py-3 px-4 text-center">Bajo meta</th>
                  <th className="py-3 px-6" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {tenantRows.map(({ tenant, count, ing, cost, ben, mg, risk, docs }) => (
                  <tr
                    key={tenant.id}
                    onClick={() => setActiveTenantId(tenant.id)}
                    className="hover:bg-[#F6F3EC] cursor-pointer transition"
                  >
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-none"
                          style={{ backgroundColor: tenant.accent }}
                        />
                        <div>
                          <div className="font-semibold text-[#17191C]">{tenant.name}</div>
                          <div className="text-[11px] font-mono-num text-[#6D6A63]">
                            RUT {tenant.rut} · Meta {tenant.metaMargenPct}%
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num">{count}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num">{docs}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num">{clp(ing)}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[#6D6A63]">{clp(cost)}</td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#1A7F5A]">
                      {clp(ben)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <MarginBadge margin={mg} target={tenant.metaMargenPct} />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {risk > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#FBEAEA] text-[#A73131] text-[11px] font-bold">
                          {risk}
                        </span>
                      ) : (
                        <span className="text-xs text-[#1A7F5A]">0</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <span className="text-xs font-semibold text-[#B85A28] inline-flex items-center gap-1">
                        Ver <ArrowRight className="w-3 h-3" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Charts + AI Margin Sentinel Row */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* 6-month Bar Chart */}
        <section className="lg:col-span-7 card-work p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-serif-editorial text-xl font-medium">
                Evolución semestral: Ingresos vs. Costos
              </h2>
              <p className="text-xs text-[#6D6A63]">Valores netos mensuales en millones CLP</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#1E334A]" /> Ingresos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#C67A13]" /> Costos
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 h-52 items-end pt-4 border-b border-[#E2DBD0] pb-2">
            {historySeries.map((pt) => {
              const hIng = Math.max(8, (pt.ingresos / maxBar) * 100);
              const hCost = Math.max(8, (pt.costos / maxBar) * 100);
              return (
                <div key={pt.label} className="flex flex-col items-center h-full justify-end">
                  <div className="flex items-end gap-1.5 h-full w-full justify-center">
                    <div
                      title={`Ingresos ${pt.label}: ${clp(pt.ingresos)}`}
                      className="w-4 sm:w-6 rounded-t bg-[#1E334A] transition-all duration-500"
                      style={{ height: `${hIng}%` }}
                    />
                    <div
                      title={`Costos ${pt.label}: ${clp(pt.costos)}`}
                      className="w-4 sm:w-6 rounded-t bg-[#C67A13] transition-all duration-500"
                      style={{ height: `${hCost}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-6 gap-3 pt-2 text-center">
            {historySeries.map((pt) => (
              <div key={pt.label}>
                <div className="text-xs font-semibold text-[#17191C]">{pt.label}</div>
                <div className="text-[10.5px] font-mono-num text-[#1A7F5A]">
                  +{clpMM(pt.beneficio).replace(' MM', 'M')}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Margin Alerts / Budget Deviations Widget */}
        <section className="lg:col-span-5 card-work p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              {isAiPlan ? (
                <Sparkles className="w-4 h-4 text-[#B85A28]" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#C67A13]" />
              )}
              <h2 className="font-serif-editorial text-xl font-medium">
                {isAiPlan ? 'Centinela de Márgenes IA' : 'Control de desviaciones'}
              </h2>
            </div>
            <button
              onClick={() => setActiveView(isAiPlan ? 'ia' : 'consolidacion')}
              className="text-xs font-semibold text-[#B85A28] hover:underline cursor-pointer"
            >
              {isAiPlan ? 'Gestionar' : 'Ver detalle'}
            </button>
          </div>

          {stats.riskOts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-sm text-[#6D6A63]">
              Todas las intervenciones se encuentran sobre la meta de rentabilidad.
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {stats.riskOts.slice(0, 4).map(({ ot, fin }) => {
                const t = db.tenants.find((x) => x.id === ot.tenantId);
                return (
                  <button
                    key={ot.id}
                    onClick={() => onOpenOt(ot.id)}
                    className="w-full text-left p-3 rounded-xl border border-[#F0D1D1] bg-[#FDF7F7] hover:bg-[#FBEAEA] transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-[11px] font-bold text-[#A73131]">
                        {ot.code}
                      </span>
                      <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                    </div>
                    <div className="text-xs font-semibold text-[#17191C] mt-1 truncate">
                      {ot.title}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#6D6A63]">
                      <AlertTriangle className="w-3 h-3 text-[#C43E3E] flex-none" />
                      <span className="truncate">{fin.causaRiesgo}</span>
                    </div>
                    {isHolding && t && (
                      <div className="mt-1.5">
                        <TenantBadge name={t.shortName} accent={t.accent} />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Completed Visits Preview */}
      <section className="card-work p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-serif-editorial text-xl font-medium">
              Últimas visitas realizadas
            </h2>
            <p className="text-xs text-[#6D6A63]">
              Acceso rápido al historial detallado con diagnóstico, checklist y beneficio real
            </p>
          </div>
          <button
            onClick={() => setActiveView('historial')}
            className="text-xs font-semibold text-[#B85A28] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Ver historial completo <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {scopedOts
            .filter((o) => o.estado === 'cerrada')
            .sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''))
            .slice(0, 4)
            .map((ot) => {
              const b = db.buildings.find((x) => x.id === ot.buildingId);
              const tech = db.technicians.find((x) => x.id === ot.techId);
              const fin = computeOtFinancials(db, ot);
              return (
                <button
                  key={ot.id}
                  onClick={() => onOpenOt(ot.id)}
                  className="text-left p-4 rounded-xl border border-[#E2DBD0] bg-[#FAF8F3] hover:bg-white hover:border-[#B85A28]/50 transition cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono-num text-[11px] font-bold text-[#6D6A63]">
                      {ot.code}
                    </span>
                    <PriorityBadge priority={ot.prioridad} />
                  </div>
                  <div className="text-sm font-semibold text-[#17191C] line-clamp-2 min-h-[40px]">
                    {ot.title}
                  </div>
                  <div className="text-[11px] text-[#6D6A63] mt-1.5 truncate">
                    {b?.name} · {formatDateShort(ot.fecha)}
                  </div>
                  <div className="text-[11px] text-[#6D6A63] truncate">
                    {tech?.name} · {ot.checkin ?? '—'}–{ot.checkout ?? '—'}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#E2DBD0] flex items-center justify-between">
                    <OtStatusBadge status={derivedStatus(ot)} />
                    <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                  </div>
                </button>
              );
            })}
        </div>
      </section>
    </div>
  );
}
