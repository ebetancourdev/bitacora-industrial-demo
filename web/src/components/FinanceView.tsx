import React, { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import type { Database } from '../types/domain';
import { clp, computeOtFinancials, exportCsv, pct } from '../utils/format';

export function FinanceView({
  db,
  activeTenantId,
}: {
  db: Database;
  activeTenantId: string;
}) {
  const isHolding = activeTenantId === 'holding';
  const tenants = isHolding
    ? db.tenants
    : db.tenants.filter((t) => t.id === activeTenantId);

  const report = useMemo(() => {
    const ots = isHolding
      ? db.workOrders
      : db.workOrders.filter((o) => o.tenantId === activeTenantId);
    const fins = ots.map((o) => computeOtFinancials(db, o));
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
      count: ots.length,
    };
  }, [db, activeTenantId, isHolding, tenants]);

  const handleCsv = () => {
    exportCsv('reporte-mensual-diciembre-2026.csv', [
      ['Concepto', 'Monto CLP'],
      ['Ingresos netos devengados', report.ingresos],
      ['Costo Horas Hombre', -report.costoHH],
      ['Facturas proveedores y subcontratos', -report.costoFacturas],
      ['Boletas terreno', -report.costoBoletas],
      ['Margen bruto', report.margenBruto],
      ['Gastos fijos y administracion', -report.fixedTotal],
      ['Resultado operacional', report.resultado],
    ]);
  };

  return (
    <div className="space-y-6 animate-fade">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Cierre Ejecutivo · Diciembre 2026
          </div>
          <h1 className="font-serif-editorial text-3xl font-medium mt-1">
            Reporte mensual <span className="italic text-[#B85A28]">consolidado</span>
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Exportar CSV contador
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#17191C] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
          </button>
        </div>
      </div>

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
              Generado automáticamente desde {report.count} órdenes de trabajo y sus documentos imputados · valores netos en CLP
            </p>
          </div>
          <div className="text-left md:text-right">
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#6D6A63] font-bold">
              Resultado operacional
            </div>
            <div
              className={`font-mono-num text-3xl font-bold mt-1 ${
                report.resultado >= 0 ? 'text-[#1A7F5A]' : 'text-[#C43E3E]'
              }`}
            >
              {clp(report.resultado)}
            </div>
            <div className="text-xs text-[#6D6A63]">
              {report.ingresos > 0 ? pct((report.resultado / report.ingresos) * 100) : '0%'} sobre ingresos
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-10">
          <div>
            <h3 className="font-serif-editorial text-xl font-medium mb-4">
              Detalle de ingresos y costos directos
            </h3>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-[#ECE7DC]">
                <tr>
                  <td className="py-2.5 font-medium">Ingresos devengados (OTs)</td>
                  <td className="py-2.5 text-right font-mono-num font-bold">
                    {clp(report.ingresos)}
                  </td>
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
            <h3 className="font-serif-editorial text-xl font-medium mb-4">
              Gastos fijos y administración
            </h3>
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

        <p className="text-[11px] text-[#6D6A63] border-t border-[#ECE7DC] pt-4">
          Nota: Bitácora entrega consolidación operacional y financiera por intervención con exportación CSV/Excel limpia para tu contador. No sustituye contabilidad tributaria formal ni incluye integraciones bancarias externas.
        </p>
      </article>
    </div>
  );
}
