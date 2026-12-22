import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ClipboardCheck,
  Flag,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import type {
  Asset,
  ChecklistItem,
  Database,
  DerivedOtStatus,
  OtPriority,
  OtStatus,
  PaymentModality,
  TechParameterReading,
  WorkOrder,
  WorkPlanStep,
} from '../types/domain';
import {
  clp,
  derivedStatus,
  durationLabel,
  formatDateFull,
  formatDateShort,
  TODAY_ISO,
} from '../utils/format';

type FieldTab = 'hoy' | 'agenda' | 'horas' | 'perfil';

const STATUS_STYLE: Record<
  DerivedOtStatus,
  { label: string; badge: string; dot: string }
> = {
  programada: { label: 'Programada', badge: 'bg-white/10 text-[#D4D2CC]', dot: '#9CA3AF' },
  'en-curso': { label: 'En curso', badge: 'bg-[#2A5C8F]/35 text-[#93C5FD]', dot: '#60A5FA' },
  'en-espera': { label: 'En espera', badge: 'bg-[#C67A13]/30 text-[#FCD34D]', dot: '#FBBF24' },
  cerrada: { label: 'Cerrada', badge: 'bg-[#27A876]/25 text-[#86EFAC]', dot: '#34D399' },
  vencida: { label: 'Vencida', badge: 'bg-[#C43E3E]/30 text-[#FCA5A5]', dot: '#F87171' },
};

