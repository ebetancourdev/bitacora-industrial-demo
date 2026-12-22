import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import type { Building, Database } from '../types/domain';
import {
  clientInvoiceBalance,
  clientInvoiceStatus,
  clientInvoiceTotal,
  clp,
  computeOtFinancials,
  derivedStatus,
  formatDateFull,
  formatDateShort,
} from '../utils/format';
import {
  ClientInvoiceBadge,
  MarginBadge,
  ModalShell,
  OtStatusBadge,
  OtTypeTag,
  TenantBadge,
} from './ui';

export function BuildingsView({
  db,
  activeTenantId,
  selectedBuildingId,
  setSelectedBuildingId,
  onOpenOt,
  onAddBuilding,
}: {
  db: Database;
  activeTenantId: string;
  selectedBuildingId: string | null;
  setSelectedBuildingId: (id: string | null) => void;
  onOpenOt: (id: string) => void;
  onAddBuilding: (b: Omit<Building, 'id'>) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'bitacora' | 'activos' | 'contrato' | 'facturas'>('bitacora');
  const [createOpen, setCreateOpen] = useState(false);

  const [bName, setBName] = useState('');
  const [bClient, setBClient] = useState('');
  const [bComuna, setBComuna] = useState('Santiago');
  const [bTenant, setBTenant] = useState(db.tenants[0]?.id ?? 't-hvac');
  const [bMonto, setBMonto] = useState('2800000');

  const buildings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.buildings
      .filter((b) => (isHolding ? true : b.tenantId === activeTenantId))
      .filter(
        (b) =>
          !q ||
          b.name.toLowerCase().includes(q) ||
          b.client.toLowerCase().includes(q) ||
          b.comuna.toLowerCase().includes(q),
      );
  }, [db.buildings, activeTenantId, isHolding, query]);

  const selected = selectedBuildingId
    ? db.buildings.find(
        (b) => b.id === selectedBuildingId && (isHolding || b.tenantId === activeTenantId),
      ) ?? null
    : null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName.trim() || !bClient.trim()) return;
    onAddBuilding({
      tenantId: isHolding ? bTenant : activeTenantId,
      name: bName.trim(),
      client: bClient.trim(),
      comuna: bComuna.trim(),
      type: 'oficina',
      contract: {
        montoMensual: Number(bMonto) || 2500000,
        visitasMes: 6,
        bolsaHoras: 80,
        slaP1: '4 h',
        slaP2: '24 h',
        hasta: '2027-12-31',
      },
    });
    setBName('');
    setBClient('');
    setCreateOpen(false);
  };

  if (selected) {
    const tenant = db.tenants.find((t) => t.id === selected.tenantId);
    const ots = db.workOrders
      .filter((o) => o.buildingId === selected.id)
      .sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
    const assets = db.assets.filter((a) => a.buildingId === selected.id);
    const invoices = db.clientInvoices.filter((i) => i.buildingId === selected.id);
    const finSummary = ots.reduce(
      (acc, o) => {
        const f = computeOtFinancials(db, o);
        return { ing: acc.ing + f.ingresoNeto, cost: acc.cost + f.costoTotal };
      },
      { ing: 0, cost: 0 },
    );
    const margin =
      finSummary.ing > 0 ? ((finSummary.ing - finSummary.cost) / finSummary.ing) * 100 : 0;

    return (
      <div className="space-y-6 animate-fade">
        <button
          onClick={() => setSelectedBuildingId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D6A63] hover:text-[#17191C] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Volver a edificios
        </button>

        <div className="card-work p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#6D6A63] font-bold">
                {selected.client}
              </span>
              {tenant && <TenantBadge name={tenant.shortName} accent={tenant.accent} />}
            </div>
            <h1 className="font-serif-editorial text-3xl font-medium mt-1">
              {selected.name}
            </h1>
            <div className="flex items-center gap-2 text-xs text-[#6D6A63] mt-1">
              <MapPin className="w-3.5 h-3.5" />
              {selected.comuna} · {assets.length} activos · Contrato{' '}
              <span className="font-mono-num font-semibold text-[#17191C]">
                {clp(selected.contract.montoMensual)}/mes
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] font-bold">
                Margen acumulado
              </div>
              <div className="mt-1">
                <MarginBadge margin={margin} target={tenant?.metaMargenPct ?? 35} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 border-b border-[#E2DBD0] overflow-x-auto">
          {[
            ['bitacora', `Bitácora (${ots.length})`],
            ['activos', `Activos (${assets.length})`],
            ['contrato', 'Contrato & SLA'],
            ['facturas', `Facturas (${invoices.length})`],
          ].map(([k, l]) => (
            <button
              key={k}
              onClick={() => setTab(k as typeof tab)}
              className={`px-4 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition cursor-pointer ${
                tab === k
                  ? 'border-[#B85A28] text-[#B85A28]'
                  : 'border-transparent text-[#6D6A63] hover:text-[#17191C]'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        {tab === 'bitacora' && (
          <div className="space-y-3">
            {ots.map((ot) => {
              const fin = computeOtFinancials(db, ot);
              const tech = db.technicians.find((t) => t.id === ot.techId);
              return (
                <button
                  key={ot.id}
                  onClick={() => onOpenOt(ot.id)}
                  className="w-full text-left card-work p-4 hover:border-[#B85A28]/50 cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[11px] font-bold text-[#B85A28]">
                        {ot.code}
                      </span>
                      <OtTypeTag tipo={ot.tipo} />
                      <OtStatusBadge status={derivedStatus(ot)} />
                    </div>
                    <span className="text-xs font-mono-num text-[#6D6A63]">
                      {formatDateShort(ot.fecha)}
                    </span>
                  </div>
                  <div className="font-semibold text-sm mt-1.5">{ot.title}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#6D6A63]">
                    <span>{tech?.name}</span>
                    <span className="font-mono-num">Costo {clp(fin.costoTotal)}</span>
                    <span className="font-mono-num text-[#1A7F5A] font-semibold">
                      Beneficio {clp(fin.beneficioNeto)}
                    </span>
                    <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'activos' && (
          <div className="card-work overflow-x-auto">
            <table className="w-full text-xs min-w-[640px]">
              <thead>
                <tr className="bg-[#EFECE4]/60 text-left uppercase tracking-[0.08em] text-[#6D6A63]">
                  <th className="py-3 px-4">Activo</th>
                  <th className="py-3 px-4">Sistema</th>
                  <th className="py-3 px-4">Normativa</th>
                  <th className="py-3 px-4">Criticidad</th>
                  <th className="py-3 px-4">Última visita</th>
                  <th className="py-3 px-4">Próxima</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {assets.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4 font-semibold">{a.name}</td>
                    <td className="py-3 px-4 text-[#6D6A63]">{a.system}</td>
                    <td className="py-3 px-4 font-mono-num">{a.norma}</td>
                    <td className="py-3 px-4">{a.criticity}</td>
                    <td className="py-3 px-4 font-mono-num">{formatDateShort(a.lastService)}</td>
                    <td className="py-3 px-4 font-mono-num">{formatDateShort(a.nextService)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'contrato' && (
          <div className="grid md:grid-cols-2 gap-5">
            <div className="card-work p-6">
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="w-5 h-5 text-[#1A7F5A]" />
                <h3 className="font-serif-editorial text-xl font-medium">
                  Condiciones contractuales
                </h3>
              </div>
              <dl className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">Mensualidad neta</dt>
                  <dd className="font-mono-num font-bold text-sm mt-0.5">
                    {clp(selected.contract.montoMensual)}
                  </dd>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">Vigencia hasta</dt>
                  <dd className="font-semibold text-sm mt-0.5">
                    {formatDateFull(selected.contract.hasta)}
                  </dd>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">Visitas / mes</dt>
                  <dd className="font-mono-num font-bold text-sm mt-0.5">
                    {selected.contract.visitasMes}
                  </dd>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">Bolsa de horas</dt>
                  <dd className="font-mono-num font-bold text-sm mt-0.5">
                    {selected.contract.bolsaHoras} h
                  </dd>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">SLA P1 Crítico</dt>
                  <dd className="font-mono-num font-bold text-sm mt-0.5 text-[#C43E3E]">
                    {selected.contract.slaP1}
                  </dd>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">SLA P2 Alta</dt>
                  <dd className="font-mono-num font-bold text-sm mt-0.5">
                    {selected.contract.slaP2}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="card-work p-6">
              <h3 className="font-serif-editorial text-xl font-medium mb-4">
                Balance consolidado del edificio
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#6D6A63]">Ingresos en OTs registradas</span>
                  <span className="font-mono-num font-semibold">{clp(finSummary.ing)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6D6A63]">Costos consolidados (HH + docs)</span>
                  <span className="font-mono-num font-semibold">−{clp(finSummary.cost)}</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#E2DBD0] font-bold">
                  <span>Beneficio neto edificio</span>
                  <span className="font-mono-num text-[#1A7F5A]">
                    {clp(finSummary.ing - finSummary.cost)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'facturas' && (
          <div className="card-work overflow-x-auto">
            <table className="w-full text-xs min-w-[600px]">
              <thead>
                <tr className="bg-[#EFECE4]/60 text-left uppercase tracking-[0.08em] text-[#6D6A63]">
                  <th className="py-3 px-4">Folio</th>
                  <th className="py-3 px-4">Emisión</th>
                  <th className="py-3 px-4">Vence</th>
                  <th className="py-3 px-4 text-right">Total c/IVA</th>
                  <th className="py-3 px-4 text-right">Saldo</th>
                  <th className="py-3 px-4">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE7DC]">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 px-4 font-mono-num font-bold">{inv.folio}</td>
                    <td className="py-3 px-4 font-mono-num">{formatDateShort(inv.emision)}</td>
                    <td className="py-3 px-4 font-mono-num">{formatDateShort(inv.vence)}</td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {clp(clientInvoiceTotal(inv))}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">
                      {clp(clientInvoiceBalance(inv))}
                    </td>
                    <td className="py-3 px-4">
                      <ClientInvoiceBadge status={clientInvoiceStatus(inv)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Portafolio de Contratos
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Edificios y <span className="italic text-[#B85A28]">bitácoras vivas</span>
          </h1>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6D6A63] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar edificio o cliente…"
              className="w-56 pl-8 pr-3 py-2 rounded-lg bg-white border border-[#E2DBD0] text-xs outline-none focus:border-[#B85A28]"
            />
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Nuevo edificio
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {buildings.map((b) => {
          const tenant = db.tenants.find((t) => t.id === b.tenantId);
          const ots = db.workOrders.filter((o) => o.buildingId === b.id);
          const assets = db.assets.filter((a) => a.buildingId === b.id);
          const totals = ots.reduce(
            (acc, o) => {
              const f = computeOtFinancials(db, o);
              return { ing: acc.ing + f.ingresoNeto, cost: acc.cost + f.costoTotal };
            },
            { ing: 0, cost: 0 },
          );
          const mg = totals.ing > 0 ? ((totals.ing - totals.cost) / totals.ing) * 100 : 0;
          return (
            <button
              key={b.id}
              onClick={() => {
                setSelectedBuildingId(b.id);
                setTab('bitacora');
              }}
              className="text-left card-work card-work-hover p-5 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-[#EFECE4] text-[#1E334A] flex items-center justify-center">
                    <Building2 className="w-4 h-4" />
                  </div>
                  {tenant && <TenantBadge name={tenant.shortName} accent={tenant.accent} />}
                </div>
                <h3 className="font-serif-editorial text-xl font-medium text-[#17191C]">
                  {b.name}
                </h3>
                <div className="text-xs text-[#6D6A63] mt-0.5">{b.client}</div>
                <div className="text-[11px] text-[#8E8B83] mt-0.5">{b.comuna}</div>
              </div>

              <div className="mt-5 pt-3 border-t border-[#ECE7DC] flex items-center justify-between text-xs">
                <span className="text-[#6D6A63]">
                  {assets.length} activos · {ots.length} OTs
                </span>
                <div className="flex items-center gap-2">
                  <MarginBadge margin={mg} target={tenant?.metaMargenPct ?? 35} />
                  <span className="font-mono-num font-semibold text-[#1E334A]">
                    {clp(b.contract.montoMensual)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <ModalShell
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Registrar nuevo edificio"
        subtitle="Se agrega al maestro de contratos y bitácoras"
        icon={<Building2 className="w-5 h-5 text-[#B85A28]" />}
      >
        <form onSubmit={handleCreate} className="p-5 space-y-4">
          {isHolding && (
            <div>
              <label className="block text-xs font-semibold mb-1">Empresa asignada</label>
              <select
                value={bTenant}
                onChange={(e) => setBTenant(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
              >
                {db.tenants.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1">Nombre edificio / planta</label>
            <input
              required
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder="Ej: Edificio Costanera Sur"
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Cliente</label>
            <input
              required
              value={bClient}
              onChange={(e) => setBClient(e.target.value)}
              placeholder="Ej: Inversiones Cordillera S.A."
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Comuna / ciudad</label>
              <input
                value={bComuna}
                onChange={(e) => setBComuna(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mensualidad neta (CLP)</label>
              <input
                type="number"
                value={bMonto}
                onChange={(e) => setBMonto(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer"
            >
              Crear edificio
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
