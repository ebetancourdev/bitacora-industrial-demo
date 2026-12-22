import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ScanLine,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { Database, SupplierInvoice } from '../types/domain';
import { clp, computeOtFinancials } from '../utils/format';
import { OcrScannerPanel } from './OcrScannerModal';
import { MarginBadge, TenantBadge } from './ui';

export function AiHubView({
  db,
  activeTenantId,
  onOpenOt,
  onAddSupplierInvoice,
  onApplyAdditional,
}: {
  db: Database;
  activeTenantId: string;
  onOpenOt: (id: string) => void;
  onAddSupplierInvoice: (inv: Omit<SupplierInvoice, 'id'>) => void;
  onApplyAdditional: (otId: string, additional: number) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const [tab, setTab] = useState<'ocr' | 'margenes'>('ocr');

  const riskOts = useMemo(() => {
    return db.workOrders
      .filter((o) => (isHolding ? true : o.tenantId === activeTenantId))
      .map((ot) => ({
        ot,
        fin: computeOtFinancials(db, ot),
        building: db.buildings.find((b) => b.id === ot.buildingId),
        tenant: db.tenants.find((t) => t.id === ot.tenantId),
      }))
      .filter((x) => x.fin.enRiesgo)
      .sort((a, b) => a.fin.margenPct - b.fin.margenPct);
  }, [db, activeTenantId, isHolding]);

  const ocrDocsCount = useMemo(
    () =>
      db.supplierInvoices.filter(
        (d) =>
          d.origen === 'ocr_ia' &&
          (isHolding ? true : d.tenantId === activeTenantId),
      ).length,
    [db.supplierInvoices, activeTenantId, isHolding],
  );

  const recoverableTotal = useMemo(
    () =>
      riskOts.reduce(
        (s, x) =>
          s +
          (x.fin.adicionalSugerido > 0
            ? x.fin.adicionalSugerido
            : Math.max(0, x.fin.desviacionCosto)),
        0,
      ),
    [riskOts],
  );

  return (
    <div className="space-y-6 animate-fade">
      {/* Header */}
      <div className="rounded-2xl border border-white/10 shadow-lg p-6 sm:p-7 bg-[#14171C] text-[#F5F2EB] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E29362]">
            <Sparkles className="w-3.5 h-3.5" /> Plan 3 · Suite Inteligente IA
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1.5">
            Inteligencia Artificial <span className="italic text-[#E29362]">aplicada al margen</span>
          </h1>
          <p className="text-sm text-[#B8B4AC] mt-1.5 max-w-2xl">
            Dos automatizaciones concretas y medibles: digitalización OCR de facturas para eliminar trabajo manual y alertas tempranas cuando un presupuesto se queda corto.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-white/6 border border-white/10 px-4 py-3">
            <div className="font-mono-num text-xl font-bold text-[#E29362]">{riskOts.length}</div>
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#A9A69E]">Bajo meta</div>
          </div>
          <div className="rounded-xl bg-white/6 border border-white/10 px-4 py-3">
            <div className="font-mono-num text-xl font-bold text-white">{ocrDocsCount}</div>
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#A9A69E]">Docs OCR IA</div>
          </div>
          <div className="rounded-xl bg-white/6 border border-white/10 px-4 py-3">
            <div className="font-mono-num text-base font-bold text-[#27A876] whitespace-nowrap">
              {recoverableTotal > 0 ? clp(recoverableTotal) : '$0'}
            </div>
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#A9A69E]">Recuperable</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2DBD0]">
        {[
          { k: 'ocr', l: '1 · Escáner OCR de Facturas', icon: ScanLine },
          { k: 'margenes', l: `2 · Centinela de Presupuestos y Márgenes (${riskOts.length})`, icon: AlertTriangle },
        ].map((item) => (
          <button
            key={item.k}
            onClick={() => setTab(item.k as typeof tab)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
              tab === item.k
                ? 'border-[#B85A28] text-[#B85A28]'
                : 'border-transparent text-[#6D6A63] hover:text-[#17191C]'
            }`}
          >
            <item.icon className="w-4 h-4" />
            {item.l}
          </button>
        ))}
      </div>

      {tab === 'ocr' && (
        <div className="card-work p-6">
          <OcrScannerPanel
            db={db}
            activeTenantId={activeTenantId}
            initialOtId={null}
            onConfirm={onAddSupplierInvoice}
          />
        </div>
      )}

      {tab === 'margenes' && (
        <div className="space-y-4">
          {riskOts.length === 0 ? (
            <div className="card-work p-10 text-center">
              <CheckCircle2 className="w-10 h-10 text-[#1A7F5A] mx-auto mb-3" />
              <div className="font-serif-editorial text-2xl font-medium">
                Todos los presupuestos están saludables
              </div>
              <p className="text-xs text-[#6D6A63] mt-1">
                No hay órdenes con margen inferior a la meta ni desviaciones críticas.
              </p>
            </div>
          ) : (
            riskOts.map(({ ot, fin, building, tenant }) => (
              <div
                key={ot.id}
                className="card-work p-5 sm:p-6 border-l-4 border-l-[#C43E3E] flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => onOpenOt(ot.id)}
                      className="font-mono-num text-xs font-bold text-[#B85A28] hover:underline cursor-pointer"
                    >
                      {ot.code}
                    </button>
                    {isHolding && tenant && (
                      <TenantBadge name={tenant.shortName} accent={tenant.accent} />
                    )}
                    <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                    <span className="text-[11px] text-[#6D6A63]">
                      Meta {fin.metaMargenPct}%
                    </span>
                  </div>
                  <h3 className="font-semibold text-base text-[#17191C]">{ot.title}</h3>
                  <div className="text-xs text-[#6D6A63]">{building?.name}</div>
                  <div className="text-xs text-[#A73131] bg-[#FBEAEA] px-3 py-2 rounded-lg mt-2">
                    <strong>Por qué se quedó corto el presupuesto:</strong> {fin.causaRiesgo}.
                  </div>
                </div>

                <div className="lg:w-72 flex-none rounded-xl bg-[#FAF8F3] border border-[#E2DBD0] p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#6D6A63]">Ingreso actual</span>
                    <span className="font-mono-num font-semibold">{clp(fin.ingresoNeto)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6D6A63]">Costo real / proyectado</span>
                    <span className="font-mono-num font-semibold">{clp(fin.costoTotal)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#E2DBD0]">
                    <span className="font-semibold">
                      {fin.adicionalSugerido > 0 ? 'Adicional sugerido IA' : 'Sobrecosto vs. presup.'}
                    </span>
                    <span className="font-mono-num font-bold text-[#1A7F5A]">
                      +{clp(fin.adicionalSugerido > 0 ? fin.adicionalSugerido : Math.max(0, fin.desviacionCosto))}
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      onApplyAdditional(
                        ot.id,
                        fin.adicionalSugerido > 0
                          ? fin.adicionalSugerido
                          : Math.max(0, fin.desviacionCosto),
                      )
                    }
                    className="w-full mt-2 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#1A7F5A] hover:bg-[#146547] text-white text-xs font-semibold cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    {fin.adicionalSugerido > 0
                      ? 'Emitir Presupuesto Adicional'
                      : 'Absorber / Recotizar Sobrecosto'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
