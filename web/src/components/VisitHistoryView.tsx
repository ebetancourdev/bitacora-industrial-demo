import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSpreadsheet,
  MinusCircle,
  Printer,
  Search,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { Database, UserRole } from '../types/domain';
import {
  clp,
  computeOtFinancials,
  durationLabel,
  formatDateFull,
  formatDateShort,
} from '../utils/format';
import {
  KpiCard,
  MarginBadge,
  OtTypeTag,
  PriorityBadge,
  SupplierDocTypeLabel,
  TenantBadge,
} from './ui';

export function VisitHistoryView({
  db,
  activeTenantId,
  activeRole = 'jefatura',
  onOpenOt,
}: {
  db: Database;
  activeTenantId: string;
  activeRole?: UserRole;
  onOpenOt: (id: string) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const isTech = activeRole === 'tecnico';
  const [query, setQuery] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('todos');
  const [techFilter, setTechFilter] = useState('todos');
  const [typeFilter, setTypeFilter] = useState('todos');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setBuildingFilter('todos');
    setTechFilter('todos');
    setSelectedId(null);
  }, [activeTenantId]);

  const scopedBuildings = useMemo(
    () =>
      isHolding
        ? db.buildings
        : db.buildings.filter((b) => b.tenantId === activeTenantId),
    [db.buildings, activeTenantId, isHolding],
  );

  const scopedTechs = useMemo(
    () =>
      isHolding
        ? db.technicians
        : db.technicians.filter((t) => t.tenantId === activeTenantId),
    [db.technicians, activeTenantId, isHolding],
  );

  const visits = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.workOrders
      .filter((o) => o.estado === 'cerrada')
      .filter((o) => (isHolding ? true : o.tenantId === activeTenantId))
      .filter((o) => (buildingFilter === 'todos' ? true : o.buildingId === buildingFilter))
      .filter((o) =>
        techFilter === 'todos' ? true : o.techId === techFilter || o.tech2Id === techFilter,
      )
      .filter((o) => (typeFilter === 'todos' ? true : o.tipo === typeFilter))
      .filter((o) => {
        if (!q) return true;
        const b = db.buildings.find((x) => x.id === o.buildingId);
        const a = db.assets.find((x) => x.id === o.assetId);
        return (
          o.code.toLowerCase().includes(q) ||
          o.title.toLowerCase().includes(q) ||
          (b?.name.toLowerCase().includes(q) ?? false) ||
          (a?.name.toLowerCase().includes(q) ?? false) ||
          (o.recibidoPor?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
  }, [db, activeTenantId, isHolding, buildingFilter, techFilter, typeFilter, query]);

  const activeVisit = visits.find((v) => v.id === selectedId) ?? visits[0] ?? null;

  const summary = useMemo(() => {
    const totalHH = visits.reduce((s, v) => s + (v.hhReal ?? v.hhEst), 0);
    const totalPhotos = visits.reduce((s, v) => s + v.fotos, 0);
    const totalChecksOk = visits.reduce(
      (s, v) => s + v.checklist.filter((c) => c.st === 'ok').length,
      0,
    );
    const totalChecksAll = visits.reduce((s, v) => s + v.checklist.length, 0);
    const conformidad = totalChecksAll > 0 ? Math.round((totalChecksOk / totalChecksAll) * 100) : 100;
    const totalBenefit = visits.reduce(
      (s, v) => s + computeOtFinancials(db, v).beneficioNeto,
      0,
    );
    return { totalHH, totalPhotos, conformidad, totalBenefit };
  }, [db, visits]);

  const activeDetail = activeVisit
    ? {
        ot: activeVisit,
        fin: computeOtFinancials(db, activeVisit),
        building: db.buildings.find((b) => b.id === activeVisit.buildingId),
        asset: db.assets.find((a) => a.id === activeVisit.assetId),
        tech: db.technicians.find((t) => t.id === activeVisit.techId),
        tech2: activeVisit.tech2Id
          ? db.technicians.find((t) => t.id === activeVisit.tech2Id)
          : undefined,
        tenant: db.tenants.find((t) => t.id === activeVisit.tenantId),
      }
    : null;

  return (
    <div className="space-y-6 animate-fade">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Trazabilidad Completa de Terreno
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Historial de <span className="italic text-[#B85A28]">visitas realizadas</span>
          </h1>
          <p className="text-sm text-[#6D6A63] mt-1">
            Consulta cada intervención cerrada con horarios reales, diagnóstico, checklist ítem por ítem, evidencia fotográfica, recepción del cliente y resultado financiero.
          </p>
        </div>
        {activeDetail && (
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#17191C] hover:bg-[#2B3038] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir Informe de Visita
          </button>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 no-print">
        <KpiCard
          label="Visitas realizadas"
          value={String(visits.length)}
          sub="Filtradas en el periodo"
          accent="#1E334A"
        />
        <KpiCard
          label="Horas efectivas"
          value={`${summary.totalHH} h`}
          sub="Registradas en terreno"
          accent="#2A5C8F"
        />
        <KpiCard
          label="Conformidad pauta"
          value={`${summary.conformidad}%`}
          sub={`${summary.totalPhotos} fotos adjuntas`}
          accent="#1A7F5A"
        />
        {isTech ? (
          <KpiCard
            label="Parámetros medidos"
            value={String(visits.reduce((s, v) => s + (v.technicalParams?.length ?? 0), 0))}
            sub="En fichas de atención"
            accent="#B85A28"
          />
        ) : (
          <KpiCard
            label="Beneficio acumulado"
            value={clp(summary.totalBenefit)}
            sub="Consolidado neto visitas"
            accent="#B85A28"
          />
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 no-print">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6D6A63] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar OT, edificio, activo o receptor…"
            className="w-64 pl-8 pr-3 py-2 rounded-lg bg-white border border-[#E2DBD0] text-xs outline-none focus:border-[#B85A28]"
          />
        </div>
        <select
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-white border border-[#E2DBD0] text-xs font-medium"
        >
          <option value="todos">Todos los edificios</option>
          {scopedBuildings.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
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
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-white border border-[#E2DBD0] text-xs font-medium"
        >
          <option value="todos">Preventivas y correctivas</option>
          <option value="preventiva">Solo preventivas</option>
          <option value="correctiva">Solo correctivas</option>
        </select>
      </div>

      {/* Master-Detail Split Layout */}
      {visits.length === 0 ? (
        <div className="card-work p-12 text-center text-sm text-[#6D6A63]">
          No se encontraron visitas realizadas con estos filtros.
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left List */}
          <div className="lg:col-span-5 space-y-2.5 no-print">
            {visits.map((v) => {
              const selected = activeVisit?.id === v.id;
              const b = db.buildings.find((x) => x.id === v.buildingId);
              const t = db.technicians.find((x) => x.id === v.techId);
              const tn = db.tenants.find((x) => x.id === v.tenantId);
              const fin = computeOtFinancials(db, v);
              return (
                <button
                  key={v.id}
                  onClick={() => setSelectedId(v.id)}
                  className={`w-full text-left p-4 rounded-xl border transition cursor-pointer ${
                    selected
                      ? 'bg-white border-[#B85A28] shadow-md ring-1 ring-[#B85A28]/25'
                      : 'bg-white/80 border-[#E2DBD0] hover:bg-white hover:border-[#CFC5B4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[11px] font-bold text-[#B85A28]">
                        {v.code}
                      </span>
                      <OtTypeTag tipo={v.tipo} />
                    </div>
                    <span className="text-[11px] font-mono-num text-[#6D6A63]">
                      {formatDateShort(v.fecha)}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-[#17191C] mt-1.5">
                    {v.title}
                  </div>
                  <div className="text-xs text-[#6D6A63] mt-1">
                    {b?.name} · {t?.name}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#ECE7DC] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-[#6D6A63]">
                      <Clock className="w-3 h-3" />
                      {v.checkin ?? '—'}–{v.checkout ?? '—'}
                      <span>·</span>
                      <Camera className="w-3 h-3" />
                      {v.fotos}
                    </div>
                    <div className="flex items-center gap-2">
                      {isHolding && tn && (
                        <TenantBadge name={tn.shortName} accent={tn.accent} />
                      )}
                      {!isTech && (
                        <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Complete Visit Dossier */}
          {activeDetail && (
            <div className="lg:col-span-7 card-work print-surface overflow-hidden">
              {/* Top Dossier Header */}
              <div className="p-6 border-b border-[#E2DBD0] bg-[#FAF8F3]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-[#B85A28]">
                      {activeDetail.ot.code}
                    </span>
                    <PriorityBadge priority={activeDetail.ot.prioridad} />
                    <OtTypeTag tipo={activeDetail.ot.tipo} />
                  </div>
                  {activeDetail.tenant && (
                    <TenantBadge
                      name={`${activeDetail.tenant.shortName} · ${activeDetail.tenant.rut}`}
                      accent={activeDetail.tenant.accent}
                    />
                  )}
                </div>
                <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium mt-2 leading-tight">
                  {activeDetail.ot.title}
                </h2>
                <p className="text-sm text-[#6D6A63] mt-1">
                  {activeDetail.building?.name} ({activeDetail.building?.client}) ·{' '}
                  {activeDetail.asset?.name}
                </p>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
                  <div className="rounded-lg bg-white border border-[#E2DBD0] p-3">
                    <div className="text-[10px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                      Fecha visita
                    </div>
                    <div className="text-xs font-semibold mt-0.5">
                      {formatDateFull(activeDetail.ot.fecha)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#E2DBD0] p-3">
                    <div className="text-[10px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                      Horario real
                    </div>
                    <div className="text-xs font-mono-num font-semibold mt-0.5">
                      {activeDetail.ot.checkin ?? '—'} — {activeDetail.ot.checkout ?? '—'}
                    </div>
                    <div className="text-[10px] text-[#6D6A63]">
                      {durationLabel(activeDetail.ot.checkin, activeDetail.ot.checkout)}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#E2DBD0] p-3">
                    <div className="text-[10px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                      Técnico(s)
                    </div>
                    <div className="text-xs font-semibold mt-0.5">
                      {activeDetail.tech?.name}
                      {activeDetail.tech2 ? ` + ${activeDetail.tech2.name}` : ''}
                    </div>
                  </div>
                  <div className="rounded-lg bg-white border border-[#E2DBD0] p-3">
                    <div className="text-[10px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                      Evidencia
                    </div>
                    <div className="text-xs font-semibold mt-0.5">
                      {activeDetail.ot.fotos} fotografías
                    </div>
                    <div className="text-[10px] text-[#6D6A63]">
                      {activeDetail.ot.hhReal ?? activeDetail.ot.hhEst} HH reales
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Technical Narrative */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[#ECE7DC] bg-[#FAF8F3] p-4">
                    <div className="text-[10.5px] uppercase tracking-[0.12em] font-bold text-[#6D6A63] mb-1.5">
                      Diagnóstico técnico
                    </div>
                    <p className="text-[13px] text-[#17191C] leading-relaxed">
                      {activeDetail.ot.diagnostico ?? activeDetail.ot.desc}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#ECE7DC] bg-[#FAF8F3] p-4">
                    <div className="text-[10.5px] uppercase tracking-[0.12em] font-bold text-[#6D6A63] mb-1.5">
                      Trabajo ejecutado
                    </div>
                    <p className="text-[13px] text-[#17191C] leading-relaxed">
                      {activeDetail.ot.trabajoRealizado ?? activeDetail.ot.desc}
                    </p>
                  </div>
                </div>

                {activeDetail.ot.observaciones && (
                  <div className="rounded-xl border border-[#EED3A1] bg-[#FBF0DC]/60 px-4 py-3 text-xs text-[#7D4A07]">
                    <strong>Observaciones y recomendaciones:</strong>{' '}
                    {activeDetail.ot.observaciones}
                  </div>
                )}

                {(activeDetail.ot.technicalParams ?? []).length > 0 && (
                  <div>
                    <h3 className="font-semibold text-sm mb-2.5">
                      Ficha de atención · Parámetros técnicos registrados
                    </h3>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {activeDetail.ot.technicalParams.map((p) => (
                        <div
                          key={p.id}
                          className="p-3 rounded-xl bg-[#FAF8F3] border border-[#E2DBD0] flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-[#17191C]">{p.param}</div>
                            {p.expectedRange && (
                              <div className="text-[10.5px] text-[#6D6A63]">
                                Rango: {p.expectedRange}
                              </div>
                            )}
                          </div>
                          <div className="text-right">
                            <div className="font-mono-num font-bold">
                              {p.value} {p.unit ?? ''}
                            </div>
                            <span
                              className={`text-[10px] font-bold uppercase ${
                                p.status === 'ok'
                                  ? 'text-[#15694A]'
                                  : p.status === 'alerta'
                                    ? 'text-[#A6650D]'
                                    : 'text-[#A73131]'
                              }`}
                            >
                              {p.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Complete Checklist */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <ClipboardCheck className="w-4 h-4 text-[#1A7F5A]" />
                    <h3 className="font-semibold text-sm">
                      Pauta de verificación ejecutada ({activeDetail.ot.checklist.length} puntos)
                    </h3>
                  </div>
                  <div className="rounded-xl border border-[#E2DBD0] divide-y divide-[#ECE7DC] overflow-hidden">
                    {activeDetail.ot.checklist.map((item, idx) => (
                      <div
                        key={idx}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white text-[13px]"
                      >
                        <div className="flex items-center gap-2.5">
                          {item.st === 'ok' ? (
                            <CheckCircle2 className="w-4 h-4 text-[#1A7F5A] flex-none" />
                          ) : item.st === 'fail' ? (
                            <XCircle className="w-4 h-4 text-[#C43E3E] flex-none" />
                          ) : (
                            <MinusCircle className="w-4 h-4 text-[#6B7280] flex-none" />
                          )}
                          <span>{item.label}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#6D6A63]">
                          {item.st === 'ok'
                            ? 'Conforme'
                            : item.st === 'fail'
                              ? 'Observado'
                              : 'No aplica'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reception / Signature */}
                <div className="rounded-xl border border-[#E2DBD0] bg-[#FAF8F3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#E4F3EC] text-[#15694A] flex items-center justify-center flex-none">
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[10.5px] uppercase tracking-[0.1em] font-bold text-[#6D6A63]">
                        Recepción conforme del cliente
                      </div>
                      <div className="text-sm font-semibold text-[#17191C]">
                        {activeDetail.ot.recibidoPor ?? 'Administración en sitio'}
                      </div>
                      <div className="text-xs text-[#6D6A63]">
                        {activeDetail.ot.cargoReceptor ?? 'Responsable operativo'}
                      </div>
                    </div>
                  </div>
                  {activeDetail.ot.firmaDataUrl ? (
                    <img
                      src={activeDetail.ot.firmaDataUrl}
                      alt="Firma cliente"
                      className="h-14 w-40 object-contain bg-white border border-[#E2DBD0] rounded-lg px-2"
                    />
                  ) : (
                    <div className="text-[11px] font-mono-num text-[#1A7F5A] bg-[#E4F3EC] px-3 py-1.5 rounded-lg font-semibold">
                      Firma digital registrada
                    </div>
                  )}
                </div>

                {/* Internal Financial Consolidation (hidden when printing or for technicians) */}
                {!isTech && (
                <div className="no-print rounded-xl border border-[#E2DBD0] bg-white p-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-[#B85A28]" />
                      <h3 className="font-semibold text-sm">
                        Consolidación interna de esta visita (solo uso empresa)
                      </h3>
                    </div>
                    <MarginBadge
                      margin={activeDetail.fin.margenPct}
                      target={activeDetail.fin.metaMargenPct}
                    />
                  </div>

                  {activeDetail.fin.docsCompra.length > 0 && (
                    <div className="mb-3 space-y-1.5">
                      {activeDetail.fin.docsCompra.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between text-xs bg-[#FAF8F3] px-3 py-2 rounded-lg"
                        >
                          <div className="truncate pr-2">
                            <span className="font-mono-num font-bold mr-1.5">{doc.folio}</span>
                            <span className="text-[#5B6472]">
                              {SupplierDocTypeLabel(doc.tipo)} · {doc.proveedor}
                            </span>
                          </div>
                          <span className="font-mono-num font-semibold flex-none">
                            {clp(doc.neto)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#ECE7DC] text-xs">
                    <div>
                      <span className="text-[#6D6A63] block">Costo HH</span>
                      <span className="font-mono-num font-semibold">
                        {clp(activeDetail.fin.costoHH)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6D6A63] block">Costo total</span>
                      <span className="font-mono-num font-semibold">
                        {clp(activeDetail.fin.costoTotal)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6D6A63] block">Ingreso neto</span>
                      <span className="font-mono-num font-semibold text-[#1E334A]">
                        {clp(activeDetail.fin.ingresoNeto)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#6D6A63] block">Beneficio neto</span>
                      <span
                        className={`font-mono-num font-bold ${
                          activeDetail.fin.beneficioNeto >= 0
                            ? 'text-[#1A7F5A]'
                            : 'text-[#C43E3E]'
                        }`}
                      >
                        {clp(activeDetail.fin.beneficioNeto)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={() => onOpenOt(activeDetail.ot.id)}
                      className="text-xs font-semibold text-[#B85A28] hover:underline cursor-pointer"
                    >
                      Editar o imputar otra factura a esta visita →
                    </button>
                  </div>
                </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
