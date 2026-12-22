import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Wrench } from 'lucide-react';
import type { Database, OtPriority, OtType } from '../types/domain';
import { clp, computeOtFinancials, derivedStatus, formatDateShort, TODAY_ISO } from '../utils/format';
import {
  MarginBadge,
  ModalShell,
  OtStatusBadge,
  OtTypeTag,
  PriorityBadge,
  TenantBadge,
} from './ui';

export function WorkOrdersView({
  db,
  activeTenantId,
  onOpenOt,
  onCreateOt,
}: {
  db: Database;
  activeTenantId: string;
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
  }) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('todas');
  const [riskOnly, setRiskOnly] = useState(false);
  const [newOpen, setNewOpen] = useState(false);

  const scopedBuildings = useMemo(
    () =>
      isHolding
        ? db.buildings
        : db.buildings.filter((b) => b.tenantId === activeTenantId),
    [db.buildings, activeTenantId, isHolding],
  );
  const [fBuilding, setFBuilding] = useState(scopedBuildings[0]?.id ?? db.buildings[0].id);

  useEffect(() => {
    if (!scopedBuildings.some((b) => b.id === fBuilding) && scopedBuildings[0]) {
      setFBuilding(scopedBuildings[0].id);
    }
  }, [activeTenantId, scopedBuildings, fBuilding]);
  const [fTitle, setFTitle] = useState('');
  const [fTipo, setFTipo] = useState<OtType>('correctiva');
  const [fPri, setFPri] = useState<OtPriority>('P2');
  const [fFecha, setFFecha] = useState(TODAY_ISO);
  const [fHH, setFHH] = useState('6');
  const [fIngreso, setFIngreso] = useState('850000');
  const [fCosto, setFCosto] = useState('480000');
  const [fDesc, setFDesc] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.workOrders
      .filter((o) => (isHolding ? true : o.tenantId === activeTenantId))
      .filter((o) => (statusFilter === 'todas' ? true : derivedStatus(o) === statusFilter))
      .filter((o) => (!riskOnly ? true : computeOtFinancials(db, o).enRiesgo))
      .filter((o) => {
        if (!q) return true;
        const b = db.buildings.find((x) => x.id === o.buildingId);
        return (
          o.code.toLowerCase().includes(q) ||
          o.title.toLowerCase().includes(q) ||
          (b?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => (b.fecha ?? '9999').localeCompare(a.fecha ?? '9999'));
  }, [db, activeTenantId, isHolding, query, statusFilter, riskOnly]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const building = db.buildings.find((b) => b.id === fBuilding);
    if (!building || !fTitle.trim()) return;
    const asset = db.assets.find((a) => a.buildingId === building.id) ?? db.assets[0];
    const tech = db.technicians.find((t) => t.tenantId === building.tenantId) ?? db.technicians[0];
    onCreateOt({
      tenantId: building.tenantId,
      buildingId: building.id,
      assetId: asset.id,
      tipo: fTipo,
      title: fTitle.trim(),
      prioridad: fPri,
      fecha: fFecha || null,
      hora: '09:00',
      techId: tech.id,
      hhEst: Number(fHH) || 4,
      presupuestoIngreso: Number(fIngreso) || 600000,
      presupuestoCosto: Number(fCosto) || 350000,
      desc: fDesc.trim() || fTitle.trim(),
    });
    setFTitle('');
    setFDesc('');
    setNewOpen(false);
  };

  return (
    <div className="space-y-5 animate-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Operación Diaria
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Órdenes de <span className="italic text-[#B85A28]">trabajo</span>
          </h1>
        </div>
        <button
          onClick={() => setNewOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Nueva OT
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6D6A63] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar código, título o edificio…"
            className="w-56 pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#E2DBD0] text-xs outline-none focus:border-[#B85A28]"
          />
        </div>
        {['todas', 'programada', 'en-curso', 'en-espera', 'vencida', 'cerrada'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              statusFilter === st
                ? 'bg-[#17191C] text-white border-[#17191C]'
                : 'bg-white text-[#5B6472] border-[#E2DBD0] hover:border-[#B85A28]'
            }`}
          >
            {st === 'todas'
              ? 'Todas'
              : st === 'en-curso'
                ? 'En curso'
                : st === 'en-espera'
                  ? 'En espera'
                  : st.charAt(0).toUpperCase() + st.slice(1)}
          </button>
        ))}
        <button
          onClick={() => setRiskOnly((v) => !v)}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
            riskOnly
              ? 'bg-[#C43E3E] text-white border-[#C43E3E]'
              : 'bg-white text-[#C43E3E] border-[#F0CACA] hover:bg-[#FBEAEA]'
          }`}
        >
          Margen en riesgo
        </button>
      </div>

      <div className="card-work overflow-hidden">
        <div className="overflow-x-auto scroll-thin">
          <table className="w-full text-[13px] min-w-[880px]">
            <thead>
              <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-3">Intervención</th>
                <th className="py-3 px-3">Tipo</th>
                <th className="py-3 px-3">Pri.</th>
                <th className="py-3 px-3">Estado</th>
                <th className="py-3 px-3">Fecha</th>
                <th className="py-3 px-3 text-right">Costo</th>
                <th className="py-3 px-4 text-center">Margen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE7DC]">
              {list.map((ot) => {
                const b = db.buildings.find((x) => x.id === ot.buildingId);
                const t = db.tenants.find((x) => x.id === ot.tenantId);
                const fin = computeOtFinancials(db, ot);
                return (
                  <tr
                    key={ot.id}
                    onClick={() => onOpenOt(ot.id)}
                    className="hover:bg-[#FAF8F3] cursor-pointer transition"
                  >
                    <td className="py-3.5 px-4 font-mono-num text-xs font-bold text-[#B85A28]">
                      {ot.code}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-semibold text-[#17191C]">{ot.title}</div>
                      <div className="flex items-center gap-2 text-[11px] text-[#6D6A63] mt-0.5">
                        <span>{b?.name}</span>
                        {isHolding && t && <TenantBadge name={t.shortName} accent={t.accent} />}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <OtTypeTag tipo={ot.tipo} />
                    </td>
                    <td className="py-3.5 px-3">
                      <PriorityBadge priority={ot.prioridad} />
                    </td>
                    <td className="py-3.5 px-3">
                      <OtStatusBadge status={derivedStatus(ot)} />
                    </td>
                    <td className="py-3.5 px-3 font-mono-num text-xs whitespace-nowrap">
                      {formatDateShort(ot.fecha)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono-num">
                      {clp(fin.costoTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ModalShell
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Crear nueva orden de trabajo"
        subtitle="Define presupuesto inicial para activar el control de margen desde el día 1"
        icon={<Wrench className="w-5 h-5 text-[#B85A28]" />}
      >
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Título de la intervención</label>
            <input
              required
              value={fTitle}
              onChange={(e) => setFTitle(e.target.value)}
              placeholder="Ej: Reemplazo de válvula reguladora sala térmica"
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Edificio / planta</label>
              <select
                value={fBuilding}
                onChange={(e) => setFBuilding(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
              >
                {scopedBuildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Fecha programada</label>
              <input
                type="date"
                value={fFecha}
                onChange={(e) => setFFecha(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tipo</label>
              <select
                value={fTipo}
                onChange={(e) => setFTipo(e.target.value as OtType)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
              >
                <option value="correctiva">Correctiva</option>
                <option value="preventiva">Preventiva</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Prioridad</label>
              <select
                value={fPri}
                onChange={(e) => setFPri(e.target.value as OtPriority)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
              >
                <option value="P1">P1 · Crítica</option>
                <option value="P2">P2 · Alta</option>
                <option value="P3">P3 · Normal</option>
                <option value="P4">P4 · Baja</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">HH estimadas</label>
              <input
                type="number"
                min={1}
                value={fHH}
                onChange={(e) => setFHH(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Presupuesto ingreso neto</label>
              <input
                type="number"
                value={fIngreso}
                onChange={(e) => setFIngreso(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Presupuesto costo estimado</label>
              <input
                type="number"
                value={fCosto}
                onChange={(e) => setFCosto(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Descripción técnica</label>
            <textarea
              rows={2}
              value={fDesc}
              onChange={(e) => setFDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer"
            >
              Crear orden
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
