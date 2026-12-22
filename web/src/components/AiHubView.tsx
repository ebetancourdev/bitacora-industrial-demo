import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  KeyRound,
  Printer,
  ScanLine,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { Database, SupplierInvoice } from '../types/domain';
import { clp, computeOtFinancials, formatDateFull } from '../utils/format';
import { OcrScannerPanel } from './OcrScannerModal';
import { MarginBadge, TenantBadge } from './ui';

interface ReportVersion {
  version: number;
  prompt: string;
  title: string;
  executiveSummary: string;
  findings: string;
  recommendations: string;
  createdAt: string;
  engine: 'local' | 'gemini_api';
}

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
  const [tab, setTab] = useState<'informes' | 'ocr' | 'margenes'>('informes');

  const scopedOts = useMemo(
    () =>
      db.workOrders.filter((o) => (isHolding ? true : o.tenantId === activeTenantId)),
    [db.workOrders, activeTenantId, isHolding],
  );

  // Iterative AI Report Builder State
  const [reportOtId, setReportOtId] = useState(
    scopedOts.find((o) => o.estado === 'cerrada')?.id ?? scopedOts[0]?.id ?? db.workOrders[0]?.id,
  );
  const [iterationPrompt, setIterationPrompt] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showApiCfg, setShowApiCfg] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [versions, setVersions] = useState<ReportVersion[]>([]);
  const [activeVerIdx, setActiveVerIdx] = useState(0);

  const selectedOt = db.workOrders.find((o) => o.id === reportOtId) ?? scopedOts[0];
  const selectedBuilding = selectedOt ? db.buildings.find((b) => b.id === selectedOt.buildingId) : null;
  const selectedAsset = selectedOt ? db.assets.find((a) => a.id === selectedOt.assetId) : null;
  const selectedTech = selectedOt ? db.technicians.find((t) => t.id === selectedOt.techId) : null;

  const buildReportDraft = (instruction: string, prev?: ReportVersion): ReportVersion => {
    const low = instruction.toLowerCase();
    const isExec = low.includes('ejecut') || low.includes('comit') || low.includes('condominio');
    const isCritical = low.includes('crític') || low.includes('critic') || low.includes('cotiz') || low.includes('hallaz');
    const isNextSteps = low.includes('próxim') || low.includes('proxim') || low.includes('conclu') || low.includes('recom');

    const baseTitle = selectedOt
      ? `Informe Técnico de Atención · ${selectedOt.code} — ${selectedBuilding?.name ?? ''}`
      : 'Informe Técnico para Cliente';

    const paramsText = (selectedOt?.technicalParams ?? [])
      .map((p) => `${p.param}: ${p.value} ${p.unit ?? ''} (${p.status.toUpperCase()})`)
      .join(' · ');

    const quoteInfo = selectedOt?.quote
      ? `Se adjunta respaldo de cotización asociada por ${clp(selectedOt.quote.totalNeto)} + IVA (${selectedOt.quote.hhEst} HH y ${selectedOt.quote.materials.length} ítem(s) de materiales).`
      : '';

    const executiveSummary = isExec
      ? `Estimado Comité de Administración de ${selectedBuilding?.name ?? 'la comunidad'}: presentamos el resumen ejecutivo de la intervención ${selectedOt?.tipo ?? ''} efectuada el ${formatDateFull(selectedOt?.fecha ?? null)} sobre ${selectedAsset?.name ?? 'el equipo'}. El servicio fue ejecutado en ${selectedOt?.hhReal ?? selectedOt?.hhEst ?? 0} HH efectivas por ${selectedTech?.name ?? 'nuestro equipo técnico'}, asegurando continuidad operativa y respaldo fotográfico (${selectedOt?.fotos ?? 0} capturas).`
      : prev
        ? `${prev.executiveSummary} [Ajuste aplicado: "${instruction}"]`
        : `Se informa la ejecución de la orden ${selectedOt?.code} (${selectedOt?.title}) en ${selectedBuilding?.name ?? ''}, correspondiente a equipo ${selectedAsset?.name ?? ''}. Duración efectiva: ${selectedOt?.hhReal ?? selectedOt?.hhEst ?? 0} HH, con ${selectedOt?.fotos ?? 0} fotografías de respaldo y verificación en terreno.`;

    const findings = isCritical
      ? `Diagnóstico priorizado: ${selectedOt?.diagnostico ?? selectedOt?.desc}. ${paramsText ? `Parámetros medidos: ${paramsText}. ` : ''}${quoteInfo || `Se recomienda evaluar trabajos preventivos/correctivos para mantener continuidad y resguardar la vida útil del activo.`}`
      : `${selectedOt?.diagnostico ?? selectedOt?.desc}. Trabajo ejecutado: ${selectedOt?.trabajoRealizado ?? 'En curso según pauta'}. ${paramsText ? `Mediciones: ${paramsText}.` : ''}`;

    const recommendations = isNextSteps
      ? `1) Mantener monitoreo de parámetros en la siguiente visita mensual. 2) Aprobar opportunamente las acciones correctivas cotizadas si aplica. 3) Conservar este informe como respaldo ante auditoría de ${selectedBuilding?.clientCategory === 'mercado_publico' ? 'organismo mandante' : 'comité del condominio'}.`
      : selectedOt?.observaciones || 'Equipo operativo conforme. Se recomienda seguir el plan preventivo mensual programado.';

    return {
      version: (prev?.version ?? 0) + 1,
      prompt: instruction || 'Generación inicial desde ficha de atención + fotografías + cotización',
      title: baseTitle,
      executiveSummary,
      findings,
      recommendations,
      createdAt: new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
      engine: apiKey.trim() ? 'gemini_api' : 'local',
    };
  };

  const handleGenerate = async (promptOverride?: string) => {
    if (!selectedOt) return;
    const instr = (promptOverride ?? iterationPrompt).trim();
    setGenerating(true);

    let nextVer: ReportVersion;
    const prev = versions.length > 0 ? versions[versions.length - 1] : undefined;

    if (apiKey.trim()) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `Redacta en español de Chile un informe técnico profesional SIN costos internos para el cliente ${selectedBuilding?.name} (${selectedBuilding?.client}). OT: ${selectedOt.code} - ${selectedOt.title}. Diagnóstico: ${selectedOt.diagnostico ?? selectedOt.desc}. Trabajo: ${selectedOt.trabajoRealizado ?? 'Pendiente'}. Parámetros: ${JSON.stringify(selectedOt.technicalParams ?? [])}. Fotos: ${selectedOt.fotos}. Cotización cliente: ${selectedOt.quote ? clp(selectedOt.quote.totalNeto) + ' + IVA' : 'N/A'}. Instrucción de iteración: ${instr || 'Generar v1 ejecutivo y claro'}. Responde con JSON puro: {"executiveSummary":"...","findings":"...","recommendations":"..."}`,
                    },
                  ],
                },
              ],
            }),
          },
        );
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        const match = text.match(/\{[\s\S]*\}/);
        const parsed = match ? JSON.parse(match[0]) : null;
        if (parsed?.executiveSummary) {
          nextVer = {
            version: (prev?.version ?? 0) + 1,
            prompt: instr || 'Generación v1 vía API Gemini',
            title: `Informe Técnico · ${selectedOt.code} — ${selectedBuilding?.name ?? ''}`,
            executiveSummary: parsed.executiveSummary,
            findings: parsed.findings ?? '',
            recommendations: parsed.recommendations ?? '',
            createdAt: new Date().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
            engine: 'gemini_api',
          };
        } else {
          nextVer = buildReportDraft(instr, prev);
        }
      } catch {
        nextVer = buildReportDraft(instr, prev);
      }
    } else {
      await new Promise((r) => setTimeout(r, 420));
      nextVer = buildReportDraft(instr, prev);
    }

    setVersions((cur) => {
      const updated = [...cur, nextVer];
      setActiveVerIdx(updated.length - 1);
      return updated;
    });
    setIterationPrompt('');
    setGenerating(false);
  };

  const currentReport = versions[activeVerIdx] ?? null;

  const riskOts = useMemo(() => {
    return scopedOts
      .map((ot) => ({
        ot,
        fin: computeOtFinancials(db, ot),
        building: db.buildings.find((b) => b.id === ot.buildingId),
        tenant: db.tenants.find((t) => t.id === ot.tenantId),
      }))
      .filter((x) => x.fin.enRiesgo)
      .sort((a, b) => a.fin.margenPct - b.fin.margenPct);
  }, [db, scopedOts]);

  const ocrDocsCount = useMemo(
    () =>
      db.supplierInvoices.filter(
        (d) => d.origen === 'ocr_ia' && (isHolding ? true : d.tenantId === activeTenantId),
      ).length,
    [db.supplierInvoices, activeTenantId, isHolding],
  );

  const recoverableTotal = useMemo(
    () =>
      riskOts.reduce(
        (s, x) =>
          s + (x.fin.adicionalSugerido > 0 ? x.fin.adicionalSugerido : Math.max(0, x.fin.desviacionCosto)),
        0,
      ),
    [riskOts],
  );

  return (
    <div className="space-y-6 animate-fade">
      {/* Header */}
      <div className="no-print rounded-2xl border border-white/10 shadow-lg p-6 sm:p-7 bg-[#14171C] text-[#F5F2EB] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#E29362]">
            <Sparkles className="w-3.5 h-3.5" /> Modelo Full Suite + IA (Módulos Extra)
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1.5">
            Informes PDF con IA, <span className="italic text-[#E29362]">OCR y Centinela</span>
          </h1>
          <p className="text-sm text-[#B8B4AC] mt-1.5 max-w-2xl">
            Crea reportes PDF profesionales para tus clientes de forma iterativa usando fotografías, ficha de atención y cotización, más digitalización OCR de boletas y alertas de margen.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-white/6 border border-white/10 px-4 py-3">
            <div className="font-mono-num text-xl font-bold text-[#E29362]">{versions.length}</div>
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#A9A69E]">Versiones IA</div>
          </div>
          <div className="rounded-xl bg-white/6 border border-white/10 px-4 py-3">
            <div className="font-mono-num text-xl font-bold text-white">{ocrDocsCount}</div>
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#A9A69E]">Docs OCR</div>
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
      <div className="no-print flex flex-wrap gap-2 border-b border-[#E2DBD0]">
        {[
          { k: 'informes', l: '1 · Informes PDF con IA Iterativa (Extra 1)', icon: FileText },
          { k: 'ocr', l: '2 · Escáner OCR Boletas/Facturas (Extra 2)', icon: ScanLine },
          { k: 'margenes', l: `3 · Centinela de Márgenes (${riskOts.length})`, icon: AlertTriangle },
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

      {/* TAB 1: ITERATIVE PDF REPORT STUDIO */}
      {tab === 'informes' && (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Controls Panel */}
          <div className="lg:col-span-5 no-print card-work p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-serif-editorial text-xl font-medium">Asistente Iterativo IA</h3>
              <button
                onClick={() => setShowApiCfg((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B6472] hover:text-[#B85A28] cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" /> API Key
              </button>
            </div>

            {showApiCfg && (
              <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E2DBD0] space-y-1.5">
                <label className="block text-[10.5px] font-bold uppercase text-[#6D6A63]">
                  Gemini API Key (opcional — modo local activo si está vacío)
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIza..."
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1">Selecciona la mantención / ficha de atención</label>
              <select
                value={reportOtId}
                onChange={(e) => {
                  setReportOtId(e.target.value);
                  setVersions([]);
                  setActiveVerIdx(0);
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs"
              >
                {scopedOts.map((o) => {
                  const b = db.buildings.find((x) => x.id === o.buildingId);
                  return (
                    <option key={o.id} value={o.id}>
                      {o.code} · {b?.name} — {o.title.slice(0, 34)}
                    </option>
                  );
                })}
              </select>
            </div>

            {selectedOt && (
              <div className="p-3 rounded-xl bg-[#FAF8F3] border border-[#ECE7DC] text-[11.5px] space-y-1">
                <div className="font-semibold text-[#17191C]">Insumos que usará la IA:</div>
                <div className="text-[#6D6A63]">
                  • Ficha técnica + {selectedOt.technicalParams?.length ?? 0} parámetros medidos
                </div>
                <div className="text-[#6D6A63]">• {selectedOt.fotos} fotografías de respaldo</div>
                <div className="text-[#6D6A63]">
                  • Cotización asociada: {selectedOt.quote ? `${clp(selectedOt.quote.totalNeto)} + IVA` : 'Sin cotización correctiva'}
                </div>
                <div className="text-[#1A7F5A] font-medium">
                  • Excluye automáticamente costos internos y márgenes
                </div>
              </div>
            )}

            <div>
              <div className="text-[10.5px] font-bold uppercase text-[#6D6A63] mb-1.5">
                Prompts rápidos de iteración
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Tono ejecutivo para comité de condominio',
                  'Destacar hallazgos críticos y cotización',
                  'Agregar conclusiones y próximos pasos',
                ].map((p) => (
                  <button
                    key={p}
                    disabled={generating}
                    onClick={() => handleGenerate(p)}
                    className="px-2.5 py-1 rounded-lg bg-[#EFECE4] hover:bg-[#E2DBD0] text-[11px] font-medium text-[#17191C] cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleGenerate();
              }}
              className="space-y-2"
            >
              <textarea
                rows={3}
                value={iterationPrompt}
                onChange={(e) => setIterationPrompt(e.target.value)}
                placeholder="Ej: Redacta el primer borrador o pide un ajuste puntual (ej: enfatiza la recomendación de cambio de válvula)…"
                className="w-full px-3 py-2 rounded-xl border border-[#E2DBD0] bg-white text-xs outline-none focus:border-[#B85A28]"
              />
              <button
                type="submit"
                disabled={generating}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                {generating
                  ? 'Generando iteración con IA…'
                  : versions.length === 0
                    ? 'Generar borrador v1 con IA'
                    : `Aplicar iteración v${versions.length + 1}`}
              </button>
            </form>

            {versions.length > 0 && (
              <div className="pt-2 border-t border-[#ECE7DC]">
                <div className="text-[10.5px] font-bold uppercase text-[#6D6A63] mb-1.5">
                  Historial de versiones
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {versions.map((v, idx) => (
                    <button
                      key={v.version}
                      onClick={() => setActiveVerIdx(idx)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono-num font-bold cursor-pointer ${
                        idx === activeVerIdx
                          ? 'bg-[#17191C] text-white'
                          : 'bg-[#FAF8F3] border border-[#E2DBD0] text-[#5B6472]'
                      }`}
                    >
                      v{v.version}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live PDF Preview */}
          <div className="lg:col-span-7 card-work print-surface overflow-hidden">
            {!currentReport ? (
              <div className="p-12 text-center space-y-3">
                <Sparkles className="w-10 h-10 text-[#B85A28] mx-auto" />
                <div className="font-serif-editorial text-2xl font-medium">
                  Genera tu primer informe con IA
                </div>
                <p className="text-xs text-[#6D6A63] max-w-md mx-auto">
                  Selecciona una visita a la izquierda y presiona <strong>«Generar borrador v1 con IA»</strong>. Luego podrás iterar la redacción las veces que necesites antes de exportar el PDF para el cliente.
                </p>
              </div>
            ) : (
              <div className="p-7 sm:p-9 space-y-6 bg-white">
                <div className="flex items-start justify-between gap-4 border-b-2 border-[#17191C] pb-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B85A28]">
                      Informe para Cliente · Versión v{currentReport.version} · {currentReport.engine === 'gemini_api' ? 'API Gemini' : 'Motor IA Demo'}
                    </div>
                    <h2 className="font-serif-editorial text-2xl font-medium mt-1">
                      {currentReport.title}
                    </h2>
                    <div className="text-xs text-[#6D6A63] mt-0.5">
                      {selectedBuilding?.client} · Equipo: {selectedAsset?.name} · {selectedOt?.fotos} fotos adjuntas
                    </div>
                  </div>
                  <button
                    onClick={() => window.print()}
                    className="no-print inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#17191C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" /> Exportar PDF
                  </button>
                </div>

                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#6D6A63] mb-1">
                    Resumen Ejecutivo
                  </div>
                  <p className="text-sm text-[#17191C] leading-relaxed">
                    {currentReport.executiveSummary}
                  </p>
                </div>

                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#6D6A63] mb-1">
                    Hallazgos, Ficha de Atención y Parámetros
                  </div>
                  <p className="text-sm text-[#17191C] leading-relaxed">
                    {currentReport.findings}
                  </p>
                </div>

                {(selectedOt?.technicalParams ?? []).length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {selectedOt?.technicalParams.map((p) => (
                      <div key={p.id} className="p-2.5 rounded-lg bg-[#FAF8F3] border border-[#ECE7DC] flex justify-between text-xs">
                        <span className="text-[#4B5563]">{p.param}</span>
                        <span className="font-mono-num font-bold">
                          {p.value} {p.unit ?? ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#6D6A63] mb-1">
                    Conclusiones y Recomendaciones
                  </div>
                  <p className="text-sm text-[#17191C] leading-relaxed">
                    {currentReport.recommendations}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#ECE7DC] flex flex-wrap justify-between text-[11px] text-[#6D6A63]">
                  <span>Recepción: {selectedOt?.recibidoPor ?? 'Administración en sitio'}</span>
                  <span>Iteración generada a las {currentReport.createdAt} · Sin costos internos</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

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
            </div>
          ) : (
            riskOts.map(({ ot, fin, building, tenant }) => (
              <div
                key={ot.id}
                className="card-work p-5 sm:p-6 border-l-4 border-l-[#C43E3E] flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => onOpenOt(ot.id)} className="font-mono-num text-xs font-bold text-[#B85A28] hover:underline cursor-pointer">
                      {ot.code}
                    </button>
                    {isHolding && tenant && <TenantBadge name={tenant.shortName} accent={tenant.accent} />}
                    <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                  </div>
                  <h3 className="font-semibold text-base text-[#17191C]">{ot.title}</h3>
                  <div className="text-xs text-[#6D6A63]">{building?.name}</div>
                  <div className="text-xs text-[#A73131] bg-[#FBEAEA] px-3 py-2 rounded-lg mt-2">
                    <strong>Causa del desvío:</strong> {fin.causaRiesgo}.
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
                    <span className="font-semibold">Adicional sugerido IA</span>
                    <span className="font-mono-num font-bold text-[#1A7F5A]">
                      +{clp(fin.adicionalSugerido > 0 ? fin.adicionalSugerido : Math.max(0, fin.desviacionCosto))}
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      onApplyAdditional(
                        ot.id,
                        fin.adicionalSugerido > 0 ? fin.adicionalSugerido : Math.max(0, fin.desviacionCosto),
                      )
                    }
                    className="w-full mt-2 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#1A7F5A] hover:bg-[#146547] text-white text-xs font-semibold cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    Emitir Presupuesto Adicional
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
