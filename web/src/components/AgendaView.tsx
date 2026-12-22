import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import type { Database } from '../types/domain';
import {
  addDays,
  derivedStatus,
  parseIso,
  TODAY_ISO,
  weekMonday,
} from '../utils/format';
import { OtTypeTag, PriorityBadge, TenantBadge } from './ui';

const DOW = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function AgendaView({
  db,
  activeTenantId,
  onOpenOt,
  onRescheduleOt,
}: {
  db: Database;
  activeTenantId: string;
  onOpenOt: (id: string) => void;
  onRescheduleOt: (otId: string, fecha: string | null) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const [ws, setWs] = useState(weekMonday(TODAY_ISO));
  const [techFilter, setTechFilter] = useState('todos');
  const [dragId, setDragId] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);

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
        .filter((o) => o.estado !== 'cerrada')
        .filter((o) => (isHolding ? true : o.tenantId === activeTenantId))
        .filter((o) =>
          techFilter === 'todos' ? true : o.techId === techFilter || o.tech2Id === techFilter,
        ),
    [db.workOrders, activeTenantId, isHolding, techFilter],
  );

  const backlog = scopedOts.filter((o) => !o.fecha);

  const rangeLabel = `${parseIso(days[0]).toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
  })} — ${parseIso(days[6]).toLocaleDateString('es-CL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;

  const renderCard = (otId: string) => {
    const ot = scopedOts.find((x) => x.id === otId);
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Despacho Semanal
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Agenda y <span className="italic text-[#B85A28]">capacidad HH</span>
          </h1>
          <p className="text-xs text-[#6D6A63] mt-1">
            Arrastra cualquier tarjeta entre días o desde «Sin programar» para reprogramar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setWs(addDays(ws, -7))}
            className="w-9 h-9 rounded-lg border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setWs(weekMonday(TODAY_ISO))}
            className="px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] text-xs font-semibold cursor-pointer"
          >
            Hoy
          </button>
          <button
            onClick={() => setWs(addDays(ws, 7))}
            className="w-9 h-9 rounded-lg border border-[#E2DBD0] bg-white hover:bg-[#EFECE4] flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="font-serif-editorial text-lg font-medium px-2">{rangeLabel}</span>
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
        </div>
      </div>

      <div className="grid xl:grid-cols-12 gap-4 items-start">
        {/* Backlog */}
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
          <div className="text-xs font-bold text-[#17191C]">
            Sin programar ({backlog.length})
          </div>
          <p className="text-[10.5px] text-[#6D6A63] mb-3">
            Arrastra a un día para agendar
          </p>
          <div className="space-y-2">{backlog.map((o) => renderCard(o.id))}</div>
        </div>

        {/* 7-day Grid */}
        <div className="xl:col-span-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
          {days.map((iso, idx) => {
            const isToday = iso === TODAY_ISO;
            const dayOts = scopedOts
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
                <div className="p-2 space-y-2 flex-1">
                  {dayOts.map((o) => renderCard(o.id))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
