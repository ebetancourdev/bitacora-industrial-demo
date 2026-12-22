import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Plus,
  Receipt,
  ScanLine,
} from 'lucide-react';
import type { Database, PlanId, SupplierDocType, SupplierInvoice } from '../types/domain';
import {
  clientInvoiceStatus,
  clp,
  clpMM,
  computeOtFinancials,
  derivedStatus,
  exportCsv,
  formatDateShort,
  pct,
} from '../utils/format';
import {
  ClientInvoiceBadge,
  KpiCard,
  MarginBadge,
  ModalShell,
  OtStatusBadge,
  SupplierDocTypeLabel,
  TenantBadge,
} from './ui';

export function ConsolidationView({
  db,
  activeTenantId,
  previewPlan,
  onOpenOt,
  onOpenOcrForOt,
  onAddSupplierInvoice,
  onCreateClientInvoice,
  onToggleSupplierPaid,
}: {
  db: Database;
  activeTenantId: string;
  previewPlan: PlanId;
  onOpenOt: (id: string) => void;
  onOpenOcrForOt: (otId: string) => void;
  onAddSupplierInvoice: (input: Omit<SupplierInvoice, 'id'>) => void;
  onCreateClientInvoice: (otIds: string[]) => void;
  onToggleSupplierPaid: (id: string) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const isAiPlan = previewPlan === 'full';
  const [filter, setFilter] = useState<'todas' | 'riesgo' | 'sin_factura_venta' | 'cerradas'>('todas');
  const [expandedId, setExpandedId] = useState<string | null>('ot-2');
  const [manualModalOtId, setManualModalOtId] = useState<string | null>(null);

  // Manual expense form
  const [mTipo, setMTipo] = useState<SupplierDocType>('factura_compra');
  const [mFolio, setMFolio] = useState('');
  const [mProveedor, setMProveedor] = useState('');
  const [mRut, setMRut] = useState('76.400.120-5');
  const [mDesc, setMDesc] = useState('');
  const [mNeto, setMNeto] = useState('');
  const [mModality, setMModality] = useState<'contado' | 'credito'>('contado');
  const [mCuotas, setMCuotas] = useState('3');
  const [mBoleta, setMBoleta] = useState('');

  const rows = useMemo(() => {
    const base = isHolding
      ? db.workOrders
      : db.workOrders.filter((o) => o.tenantId === activeTenantId);
    return base
      .map((ot) => ({
        ot,
        fin: computeOtFinancials(db, ot),
        building: db.buildings.find((b) => b.id === ot.buildingId),
        tenant: db.tenants.find((t) => t.id === ot.tenantId),
        tech: db.technicians.find((t) => t.id === ot.techId),
      }))
      .filter(({ ot, fin }) => {
        if (filter === 'riesgo') return fin.enRiesgo;
        if (filter === 'sin_factura_venta') return ot.estado === 'cerrada' && !fin.facturaVenta;
        if (filter === 'cerradas') return ot.estado === 'cerrada';
        return true;
      })
      .sort((a, b) => Number(b.fin.enRiesgo) - Number(a.fin.enRiesgo));
  }, [db, activeTenantId, isHolding, filter]);

  const totals = useMemo(() => {
    const allBase = isHolding
      ? db.workOrders
      : db.workOrders.filter((o) => o.tenantId === activeTenantId);
    const fins = allBase.map((o) => computeOtFinancials(db, o));
    const ingreso = fins.reduce((s, f) => s + f.ingresoNeto, 0);
    const hh = fins.reduce((s, f) => s + f.costoHH, 0);
    const facturas = fins.reduce((s, f) => s + f.facturasCompra + f.subcontratos, 0);
    const terreno = fins.reduce((s, f) => s + f.boletasTerreno, 0);
    const costo = hh + facturas + terreno;
    const beneficio = ingreso - costo;
    const margen = ingreso > 0 ? (beneficio / ingreso) * 100 : 0;
    const docsCount = fins.reduce((s, f) => s + f.docsCompra.length, 0);
    const riesgoCount = fins.filter((f) => f.enRiesgo).length;
    return { ingreso, hh, facturas, terreno, costo, beneficio, margen, docsCount, riesgoCount };
  }, [db, activeTenantId, isHolding]);

  const handleExport = () => {
    exportCsv('consolidacion-intervenciones.csv', [
      [
        'Codigo OT',
        'Empresa',
        'Edificio',
        'Intervencion',
        'Estado',
        'Presupuesto Ingreso Neto',
        'Presupuesto Costo',
        'Costo HH Real',
        'Facturas Compra / Subcontratos',
        'Boletas Terreno',
        'Costo Total Real',
        'Beneficio Neto',
        'Margen Real %',
        'Cant Docs Gasto',
        'Factura Venta',
      ],
      ...rows.map(({ ot, fin, building, tenant }) => [
        ot.code,
        tenant?.shortName ?? '',
        building?.name ?? '',
        ot.title,
        derivedStatus(ot),
        fin.ingresoNeto,
        fin.presupuestoCosto,
        fin.costoHH,
        fin.facturasCompra + fin.subcontratos,
        fin.boletasTerreno,
        fin.costoTotal,
        fin.beneficioNeto,
        Math.round(fin.margenPct),
        fin.docsCompra.length,
        fin.facturaVenta?.folio ?? 'Por facturar',
      ]),
    ]);
  };

  const handleSubmitManual = (e: React.FormEvent) => {
    e.preventDefault();
    const targetOt = db.workOrders.find((o) => o.id === manualModalOtId);
    const neto = Number(mNeto);
    if (!targetOt || !mFolio.trim() || !mProveedor.trim() || !neto) return;
    onAddSupplierInvoice({
      tenantId: targetOt.tenantId,
      buildingId: targetOt.buildingId,
      workOrderId: targetOt.id,
      tipo: mTipo,
      folio: mFolio.trim(),
      proveedor: mProveedor.trim(),
      rutProveedor: mRut.trim(),
      fecha: '2026-12-22',
      descripcion: mDesc.trim() || 'Insumo / gasto imputado a intervención',
      items: [mDesc.trim() || 'Gasto operacional'],
      neto,
      iva: Math.round(neto * 0.19),
      total: Math.round(neto * 1.19),
      estadoPago: mModality === 'contado' ? 'pagada' : 'pendiente',
      origen: 'manual',
      paymentModality: mModality,
      creditProvider: mModality === 'credito' ? 'Crédito / Tarjeta empresa' : undefined,
      installmentsCount: mModality === 'credito' ? Math.max(1, Number(mCuotas) || 3) : undefined,
      receiptFileName: mBoleta.trim() || `${mFolio.trim()}.pdf`,
    });
    setManualModalOtId(null);
    setMFolio('');
    setMProveedor('');
    setMDesc('');
    setMNeto('');
    setMModality('contado');
    setMBoleta('');
  };

  return (
    <div className="space-y-6 animate-fade">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Control Financiero Unitario
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Consolidación de gastos, <span className="italic text-[#B85A28]">facturas y beneficios</span>
          </h1>
          <p className="text-sm text-[#6D6A63] mt-1">
            Cada fila cruza presupuesto vs. ejecución real, facturas de proveedores, boletas de terreno, HH y factura de venta asociada.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
          {isAiPlan ? (
            <button
              onClick={() => onOpenOcrForOt(expandedId ?? rows[0]?.ot.id ?? '')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
            >
              <ScanLine className="w-3.5 h-3.5" />
              Imputar Factura con IA
            </button>
          ) : (
            <button
              onClick={() => setManualModalOtId(expandedId ?? rows[0]?.ot.id ?? null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Registrar gasto manual
            </button>
          )}
        </div>
      </div>

      {/* Totals Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <KpiCard
          label="Ingresos pactados"
          value={clpMM(totals.ingreso)}
          sub={clp(totals.ingreso)}
          accent="#1E334A"
        />
        <KpiCard
          label="HH + Terreno"
          value={clpMM(totals.hh + totals.terreno)}
          sub={`HH ${clpMM(totals.hh)} · Bol. ${totals.terreno > 0 ? clp(totals.terreno) : '$0'}`}
          accent="#2A5C8F"
        />
        <KpiCard
          label="Facturas proveedor"
          value={clpMM(totals.facturas)}
          sub={`${totals.docsCount} documentos imputados`}
          accent="#C67A13"
        />
        <KpiCard
          label="Beneficio neto"
          value={clpMM(totals.beneficio)}
          sub={`Margen real ${pct(totals.margen)}`}
          accent={totals.beneficio >= 0 ? '#1A7F5A' : '#C43E3E'}
        />
        <KpiCard
          label="OTs bajo meta"
          value={String(totals.riesgoCount)}
          sub="Requieren revisión"
          accent={totals.riesgoCount > 0 ? '#C43E3E' : '#1A7F5A'}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { k: 'todas', l: 'Todas las intervenciones' },
          { k: 'riesgo', l: `Margen bajo meta (${totals.riesgoCount})` },
          { k: 'sin_factura_venta', l: 'Cerradas por facturar' },
          { k: 'cerradas', l: 'Solo cerradas' },
        ].map((chip) => (
          <button
            key={chip.k}
            onClick={() => setFilter(chip.k as typeof filter)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              filter === chip.k
                ? 'bg-[#17191C] text-white border-[#17191C]'
                : 'bg-white text-[#5B6472] border-[#E2DBD0] hover:border-[#B85A28]'
            }`}
          >
            {chip.l}
          </button>
        ))}
      </div>

      {/* Consolidation Table */}
      <div className="card-work overflow-hidden">
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-[12px] min-w-[780px]">
            <thead>
              <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10px] uppercase tracking-[0.08em] text-[#6D6A63] text-left">
                <th className="py-3 pl-3 pr-1 w-7" />
                <th className="py-3 px-2">Intervención / Edificio</th>
                <th className="py-3 px-2">Estado</th>
                <th className="py-3 px-2 text-right">HH + Docs</th>
                <th className="py-3 px-2 text-right">Costo / Presup.</th>
                <th className="py-3 px-2 text-right">Ingreso</th>
                <th className="py-3 px-2 text-right">Beneficio / Mg.</th>
                <th className="py-3 px-3">Factura Venta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DC]">
              {rows.map(({ ot, fin, building, tenant }) => {
                const open = expandedId === ot.id;
                const st = derivedStatus(ot);
                return (
                  <React.Fragment key={ot.id}>
                    <tr
                      onClick={() => setExpandedId(open ? null : ot.id)}
                      className={`hover:bg-[#FAF8F3] cursor-pointer transition ${
                        fin.enRiesgo ? 'bg-[#FDF8F8]' : ''
                      }`}
                    >
                      <td className="py-3 pl-3 pr-1 text-[#6D6A63]">
                        {open ? (
                          <ChevronDown className="w-3.5 h-3.5 text-[#B85A28]" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </td>
                      <td className="py-3 px-2 max-w-[230px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono-num text-[10.5px] font-bold text-[#B85A28]">
                            {ot.code}
                          </span>
                          {fin.enRiesgo && (
                            <AlertTriangle className="w-3 h-3 text-[#C43E3E]" />
                          )}
                          {isHolding && tenant && (
                            <TenantBadge name={tenant.shortName} accent={tenant.accent} />
                          )}
                        </div>
                        <div className="font-semibold text-[#17191C] truncate mt-0.5">
                          {ot.title}
                        </div>
                        <div className="text-[10.5px] text-[#6D6A63] truncate">
                          {building?.name} · {formatDateShort(ot.fecha)}
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <OtStatusBadge status={st} />
                      </td>
                      <td className="py-3 px-2 text-right font-mono-num">
                        <div>{clp(fin.costoHH)}</div>
                        <div className="text-[10px] text-[#6D6A63]">
                          {fin.hhEfectivas} h · {fin.docsCompra.length} {fin.docsCompra.length === 1 ? 'doc' : 'docs'}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono-num">
                        <div className="font-semibold">{clp(fin.costoTotal)}</div>
                        <div className={`text-[10px] ${fin.desviacionCosto > 0 ? 'text-[#C43E3E] font-semibold' : 'text-[#6D6A63]'}`}>
                          {fin.desviacionCosto > 0 ? `+${clp(fin.desviacionCosto)}` : `Pres. ${clp(fin.presupuestoCosto)}`}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono-num font-semibold text-[#1E334A]">
                        {clp(fin.ingresoNeto)}
                      </td>
                      <td className="py-3 px-2 text-right">
                        <div
                          className={`font-mono-num font-bold ${
                            fin.beneficioNeto >= 0 ? 'text-[#1A7F5A]' : 'text-[#C43E3E]'
                          }`}
                        >
                          {clp(fin.beneficioNeto)}
                        </div>
                        <div className="mt-0.5 flex items-center justify-end gap-1">
                          <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                        </div>
                      </td>
                      <td className="py-3 px-3" onClick={(e) => e.stopPropagation()}>
                        {fin.facturaVenta ? (
                          <div>
                            <div className="font-mono-num text-[10.5px] font-bold">
                              {fin.facturaVenta.folio}
                            </div>
                            <ClientInvoiceBadge status={clientInvoiceStatus(fin.facturaVenta)} />
                          </div>
                        ) : ot.estado === 'cerrada' ? (
                          <button
                            onClick={() => onCreateClientInvoice([ot.id])}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1E334A] hover:bg-[#152536] text-white text-[10.5px] font-semibold cursor-pointer"
                          >
                            <Receipt className="w-3 h-3" /> Facturar
                          </button>
                        ) : (
                          <span className="text-[10.5px] text-[#6D6A63]">En curso</span>
                        )}
                      </td>
                    </tr>

                    {/* Expanded Financial Dossier Row */}
                    {open && (
                      <tr className="bg-[#FAF8F3]">
                        <td colSpan={8} className="px-5 py-4 border-t border-[#E2DBD0]">
                          <div className="grid lg:grid-cols-12 gap-5">
                            {/* Left: Linked Supplier Invoices & Receipts */}
                            <div className="lg:col-span-8">
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                <div className="flex items-center gap-2">
                                  <FileSpreadsheet className="w-4 h-4 text-[#B85A28]" />
                                  <span className="font-semibold text-sm">
                                    Facturas de compra, boletas y subcontratos imputados ({fin.docsCompra.length})
                                  </span>
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => setManualModalOtId(ot.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] text-[11px] font-semibold cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" /> Gasto manual
                                  </button>
                                  {isAiPlan && (
                                    <button
                                      onClick={() => onOpenOcrForOt(ot.id)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#B85A28] text-white text-[11px] font-semibold hover:bg-[#9E4B20] cursor-pointer"
                                    >
                                      <ScanLine className="w-3 h-3" /> Escanear factura IA
                                    </button>
                                  )}
                                </div>
                              </div>

                              {fin.docsCompra.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-[#D6CEC0] bg-white p-4 text-xs text-[#6D6A63]">
                                  Aún no hay facturas de proveedor ni boletas imputadas a esta intervención. Usa el escáner IA o registra un gasto manual para consolidar el costo real.
                                </div>
                              ) : (
                                <div className="rounded-xl border border-[#E2DBD0] bg-white overflow-hidden">
                                  <table className="w-full text-xs">
                                    <thead>
                                      <tr className="bg-[#EFECE4]/60 text-[10px] uppercase tracking-[0.08em] text-[#6D6A63] text-left">
                                        <th className="py-2 px-3">Folio</th>
                                        <th className="py-2 px-3">Tipo</th>
                                        <th className="py-2 px-3">Proveedor / Detalle</th>
                                        <th className="py-2 px-3">Origen</th>
                                        <th className="py-2 px-3 text-right">Neto</th>
                                        <th className="py-2 px-3 text-center">Pago</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ECE7DC]">
                                      {fin.docsCompra.map((doc) => (
                                        <tr key={doc.id}>
                                          <td className="py-2.5 px-3 font-mono-num font-bold">
                                            {doc.folio}
                                          </td>
                                          <td className="py-2.5 px-3 text-[#5B6472]">
                                            {SupplierDocTypeLabel(doc.tipo)}
                                          </td>
                                          <td className="py-2.5 px-3">
                                            <div className="font-semibold text-[#17191C]">
                                              {doc.proveedor}
                                            </div>
                                            <div className="text-[11px] text-[#6D6A63]">
                                              {doc.descripcion}
                                            </div>
                                          </td>
                                          <td className="py-2.5 px-3">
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
                                          <td className="py-2.5 px-3 text-right font-mono-num font-semibold">
                                            {clp(doc.neto)}
                                          </td>
                                          <td className="py-2.5 px-3 text-center">
                                            <button
                                              onClick={() => onToggleSupplierPaid(doc.id)}
                                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                                                doc.estadoPago === 'pagada'
                                                  ? 'bg-[#E4F3EC] text-[#15694A]'
                                                  : 'bg-[#FBF0DC] text-[#A6650D]'
                                              }`}
                                            >
                                              {doc.estadoPago === 'pagada' ? 'Pagada' : 'Pendiente'}
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>

                            {/* Right: Summary & Actions */}
                            <div className="lg:col-span-4 rounded-xl border border-[#E2DBD0] bg-white p-4 flex flex-col justify-between">
                              <div className="space-y-2 text-xs">
                                <div className="text-[10.5px] uppercase tracking-[0.12em] font-bold text-[#6D6A63] mb-2">
                                  Resultado consolidado
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#6D6A63]">Ingreso pactado (neto)</span>
                                  <span className="font-mono-num font-semibold">{clp(fin.ingresoNeto)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#6D6A63]">Horas hombre ({fin.hhEfectivas} h)</span>
                                  <span className="font-mono-num">−{clp(fin.costoHH)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#6D6A63]">Facturas y subcontratos</span>
                                  <span className="font-mono-num">−{clp(fin.facturasCompra + fin.subcontratos)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#6D6A63]">Boletas en terreno</span>
                                  <span className="font-mono-num">−{clp(fin.boletasTerreno)}</span>
                                </div>
                                <div className="flex justify-between pt-2 border-t border-[#E2DBD0] text-sm font-bold">
                                  <span>Beneficio neto</span>
                                  <span
                                    className={`font-mono-num ${
                                      fin.beneficioNeto >= 0 ? 'text-[#1A7F5A]' : 'text-[#C43E3E]'
                                    }`}
                                  >
                                    {clp(fin.beneficioNeto)}
                                  </span>
                                </div>
                                {fin.enRiesgo && (
                                  <div className="mt-2 p-2.5 rounded-lg bg-[#FBEAEA] text-[#A73131] text-[11px]">
                                    <strong>{isAiPlan ? 'Diagnóstico IA:' : 'Desviación:'}</strong> {fin.causaRiesgo}.
                                    {fin.adicionalSugerido > 0 && (
                                      <div className="mt-1 font-semibold">
                                        Adicional sugerido: {clp(fin.adicionalSugerido)} + IVA
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                              <button
                                onClick={() => onOpenOt(ot.id)}
                                className="mt-4 w-full py-2 rounded-lg border border-[#E2DBD0] bg-[#FAF8F3] hover:bg-[#EFECE4] text-xs font-semibold cursor-pointer"
                              >
                                Abrir ficha completa de la OT
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual Expense Modal */}
      <ModalShell
        open={manualModalOtId !== null}
        onClose={() => setManualModalOtId(null)}
        title="Registrar gasto / factura manual"
        subtitle="Se imputa inmediatamente a la orden de trabajo y recalcula el margen"
        icon={<Receipt className="w-5 h-5 text-[#B85A28]" />}
      >
        <form onSubmit={handleSubmitManual} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tipo documento</label>
              <select
                value={mTipo}
                onChange={(e) => setMTipo(e.target.value as SupplierDocType)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
              >
                <option value="factura_compra">Factura de compra</option>
                <option value="boleta_terreno">Boleta en terreno</option>
                <option value="subcontrato">Subcontrato / tercero</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Folio</label>
              <input
                required
                value={mFolio}
                onChange={(e) => setMFolio(e.target.value)}
                placeholder="F-10922"
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Proveedor</label>
              <input
                required
                value={mProveedor}
                onChange={(e) => setMProveedor(e.target.value)}
                placeholder="Repuestos Industriales SpA"
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">RUT proveedor</label>
              <input
                value={mRut}
                onChange={(e) => setMRut(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Descripción / repuestos</label>
            <input
              required
              value={mDesc}
              onChange={(e) => setMDesc(e.target.value)}
              placeholder="Ej: Kit empaquetaduras y pernos acero inoxidable"
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Monto neto (CLP)</label>
            <input
              required
              type="number"
              min={1000}
              step={500}
              value={mNeto}
              onChange={(e) => setMNeto(e.target.value)}
              placeholder="125000"
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Modalidad pago</label>
              <select
                value={mModality}
                onChange={(e) => setMModality(e.target.value as 'contado' | 'credito')}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs"
              >
                <option value="contado">Contado</option>
                <option value="credito">Crédito (cuotas)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">N° cuotas</label>
              <input
                type="number"
                min={1}
                max={24}
                disabled={mModality !== 'credito'}
                value={mCuotas}
                onChange={(e) => setMCuotas(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num disabled:opacity-45"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Boleta adjunta</label>
              <input
                value={mBoleta}
                onChange={(e) => setMBoleta(e.target.value)}
                placeholder="boleta.jpg"
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setManualModalOtId(null)}
              className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer"
            >
              Imputar gasto
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
