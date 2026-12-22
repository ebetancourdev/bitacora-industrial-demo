import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  ListChecks,
  Plus,
  Receipt,
  Smartphone,
  Trash2,
  Wrench,
} from 'lucide-react';
import type {
  ActorRole,
  Database,
  OtPriority,
  OtStatus,
  OtType,
  PaymentModality,
  PlanId,
  SupplierInvoice,
  TechParameterReading,
} from '../types/domain';
import {
  buildInstallments,
  clp,
  derivedStatus,
  formatDateFull,
  formatDateShort,
  TODAY_ISO,
} from '../utils/format';
import { KpiCard, ModalShell, OtStatusBadge, OtTypeTag, PriorityBadge } from './ui';

export function TechVisitsFichasView({
  db,
  activeTenantId,
  activeTechId,
  previewPlan,
  onOpenFieldMode,
  onOpenOt,
  onCreateOt,
  onUpdateStatus,
  onAddWorkPlanStep,
  onToggleWorkPlanStep,
  onRemoveWorkPlanStep,
  onUpdateTechnicalParams,
  onCreateCorrectiveFromPreventive,
}: {
  db: Database;
  activeTenantId: string;
  activeTechId: string;
  previewPlan: PlanId;
  onOpenFieldMode: () => void;
  onOpenOt: (id: string) => void;
  onCreateOt: (input: {
    tenantId: string;
    buildingId: string;
    assetId: string;
    tipo: OtType;
    title: string;
    prioridad: OtPriority;
    fecha: string | null;
    hora: string;
    techId: string;
    hhEst: number;
    presupuestoIngreso: number;
    presupuestoCosto: number;
    desc: string;
    initialPlanSteps?: string[];
    planRole?: ActorRole;
  }) => unknown;
  onUpdateStatus: (otId: string, estado: OtStatus) => void;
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
  }) => unknown;
}) {
  const isHolding = activeTenantId === 'holding';
  const currentTech =
    db.technicians.find((t) => t.id === activeTechId) ?? db.technicians[0];

  const scopedBuildings = useMemo(
    () =>
      db.buildings.filter((b) =>
        isHolding ? true : b.tenantId === activeTenantId,
      ),
    [db.buildings, activeTenantId, isHolding],
  );

  const myVisits = useMemo(
    () =>
      db.workOrders
        .filter((o) => o.techId === currentTech?.id || o.tech2Id === currentTech?.id)
        .filter((o) => (isHolding ? true : o.tenantId === activeTenantId))
        .sort((a, b) => (a.fecha ?? '9999').localeCompare(b.fecha ?? '9999')),
    [db.workOrders, currentTech?.id, activeTenantId, isHolding],
  );

  const [filter, setFilter] = useState<'pendientes' | 'en-curso' | 'cerradas'>('pendientes');
  const [selectedId, setSelectedId] = useState<string | null>(myVisits[0]?.id ?? null);
  const [createOpen, setCreateOpen] = useState(false);

  // Create new ficha/visit state
  const [fBuilding, setFBuilding] = useState(scopedBuildings[0]?.id ?? db.buildings[0]?.id ?? '');
  const [fAsset, setFAsset] = useState('');
  const [fTipo, setFTipo] = useState<OtType>('preventiva');
  const [fTitle, setFTitle] = useState('');
  const [fPri, setFPri] = useState<OtPriority>('P2');
  const [fFecha, setFFecha] = useState(TODAY_ISO);
  const [fHora, setFHora] = useState('09:00');
  const [fHH, setFHH] = useState('4');
  const [fDesc, setFDesc] = useState('');
  const [fPlan, setFPlan] = useState(
    'Inspección visual y seguridad LOTO\nMedición de parámetros operacionales\nLimpieza / ajuste según estado\nFotos de evidencia y recepción',
  );

  // Inline editor state
  const [newStep, setNewStep] = useState('');
  const [pName, setPName] = useState('');
  const [pVal, setPVal] = useState('');
  const [pUnit, setPUnit] = useState('');
  const [pRange, setPRange] = useState('');
  const [pStatus, setPStatus] = useState<TechParameterReading['status']>('ok');

  // Detect corrective state (no margins exposed)
  const [corrOpen, setCorrOpen] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cPri, setCPri] = useState<OtPriority>('P2');
  const [cHH, setCHH] = useState('4');
  const [cMatName, setCMatName] = useState('');
  const [cMatQty, setCMatQty] = useState('1');
  const [cMatCost, setCMatCost] = useState('45000');

  const buildingAssets = useMemo(
    () => db.assets.filter((a) => a.buildingId === fBuilding),
    [db.assets, fBuilding],
  );

  useEffect(() => {
    if (!scopedBuildings.some((b) => b.id === fBuilding) && scopedBuildings[0]) {
      setFBuilding(scopedBuildings[0].id);
    }
  }, [scopedBuildings, fBuilding]);

  useEffect(() => {
    if (buildingAssets.length > 0 && !buildingAssets.some((a) => a.id === fAsset)) {
      setFAsset(buildingAssets[0].id);
    }
  }, [buildingAssets, fAsset]);

  const filteredVisits = myVisits.filter((o) => {
    if (filter === 'cerradas') return o.estado === 'cerrada';
    if (filter === 'en-curso') return o.estado === 'en-curso' || o.estado === 'en-espera';
    return o.estado !== 'cerrada';
  });

  const activeVisit =
    filteredVisits.find((o) => o.id === selectedId) ??
    filteredVisits[0] ??
    myVisits[0] ??
    null;

  const stats = useMemo(() => {
    const pendientes = myVisits.filter((o) => o.estado !== 'cerrada').length;
    const enCurso = myVisits.filter((o) => o.estado === 'en-curso' || o.estado === 'en-espera').length;
    const cerradas = myVisits.filter((o) => o.estado === 'cerrada').length;
    const totalPasos = myVisits.reduce((s, o) => s + (o.workPlan?.length ?? 0), 0);
    const donePasos = myVisits.reduce(
      (s, o) => s + (o.workPlan?.filter((x) => x.done).length ?? 0),
      0,
    );
    return { pendientes, enCurso, cerradas, totalPasos, donePasos };
  }, [myVisits]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const b = db.buildings.find((x) => x.id === fBuilding);
    if (!b || !fTitle.trim() || !currentTech) return;
    const asset = db.assets.find((a) => a.id === fAsset) ?? db.assets[0];
    const hhEst = Math.max(1, Number(fHH) || 4);
    const steps = fPlan
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    onCreateOt({
      tenantId: b.tenantId,
      buildingId: b.id,
      assetId: asset.id,
      tipo: fTipo,
      title: fTitle.trim(),
      prioridad: fPri,
      fecha: fFecha || TODAY_ISO,
      hora: fHora || '09:00',
      techId: currentTech.id,
      hhEst,
      presupuestoIngreso: hhEst * currentTech.tarifaHH,
      presupuestoCosto: hhEst * currentTech.costoHH,
      desc: fDesc.trim() || fTitle.trim(),
      initialPlanSteps: steps.length ? steps : undefined,
      planRole: 'tecnico',
    });
    setFTitle('');
    setFDesc('');
    setCreateOpen(false);
    setFilter('pendientes');
  };

  return (
    <div className="space-y-6 animate-fade">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2A5C8F]">
            Espacio Exclusivo Técnico · {currentTech?.name} ({currentTech?.esp})
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Mis visitas y <span className="italic text-[#B85A28]">fichas técnicas</span>
          </h1>
          <p className="text-xs text-[#6D6A63] mt-1">
            Crea nuevas fichas de atención, gestiona tu plan de trabajo paso a paso, registra parámetros y levanta correctivas desde terreno (sin mostrar costos ni márgenes internos).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {previewPlan === 'full' && (
            <button
              onClick={onOpenFieldMode}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#1E334A]/30 bg-white hover:bg-[#EEF4FA] text-[#1E334A] text-xs font-semibold cursor-pointer"
            >
              <Smartphone className="w-4 h-4" /> Modo Móvil (PWA)
            </button>
          )}
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Crear ficha / visita
          </button>
        </div>
      </div>

      {/* Tech KPIs (no financial figures) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Visitas asignadas" value={String(stats.pendientes)} sub="Por ejecutar" accent="#2A5C8F" />
        <KpiCard label="En curso / espera" value={String(stats.enCurso)} sub="Atención activa" accent="#C67A13" />
        <KpiCard label="Fichas cerradas" value={String(stats.cerradas)} sub="Con registro histórico" accent="#1A7F5A" />
        <KpiCard label="Pasos plan de trabajo" value={`${stats.donePasos} / ${stats.totalPasos}`} sub="Avance operativo" accent="#B85A28" />
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { k: 'pendientes', l: `Pendientes / Hoy (${stats.pendientes})` },
          { k: 'en-curso', l: `En curso (${stats.enCurso})` },
          { k: 'cerradas', l: `Cerradas (${stats.cerradas})` },
        ].map((f) => (
          <button
            key={f.k}
            onClick={() => setFilter(f.k as typeof filter)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              filter === f.k
                ? 'bg-[#17191C] text-white border-[#17191C]'
                : 'bg-white text-[#5B6472] border-[#E2DBD0]'
            }`}
          >
            {f.l}
          </button>
        ))}
      </div>

      {/* Split Workspace */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 space-y-2.5">
          {filteredVisits.length === 0 ? (
            <div className="card-work p-8 text-center text-xs text-[#6D6A63]">
              No hay visitas en esta categoría. Puedes crear una nueva con <strong>«Crear ficha / visita»</strong>.
            </div>
          ) : (
            filteredVisits.map((ot) => {
              const b = db.buildings.find((x) => x.id === ot.buildingId);
              const isSelected = activeVisit?.id === ot.id;
              const pDone = (ot.workPlan ?? []).filter((s) => s.done).length;
              const pTot = (ot.workPlan ?? []).length;
              return (
                <button
                  key={ot.id}
                  onClick={() => setSelectedId(ot.id)}
                  className={`w-full text-left p-4 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-white border-[#B85A28] shadow-md ring-1 ring-[#B85A28]/25'
                      : 'bg-white/85 border-[#E2DBD0] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[11px] font-bold text-[#B85A28]">{ot.code}</span>
                      <OtTypeTag tipo={ot.tipo} />
                      <PriorityBadge priority={ot.prioridad} />
                    </div>
                    <OtStatusBadge status={derivedStatus(ot)} />
                  </div>
                  <div className="font-semibold text-sm text-[#17191C] mt-1.5">{ot.title}</div>
                  <div className="text-xs text-[#6D6A63] mt-0.5">{b?.name}</div>
                  <div className="mt-2.5 pt-2 border-t border-[#ECE7DC] flex items-center justify-between text-[11px] text-[#6D6A63]">
                    <span className="font-mono-num">{formatDateShort(ot.fecha)} · {ot.hora}</span>
                    <span>Plan {pDone}/{pTot} pasos · {ot.hhEst}h est.</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Technical Ficha Editor */}
        {activeVisit ? (
          <div className="lg:col-span-7 card-work p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2DBD0] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num text-xs font-bold text-[#B85A28]">{activeVisit.code}</span>
                  <OtTypeTag tipo={activeVisit.tipo} />
                  <OtStatusBadge status={derivedStatus(activeVisit)} />
                </div>
                <h2 className="font-serif-editorial text-2xl font-medium mt-1">{activeVisit.title}</h2>
                <div className="text-xs text-[#6D6A63] mt-0.5">
                  {db.buildings.find((b) => b.id === activeVisit.buildingId)?.name} ·{' '}
                  {db.assets.find((a) => a.id === activeVisit.assetId)?.name} ·{' '}
                  {formatDateFull(activeVisit.fecha)}
                </div>
              </div>
              <button
                onClick={() => onOpenOt(activeVisit.id)}
                className="px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-[#FAF8F3] text-xs font-semibold cursor-pointer"
              >
                Ver detalle completo
              </button>
            </div>

            {/* Status Switch */}
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  ['programada', 'Programada'],
                  ['en-curso', 'En curso'],
                  ['en-espera', 'En espera'],
                  ['cerrada', 'Cerrada'],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  onClick={() => onUpdateStatus(activeVisit.id, id)}
                  className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    activeVisit.estado === id
                      ? 'bg-[#17191C] text-white border-[#17191C]'
                      : 'bg-white text-[#5B6472] border-[#E2DBD0]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {/* Work Plan */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <ListChecks className="w-4 h-4 text-[#B85A28]" />
                <h3 className="font-semibold text-sm">Plan de trabajo paso a paso</h3>
              </div>
              <div className="rounded-xl border border-[#E2DBD0] divide-y divide-[#ECE7DC] overflow-hidden">
                {(activeVisit.workPlan ?? []).map((st) => (
                  <div key={st.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs bg-white">
                    <button
                      onClick={() => onToggleWorkPlanStep(activeVisit.id, st.id)}
                      className="flex items-center gap-2.5 text-left flex-1 cursor-pointer"
                    >
                      <CheckCircle2 className={`w-4 h-4 flex-none ${st.done ? 'text-[#1A7F5A]' : 'text-[#CFC5B4]'}`} />
                      <span className={st.done ? 'line-through text-[#6D6A63]' : 'text-[#17191C]'}>{st.text}</span>
                    </button>
                    <button
                      onClick={() => onRemoveWorkPlanStep(activeVisit.id, st.id)}
                      className="text-[#9B9890] hover:text-[#C43E3E] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newStep.trim()) return;
                    onAddWorkPlanStep(activeVisit.id, newStep.trim(), 'tecnico');
                    setNewStep('');
                  }}
                  className="p-2.5 bg-[#FAF8F3] flex gap-1.5"
                >
                  <input
                    value={newStep}
                    onChange={(e) => setNewStep(e.target.value)}
                    placeholder="Agregar paso propio a esta visita…"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs"
                  />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#17191C] text-white text-xs font-semibold cursor-pointer">
                    + Paso
                  </button>
                </form>
              </div>
            </div>

            {/* Technical Params */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-[#2A5C8F]" />
                <h3 className="font-semibold text-sm">Parámetros medidos (Ficha de atención)</h3>
              </div>
              <div className="rounded-xl border border-[#E2DBD0] overflow-hidden bg-white">
                {(activeVisit.technicalParams ?? []).map((p) => (
                  <div key={p.id} className="px-3.5 py-2 border-b border-[#ECE7DC] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold">{p.param}</div>
                      {p.expectedRange && <div className="text-[10.5px] text-[#6D6A63]">Rango: {p.expectedRange}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-bold">
                        {p.value} {p.unit ?? ''}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        p.status === 'ok'
                          ? 'bg-[#E4F3EC] text-[#15694A]'
                          : p.status === 'alerta'
                            ? 'bg-[#FBF0DC] text-[#A6650D]'
                            : 'bg-[#FBEAEA] text-[#A73131]'
                      }`}>
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!pName.trim() || !pVal.trim()) return;
                    onUpdateTechnicalParams(activeVisit.id, [
                      ...(activeVisit.technicalParams ?? []),
                      {
                        id: `tp-${Date.now()}`,
                        param: pName.trim(),
                        value: pVal.trim(),
                        unit: pUnit.trim() || undefined,
                        expectedRange: pRange.trim() || undefined,
                        status: pStatus,
                      },
                    ]);
                    setPName('');
                    setPVal('');
                    setPUnit('');
                    setPRange('');
                  }}
                  className="p-2.5 bg-[#FAF8F3] grid grid-cols-12 gap-1.5"
                >
                  <input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Parámetro (ej: Presión)" className="col-span-4 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px]" />
                  <input value={pVal} onChange={(e) => setPVal(e.target.value)} placeholder="Valor" className="col-span-2 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px] font-mono-num" />
                  <input value={pUnit} onChange={(e) => setPUnit(e.target.value)} placeholder="Un." className="col-span-2 px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px]" />
                  <select value={pStatus} onChange={(e) => setPStatus(e.target.value as TechParameterReading['status'])} className="col-span-2 px-1 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[11px]">
                    <option value="ok">OK</option>
                    <option value="alerta">Alerta</option>
                    <option value="critico">Crítico</option>
                  </select>
                  <button type="submit" className="col-span-2 rounded-lg bg-[#2A5C8F] text-white text-xs font-semibold cursor-pointer">
                    + Medir
                  </button>
                </form>
              </div>
            </div>

            {/* Raise Corrective from Preventive */}
            {activeVisit.tipo === 'preventiva' && (
              <div className="rounded-xl border border-[#C86D3B]/45 bg-[#FBF1EB] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#9E4B20]">
                    <Wrench className="w-4 h-4" />
                    ¿Detectaste una necesidad correctiva? Asigna HH y materiales para que oficina cotice.
                  </div>
                  <button
                    onClick={() => setCorrOpen((v) => !v)}
                    className="px-3 py-1.5 rounded-lg bg-[#B85A28] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {corrOpen ? 'Cerrar' : 'Reportar correctiva'}
                  </button>
                </div>
                {corrOpen && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!cTitle.trim()) return;
                      onCreateCorrectiveFromPreventive({
                        originPreventiveOtId: activeVisit.id,
                        title: cTitle.trim(),
                        prioridad: cPri,
                        desc: `Hallazgo técnico levantado por ${currentTech?.name ?? 'Técnico'} durante ${activeVisit.code}.`,
                        hhEst: Number(cHH) || 3,
                        hhRate: currentTech?.tarifaHH ?? 28000,
                        materials: cMatName.trim()
                          ? [{ name: cMatName.trim(), qty: Number(cMatQty) || 1, unitCost: Number(cMatCost) || 0 }]
                          : [],
                      });
                      setCTitle('');
                      setCMatName('');
                      setCorrOpen(false);
                    }}
                    className="space-y-2.5 pt-2 border-t border-[#E6C9B5]"
                  >
                    <input required value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Descripción del hallazgo / trabajo correctivo" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
                    <div className="grid grid-cols-3 gap-2">
                      <select value={cPri} onChange={(e) => setCPri(e.target.value as OtPriority)} className="px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                        <option value="P1">P1 Crítica</option>
                        <option value="P2">P2 Alta</option>
                        <option value="P3">P3 Normal</option>
                      </select>
                      <input type="number" min={0.5} step={0.5} value={cHH} onChange={(e) => setCHH(e.target.value)} placeholder="HH est." className="px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
                      <input value={cMatName} onChange={(e) => setCMatName(e.target.value)} placeholder="Material requerido" className="px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex gap-1.5 items-center text-[11px] text-[#6D6A63]">
                        <span>Cant:</span>
                        <input type="number" min={1} value={cMatQty} onChange={(e) => setCMatQty(e.target.value)} className="w-12 px-1.5 py-1 rounded border border-[#E2DBD0] bg-white font-mono-num" />
                        <span>Valor ref.:</span>
                        <input type="number" value={cMatCost} onChange={(e) => setCMatCost(e.target.value)} className="w-24 px-1.5 py-1 rounded border border-[#E2DBD0] bg-white font-mono-num" />
                      </div>
                      <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#1A7F5A] text-white text-xs font-semibold cursor-pointer">
                        Enviar a cotización
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {/* Create New Visit / Ficha Modal */}
      <ModalShell
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        wide
        title="Crear nueva ficha de visita en terreno"
        subtitle={`Asignada a ${currentTech?.name ?? 'Técnico'} · con pauta de trabajo propia`}
        icon={<ClipboardCheck className="w-5 h-5 text-[#B85A28]" />}
      >
        <form onSubmit={handleCreate} className="p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Cliente (Condominio / MP)</label>
              <select value={fBuilding} onChange={(e) => setFBuilding(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm">
                {scopedBuildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Equipo / Ítem del cliente</label>
              <select value={fAsset} onChange={(e) => setFAsset(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm">
                {buildingAssets.length === 0 ? (
                  <option value="">Equipo general</option>
                ) : (
                  buildingAssets.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))
                )}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Título de la visita / trabajo</label>
            <input required value={fTitle} onChange={(e) => setFTitle(e.target.value)} placeholder="Ej: Revisión bombas agua potable y presostatos" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tipo</label>
              <select value={fTipo} onChange={(e) => setFTipo(e.target.value as OtType)} className="w-full px-2.5 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                <option value="preventiva">Preventiva</option>
                <option value="correctiva">Correctiva</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha</label>
              <input type="date" value={fFecha} onChange={(e) => setFFecha(e.target.value)} className="w-full px-2.5 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Hora</label>
              <input type="time" value={fHora} onChange={(e) => setFHora(e.target.value)} className="w-full px-2.5 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">HH est.</label>
              <input type="number" min={1} value={fHH} onChange={(e) => setFHH(e.target.value)} className="w-full px-2.5 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Plan de trabajo paso a paso (1 por línea)</label>
            <textarea rows={4} value={fPlan} onChange={(e) => setFPlan(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Notas / observaciones iniciales</label>
            <textarea rows={2} value={fDesc} onChange={(e) => setFDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer">
              Cancelar
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer">
              Guardar ficha
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}

export function TechPurchasesView({
  db,
  activeTenantId,
  activeTechId,
  onAddSupplierInvoice,
}: {
  db: Database;
  activeTenantId: string;
  activeTechId: string;
  onAddSupplierInvoice: (inv: Omit<SupplierInvoice, 'id'>) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const currentTech = db.technicians.find((t) => t.id === activeTechId) ?? db.technicians[0];
  const scopedOts = db.workOrders.filter((o) =>
    isHolding ? true : o.tenantId === activeTenantId,
  );
  const myPurchases = db.supplierInvoices.filter(
    (si) => si.purchasedByTechId === currentTech?.id,
  );

  const [otId, setOtId] = useState(scopedOts[0]?.id ?? db.workOrders[0]?.id ?? '');
  const [desc, setDesc] = useState('');
  const [prov, setProv] = useState('');
  const [folio, setFolio] = useState('');
  const [boleta, setBoleta] = useState('');
  const [neto, setNeto] = useState('');
  const [modality, setModality] = useState<PaymentModality>('contado');
  const [cuotas, setCuotas] = useState('3');
  const [creditProvider, setCreditProvider] = useState('Tarjeta Empresa');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ot = db.workOrders.find((o) => o.id === otId);
    const val = Number(neto) || 0;
    if (!ot || !desc.trim() || val <= 0) return;
    const total = Math.round(val * 1.19);
    const nCuotas = modality === 'credito' ? Math.max(1, Number(cuotas) || 3) : undefined;
    onAddSupplierInvoice({
      tenantId: ot.tenantId,
      buildingId: ot.buildingId,
      workOrderId: ot.id,
      purchasedByTechId: currentTech?.id,
      tipo: 'boleta_terreno',
      folio: folio.trim() || `B-${Math.floor(10000 + Math.random() * 89999)}`,
      proveedor: prov.trim() || 'Compra terreno',
      rutProveedor: '76.000.000-0',
      fecha: TODAY_ISO,
      descripcion: desc.trim(),
      items: [desc.trim()],
      neto: val,
      iva: total - val,
      total,
      estadoPago: modality === 'contado' ? 'pagada' : 'pendiente',
      origen: 'manual',
      paymentModality: modality,
      creditProvider: modality === 'credito' ? creditProvider.trim() : undefined,
      installmentsCount: nCuotas,
      installments:
        modality === 'credito' ? buildInstallments(TODAY_ISO, total, nCuotas ?? 3, 0) : undefined,
      receiptFileName: boleta.trim() || `boleta-${Date.now()}.jpg`,
    });
    setDesc('');
    setProv('');
    setFolio('');
    setBoleta('');
    setNeto('');
    setModality('contado');
  };

  return (
    <div className="space-y-6 animate-fade">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#2A5C8F]">
          Rendiciones de Terreno · {currentTech?.name}
        </div>
        <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
          Mis compras y <span className="italic text-[#B85A28]">boletas</span>
        </h1>
        <p className="text-xs text-[#6D6A63] mt-1">
          Registra qué compraste, adjunta la boleta e indica si fue al contado o a crédito en cuotas. Todo llega directo a Finanzas y al presupuesto de la visita.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-5 card-work p-5 space-y-3.5">
          <div className="flex items-center gap-2 font-serif-editorial text-xl font-medium">
            <CreditCard className="w-5 h-5 text-[#B85A28]" /> Registrar compra
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Visita / Presupuesto (OT)</label>
            <select value={otId} onChange={(e) => setOtId(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs">
              {scopedOts.map((o) => (
                <option key={o.id} value={o.id}>{o.code} · {o.title.slice(0, 34)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">¿Qué se compró?</label>
            <input required value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ej: Pernos, sellos, válvula 2''" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Comercio / Proveedor</label>
              <input value={prov} onChange={(e) => setProv(e.target.value)} placeholder="Sodimac / Ferretería" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">N° Boleta / Folio</label>
              <input value={folio} onChange={(e) => setFolio(e.target.value)} placeholder="B-44210" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Monto neto (CLP)</label>
              <input required type="number" min={500} value={neto} onChange={(e) => setNeto(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Modalidad</label>
              <select value={modality} onChange={(e) => setModality(e.target.value as PaymentModality)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                <option value="contado">Contado</option>
                <option value="credito">Crédito en cuotas</option>
              </select>
            </div>
          </div>
          {modality === 'credito' && (
            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE]">
              <div>
                <label className="block text-[10.5px] font-bold text-[#5B21B6] mb-1">N° cuotas</label>
                <input type="number" min={1} max={24} value={cuotas} onChange={(e) => setCuotas(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD6FE] bg-white text-xs font-mono-num" />
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-[#5B21B6] mb-1">Medio de crédito</label>
                <input value={creditProvider} onChange={(e) => setCreditProvider(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#DDD6FE] bg-white text-xs" />
              </div>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1">Adjuntar boleta (nombre archivo / foto)</label>
            <input value={boleta} onChange={(e) => setBoleta(e.target.value)} placeholder="boleta-terreno.jpg" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer">
            Enviar compra a Finanzas
          </button>
        </form>

        <div className="lg:col-span-7 card-work overflow-x-auto">
          <div className="px-5 py-4 border-b border-[#E2DBD0] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#B85A28]" />
            <h3 className="font-semibold text-sm">Historial de mis compras ({myPurchases.length})</h3>
          </div>
          <table className="w-full text-xs min-w-[600px]">
            <thead>
              <tr className="bg-[#EFECE4]/70 text-left uppercase tracking-[0.08em] text-[#6D6A63]">
                <th className="py-3 px-4">Fecha / Folio</th>
                <th className="py-3 px-3">Qué compró</th>
                <th className="py-3 px-3">OT</th>
                <th className="py-3 px-3">Modalidad</th>
                <th className="py-3 px-4 text-right">Total c/IVA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DC]">
              {myPurchases.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#6D6A63]">
                    Aún no registras compras con este técnico.
                  </td>
                </tr>
              ) : (
                myPurchases.map((doc) => {
                  const ot = db.workOrders.find((o) => o.id === doc.workOrderId);
                  return (
                    <tr key={doc.id}>
                      <td className="py-3 px-4 font-mono-num">
                        <div>{formatDateShort(doc.fecha)}</div>
                        <div className="text-[10.5px] text-[#6D6A63]">{doc.folio}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold">{doc.descripcion}</div>
                        <div className="text-[10.5px] text-[#6D6A63]">
                          {doc.proveedor} · {doc.receiptFileName ?? 'sin archivo'}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-num font-bold text-[#B85A28]">{ot?.code ?? '—'}</td>
                      <td className="py-3 px-3">
                        {doc.paymentModality === 'credito' ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#EDE9FE] text-[#5B21B6] font-bold">
                            Crédito ({doc.installmentsCount ?? 1}c)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-[#ECEEF1] text-[#5B6472] font-semibold">
                            Contado
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-bold">{clp(doc.total)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
