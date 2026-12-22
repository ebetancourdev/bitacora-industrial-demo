import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Edit3, Plus } from 'lucide-react';
import type { ActorRole, Database, OtPriority, OtType, UserRole } from '../types/domain';
import {
  addDays,
  derivedStatus,
  formatDateFull,
  parseIso,
  TODAY_ISO,
  weekMonday,
} from '../utils/format';
import { ModalShell, OtStatusBadge, OtTypeTag, PriorityBadge, TenantBadge } from './ui';

const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const DEC_2026_LEADING_BLANKS = 1; // Dec 1, 2026 is Tuesday
const DEC_2026_DAYS = 31;

export function AgendaView({
  db,
  activeTenantId,
  activeRole = 'jefatura',
  activeTechId,
  onOpenOt,
  onRescheduleOt,
  onUpdateOtSchedule,
  onCreateOt,
}: {
  db: Database;
  activeTenantId: string;
  activeRole?: UserRole;
  activeTechId?: string;
  onOpenOt: (id: string) => void;
  onRescheduleOt: (otId: string, fecha: string | null) => void;
  onUpdateOtSchedule: (otId: string, patch: { fecha?: string | null; hora?: string; techId?: string }) => void;
  onCreateOt?: (input: {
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
}) {
  const isHolding = activeTenantId === 'holding';
  const [mode, setMode] = useState<'mensual' | 'diaria' | 'semanal'>('mensual');
  const [typeFilter, setTypeFilter] = useState<'todas' | OtType>('todas');
  const [selectedDay, setSelectedDay] = useState(TODAY_ISO);
  const [ws, setWs] = useState(weekMonday(TODAY_ISO));
  const [techFilter, setTechFilter] = useState(
    activeRole === 'tecnico' && activeTechId ? activeTechId : 'todos',
  );
  const [dragId, setDragId] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [planOpen, setPlanOpen] = useState(false);

  const scopedBuildings = useMemo(
    () => (isHolding ? db.buildings : db.buildings.filter((b) => b.tenantId === activeTenantId)),
    [db.buildings, activeTenantId, isHolding],
  );
  const [pBuilding, setPBuilding] = useState(scopedBuildings[0]?.id ?? db.buildings[0]?.id ?? '');
  const [pTitle, setPTitle] = useState('');
  const [pTipo, setPTipo] = useState<OtType>('preventiva');
  const [pFecha, setPFecha] = useState(TODAY_ISO);
  const [pHora, setPHora] = useState('09:00');
  const [pHH, setPHH] = useState('4');
  const [pTech, setPTech] = useState(activeTechId ?? db.technicians[0]?.id ?? '');
  const [pSteps, setPSteps] = useState(
    'Inspección visual y seguridad\nEjecución de pauta técnica\nRegistro de parámetros y fotos',
  );

  useEffect(() => {
    if (activeRole === 'tecnico' && activeTechId) {
      setTechFilter(activeTechId);
      setPTech(activeTechId);
    } else if (activeRole !== 'tecnico') {
      setTechFilter('todos');
    }
  }, [activeRole, activeTechId]);

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(ws, i)),
    [ws],
  );

  const scopedTechs = useMemo(
    () =>
      isHolding
        ? db.technicians
        : db.technicians.filter((t) => t.tenantId === activeTenantId),
    [db.technicians, activeTenantId, isHolding],
  );

  const scopedOts = useMemo(
    () =>
      db.workOrders
        .filter((o) => (isHolding ? true : o.tenantId === activeTenantId))
        .filter((o) => (typeFilter === 'todas' ? true : o.tipo === typeFilter))
        .filter((o) =>
          techFilter === 'todos' ? true : o.techId === techFilter || o.tech2Id === techFilter,
        ),
    [db.workOrders, activeTenantId, isHolding, typeFilter, techFilter],
  );

  const activeOts = scopedOts.filter((o) => o.estado !== 'cerrada');
  const backlog = activeOts.filter((o) => !o.fecha);

  const dailyOts = useMemo(
    () =>
      scopedOts
        .filter((o) => o.fecha === selectedDay)
        .sort((a, b) => a.hora.localeCompare(b.hora)),
    [scopedOts, selectedDay],
  );

  const rangeLabel = `${parseIso(days[0]).toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
  })} — ${parseIso(days[6]).toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;

  const renderCard = (otId: string) => {
    const ot = activeOts.find((x) => x.id === otId);
    if (!ot) return null;
    const b = db.buildings.find((x) => x.id === ot.buildingId);
    const t = db.tenants.find((x) => x.id === ot.tenantId);
    const st = derivedStatus(ot);
    const borderCol =
      st === 'vencida'
        ? '#C43E3E'
        : st === 'en-curso'
          ? '#2A5C8F'
          : st === 'en-espera'
            ? '#C67A13'
            : '#5B6472';

    return (
      <div
        key={ot.id}
        draggable
        onDragStart={() => setDragId(ot.id)}
        onDragEnd={() => {
          setDragId(null);
          setOverKey(null);
        }}
        onClick={() => onOpenOt(ot.id)}
        className="p-2.5 rounded-lg bg-[#FAF8F3] border border-[#E2DBD0] hover:bg-white hover:shadow-sm cursor-grab active:cursor-grabbing transition"
        style={{ borderLeft: `3px solid ${borderCol}` }}
      >
        <div className="flex items-center justify-between gap-1 mb-1">
          <OtTypeTag tipo={ot.tipo} />
          <PriorityBadge priority={ot.prioridad} />
        </div>
        <div className="text-[11.5px] font-semibold text-[#17191C] leading-snug line-clamp-2">
          {ot.title}
        </div>
        <div className="mt-1.5 text-[10.5px] text-[#6D6A63] truncate">{b?.name}</div>
        <div className="mt-1 flex items-center justify-between gap-1 text-[10px] font-mono-num text-[#6D6A63]">
          <span className="inline-flex items-center gap-0.5">
            <Clock className="w-2.5 h-2.5" /> {ot.hhEst}h
          </span>
          <span>{ot.hora}</span>
        </div>
        {isHolding && t && (
          <div className="mt-1.5">
            <TenantBadge name={t.shortName} accent={t.accent} />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5 animate-fade">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Planificación Preventiva y Correctiva
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Agenda <span className="italic text-[#B85A28]">mensual y diaria</span>
          </h1>
          <p className="text-xs text-[#6D6A63] mt-1">
            Visualiza el mes completo, edita fecha/hora/técnico en la vista diaria o arrastra en la semana Drag &amp; Drop.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2DBD0] bg-white p-1">
            {(
              [
                ['mensual', 'Mensual'],
                ['diaria', 'Diaria (Editable)'],
                ['semanal', 'Semanal Drag&Drop'],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setMode(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mode === k ? 'bg-[#17191C] text-white' : 'text-[#5B6472] hover:text-[#17191C]'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-white border border-[#E2DBD0] text-xs font-medium"
          >
            <option value="todos">Todos los técnicos</option>
            {scopedTechs.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
          {onCreateOt && (
            <button
              onClick={() => {
                setPFecha(selectedDay);
                setPlanOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Planificar visita
            </button>
          )}
        </div>
      </div>

      {/* Type filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            ['todas', 'Todas'],
            ['preventiva', 'Solo Preventivas'],
            ['correctiva', 'Solo Correctivas'],
          ].map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTypeFilter(k as typeof typeFilter)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                typeFilter === k
                  ? 'bg-[#B85A28] text-white border-[#B85A28]'
                  : 'bg-white text-[#5B6472] border-[#E2DBD0]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {mode === 'diaria' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedDay(addDays(selectedDay, -1))}
              className="w-8 h-8 rounded-lg border border-[#E2DBD0] bg-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num font-semibold"
            />
            <button
              onClick={() => setSelectedDay(addDays(selectedDay, 1))}
              className="w-8 h-8 rounded-lg border border-[#E2DBD0] bg-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {mode === 'semanal' && (
          <div className="flex items-center gap-2">
            <button onClick={() => setWs(addDays(ws, -7))} className="w-8 h-8 rounded-lg border border-[#E2DBD0] bg-white flex items-center justify-center cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setWs(weekMonday(TODAY_ISO))} className="px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer">
              Hoy
            </button>
            <button onClick={() => setWs(addDays(ws, 7))} className="w-8 h-8 rounded-lg border border-[#E2DBD0] bg-white flex items-center justify-center cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="font-serif-editorial text-base font-medium">{rangeLabel}</span>
          </div>
        )}
      </div>

      {/* MENSUAL */}
      {mode === 'mensual' && (
        <div className="card-work overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FAF8F3] border-b border-[#E2DBD0] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#B85A28]" />
              <span className="font-serif-editorial text-xl font-medium">Diciembre 2026</span>
            </div>
            <span className="text-xs text-[#6D6A63]">
              Haz clic en cualquier día para abrir y modificar su planificación diaria
            </span>
          </div>
          <div className="grid grid-cols-7 border-b border-[#E2DBD0] bg-[#EFECE4]/60">
            {DOW.map((d) => (
              <div key={d} className="py-2 text-center text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#6D6A63]">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-[#ECE7DC]">
            {Array.from({ length: DEC_2026_LEADING_BLANKS }, (_, i) => (
              <div key={`blank-${i}`} className="min-h-[96px] bg-[#FAF8F3]/50" />
            ))}
            {Array.from({ length: DEC_2026_DAYS }, (_, idx) => {
              const dayNum = idx + 1;
              const iso = `2026-12-${String(dayNum).padStart(2, '0')}`;
              const dayOts = scopedOts.filter((o) => o.fecha === iso);
              const isToday = iso === TODAY_ISO;
              const prevCount = dayOts.filter((o) => o.tipo === 'preventiva').length;
              const corrCount = dayOts.filter((o) => o.tipo === 'correctiva').length;
              return (
                <button
                  key={iso}
                  onClick={() => {
                    setSelectedDay(iso);
                    setMode('diaria');
                  }}
                  className={`min-h-[96px] p-2 text-left flex flex-col justify-between transition hover:bg-[#FAF8F3] cursor-pointer ${
                    isToday ? 'bg-[#FBF1EB]/60' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono-num font-bold ${
                        isToday ? 'bg-[#B85A28] text-white' : 'text-[#17191C]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {dayOts.length > 0 && (
                      <span className="text-[10px] font-mono-num text-[#6D6A63]">
                        {dayOts.reduce((s, o) => s + o.hhEst, 0)}h
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 mt-1.5 w-full">
                    {prevCount > 0 && (
                      <div className="px-1.5 py-0.5 rounded bg-[#E8F0F8] text-[#1E4B7A] text-[10px] font-semibold truncate">
                        {prevCount} Prev.
                      </div>
                    )}
                    {corrCount > 0 && (
                      <div className="px-1.5 py-0.5 rounded bg-[#FBF1EB] text-[#B85A28] text-[10px] font-semibold truncate">
                        {corrCount} Corr.
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* DIARIA EDITABLE */}
      {mode === 'diaria' && (
        <div className="card-work overflow-hidden">
          <div className="px-5 py-4 bg-[#FAF8F3] border-b border-[#E2DBD0] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#B85A28] font-bold">
                Planificación diaria modificable
              </div>
              <h2 className="font-serif-editorial text-2xl font-medium">
                {formatDateFull(selectedDay)}
              </h2>
            </div>
            <div className="text-xs font-mono-num text-[#6D6A63]">
              {dailyOts.length} mantención(es) · {dailyOts.reduce((s, o) => s + o.hhEst, 0)} HH est.
            </div>
          </div>

          {dailyOts.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6D6A63]">
              No hay mantenciones programadas para este día. Cambia la fecha o arrastra desde «Semanal Drag&amp;Drop».
            </div>
          ) : (
            <div className="divide-y divide-[#ECE7DC]">
              {dailyOts.map((ot) => {
                const b = db.buildings.find((x) => x.id === ot.buildingId);
                const planDone = (ot.workPlan ?? []).filter((s) => s.done).length;
                const planTotal = (ot.workPlan ?? []).length;
                return (
                  <div key={ot.id} className="p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center gap-4 bg-white">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-num text-xs font-bold text-[#B85A28]">{ot.code}</span>
                        <OtTypeTag tipo={ot.tipo} />
                        <PriorityBadge priority={ot.prioridad} />
                        <OtStatusBadge status={derivedStatus(ot)} />
                      </div>
                      <div className="font-semibold text-base text-[#17191C] mt-1">{ot.title}</div>
                      <div className="text-xs text-[#6D6A63] mt-0.5">
                        {b?.name} · Plan de trabajo: {planDone}/{planTotal} pasos
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 xl:w-[440px] flex-none">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#6D6A63] mb-0.5">Fecha</label>
                        <input
                          type="date"
                          value={ot.fecha ?? ''}
                          onChange={(e) => onUpdateOtSchedule(ot.id, { fecha: e.target.value || null })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] text-xs font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#6D6A63] mb-0.5">Hora inicio</label>
                        <input
                          type="time"
                          value={ot.hora === '—' ? '09:00' : ot.hora}
                          onChange={(e) => onUpdateOtSchedule(ot.id, { hora: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] text-xs font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#6D6A63] mb-0.5">Técnico</label>
                        <select
                          value={ot.techId}
                          onChange={(e) => onUpdateOtSchedule(ot.id, { techId: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] text-xs"
                        >
                          {db.technicians
                            .filter((t) => t.tenantId === ot.tenantId)
                            .map((t) => (
                              <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={() => onOpenOt(ot.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F3] border border-[#E2DBD0] hover:border-[#B85A28] text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#B85A28]" /> Plan y ficha
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SEMANAL DRAG & DROP */}
      {mode === 'semanal' && (
        <div className="grid xl:grid-cols-12 gap-4 items-start">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setOverKey('backlog');
            }}
            onDragLeave={() => setOverKey(null)}
            onDrop={(e) => {
              e.preventDefault();
              if (dragId) onRescheduleOt(dragId, null);
              setDragId(null);
              setOverKey(null);
            }}
            className={`xl:col-span-2 rounded-xl border-2 border-dashed p-3 min-h-[260px] transition ${
              overKey === 'backlog'
                ? 'border-[#B85A28] bg-[#F9ECE5]'
                : 'border-[#D5CCBC] bg-white/70'
            }`}
          >
            <div className="text-xs font-bold text-[#17191C]">Sin programar ({backlog.length})</div>
            <p className="text-[10.5px] text-[#6D6A63] mb-3">Arrastra a un día para agendar</p>
            <div className="space-y-2">{backlog.map((o) => renderCard(o.id))}</div>
          </div>

          <div className="xl:col-span-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
            {days.map((iso, idx) => {
              const isToday = iso === TODAY_ISO;
              const dayOts = activeOts
                .filter((o) => o.fecha === iso)
                .sort((a, b) => a.hora.localeCompare(b.hora));
              const hh = dayOts.reduce((s, o) => s + o.hhEst, 0);
              return (
                <div
                  key={iso}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverKey(iso);
                  }}
                  onDragLeave={() => setOverKey(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (dragId) onRescheduleOt(dragId, iso);
                    setDragId(null);
                    setOverKey(null);
                  }}
                  className={`rounded-xl border bg-white min-h-[340px] flex flex-col overflow-hidden transition ${
                    overKey === iso
                      ? 'border-[#B85A28] ring-2 ring-[#B85A28]/25'
                      : isToday
                        ? 'border-[#1E334A]'
                        : 'border-[#E2DBD0]'
                  }`}
                >
                  <div
                    className={`px-3 py-2.5 text-center border-b ${
                      isToday
                        ? 'bg-[#1E334A] text-white border-[#1E334A]'
                        : 'bg-[#FAF8F3] text-[#17191C] border-[#ECE7DC]'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-[0.14em] opacity-75">
                      {DOW[idx]}
                    </div>
                    <div className="font-serif-editorial text-xl font-medium">
                      {parseIso(iso).getDate()}
                    </div>
                  </div>
                  <div className="px-2.5 py-2 border-b border-[#ECE7DC]">
                    <div className="flex justify-between text-[10px] font-mono-num text-[#6D6A63] mb-1">
                      <span>{hh} / 40 h</span>
                      <span>{Math.min(100, Math.round((hh / 40) * 100))}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#EFECE4] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, (hh / 40) * 100)}%`,
                          backgroundColor: hh > 32 ? '#C43E3E' : '#1A7F5A',
                        }}
                      />
                    </div>
                  </div>
                  <div className="p-2 space-y-2 flex-1">{dayOts.map((o) => renderCard(o.id))}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {onCreateOt && (
        <ModalShell
          open={planOpen}
          onClose={() => setPlanOpen(false)}
          title="Planificar nueva visita"
          subtitle={
            activeRole === 'tecnico'
              ? 'Crea y agenda una visita con tu propio plan paso a paso'
              : 'Asigna cliente, fecha, hora, técnico y pauta inicial'
          }
          icon={<Calendar className="w-5 h-5 text-[#B85A28]" />}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const b = db.buildings.find((x) => x.id === pBuilding);
              if (!b || !pTitle.trim()) return;
              const asset = db.assets.find((a) => a.buildingId === b.id) ?? db.assets[0];
              const tech = db.technicians.find((t) => t.id === pTech) ?? db.technicians[0];
              const hhEst = Math.max(1, Number(pHH) || 4);
              onCreateOt({
                tenantId: b.tenantId,
                buildingId: b.id,
                assetId: asset.id,
                tipo: pTipo,
                title: pTitle.trim(),
                prioridad: 'P2',
                fecha: pFecha || TODAY_ISO,
                hora: pHora || '09:00',
                techId: tech.id,
                hhEst,
                presupuestoIngreso: hhEst * tech.tarifaHH,
                presupuestoCosto: hhEst * tech.costoHH,
                desc: pTitle.trim(),
                initialPlanSteps: pSteps.split('\n').map((s) => s.trim()).filter(Boolean),
                planRole: activeRole === 'tecnico' ? 'tecnico' : 'jefatura',
              });
              setPTitle('');
              setPlanOpen(false);
            }}
            className="p-5 space-y-3.5"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">Cliente (Condominio / MP)</label>
              <select value={pBuilding} onChange={(e) => setPBuilding(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                {scopedBuildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Título de la visita</label>
              <input required value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Ej: Mantención preventiva sala de bombas" className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10.5px] font-semibold mb-0.5">Tipo</label>
                <select value={pTipo} onChange={(e) => setPTipo(e.target.value as OtType)} className="w-full px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                  <option value="preventiva">Preventiva</option>
                  <option value="correctiva">Correctiva</option>
                </select>
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold mb-0.5">Fecha</label>
                <input type="date" value={pFecha} onChange={(e) => setPFecha(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold mb-0.5">Hora</label>
                <input type="time" value={pHora} onChange={(e) => setPHora(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold mb-0.5">HH est.</label>
                <input type="number" min={1} value={pHH} onChange={(e) => setPHH(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Técnico asignado</label>
              <select value={pTech} onChange={(e) => setPTech(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                {scopedTechs.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} · {t.esp}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Plan de trabajo paso a paso (1 por línea)</label>
              <textarea rows={3} value={pSteps} onChange={(e) => setPSteps(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPlanOpen(false)} className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer">
                Agendar visita
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  );
}
