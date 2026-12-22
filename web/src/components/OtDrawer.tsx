import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  ListChecks,
  MinusCircle,
  Plus,
  ScanLine,
  Trash2,
  TrendingUp,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ActorRole,
  CorrectiveStage,
  Database,
  OtPriority,
  OtStatus,
  PlanId,
  TechParameterReading,
  UserRole,
} from '../types/domain';
import {
  clp,
  computeOtFinancials,
  CORRECTIVE_STAGES,
  derivedStatus,
  formatDateFull,
} from '../utils/format';
import {
  CorrectiveStageBadge,
  MarginBadge,
  OtStatusBadge,
  OtTypeTag,
  PriorityBadge,
  SupplierDocTypeLabel,
  TenantBadge,
} from './ui';

export function OtDrawer({
  db,
  otId,
  previewPlan,
  activeRole = 'jefatura',
  onClose,
  onUpdateStatus,
  onUpdateCorrectiveStage,
  onToggleChecklist,
  onAddWorkPlanStep,
  onToggleWorkPlanStep,
  onRemoveWorkPlanStep,
  onUpdateTechnicalParams,
  onCreateCorrectiveFromPreventive,
  onOpenOcrForOt,
  onApplyAdditional,
  onCreateClientInvoice,
}: {
  db: Database;
  otId: string | null;
  previewPlan: PlanId;
  activeRole?: UserRole;
  onClose: () => void;
  onUpdateStatus: (otId: string, estado: OtStatus) => void;
  onUpdateCorrectiveStage: (otId: string, stage: CorrectiveStage) => void;
  onToggleChecklist: (otId: string, idx: number) => void;
  onAddWorkPlanStep: (otId: string, text: string, role: ActorRole) => void;
  onToggleWorkPlanStep: (otId: string, stepId: string) => void;
  onRemoveWorkPlanStep: (otId: string, stepId: string) => void;
  onUpdateTechnicalParams: (otId: string, params: TechParameterReading[]) => void;
  onCreateCorrectiveFromPreventive: (payload: {
    originPreventiveOtId: string;
    title: string;
    prioridad: OtPriority;
    desc: string;
    hhEst: number;
    hhRate: number;
    materials: Array<{ name: string; qty: number; unitCost: number }>;
    notes?: string;
  }) => unknown;
  onOpenOcrForOt: (otId: string) => void;
  onApplyAdditional: (otId: string, additional: number) => void;
  onCreateClientInvoice: (otIds: string[]) => void;
}) {
  const isTech = activeRole === 'tecnico';
  const [newStep, setNewStep] = useState('');
  const [stepRole, setStepRole] = useState<ActorRole>(isTech ? 'tecnico' : 'jefatura');

  // New technical parameter
  const [pName, setPName] = useState('');
  const [pVal, setPVal] = useState('');
  const [pUnit, setPUnit] = useState('');
  const [pRange, setPRange] = useState('');
  const [pStatus, setPStatus] = useState<TechParameterReading['status']>('ok');

  // Detect corrective from preventive inline panel
  const [corrOpen, setCorrOpen] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cPri, setCPri] = useState<OtPriority>('P2');
  const [cHH, setCHH] = useState('4');
  const [cRate, setCRate] = useState('28000');
  const [cMats, setCMats] = useState<Array<{ name: string; qty: number; unitCost: number }>>([
    { name: '', qty: 1, unitCost: 45000 },
  ]);

  useEffect(() => {
    setCorrOpen(false);
    if (!otId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [otId, onClose]);

  if (!otId) return null;
  const ot = db.workOrders.find((o) => o.id === otId);
  if (!ot) return null;

  const building = db.buildings.find((b) => b.id === ot.buildingId);
  const asset = db.assets.find((a) => a.id === ot.assetId);
  const tech = db.technicians.find((t) => t.id === ot.techId);
  const tech2 = ot.tech2Id ? db.technicians.find((t) => t.id === ot.tech2Id) : undefined;
  const tenant = db.tenants.find((t) => t.id === ot.tenantId);
  const fin = computeOtFinancials(db, ot);
  const isAiPlan = previewPlan === 'full';
  const suggestedAdjustment =
    fin.adicionalSugerido > 0 ? fin.adicionalSugerido : Math.max(0, fin.desviacionCosto);

  const steps: { id: OtStatus; label: string }[] = [
    { id: 'programada', label: 'Programada' },
    { id: 'en-curso', label: 'En curso' },
    { id: 'en-espera', label: 'En espera' },
    { id: 'cerrada', label: 'Cerrada' },
  ];

  const matTotal = cMats.reduce((s, m) => s + (m.name.trim() ? m.qty * m.unitCost : 0), 0);
  const quotePreviewTotal = Math.round((Number(cHH) || 0) * (Number(cRate) || 0) + matTotal);

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex justify-end bg-[#0E1012]/55 backdrop-blur-[2px] animate-fade no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="w-full max-w-[580px] h-full bg-[#F6F3EC] border-l border-[#E2DBD0] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-5 bg-white border-b border-[#E2DBD0]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-num text-xs font-bold text-[#B85A28]">{ot.code}</span>
              <OtTypeTag tipo={ot.tipo} />
              <PriorityBadge priority={ot.prioridad} />
              <OtStatusBadge status={derivedStatus(ot)} />
              {ot.tipo === 'correctiva' && ot.correctiveStage && (
                <CorrectiveStageBadge stage={ot.correctiveStage} />
              )}
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar panel"
              className="w-8 h-8 rounded-lg hover:bg-[#EFECE4] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <h2 className="font-serif-editorial text-2xl font-medium mt-2 leading-tight">{ot.title}</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6D6A63] mt-1">
            <span>{building?.name}</span>
            {tenant && <TenantBadge name={tenant.shortName} accent={tenant.accent} />}
          </div>

          <div className="grid grid-cols-4 gap-1.5 mt-4">
            {steps.map((s) => (
              <button
                key={s.id}
                onClick={() => onUpdateStatus(ot.id, s.id)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                  ot.estado === s.id
                    ? 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#5B6472] border-[#E2DBD0] hover:border-[#B85A28]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {ot.tipo === 'correctiva' && (
            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#6D6A63]">Estado facturación correctiva:</span>
              <select
                value={ot.correctiveStage ?? 'detectada'}
                onChange={(e) => onUpdateCorrectiveStage(ot.id, e.target.value as CorrectiveStage)}
                className="px-2.5 py-1 rounded-lg border border-[#E2DBD0] bg-[#FAF8F3] text-xs font-semibold"
              >
                {CORRECTIVE_STAGES.map((st) => (
                  <option key={st.id} value={st.id}>{st.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto scroll-thin p-5 space-y-5">
          {/* Meta */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
              <div className="text-[10px] uppercase font-bold text-[#6D6A63]">Fecha</div>
              <div className="font-semibold mt-0.5">{formatDateFull(ot.fecha)}</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
              <div className="text-[10px] uppercase font-bold text-[#6D6A63]">Equipo / Activo</div>
              <div className="font-semibold mt-0.5">{asset?.name}</div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
              <div className="text-[10px] uppercase font-bold text-[#6D6A63]">Técnico(s)</div>
              <div className="font-semibold mt-0.5">
                {tech?.name}
                {tech2 ? ` + ${tech2.name}` : ''}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
              <div className="text-[10px] uppercase font-bold text-[#6D6A63]">Horario</div>
              <div className="font-mono-num font-semibold mt-0.5">
                {ot.checkin ? `${ot.checkin} — ${ot.checkout ?? 'en terreno'}` : 'Sin iniciar'}
              </div>
            </div>
          </div>

          <p className="text-[13px] text-[#3B3E45] leading-relaxed">{ot.desc}</p>

          {/* Corrective Quote Breakdown (hidden for technicians) */}
          {!isTech && ot.quote && (
            <div className="rounded-xl bg-[#EEF4FA] border border-[#BFD3EA] p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-[0.08em] text-[#1E4B7A]">
                  Cotización correctiva (HH + Materiales)
                </span>
                <span className="font-mono-num font-bold text-sm text-[#1E4B7A]">
                  {clp(ot.quote.totalNeto)} + IVA
                </span>
              </div>
              <div className="flex justify-between text-[#3B3E45]">
                <span>Mano de obra ({ot.quote.hhEst} h × {clp(ot.quote.hhRate)})</span>
                <span className="font-mono-num">{clp(ot.quote.hhEst * ot.quote.hhRate)}</span>
              </div>
              {ot.quote.materials.map((m) => (
                <div key={m.id} className="flex justify-between text-[#3B3E45]">
                  <span>{m.qty}× {m.name}</span>
                  <span className="font-mono-num">{clp(m.qty * m.unitCost)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Detect Corrective & Quote from Preventive */}
          {ot.tipo === 'preventiva' && (
            <div className="rounded-xl border border-[#C86D3B]/45 bg-[#FBF1EB] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#9E4B20]">
                  <Wrench className="w-4 h-4" />
                  ¿Se detectó una mantención correctiva en esta visita?
                </div>
                <button
                  onClick={() => setCorrOpen((v) => !v)}
                  className="px-3 py-1 rounded-lg bg-[#B85A28] text-white text-[11px] font-semibold cursor-pointer"
                >
                  {corrOpen ? 'Cerrar' : 'Detectar y cotizar'}
                </button>
              </div>

              {corrOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!cTitle.trim()) return;
                    onCreateCorrectiveFromPreventive({
                      originPreventiveOtId: ot.id,
                      title: cTitle.trim(),
                      prioridad: cPri,
                      desc: cDesc.trim(),
                      hhEst: Number(cHH) || 2,
                      hhRate: Number(cRate) || 28000,
                      materials: cMats.filter((m) => m.name.trim()),
                    });
                    setCTitle('');
                    setCDesc('');
                    setCorrOpen(false);
                  }}
                  className="space-y-3 pt-2 border-t border-[#E6C9B5]"
                >
                  <input
                    required
                    value={cTitle}
                    onChange={(e) => setCTitle(e.target.value)}
                    placeholder="Hallazgo / trabajo correctivo requerido"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-[#6D6A63]">Prioridad</label>
                      <select value={cPri} onChange={(e) => setCPri(e.target.value as OtPriority)} className="w-full px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                        <option value="P1">P1 Crítica</option>
                        <option value="P2">P2 Alta</option>
                        <option value="P3">P3 Normal</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6D6A63]">HH estimadas</label>
                      <input type="number" min={0.5} step={0.5} value={cHH} onChange={(e) => setCHH(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6D6A63]">Valor HH (CLP)</label>
                      <input type="number" value={cRate} onChange={(e) => setCRate(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px] font-bold text-[#6D6A63]">
                      <span>Materiales a cotizar</span>
                      <button
                        type="button"
                        onClick={() => setCMats((prev) => [...prev, { name: '', qty: 1, unitCost: 25000 }])}
                        className="text-[#B85A28] cursor-pointer"
                      >
                        + Agregar material
                      </button>
                    </div>
                    {cMats.map((m, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5">
                        <input
                          value={m.name}
                          onChange={(e) =>
                            setCMats((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                          }
                          placeholder="Repuesto / material"
                          className="col-span-6 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs"
                        />
                        <input
                          type="number"
                          min={1}
                          value={m.qty}
                          onChange={(e) =>
                            setCMats((prev) => prev.map((x, i) => (i === idx ? { ...x, qty: Number(e.target.value) } : x)))
                          }
                          className="col-span-2 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num"
                        />
                        <input
                          type="number"
                          value={m.unitCost}
                          onChange={(e) =>
                            setCMats((prev) => prev.map((x, i) => (i === idx ? { ...x, unitCost: Number(e.target.value) } : x)))
                          }
                          className="col-span-4 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E6C9B5]">
                    <span className="text-xs font-bold text-[#9E4B20] font-mono-num">
                      Cotización total: {clp(quotePreviewTotal)} + IVA
                    </span>
                    <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#1A7F5A] text-white text-xs font-semibold cursor-pointer">
                      Crear correctiva y cotización
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Plan de Trabajo paso a paso */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ListChecks className="w-4 h-4 text-[#B85A28]" />
              <h3 className="font-semibold text-sm">
                Plan de trabajo paso a paso ({(ot.workPlan ?? []).filter((s) => s.done).length}/{(ot.workPlan ?? []).length})
              </h3>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DBD0] divide-y divide-[#ECE7DC] overflow-hidden">
              {(ot.workPlan ?? []).map((step) => (
                <div key={step.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <button
                    onClick={() => onToggleWorkPlanStep(ot.id, step.id)}
                    className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                  >
                    <CheckCircle2 className={`w-4 h-4 flex-none ${step.done ? 'text-[#1A7F5A]' : 'text-[#CFC5B4]'}`} />
                    <span className={step.done ? 'line-through text-[#6D6A63]' : 'text-[#17191C]'}>{step.text}</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EFECE4] text-[#5B6472] uppercase font-bold">
                      {step.createdByRole}
                    </span>
                    <button onClick={() => onRemoveWorkPlanStep(ot.id, step.id)} className="text-[#9B9890] hover:text-[#C43E3E] cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newStep.trim()) return;
                  onAddWorkPlanStep(ot.id, newStep.trim(), stepRole);
                  setNewStep('');
                }}
                className="p-2.5 bg-[#FAF8F3] flex gap-1.5"
              >
                <input
                  value={newStep}
                  onChange={(e) => setNewStep(e.target.value)}
                  placeholder="Agregar paso específico para esta visita…"
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs"
                />
                <select value={stepRole} onChange={(e) => setStepRole(e.target.value as ActorRole)} className="px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px]">
                  <option value="jefatura">Jefatura</option>
                  <option value="tecnico">Técnico</option>
                </select>
                <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-[#17191C] text-white text-xs font-semibold cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Ficha de Atención Técnica: Parámetros */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-[#2A5C8F]" />
              <h3 className="font-semibold text-sm">Ficha de atención · Parámetros técnicos</h3>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DBD0] overflow-hidden">
              {(ot.technicalParams ?? []).length > 0 && (
                <div className="divide-y divide-[#ECE7DC]">
                  {ot.technicalParams.map((p) => (
                    <div key={p.id} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-semibold">{p.param}</div>
                        {p.expectedRange && <div className="text-[10.5px] text-[#6D6A63]">Rango esperado: {p.expectedRange}</div>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num font-bold">
                          {p.value} {p.unit ?? ''}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            p.status === 'ok'
                              ? 'bg-[#E4F3EC] text-[#15694A]'
                              : p.status === 'alerta'
                                ? 'bg-[#FBF0DC] text-[#A6650D]'
                                : 'bg-[#FBEAEA] text-[#A73131]'
                          }`}
                        >
                          {p.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!pName.trim() || !pVal.trim()) return;
                  const next: TechParameterReading = {
                    id: `tp-${Date.now()}`,
                    param: pName.trim(),
                    value: pVal.trim(),
                    unit: pUnit.trim() || undefined,
                    expectedRange: pRange.trim() || undefined,
                    status: pStatus,
                  };
                  onUpdateTechnicalParams(ot.id, [...(ot.technicalParams ?? []), next]);
                  setPName('');
                  setPVal('');
                  setPUnit('');
                  setPRange('');
                }}
                className="p-2.5 bg-[#FAF8F3] grid grid-cols-12 gap-1.5"
              >
                <input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Parámetro (ej: Presión)" className="col-span-4 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px]" />
                <input value={pVal} onChange={(e) => setPVal(e.target.value)} placeholder="Valor" className="col-span-2 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px] font-mono-num" />
                <input value={pUnit} onChange={(e) => setPUnit(e.target.value)} placeholder="Unid." className="col-span-2 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px]" />
                <select value={pStatus} onChange={(e) => setPStatus(e.target.value as TechParameterReading['status'])} className="col-span-3 px-1.5 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px]">
                  <option value="ok">OK</option>
                  <option value="alerta">Alerta</option>
                  <option value="critico">Crítico</option>
                </select>
                <button type="submit" className="col-span-1 rounded-lg bg-[#2A5C8F] text-white flex items-center justify-center cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Financial Dossier (Internal Office View Only) */}
          {!isTech && (
          <div className="rounded-xl bg-white border border-[#E2DBD0] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-sm">Centro de costos / Consolidación (uso interno)</h3>
              <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6D6A63]">Horas hombre ({fin.hhEfectivas} h)</span>
                <span className="font-mono-num">{clp(fin.costoHH)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6D6A63]">Facturas proveedor y subcontratos</span>
                <span className="font-mono-num">{clp(fin.facturasCompra + fin.subcontratos)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6D6A63]">Boletas en terreno</span>
                <span className="font-mono-num">{clp(fin.boletasTerreno)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#ECE7DC] font-semibold">
                <span>Costo total</span>
                <span className="font-mono-num">{clp(fin.costoTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6D6A63]">Ingreso pactado neto</span>
                <span className="font-mono-num font-semibold text-[#1E334A]">{clp(fin.ingresoNeto)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1">
                <span>Beneficio neto</span>
                <span className={`font-mono-num ${fin.beneficioNeto >= 0 ? 'text-[#1A7F5A]' : 'text-[#C43E3E]'}`}>
                  {clp(fin.beneficioNeto)}
                </span>
              </div>
            </div>

            {fin.docsCompra.length > 0 && (
              <div className="pt-3 border-t border-[#ECE7DC] space-y-1.5">
                <div className="text-[10.5px] uppercase font-bold text-[#6D6A63]">
                  Documentos imputados ({fin.docsCompra.length})
                </div>
                {fin.docsCompra.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between text-xs bg-[#FAF8F3] px-2.5 py-1.5 rounded-lg">
                    <div className="truncate pr-2">
                      <span className="font-mono-num font-bold mr-1">{doc.folio}</span>
                      <span className="text-[#6D6A63]">
                        {SupplierDocTypeLabel(doc.tipo)} · {doc.proveedor}
                        {doc.paymentModality === 'credito' ? ` (Crédito ${doc.installmentsCount}c)` : ''}
                      </span>
                    </div>
                    <span className="font-mono-num font-semibold flex-none">{clp(doc.neto)}</span>
                  </div>
                ))}
              </div>
            )}

            {fin.enRiesgo && (
              <div className="p-3 rounded-lg bg-[#FBEAEA] text-[#A73131] text-xs space-y-2">
                <div>
                  <strong>{isAiPlan ? 'Alerta IA:' : 'Desviación detectada:'}</strong> {fin.causaRiesgo}.
                </div>
                {suggestedAdjustment > 0 && (
                  <button
                    onClick={() => onApplyAdditional(ot.id, suggestedAdjustment)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A7F5A] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <TrendingUp className="w-3 h-3" />
                    {fin.adicionalSugerido > 0
                      ? `Aplicar adicional sugerido (+${clp(suggestedAdjustment)})`
                      : `Recotizar sobrecosto (+${clp(suggestedAdjustment)})`}
                  </button>
                )}
              </div>
            )}
          </div>
          )}

          {/* Checklist */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <ClipboardCheck className="w-4 h-4 text-[#1A7F5A]" />
              <h3 className="font-semibold text-sm">Checklist rápido</h3>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DBD0] divide-y divide-[#ECE7DC] overflow-hidden">
              {ot.checklist.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => onToggleChecklist(ot.id, idx)}
                  className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF8F3] flex items-center justify-between gap-2 text-xs cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    {item.st === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#1A7F5A]" />
                    ) : item.st === 'fail' ? (
                      <XCircle className="w-4 h-4 text-[#C43E3E]" />
                    ) : (
                      <MinusCircle className="w-4 h-4 text-[#9B9890]" />
                    )}
                    <span>{item.label}</span>
                  </div>
                  <span className="text-[10.5px] text-[#6D6A63]">
                    {item.st === 'ok' ? 'Conforme' : item.st === 'fail' ? 'Observado' : item.st === 'na' ? 'No aplica' : 'Tocar'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        {!isTech && (isAiPlan || (ot.estado === 'cerrada' && !fin.facturaVenta)) && (
          <div className="p-4 bg-white border-t border-[#E2DBD0] flex flex-wrap gap-2">
            {isAiPlan && (
              <button
                onClick={() => onOpenOcrForOt(ot.id)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" /> Escanear Factura IA
              </button>
            )}
            {ot.estado === 'cerrada' && !fin.facturaVenta && (
              <button
                onClick={() => onCreateClientInvoice([ot.id])}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#1E334A] text-white text-xs font-semibold cursor-pointer"
              >
                Facturar OT
              </button>
            )}
          </div>
        )}
      </aside>
    </div>,
    document.body,
  );
}