// December 2026 starts on Tuesday (index 1 in Mon..Sun) and has 31 days
const DEC_2026_LEADING_BLANKS = 1;
const DEC_2026_DAYS = 31;
const DOW_SHORT = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export function FieldModeModal({
  open,
  onClose,
  db,
  activeTenantId,
  onCloseOtFromField,
  onUpdateFieldProgress,
  onCreateCorrectiveFromPreventive,
  onAddAsset,
}: {
  open: boolean;
  onClose: () => void;
  db: Database;
  activeTenantId: string;
  onCloseOtFromField: (payload: {
    otId: string;
    checkin: string;
    checkout: string;
    hhReal: number;
    checklist: ChecklistItem[];
    workPlan?: WorkPlanStep[];
    technicalParams?: TechParameterReading[];
    diagnostico: string;
    trabajoRealizado: string;
    observaciones?: string;
    recibidoPor: string;
    cargoReceptor: string;
    firmaDataUrl: string | null;
    gastoDesc?: string;
    gastoNeto?: number;
    gastoModality?: PaymentModality;
    gastoCuotas?: number;
    gastoBoleta?: string;
    gastoTechId?: string;
    fotosAdded: number;
  }) => void;
  onUpdateFieldProgress: (
    otId: string,
    patch: { estado?: OtStatus; checkin?: string | null },
  ) => void;
  onCreateCorrectiveFromPreventive?: (payload: {
    originPreventiveOtId: string;
    title: string;
    prioridad: OtPriority;
    desc: string;
    hhEst: number;
    hhRate: number;
    materials: Array<{ name: string; qty: number; unitCost: number }>;
  }) => unknown;
  onAddAsset?: (asset: Omit<Asset, 'id' | 'changeHistory'> & { initialNote?: string }) => unknown;
}) {
  const isHolding = activeTenantId === 'holding';
  const scopedTechs = useMemo(
    () =>
      isHolding
        ? db.technicians
        : db.technicians.filter((t) => t.tenantId === activeTenantId),
    [db.technicians, activeTenantId, isHolding],
  );

  const [techId, setTechId] = useState(scopedTechs[0]?.id ?? db.technicians[0].id);
  const [tab, setTab] = useState<FieldTab>('hoy');
  const [selectedDay, setSelectedDay] = useState<string | null>(TODAY_ISO);
  const [showFullMonth, setShowFullMonth] = useState(true);
  const [hoursFilter, setHoursFilter] = useState<'todas' | DerivedOtStatus>('todas');
  const [summaryOtId, setSummaryOtId] = useState<string | null>(null);

  // Wizard state
  const [activeOtId, setActiveOtId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [checkin, setCheckin] = useState('09:15');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [fotosAdded, setFotosAdded] = useState(0);
  const [diagnostico, setDiagnostico] = useState('');
  const [trabajoRealizado, setTrabajoRealizado] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [hhProd, setHhProd] = useState(5);
  const [hhTras, setHhTras] = useState(1);
  const [gastoDesc, setGastoDesc] = useState('');
  const [gastoNeto, setGastoNeto] = useState('');
  const [gastoModality, setGastoModality] = useState<PaymentModality>('contado');
  const [gastoCuotas, setGastoCuotas] = useState('3');
  const [gastoBoleta, setGastoBoleta] = useState('');
  const [workPlan, setWorkPlan] = useState<WorkPlanStep[]>([]);
  const [newPlanStep, setNewPlanStep] = useState('');
  const [techParams, setTechParams] = useState<TechParameterReading[]>([]);
  const [tpName, setTpName] = useState('');
  const [tpValue, setTpValue] = useState('');
  const [tpUnit, setTpUnit] = useState('');
  const [hallazgoOpen, setHallazgoOpen] = useState(false);
  const [hTitle, setHTitle] = useState('');
  const [hHH, setHHH] = useState('3');
  const [hMatName, setHMatName] = useState('');
  const [hMatCost, setHMatCost] = useState('45000');
  const [quickAssetOpen, setQuickAssetOpen] = useState(false);
  const [qaName, setQaName] = useState('');
  const [recibidoPor, setRecibidoPor] = useState('Jefe de operaciones');
  const [cargoReceptor, setCargoReceptor] = useState('Administración edificio');
  const [hasSigned, setHasSigned] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!scopedTechs.some((t) => t.id === techId) && scopedTechs[0]) {
      setTechId(scopedTechs[0].id);
    }
  }, [activeTenantId, scopedTechs, techId]);

  useEffect(() => {
    if (!open) {
      setActiveOtId(null);
      setSummaryOtId(null);
      setStep(0);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const currentTech = scopedTechs.find((t) => t.id === techId) ?? scopedTechs[0] ?? db.technicians[0];
  const currentTenant = db.tenants.find((t) => t.id === currentTech?.tenantId);

  const myOts = useMemo(
    () =>
      db.workOrders
        .filter((o) => o.techId === currentTech?.id || o.tech2Id === currentTech?.id)
        .sort((a, b) => (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999')),
    [db.workOrders, currentTech?.id],
  );

  const stats = useMemo(() => {
    const cerradas = myOts.filter((o) => o.estado === 'cerrada');
    const enCurso = myOts.filter((o) => o.estado === 'en-curso' || o.estado === 'en-espera');
    const programadas = myOts.filter((o) => derivedStatus(o) === 'programada');
    const vencidas = myOts.filter((o) => derivedStatus(o) === 'vencida');
    const totalHHReal = cerradas.reduce((s, o) => s + (o.hhReal ?? o.hhEst), 0);
    const totalHHEnCurso = enCurso.reduce((s, o) => s + (o.hhReal ?? o.hhEst), 0);
    const totalHHMes = myOts.reduce((s, o) => s + (o.hhReal ?? o.hhEst), 0);
    return {
      cerradasCount: cerradas.length,
      enCursoCount: enCurso.length,
      programadasCount: programadas.length,
      vencidasCount: vencidas.length,
      totalHHReal,
      totalHHEnCurso,
      totalHHMes,
    };
  }, [myOts]);

  if (!open) return null;

  const activeOt = activeOtId ? db.workOrders.find((o) => o.id === activeOtId) ?? null : null;
  const summaryOt = summaryOtId ? db.workOrders.find((o) => o.id === summaryOtId) ?? null : null;

  const startOt = (ot: WorkOrder) => {
    if (ot.estado === 'cerrada') {
      setSummaryOtId(ot.id);
      return;
    }
    setSummaryOtId(null);
    setActiveOtId(ot.id);
    setStep(0);
    setCheckin(ot.checkin ?? '09:15');
    setChecklist(ot.checklist.map((c) => ({ ...c })));
    setWorkPlan((ot.workPlan ?? []).map((s) => ({ ...s })));
    setTechParams((ot.technicalParams ?? []).map((p) => ({ ...p })));
    setNewPlanStep('');
    setHallazgoOpen(false);
    setQuickAssetOpen(false);
    setFotosAdded(0);
    setDiagnostico(ot.diagnostico ?? '');
    setTrabajoRealizado(ot.trabajoRealizado ?? '');
    setObservaciones(ot.observaciones ?? '');
    const est = ot.hhReal ?? ot.hhEst;
    setHhProd(Math.max(0.5, est - 1));
    setHhTras(est > 1 ? 1 : 0);
    setGastoDesc('');
    setGastoNeto('');
    setGastoModality('contado');
    setGastoCuotas('3');
    setGastoBoleta('');
    setRecibidoPor(ot.recibidoPor ?? 'Jefe de operaciones');
    setCargoReceptor(ot.cargoReceptor ?? 'Administración edificio');
    setHasSigned(false);
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const clearSignature = () => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
    setHasSigned(false);
  };

  const handleFinish = () => {
    if (!activeOt) return;
    const now = new Date();
    const checkout = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;
    const firmaDataUrl =
      hasSigned && canvasRef.current ? canvasRef.current.toDataURL('image/png') : null;
    onCloseOtFromField({
      otId: activeOt.id,
      checkin,
      checkout,
      hhReal: hhProd + hhTras,
      checklist,
      workPlan,
      technicalParams: techParams,
      diagnostico: diagnostico.trim(),
      trabajoRealizado: trabajoRealizado.trim() || diagnostico.trim() || activeOt.desc,
      observaciones: observaciones.trim(),
      recibidoPor: recibidoPor.trim() || 'Cliente en sitio',
      cargoReceptor: cargoReceptor.trim() || 'Administración edificio',
      firmaDataUrl,
      gastoDesc: gastoDesc.trim() || undefined,
      gastoNeto: Number(gastoNeto) || undefined,
      gastoModality,
      gastoCuotas: gastoModality === 'credito' ? Number(gastoCuotas) || 3 : undefined,
      gastoBoleta: gastoBoleta.trim() || undefined,
      gastoTechId: currentTech?.id,
      fotosAdded,
    });
    setActiveOtId(null);
    setTab('horas');
  };

  const renderOtCard = (ot: WorkOrder, showHoursDetail = false) => {
    const st = derivedStatus(ot);
    const meta = STATUS_STYLE[st];
    const b = db.buildings.find((x) => x.id === ot.buildingId);
    const hhDisplay = ot.hhReal ?? ot.hhEst;
    return (
      <button
        key={ot.id}
        onClick={() => startOt(ot)}
        className="w-full text-left p-3.5 rounded-2xl border border-white/12 bg-[#1A1F26] hover:border-[#D47A42] transition cursor-pointer"
        style={{ borderLeft: `3px solid ${meta.dot}` }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-num text-[10.5px] font-bold text-[#E29362]">
            {ot.code} · {ot.prioridad}
          </span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badge}`}>
            {meta.label}
          </span>
        </div>
        <div className="font-semibold text-[13.5px] text-white mt-1 leading-snug">
          {ot.title}
        </div>
        <div className="text-[11px] text-[#9B9890] mt-1 truncate">
          {b?.name} · {ot.fecha ? formatDateShort(ot.fecha) : 'Sin fecha'} · {ot.hora}
        </div>
        <div className="mt-2 pt-2 border-t border-white/8 flex items-center justify-between text-[11px]">
          <span className="inline-flex items-center gap-1 font-mono-num text-[#D4D2CC]">
            <Clock className="w-3 h-3 text-[#9B9890]" />
            {showHoursDetail ? (
              <>
                {ot.hhReal != null ? `${ot.hhReal} h reales` : `${ot.hhEst} h est.`}
                {ot.hhReal != null && ot.hhReal !== ot.hhEst && (
                  <span className="text-[#8E8B83]"> (est. {ot.hhEst}h)</span>
                )}
              </>
            ) : (
              `${hhDisplay} h`
            )}
          </span>
          <span className="text-[#E29362] font-semibold">
            {ot.estado === 'cerrada' ? 'Ver detalle' : ot.estado === 'en-curso' ? 'Continuar' : 'Abrir parte'} →
          </span>
        </div>
      </button>
    );
  };

  // Filtered lists
  const todayAndUrgent = myOts.filter(
    (o) =>
      o.estado !== 'cerrada' &&
      (o.fecha === TODAY_ISO || derivedStatus(o) === 'vencida' || o.estado === 'en-curso'),
  );

  const monthOts = myOts.filter((o) => o.fecha && o.fecha.startsWith('2026-12'));
  const agendaList = showFullMonth
    ? monthOts
    : myOts.filter((o) => o.fecha === selectedDay);

  const hoursList = myOts.filter((o) =>
    hoursFilter === 'todas' ? true : derivedStatus(o) === hoursFilter,
  );

  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-[#090B0E]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade no-print"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[440px] h-[88vh] max-h-[820px] rounded-[28px] border border-white/15 bg-[#111418] text-[#F5F2EB] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Phone Header with Technician Switcher */}
        <div className="px-4 py-3.5 border-b border-white/10 bg-[#171B22] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-xl bg-[#D47A42]/20 border border-[#D47A42]/45 flex items-center justify-center flex-none">
              <Smartphone className="w-4 h-4 text-[#E29362]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#9B9890] font-bold">
                Bitácora Terreno · PWA
              </div>
              <select
                value={currentTech?.id ?? ''}
                onChange={(e) => {
                  setTechId(e.target.value);
                  setActiveOtId(null);
                  setSummaryOtId(null);
                }}
                aria-label="Cambiar técnico"
                className="bg-transparent text-xs font-semibold text-white outline-none cursor-pointer w-full truncate"
              >
                {scopedTechs.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[#171B22] text-white">
                    {t.name} · {t.esp}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            onClick={() => (activeOt ? setActiveOtId(null) : summaryOt ? setSummaryOtId(null) : onClose())}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center flex-none cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto scroll-thin p-4 space-y-4">
          {/* Closed Visit Read-Only Technical Summary */}
          {summaryOt && !activeOt && (
            <div className="space-y-4 animate-fade">
              <button
                onClick={() => setSummaryOtId(null)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#E29362] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Volver
              </button>
              <div className="p-4 rounded-2xl bg-[#1A1F26] border border-white/12 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-[11px] font-bold text-[#E29362]">
                    {summaryOt.code}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#27A876]/25 text-[#86EFAC]">
                    Cerrada
                  </span>
                </div>
                <div className="font-serif-editorial text-xl font-medium text-white">
                  {summaryOt.title}
                </div>
                <div className="text-xs text-[#9B9890]">
                  {formatDateFull(summaryOt.fecha)} · {summaryOt.checkin ?? '—'}–{summaryOt.checkout ?? '—'} (
                  {durationLabel(summaryOt.checkin, summaryOt.checkout)})
                </div>
                <div className="pt-2 border-t border-white/10 text-xs font-mono-num text-[#86EFAC]">
                  Horas registradas: {summaryOt.hhReal ?? summaryOt.hhEst} h (est. {summaryOt.hhEst} h)
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#1A1F26] border border-white/10 space-y-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase font-bold text-[#9B9890]">Diagnóstico</div>
                  <p className="text-[#E5E2DB] mt-0.5 leading-relaxed">
                    {summaryOt.diagnostico ?? summaryOt.desc}
                  </p>
                </div>
                <div className="pt-2 border-t border-white/8">
                  <div className="text-[10px] uppercase font-bold text-[#9B9890]">Trabajo realizado</div>
                  <p className="text-[#E5E2DB] mt-0.5 leading-relaxed">
                    {summaryOt.trabajoRealizado ?? summaryOt.desc}
                  </p>
                </div>
                {summaryOt.observaciones && (
                  <div className="pt-2 border-t border-white/8">
                    <div className="text-[10px] uppercase font-bold text-[#9B9890]">Observaciones</div>
                    <p className="text-[#FCD34D] mt-0.5 leading-relaxed">{summaryOt.observaciones}</p>
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#1A1F26] border border-white/10 space-y-2 text-xs">
                <div className="text-[10px] uppercase font-bold text-[#9B9890]">Recepción conforme</div>
                <div className="font-semibold text-white">
                  {summaryOt.recibidoPor ?? 'Administración'} · {summaryOt.cargoReceptor ?? 'Responsable'}
                </div>
                {summaryOt.firmaDataUrl && (
                  <img
                    src={summaryOt.firmaDataUrl}
                    alt="Firma"
                    className="h-14 w-44 object-contain rounded-lg bg-[#FAF8F3] px-2 mt-2"
                  />
                )}
              </div>
            </div>
          )}

          {/* 5-Step Execution Wizard */}
          {activeOt && (
            <div className="space-y-4 animate-fade">
              <div className="flex gap-1.5">
                {['Llegada', 'Pauta', 'Trabajo', 'Horas', 'Firma'].map((lbl, idx) => (
                  <div
                    key={lbl}
                    className={`h-1.5 flex-1 rounded-full ${
                      idx <= step ? 'bg-[#D47A42]' : 'bg-white/12'
                    }`}
                  />
                ))}
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#E29362] font-bold">
                    Paso {step + 1} de 5 · {['Llegada y estado', 'Pauta y fotos', 'Trabajo realizado', 'Horas y gastos', 'Firma y cierre'][step]}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold ${STATUS_STYLE[derivedStatus(activeOt)].badge}`}>
                    {STATUS_STYLE[derivedStatus(activeOt)].label}
                  </span>
                </div>
                <div className="font-semibold text-base mt-1">{activeOt.title}</div>
                <div className="text-[11px] text-[#9B9890]">{activeOt.code}</div>
              </div>

              {step === 0 && (
                <div className="space-y-3.5">
                  <div className="p-3.5 rounded-2xl bg-[#1A1F26] border border-white/10 text-xs text-[#C9C5BC] leading-relaxed">
                    {activeOt.desc}
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#1E334A]/35 border border-[#3B618A]/50 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Flag className="w-4 h-4 text-[#27A876]" /> Hora de llegada
                    </div>
                    <input
                      type="time"
                      value={checkin}
                      onChange={(e) => {
                        setCheckin(e.target.value);
                        onUpdateFieldProgress(activeOt.id, { checkin: e.target.value });
                      }}
                      className="bg-[#111418] border border-white/15 rounded-lg px-2 py-1 text-xs font-mono-num"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="text-[10.5px] uppercase font-bold text-[#9B9890]">
                      Actualizar estado en vivo
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateFieldProgress(activeOt.id, {
                            estado: 'en-curso',
                            checkin,
                          })
                        }
                        className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                          activeOt.estado === 'en-curso'
                            ? 'bg-[#2A5C8F]/35 border-[#60A5FA] text-white'
                            : 'bg-[#1A1F26] border-white/12 text-[#C9C5BC]'
                        }`}
                      >
                        <PlayCircle className="w-4 h-4 text-[#60A5FA]" />
                        En curso
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateFieldProgress(activeOt.id, {
                            estado: 'en-espera',
                            checkin,
                          })
                        }
                        className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                          activeOt.estado === 'en-espera'
                            ? 'bg-[#C67A13]/30 border-[#FBBF24] text-white'
                            : 'bg-[#1A1F26] border-white/12 text-[#C9C5BC]'
                        }`}
                      >
                        <PauseCircle className="w-4 h-4 text-[#FBBF24]" />
                        En espera
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-2.5">
                  {checklist.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() =>
                        setChecklist((prev) =>
                          prev.map((c, i) =>
                            i === idx
                              ? {
                                  ...c,
                                  st:
                                    c.st === null
                                      ? 'ok'
                                      : c.st === 'ok'
                                        ? 'fail'
                                        : c.st === 'fail'
                                          ? 'na'
                                          : null,
                                }
                              : c,
                          ),
                        )
                      }
                      className="w-full p-3.5 rounded-xl bg-[#1A1F26] border border-white/12 flex items-center justify-between text-xs font-medium cursor-pointer"
                    >
                      <span className="text-left pr-2">{item.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                          item.st === 'ok'
                            ? 'bg-[#27A876]/25 text-[#86EFAC]'
                            : item.st === 'fail'
                              ? 'bg-[#C43E3E]/30 text-[#FCA5A5]'
                              : item.st === 'na'
                                ? 'bg-white/15 text-[#D4D2CC]'
                                : 'bg-white/8 text-[#9B9890]'
                        }`}
                      >
                        {item.st === 'ok'
                          ? '✓ OK'
                          : item.st === 'fail'
                            ? '✕ Obs'
                            : item.st === 'na'
                              ? '— N/A'
                              : 'Marcar'}
                      </span>
                    </button>
                  ))}
                  <button
                    onClick={() => setFotosAdded((f) => f + 1)}
                    className="w-full py-3 rounded-xl border border-dashed border-white/25 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-white/5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#E29362]" />
                    Adjuntar foto evidencia ({activeOt.fotos + fotosAdded} total)
                  </button>

                  {/* Plan de trabajo editable por el técnico */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="text-[10.5px] uppercase font-bold text-[#E29362]">
                      Plan de trabajo del día (editable por técnico)
                    </div>
                    {workPlan.map((wp) => (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() =>
                          setWorkPlan((prev) =>
                            prev.map((x) => (x.id === wp.id ? { ...x, done: !x.done } : x)),
                          )
                        }
                        className="w-full p-2.5 rounded-xl bg-[#1A1F26] border border-white/10 flex items-center justify-between text-xs text-left cursor-pointer"
                      >
                        <span className={wp.done ? 'line-through text-[#9B9890]' : 'text-white'}>
                          {wp.text}
                        </span>
                        <span className={`text-[10px] font-bold ${wp.done ? 'text-[#86EFAC]' : 'text-[#9B9890]'}`}>
                          {wp.done ? '✓' : '○'}
                        </span>
                      </button>
                    ))}
                    <div className="flex gap-1.5">
                      <input
                        value={newPlanStep}
                        onChange={(e) => setNewPlanStep(e.target.value)}
                        placeholder="Agregar paso propio…"
                        className="flex-1 px-2.5 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newPlanStep.trim()) return;
                          setWorkPlan((prev) => [
                            ...prev,
                            { id: `wp-f-${Date.now()}`, text: newPlanStep.trim(), done: false, createdByRole: 'tecnico' },
                          ]);
                          setNewPlanStep('');
                        }}
                        className="px-3 rounded-xl bg-[#D47A42] text-white text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Quick create equipment in client inventory */}
                  {onAddAsset && (
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <button
                        type="button"
                        onClick={() => setQuickAssetOpen((v) => !v)}
                        className="w-full py-2 rounded-xl bg-white/6 hover:bg-white/10 text-xs font-semibold text-[#93C5FD] cursor-pointer"
                      >
                        {quickAssetOpen ? 'Ocultar alta de equipo' : '+ Agregar equipo al inventario del cliente'}
                      </button>
                      {quickAssetOpen && (
                        <div className="flex gap-1.5">
                          <input
                            value={qaName}
                            onChange={(e) => setQaName(e.target.value)}
                            placeholder="Ej: Válvula retención 2''"
                            className="flex-1 px-2.5 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!qaName.trim()) return;
                              onAddAsset({
                                tenantId: activeOt.tenantId,
                                buildingId: activeOt.buildingId,
                                name: qaName.trim(),
                                system: 'Terreno',
                                category: 'valvula',
                                location: 'Sala técnica',
                                brand: 'Por definir',
                                model: '—',
                                serialNumber: '—',
                                specs: { Origen: `Alta en terreno (${activeOt.code})` },
                                createdBy: currentTech?.name ?? 'Técnico',
                                createdByRole: 'tecnico',
                                norma: 'DS 594',
                                criticity: 'Media',
                                lastService: TODAY_ISO,
                                nextService: '2027-01-22',
                                status: 'ok',
                              });
                              setQaName('');
                              setQuickAssetOpen(false);
                            }}
                            className="px-3 rounded-xl bg-[#1A7F5A] text-white text-xs font-bold cursor-pointer"
                          >
                            Guardar
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#C9C5BC] mb-1">
                      Diagnóstico técnico encontrado
                    </label>
                    <textarea
                      rows={3}
                      value={diagnostico}
                      onChange={(e) => setDiagnostico(e.target.value)}
                      placeholder="Ej: Desgaste en sello mecánico y baja presión de refrigerante…"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#1A1F26] border border-white/15 text-xs outline-none focus:border-[#D47A42]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#C9C5BC] mb-1">
                      Trabajo realizado *
                    </label>
                    <textarea
                      rows={4}
                      value={trabajoRealizado}
                      onChange={(e) => setTrabajoRealizado(e.target.value)}
                      placeholder="Describe paso a paso la intervención ejecutada, repuestos instalados y pruebas realizadas…"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#1A1F26] border border-white/15 text-xs outline-none focus:border-[#D47A42]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#C9C5BC] mb-1">
                      Observaciones / recomendaciones para el cliente
                    </label>
                    <textarea
                      rows={2}
                      value={observaciones}
                      onChange={(e) => setObservaciones(e.target.value)}
                      placeholder="Ej: Se recomienda revisar rodamientos en la próxima visita trimestral…"
                      className="w-full px-3 py-2.5 rounded-xl bg-[#1A1F26] border border-white/15 text-xs outline-none focus:border-[#D47A42]"
                    />
                  </div>

                  {/* Parámetros técnicos ficha de atención */}
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="text-[10.5px] uppercase font-bold text-[#93C5FD]">
                      Parámetros medidos (Ficha de atención)
                    </div>
                    {techParams.map((p) => (
                      <div key={p.id} className="flex justify-between px-3 py-1.5 rounded-lg bg-[#1A1F26] text-[11px]">
                        <span>{p.param}</span>
                        <span className="font-mono-num text-[#86EFAC]">{p.value} {p.unit ?? ''}</span>
                      </div>
                    ))}
                    <div className="grid grid-cols-12 gap-1.5">
                      <input value={tpName} onChange={(e) => setTpName(e.target.value)} placeholder="Parámetro" className="col-span-5 px-2 py-1.5 rounded-lg bg-[#1A1F26] border border-white/15 text-xs" />
                      <input value={tpValue} onChange={(e) => setTpValue(e.target.value)} placeholder="Valor" className="col-span-3 px-2 py-1.5 rounded-lg bg-[#1A1F26] border border-white/15 text-xs font-mono-num" />
                      <input value={tpUnit} onChange={(e) => setTpUnit(e.target.value)} placeholder="Un." className="col-span-2 px-2 py-1.5 rounded-lg bg-[#1A1F26] border border-white/15 text-xs" />
                      <button
                        type="button"
                        onClick={() => {
                          if (!tpName.trim() || !tpValue.trim()) return;
                          setTechParams((prev) => [
                            ...prev,
                            { id: `tp-f-${Date.now()}`, param: tpName.trim(), value: tpValue.trim(), unit: tpUnit.trim() || undefined, status: 'ok' },
                          ]);
                          setTpName('');
                          setTpValue('');
                          setTpUnit('');
                        }}
                        className="col-span-2 rounded-lg bg-[#2A5C8F] text-white text-xs font-bold cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Detectar necesidad correctiva (HH + materiales) */}
                  {activeOt.tipo === 'preventiva' && onCreateCorrectiveFromPreventive && (
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <button
                        type="button"
                        onClick={() => setHallazgoOpen((v) => !v)}
                        className="w-full py-2 rounded-xl bg-[#D47A42]/20 border border-[#D47A42]/45 text-[#F4BFA0] text-xs font-semibold cursor-pointer"
                      >
                        {hallazgoOpen ? 'Cerrar hallazgo correctivo' : 'Detectar correctiva y cotizar (HH + mat.)'}
                      </button>
                      {hallazgoOpen && (
                        <div className="p-3 rounded-xl bg-[#1A1F26] border border-white/12 space-y-2">
                          <input value={hTitle} onChange={(e) => setHTitle(e.target.value)} placeholder="Trabajo correctivo detectado" className="w-full px-2.5 py-1.5 rounded-lg bg-[#111418] border border-white/15 text-xs" />
                          <div className="grid grid-cols-2 gap-1.5">
                            <input type="number" value={hHH} onChange={(e) => setHHH(e.target.value)} placeholder="HH est." className="px-2.5 py-1.5 rounded-lg bg-[#111418] border border-white/15 text-xs font-mono-num" />
                            <input value={hMatName} onChange={(e) => setHMatName(e.target.value)} placeholder="Material principal" className="px-2.5 py-1.5 rounded-lg bg-[#111418] border border-white/15 text-xs" />
                          </div>
                          <div className="flex gap-1.5">
                            <input type="number" value={hMatCost} onChange={(e) => setHMatCost(e.target.value)} placeholder="Costo mat." className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#111418] border border-white/15 text-xs font-mono-num" />
                            <button
                              type="button"
                              onClick={() => {
                                if (!hTitle.trim()) return;
                                onCreateCorrectiveFromPreventive({
                                  originPreventiveOtId: activeOt.id,
                                  title: hTitle.trim(),
                                  prioridad: 'P2',
                                  desc: `Detectada en terreno durante ${activeOt.code}.`,
                                  hhEst: Number(hHH) || 3,
                                  hhRate: 28000,
                                  materials: hMatName.trim() ? [{ name: hMatName.trim(), qty: 1, unitCost: Number(hMatCost) || 0 }] : [],
                                });
                                setHTitle('');
                                setHMatName('');
                                setHallazgoOpen(false);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#1A7F5A] text-white text-xs font-bold cursor-pointer"
                            >
                              Cotizar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3.5">
                  <div className="p-3.5 rounded-2xl bg-[#1A1F26] border border-white/12 flex items-center justify-between">
                    <button
                      onClick={() => setHhProd((h) => Math.max(0.5, h - 0.5))}
                      className="w-10 h-10 rounded-xl bg-white/10 text-lg font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <div className="text-center">
                      <div className="font-mono-num text-2xl font-bold">{hhProd} h</div>
                      <div className="text-[10.5px] text-[#9B9890]">Horas productivas</div>
                    </div>
                    <button
                      onClick={() => setHhProd((h) => h + 0.5)}
                      className="w-10 h-10 rounded-xl bg-white/10 text-lg font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#1A1F26] border border-white/12 flex items-center justify-between">
                    <button
                      onClick={() => setHhTras((h) => Math.max(0, h - 0.5))}
                      className="w-10 h-10 rounded-xl bg-white/10 text-lg font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <div className="text-center">
                      <div className="font-mono-num text-2xl font-bold">{hhTras} h</div>
                      <div className="text-[10.5px] text-[#9B9890]">Horas traslado</div>
                    </div>
                    <button
                      onClick={() => setHhTras((h) => h + 0.5)}
                      className="w-10 h-10 rounded-xl bg-white/10 text-lg font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <div className="px-4 py-2.5 rounded-xl bg-[#27A876]/15 border border-[#27A876]/35 flex justify-between text-xs font-semibold">
                    <span>Total horas de esta visita</span>
                    <span className="font-mono-num text-[#86EFAC]">{hhProd + hhTras} h</span>
                  </div>
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <div className="text-[10.5px] uppercase font-bold text-[#9B9890]">
                      Compra / boleta en terreno (Contado o Crédito)
                    </div>
                    <input
                      value={gastoDesc}
                      onChange={(e) => setGastoDesc(e.target.value)}
                      placeholder="¿Qué compraste? Ej: Pernos, sellante o válvula"
                      className="w-full px-3 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs outline-none focus:border-[#D47A42]"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        value={gastoNeto}
                        onChange={(e) => setGastoNeto(e.target.value)}
                        placeholder="Monto neto CLP"
                        className="w-full px-3 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs font-mono-num outline-none focus:border-[#D47A42]"
                      />
                      <select
                        value={gastoModality}
                        onChange={(e) => setGastoModality(e.target.value as PaymentModality)}
                        className="w-full px-2.5 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs"
                      >
                        <option value="contado">Contado</option>
                        <option value="credito">Crédito (cuotas)</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={gastoBoleta}
                        onChange={(e) => setGastoBoleta(e.target.value)}
                        placeholder="Archivo boleta (ej: b-123.jpg)"
                        className="w-full px-3 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs"
                      />
                      {gastoModality === 'credito' && (
                        <input
                          type="number"
                          min={1}
                          max={24}
                          value={gastoCuotas}
                          onChange={(e) => setGastoCuotas(e.target.value)}
                          placeholder="N° cuotas"
                          className="w-full px-3 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs font-mono-num"
                        />
                      )}
                    </div>
                    {Number(gastoNeto) > 0 && (
                      <div className="text-[11px] text-[#86EFAC] font-mono-num">
                        Total c/IVA: {clp(Math.round(Number(gastoNeto) * 1.19))}
                        {gastoModality === 'credito' ? ` · ${gastoCuotas} cuotas → Finanzas` : ''}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-[#1A1F26] border border-white/10 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#9B9890]">Horas totales</span>
                      <span className="font-mono-num font-bold">{hhProd + hhTras} h</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9B9890]">Check-in</span>
                      <span className="font-mono-num">{checkin} h</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#9B9890]">Fotos</span>
                      <span className="font-mono-num">{activeOt.fotos + fotosAdded}</span>
                    </div>
                    {trabajoRealizado.trim() && (
                      <div className="pt-1.5 border-t border-white/8 text-[11px] text-[#C9C5BC] line-clamp-2">
                        <strong className="text-white">Trabajo:</strong> {trabajoRealizado}
                      </div>
                    )}
                  </div>
                  <input
                    value={recibidoPor}
                    onChange={(e) => setRecibidoPor(e.target.value)}
                    placeholder="Nombre quien recibe"
                    className="w-full px-3 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs"
                  />
                  <input
                    value={cargoReceptor}
                    onChange={(e) => setCargoReceptor(e.target.value)}
                    placeholder="Cargo receptor"
                    className="w-full px-3 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs"
                  />
                  <div className="flex items-center justify-between text-[11px] text-[#9B9890]">
                    <span>Firma conforme del cliente</span>
                    <button
                      type="button"
                      onClick={clearSignature}
                      className="inline-flex items-center gap-1 text-[#E29362] cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" /> Limpiar
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={380}
                    height={120}
                    onPointerDown={(e) => {
                      const ctx = e.currentTarget.getContext('2d');
                      if (!ctx) return;
                      drawingRef.current = true;
                      const p = getPos(e);
                      ctx.strokeStyle = '#17191C';
                      ctx.lineWidth = 2.4;
                      ctx.lineCap = 'round';
                      ctx.beginPath();
                      ctx.moveTo(p.x, p.y);
                    }}
                    onPointerMove={(e) => {
                      if (!drawingRef.current) return;
                      const ctx = e.currentTarget.getContext('2d');
                      if (!ctx) return;
                      const p = getPos(e);
                      ctx.lineTo(p.x, p.y);
                      ctx.stroke();
                      setHasSigned(true);
                    }}
                    onPointerUp={() => {
                      drawingRef.current = false;
                    }}
                    className="w-full h-[120px] rounded-xl bg-[#FAF8F3] touch-none cursor-crosshair"
                  />
                </div>
              )}
            </div>
          )}

          {/* TAB: HOY */}
          {!activeOt && !summaryOt && tab === 'hoy' && (
            <div className="space-y-3.5 animate-fade">
              <div>
                <div className="font-serif-editorial text-2xl font-medium">
                  Hola, {currentTech?.name.split(' ')[0]}
                </div>
                <p className="text-xs text-[#9B9890]">
                  Martes 22 de diciembre · {todayAndUrgent.length} prioritarias / activas
                </p>
              </div>
              {todayAndUrgent.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#1A1F26] border border-white/10 text-center text-xs text-[#9B9890]">
                  No tienes órdenes vencidas ni agendadas para hoy. Revisa tu{' '}
                  <button
                    onClick={() => setTab('agenda')}
                    className="text-[#E29362] underline cursor-pointer"
                  >
                    Agenda mensual
                  </button>
                  .
                </div>
              ) : (
                <div className="space-y-2.5">{todayAndUrgent.map((o) => renderOtCard(o))}</div>
              )}
            </div>
          )}

          {/* TAB: AGENDA MENSUAL */}
          {!activeOt && !summaryOt && tab === 'agenda' && (
            <div className="space-y-3.5 animate-fade">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-serif-editorial text-xl font-medium">Diciembre 2026</div>
                  <div className="text-[11px] text-[#9B9890]">
                    {monthOts.length} visitas asignadas en el mes
                  </div>
                </div>
                <button
                  onClick={() => setShowFullMonth((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
                    showFullMonth
                      ? 'bg-[#D47A42] text-white border-[#D47A42]'
                      : 'bg-white/6 text-[#C9C5BC] border-white/15'
                  }`}
                >
                  {showFullMonth ? 'Viendo todo el mes' : 'Ver todo el mes'}
                </button>
              </div>

              {/* Monthly Calendar Grid */}
              <div className="rounded-2xl border border-white/10 bg-[#1A1F26] p-2.5">
                <div className="grid grid-cols-7 text-center text-[10px] font-bold text-[#8E8B83] mb-1.5">
                  {DOW_SHORT.map((d, i) => (
                    <div key={i}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: DEC_2026_LEADING_BLANKS }).map((_, i) => (
                    <div key={`b-${i}`} />
                  ))}
                  {Array.from({ length: DEC_2026_DAYS }, (_, idx) => {
                    const dayNum = idx + 1;
                    const iso = `2026-12-${String(dayNum).padStart(2, '0')}`;
                    const dayOts = myOts.filter((o) => o.fecha === iso);
                    const isToday = iso === TODAY_ISO;
                    const isSel = !showFullMonth && selectedDay === iso;
                    return (
                      <button
                        key={iso}
                        onClick={() => {
                          setSelectedDay(iso);
                          setShowFullMonth(false);
                        }}
                        className={`h-10 rounded-lg flex flex-col items-center justify-center transition cursor-pointer ${
                          isSel
                            ? 'bg-[#D47A42] text-white'
                            : isToday
                              ? 'bg-[#1E334A] text-white border border-[#60A5FA]/60'
                              : dayOts.length > 0
                                ? 'bg-white/8 text-white hover:bg-white/14'
                                : 'text-[#7B7870] hover:bg-white/5'
                        }`}
                      >
                        <span className="text-[11px] font-mono-num font-semibold leading-none">
                          {dayNum}
                        </span>
                        {dayOts.length > 0 && (
                          <div className="flex gap-0.5 mt-1">
                            {dayOts.slice(0, 3).map((o) => (
                              <span
                                key={o.id}
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: STATUS_STYLE[derivedStatus(o)].dot }}
                              />
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-[10.5px] uppercase tracking-[0.12em] font-bold text-[#9B9890]">
                {showFullMonth
                  ? `Todas las visitas de diciembre (${agendaList.length})`
                  : `Visitas del ${selectedDay ? formatDateShort(selectedDay) : ''} (${agendaList.length})`}
              </div>
              {agendaList.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#1A1F26] text-xs text-[#8E8B83] text-center">
                  Sin visitas asignadas para este día.
                </div>
              ) : (
                <div className="space-y-2.5">{agendaList.map((o) => renderOtCard(o, true))}</div>
              )}
            </div>
          )}

          {/* TAB: MIS HORAS Y ESTADOS */}
          {!activeOt && !summaryOt && tab === 'horas' && (
            <div className="space-y-3.5 animate-fade">
              <div>
                <div className="font-serif-editorial text-xl font-medium">
                  Mis horas e intervenciones
                </div>
                <p className="text-[11px] text-[#9B9890]">
                  Detalle de horas trabajadas y estado actual de cada OT asignada
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[#1A1F26] border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-[#8E8B83]">
                    HH ejecutadas
                  </div>
                  <div className="font-mono-num text-xl font-bold text-[#86EFAC] mt-0.5">
                    {stats.totalHHReal} h
                  </div>
                  <div className="text-[10px] text-[#8E8B83]">
                    {stats.cerradasCount} cerradas
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#1A1F26] border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-[#8E8B83]">
                    HH asignadas mes
                  </div>
                  <div className="font-mono-num text-xl font-bold text-white mt-0.5">
                    {stats.totalHHMes} h
                  </div>
                  <div className="text-[10px] text-[#8E8B83]">
                    {stats.enCursoCount} activas · {stats.programadasCount} prog.
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['todas', `Todas (${myOts.length})`],
                    ['cerrada', `Cerradas (${stats.cerradasCount})`],
                    ['en-curso', 'En curso'],
                    ['en-espera', 'En espera'],
                    ['programada', 'Programadas'],
                    ['vencida', `Vencidas (${stats.vencidasCount})`],
                  ] as ['todas' | DerivedOtStatus, string][]
                ).map(([k, l]) => (
                  <button
                    key={k}
                    onClick={() => setHoursFilter(k)}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold border cursor-pointer ${
                      hoursFilter === k
                        ? 'bg-[#D47A42] text-white border-[#D47A42]'
                        : 'bg-white/6 text-[#C9C5BC] border-white/12'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>

              {hoursList.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#1A1F26] text-xs text-[#8E8B83] text-center">
                  No hay intervenciones en este estado.
                </div>
              ) : (
                <div className="space-y-2.5">{hoursList.map((o) => renderOtCard(o, true))}</div>
              )}
            </div>
          )}

          {/* TAB: PERFIL */}
          {!activeOt && !summaryOt && tab === 'perfil' && (
            <div className="space-y-4 animate-fade text-center pt-4">
              <div
                className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-xl font-bold text-white border-2 border-white/25"
                style={{ backgroundColor: currentTech?.color ?? '#2A5C8F' }}
              >
                {currentTech?.initials}
              </div>
              <div>
                <div className="font-serif-editorial text-2xl font-medium">
                  {currentTech?.name}
                </div>
                <div className="text-xs text-[#E29362] mt-0.5">{currentTech?.esp}</div>
                <div className="text-[11px] text-[#9B9890] mt-0.5">
                  {currentTenant?.name}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-left">
                <div className="p-3 rounded-xl bg-[#1A1F26] border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-[#8E8B83]">
                    Total HH cerradas
                  </div>
                  <div className="font-mono-num text-lg font-bold text-white mt-0.5">
                    {stats.totalHHReal} h
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#1A1F26] border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-[#8E8B83]">
                    Visitas cerradas
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[#86EFAC] mt-0.5">
                    {stats.cerradasCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#1A1F26] border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-[#8E8B83]">
                    Pendientes
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[#FCD34D] mt-0.5">
                    {myOts.length - stats.cerradasCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#1A1F26] border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-[#8E8B83]">
                    Estado app
                  </div>
                  <div className="text-xs font-semibold text-[#86EFAC] mt-1">
                    Sincronizada
                  </div>
                </div>
              </div>
              <p className="text-[11.5px] text-[#8E8B83] px-2 leading-relaxed">
                Cada cierre con firma, trabajo realizado y horas se refleja al instante en <strong>Historial de Visitas</strong>, <strong>Consolidación OT</strong> y <strong>Portal Cliente</strong>.
              </p>
            </div>
          )}
        </div>

        {/* Footer: Wizard actions OR 4-Tab Mobile Navigation */}
        {activeOt ? (
          <div className="p-3.5 border-t border-white/10 bg-[#171B22] flex gap-2.5">
            <button
              onClick={() => (step > 0 ? setStep(step - 1) : setActiveOtId(null))}
              className="px-4 py-3 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Atrás
            </button>
            {step < 4 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="flex-1 py-3 rounded-xl bg-[#D47A42] hover:bg-[#E0864D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                Continuar <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="flex-1 py-3 rounded-xl bg-[#27A876] hover:bg-[#2EBA84] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Cerrar visita y firmar
              </button>
            )}
          </div>
        ) : (
          <nav className="grid grid-cols-4 border-t border-white/10 bg-[#171B22] py-1.5">
            {(
              [
                { k: 'hoy', l: 'Hoy', icon: ClipboardCheck },
                { k: 'agenda', l: 'Agenda', icon: Calendar },
                { k: 'horas', l: 'Mis horas', icon: Clock },
                { k: 'perfil', l: 'Perfil', icon: User },
              ] as { k: FieldTab; l: string; icon: React.ElementType }[]
            ).map((item) => (
              <button
                key={item.k}
                onClick={() => {
                  setSummaryOtId(null);
                  setTab(item.k);
                }}
                className={`py-1.5 flex flex-col items-center gap-0.5 text-[10.5px] font-semibold transition cursor-pointer ${
                  tab === item.k ? 'text-[#E29362]' : 'text-[#8E8B83] hover:text-white'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.l}
              </button>
            ))}
          </nav>
        )}
      </div>
    </div>,
    document.body,
  );
}
