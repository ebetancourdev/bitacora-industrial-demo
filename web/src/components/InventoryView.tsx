import React, { useMemo, useState } from 'react';
import { Package, Search } from 'lucide-react';
import type { Database, UserRole } from '../types/domain';
import { clp } from '../utils/format';
import { KpiCard, TenantBadge } from './ui';

export function InventoryView({
  db,
  activeTenantId,
  activeRole = 'jefatura',
}: {
  db: Database;
  activeTenantId: string;
  activeRole?: UserRole;
}) {
  const isHolding = activeTenantId === 'holding';
  const isTech = activeRole === 'tecnico';
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.inventory
      .filter((i) => (isHolding ? true : i.tenantId === activeTenantId))
      .filter(
        (i) =>
          !q ||
          i.name.toLowerCase().includes(q) ||
          i.sku.toLowerCase().includes(q) ||
          i.location.toLowerCase().includes(q),
      );
  }, [db.inventory, activeTenantId, isHolding, query]);

  const totalValue = items.reduce((s, i) => s + i.stock * i.unitCost, 0);
  const lowCount = items.filter((i) => i.stock <= i.min).length;

  return (
    <div className="space-y-6 animate-fade">
      <div>
        <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
          Bodegas y Vehículos
        </div>
        <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
          Inventario de <span className="italic text-[#B85A28]">repuestos e insumos</span>
        </h1>
        <p className="text-sm text-[#6D6A63] mt-1">
          Control de existencias por bodega y camioneta técnica con alerta de stock mínimo e imputación directa a cada OT.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {isTech ? (
          <KpiCard label="Ítems disponibles" value={String(items.length)} sub="Bodega y camionetas" accent="#1E334A" />
        ) : (
          <KpiCard label="Valorizado en stock" value={clp(totalValue)} sub={`${items.length} SKU activos`} accent="#1E334A" />
        )}
        <KpiCard label="Bajo stock mínimo" value={String(lowCount)} sub="Requieren reposición" accent={lowCount > 0 ? '#C43E3E' : '#1A7F5A'} />
        <KpiCard label="Ubicaciones" value={String(new Set(items.map((i) => i.location)).size)} sub="Bodegas y vehículos" accent="#2A5C8F" />
      </div>

      <div className="relative max-w-xs">
        <Search className="w-3.5 h-3.5 text-[#6D6A63] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar repuesto, SKU o bodega…"
          className="w-full pl-8 pr-3 py-2 rounded-lg bg-white border border-[#E2DBD0] text-xs outline-none focus:border-[#B85A28]"
        />
      </div>

      <div className="card-work overflow-x-auto">
        <table className="w-full text-[13px] min-w-[780px]">
          <thead>
            <tr className="bg-[#EFECE4]/70 border-b border-[#E2DBD0] text-[10.5px] uppercase tracking-[0.1em] text-[#6D6A63] text-left">
              <th className="py-3 px-4">Repuesto</th>
              <th className="py-3 px-3">SKU</th>
              <th className="py-3 px-3">Ubicación</th>
              <th className="py-3 px-3 text-right">Stock</th>
              <th className="py-3 px-3 text-right">Mín.</th>
              {!isTech && <th className="py-3 px-3 text-right">Costo unit.</th>}
              {!isTech && <th className="py-3 px-3 text-right">Valorizado</th>}
              <th className="py-3 px-4 text-center">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE7DC]">
            {items.map((item) => {
              const t = db.tenants.find((x) => x.id === item.tenantId);
              const low = item.stock <= item.min;
              return (
                <tr key={item.id} className="hover:bg-[#FAF8F3]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 font-semibold">
                      <Package className="w-3.5 h-3.5 text-[#6D6A63]" />
                      {item.name}
                    </div>
                    {isHolding && t && (
                      <div className="mt-0.5 pl-5">
                        <TenantBadge name={t.shortName} accent={t.accent} />
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono-num text-xs text-[#6D6A63]">{item.sku}</td>
                  <td className="py-3 px-3 text-xs">{item.location}</td>
                  <td className="py-3 px-3 text-right font-mono-num font-bold">{item.stock}</td>
                  <td className="py-3 px-3 text-right font-mono-num text-[#6D6A63]">{item.min}</td>
                  {!isTech && <td className="py-3 px-3 text-right font-mono-num">{clp(item.unitCost)}</td>}
                  {!isTech && (
                    <td className="py-3 px-3 text-right font-mono-num font-semibold">
                      {clp(item.stock * item.unitCost)}
                    </td>
                  )}
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                        low
                          ? 'bg-[#FBEAEA] text-[#A73131]'
                          : 'bg-[#E4F3EC] text-[#15694A]'
                      }`}
                    >
                      {low ? 'Reponer' : 'OK'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
