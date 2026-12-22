import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  Calendar,
  ClipboardCheck,
  FileSpreadsheet,
  Globe,
  Layers,
  LayoutDashboard,
  Lock,
  Menu,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ScanLine,
  Search,
  Smartphone,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { AppView, Database, PlanId, UserRole } from '../types/domain';
import { computeOtFinancials, derivedStatus } from '../utils/format';
import { ModalShell } from './ui';

interface NavItem {
  id: AppView;
  label: string;
  icon: React.ElementType;
  section?: string;
  minPlan: PlanId;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  // Technician dedicated tabs
  { id: 'tech-fichas', label: 'Mis visitas y fichas', icon: ClipboardCheck, section: 'Espacio Técnico', minPlan: 'base', roles: ['tecnico'] },
  { id: 'tech-compras', label: 'Mis compras y boletas', icon: Receipt, minPlan: 'base', roles: ['tecnico'] },

  // Shared / Management / Finance tabs
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard, section: 'Operación', minPlan: 'base', roles: ['jefatura', 'finanzas'] },
  { id: 'consolidacion', label: 'Consolidación OT', icon: FileSpreadsheet, minPlan: 'base', roles: ['jefatura', 'finanzas'] },
  { id: 'historial', label: 'Historial y fichas', icon: ClipboardCheck, minPlan: 'base', roles: ['jefatura', 'tecnico'] },
  { id: 'edificios', label: 'Condominios y MP', icon: Building2, minPlan: 'base', roles: ['jefatura', 'finanzas', 'tecnico'] },
  { id: 'ordenes', label: 'Órdenes de trabajo', icon: Wrench, minPlan: 'base', roles: ['jefatura'] },
  { id: 'agenda', label: 'Agenda mensual/diaria', icon: Calendar, minPlan: 'base', roles: ['jefatura', 'tecnico'] },
  { id: 'facturacion', label: 'Facturación y Corte 15', icon: Receipt, section: 'Comercial y Finanzas', minPlan: 'base', roles: ['jefatura', 'finanzas'] },
  { id: 'finanzas', label: 'Finanzas y créditos', icon: BarChart3, minPlan: 'base', roles: ['jefatura', 'finanzas'] },
  { id: 'inventario', label: 'Bodega e insumos', icon: Package, section: 'Bodega y Extras', minPlan: 'base', roles: ['jefatura', 'tecnico'] },
  { id: 'portal', label: 'Portal cliente', icon: Globe, minPlan: 'full', roles: ['jefatura'] },
  { id: 'ia', label: 'Informes e IA', icon: Sparkles, section: 'Inteligencia', minPlan: 'full', roles: ['jefatura', 'finanzas'] },
];

const PLAN_RANK: Record<PlanId, number> = { base: 1, full: 2 };

const ROLE_META: Record<UserRole, { short: string; label: string; desc: string; badgeCls: string }> = {
  jefatura: {
    short: 'Jefatura',
    label: 'Jefatura / Admin',
    desc: 'Control total operativo y comercial',
    badgeCls: 'bg-[#FBF1EB] text-[#9E4B20] border-[#E6C9B5]',
  },
  finanzas: {
    short: 'Finanzas',
    label: 'Finanzas / Fact.',
    desc: 'Corte día 15, créditos y costos',
    badgeCls: 'bg-[#E4F3EC] text-[#15694A] border-[#9CD1BA]',
  },
  tecnico: {
    short: 'Técnico',
    label: 'Técnico',
    desc: 'Fichas, visitas, inventario y boletas',
    badgeCls: 'bg-[#E8F0F8] text-[#1E4B7A] border-[#BFD3EA]',
  },
};

export function Layout({
  db,
  activeView,
  setActiveView,
  activeTenantId,
  setActiveTenantId,
  previewPlan,
  setPreviewPlan,
  activeRole,
  onSwitchRole,
  activeTechId,
  setActiveTechId,
  onBackToProposal,
  onOpenOcr,
  onOpenFieldMode,
  onOpenOt,
  onResetDemo,
  onAddTenant,
  children,
}: {
  db: Database;
  activeView: AppView;
  setActiveView: (v: AppView) => void;
  activeTenantId: string;
  setActiveTenantId: (id: string) => void;
  previewPlan: PlanId;
  setPreviewPlan: (p: PlanId) => void;
  activeRole: UserRole;
  onSwitchRole: (r: UserRole) => void;
  activeTechId: string;
  setActiveTechId: (id: string) => void;
  onBackToProposal: () => void;
  onOpenOcr: () => void;
  onOpenFieldMode: () => void;
  onOpenOt: (id: string) => void;
  onResetDemo: () => void;
  onAddTenant: (input: { name: string; rut: string; giro: string; metaMargenPct: number }) => void;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newTenantModal, setNewTenantModal] = useState(false);
  const [ntName, setNtName] = useState('');
  const [ntRut, setNtRut] = useState('');
  const [ntGiro, setNtGiro] = useState('');
  const [ntMargin, setNtMargin] = useState(36);

  const visibleOts = useMemo(
    () =>
      activeTenantId === 'holding'
        ? db.workOrders
        : db.workOrders.filter((o) => o.tenantId === activeTenantId),
    [db.workOrders, activeTenantId],
  );

  const overdueCount = useMemo(
    () => visibleOts.filter((o) => derivedStatus(o) === 'vencida').length,
    [visibleOts],
  );

  const riskCount = useMemo(
    () => visibleOts.filter((o) => computeOtFinancials(db, o).enRiesgo).length,
    [db, visibleOts],
  );

  const hasMultiTenant = previewPlan === 'full';
  const hasFieldMode = previewPlan === 'full'; // App Móvil Terreno (PWA) incluida en Full Suite + IA (en Base usan versión web)
  const maxTenants = previewPlan === 'base' ? 1 : 3;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return visibleOts
      .filter((o) => {
        const b = db.buildings.find((x) => x.id === o.buildingId);
        return (
          o.code.toLowerCase().includes(q) ||
          o.title.toLowerCase().includes(q) ||
          (b?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 6);
  }, [db.buildings, visibleOts, searchQuery]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeView);
  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) =>
          PLAN_RANK[previewPlan] >= PLAN_RANK[item.minPlan] &&
          item.roles.includes(activeRole),
      ),
    [previewPlan, activeRole],
  );
  const singleTenant = db.tenants[0];
  const scopedTechs = useMemo(
    () =>
      activeTenantId === 'holding'
        ? db.technicians
        : db.technicians.filter((t) => t.tenantId === activeTenantId),
    [db.technicians, activeTenantId],
  );

  const handlePlanChange = (next: PlanId) => {
    const wasBase = previewPlan === 'base';
    setPreviewPlan(next);
    if (next === 'base') {
      setActiveTenantId(db.tenants[0]?.id ?? 't-hvac');
    } else if (wasBase) {
      setActiveTenantId('holding');
    }
    const targetNav = NAV_ITEMS.find((n) => n.id === activeView);
    if (targetNav && PLAN_RANK[next] < PLAN_RANK[targetNav.minPlan]) {
      setActiveView('resumen');
    }
  };

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ntName.trim() || !ntRut.trim()) return;
    if (db.tenants.length >= maxTenants) return;
    onAddTenant({
      name: ntName.trim(),
      rut: ntRut.trim(),
      giro: ntGiro.trim() || 'Mantenimiento industrial especializado',
      metaMargenPct: Number(ntMargin) || 35,
    });
    setNtName('');
    setNtRut('');
    setNtGiro('');
    setNewTenantModal(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F6F3EC] text-[#17191C]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/45 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Architectural Dark Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-[262px] flex-none flex flex-col bg-[#13161A] text-[#D7D4CC] border-r border-white/8 transition-transform duration-300 ease-out no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 pt-5 pb-4 flex items-center justify-between">
          <button
            onClick={() => {
              setActiveView('resumen');
              setSidebarOpen(false);
            }}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg border border-[#C86D3B]/65 bg-[#1D2127] flex items-center justify-center font-serif-editorial text-xl text-[#F5F2EB]">
              B
            </div>
            <div>
              <div className="font-serif-editorial text-[19px] leading-none text-white">
                Bitácora
              </div>
              <div className="text-[10px] uppercase tracking-[0.16em] text-[#8E8B83] mt-0.5">
                {previewPlan === 'base' ? 'Plan Base MVP' : 'Full Suite + IA'}
              </div>
            </div>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Switcher back to Executive Proposal */}
        <div className="px-4 pb-2.5">
          <button
            onClick={onBackToProposal}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 text-[11.5px] font-semibold text-[#F5F2EB] transition cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#E29362]" />
            Volver a Propuesta Económica
          </button>
        </div>

        {/* Prominent 4-Option Plan Selector in Sidebar (always visible desktop & mobile) */}
        <div className="px-3 pb-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2">
            <div className="text-[9.5px] uppercase tracking-[0.16em] text-[#8E8B83] font-bold px-1.5 mb-1.5">
              Simulador de propuesta
            </div>
            <div className="space-y-1">
              {(
                [
                  { id: 'base', name: '1 · Plan Base MVP', price: '$800k', desc: '9 módulos web + 3 roles + Créditos' },
                  { id: 'full', name: '2 · Full Suite + IA ★', price: '$1.40M', desc: 'Base + App PWA + IA + OCR + Portal' },
                ] as { id: PlanId; name: string; price: string; desc: string }[]
              ).map((opt) => {
                const on = previewPlan === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => handlePlanChange(opt.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                      on
                        ? 'bg-[#C86D3B]/22 border-[#C86D3B]/65 text-white'
                        : 'bg-transparent border-transparent text-[#B8B4AC] hover:bg-white/6 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold leading-none">{opt.name}</span>
                      <span
                        className={`font-mono-num text-[10px] font-bold ${
                          on ? 'text-[#F0B48F]' : 'text-[#8E8B83]'
                        }`}
                      >
                        {opt.price}
                      </span>
                    </div>
                    <div className="text-[9.5px] text-[#8E8B83] mt-0.5 leading-tight">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Role / User Profile Switcher (RBAC) */}
        <div className="px-3 pb-2.5">
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2">
            <div className="text-[9.5px] uppercase tracking-[0.16em] text-[#8E8B83] font-bold px-1.5 mb-1.5">
              Usuario activo (rol)
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['jefatura', 'finanzas', 'tecnico'] as UserRole[]).map((role) => {
                const on = activeRole === role;
                return (
                  <button
                    key={role}
                    onClick={() => onSwitchRole(role)}
                    className={`py-1.5 px-1 rounded-lg text-[10.5px] font-bold transition cursor-pointer ${
                      on
                        ? 'bg-[#2A5C8F] text-white'
                        : 'bg-transparent text-[#B8B4AC] hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    {ROLE_META[role].short}
                  </button>
                );
              })}
            </div>
            <div className="text-[9.5px] text-[#9B9890] px-1 mt-1 leading-tight">
              {ROLE_META[activeRole].desc}
            </div>
            {activeRole === 'tecnico' && (
              <select
                value={activeTechId}
                onChange={(e) => setActiveTechId(e.target.value)}
                aria-label="Seleccionar técnico"
                className="mt-1.5 w-full rounded-lg bg-[#1D2127] border border-white/15 px-2 py-1 text-[11px] text-white outline-none"
              >
                {scopedTechs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.initials})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Navigation Links — strictly shows only modules included in active plan and role */}
        <nav className="flex-1 overflow-y-auto scroll-thin px-3 pb-4">
          {visibleNavItems.map((item) => {
            const active = activeView === item.id;
            const navLabel =
              activeRole === 'tecnico' && item.id === 'edificios'
                ? 'Inventario por cliente'
                : activeRole === 'tecnico' && item.id === 'agenda'
                  ? 'Planificar visitas'
                  : activeRole === 'finanzas' && item.id === 'consolidacion'
                    ? 'Centros de costo OT'
                    : activeRole === 'finanzas' && item.id === 'resumen'
                      ? 'Resumen financiero'
                      : item.label;
            return (
              <React.Fragment key={item.id}>
                {item.section && (
                  <div className="px-3 pt-4 pb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#6E6C65]">
                    {item.section}
                  </div>
                )}
                <button
                  onClick={() => {
                    setActiveView(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition mb-0.5 cursor-pointer ${
                    active
                      ? 'bg-[#C86D3B]/18 text-white border border-[#C86D3B]/40'
                      : 'text-[#C4C0B7] hover:bg-white/6 hover:text-white border border-transparent'
                  }`}
                >
                  <item.icon
                    className={`w-4 h-4 flex-none ${
                      active ? 'text-[#E29362]' : 'opacity-75'
                    }`}
                  />
                  <span className="truncate">{navLabel}</span>
                  {item.id === 'ordenes' && overdueCount > 0 ? (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#C43E3E]/25 text-[#F6A5A5] text-[10px] font-bold font-mono-num">
                      {overdueCount}
                    </span>
                  ) : item.id === 'ia' && previewPlan === 'full' && riskCount > 0 ? (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#C86D3B]/30 text-[#F4BFA0] text-[10px] font-bold font-mono-num">
                      {riskCount}
                    </span>
                  ) : null}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Bottom Utility Actions */}
        <div className="p-3 border-t border-white/8 space-y-2">
          {hasFieldMode && activeRole !== 'finanzas' && (
            <button
              onClick={onOpenFieldMode}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#1E334A] to-[#26415E] border border-[#3B618A]/50 text-white text-xs font-semibold hover:brightness-110 transition cursor-pointer"
            >
              <Smartphone className="w-4 h-4 text-[#93C5FD]" />
              <div className="text-left leading-tight flex-1 min-w-0">
                <div>Modo Terreno (PWA)</div>
                <div className="text-[10px] font-normal text-[#BBD2EE]">
                  Plan de trabajo, ficha, boletas y firma
                </div>
              </div>
            </button>
          )}

          <div className="flex items-center justify-between px-2 pt-1 text-[11px] text-[#8E8B83]">
            <span className="truncate">{db.holding.owner}</span>
            <button
              onClick={onResetDemo}
              title="Restablecer datos demo"
              className="inline-flex items-center gap-1 hover:text-white transition cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              Reset
            </button>
          </div>
        </div>
      </aside>

      {/* Main Work Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Workbar */}
        <header className="sticky top-0 z-20 bg-[#F6F3EC]/92 backdrop-blur-md border-b border-[#E2DBD0] no-print">
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-9 h-9 rounded-lg border border-[#E2DBD0] bg-white flex items-center justify-center"
              aria-label="Abrir menú"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Single company label in Base vs Multi-Tenant selector in Base Multi/Multi/IA */}
            <div className="flex items-center gap-1.5">
              {!hasMultiTenant ? (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2DBD0] text-xs font-semibold text-[#17191C]">
                  <Building2 className="w-3.5 h-3.5 text-[#B85A28]" />
                  <span>{singleTenant?.name}</span>
                  <span className="font-mono-num text-[11px] font-normal text-[#6D6A63] hidden sm:inline">
                    · {singleTenant?.rut}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2DBD0]">
                    <Building2 className="w-3.5 h-3.5 text-[#B85A28]" />
                    <select
                      value={activeTenantId}
                      onChange={(e) => setActiveTenantId(e.target.value)}
                      className="bg-transparent text-xs font-semibold text-[#17191C] outline-none cursor-pointer pr-1"
                      aria-label="Seleccionar empresa"
                    >
                      <option value="holding">Holding · Todas ({db.tenants.length})</option>
                      {db.tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.shortName} · {t.rut}
                        </option>
                      ))}
                    </select>
                  </div>
                  {db.tenants.length < maxTenants && (
                    <button
                      onClick={() => setNewTenantModal(true)}
                      title={`Agregar empresa (${db.tenants.length} / ${maxTenants} en tu plan)`}
                      className="w-8 h-8 rounded-lg border border-[#E2DBD0] bg-white hover:border-[#B85A28] hover:text-[#B85A28] flex items-center justify-center transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Active Role Pill */}
            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${ROLE_META[activeRole].badgeCls}`}>
              <span>{ROLE_META[activeRole].label}</span>
            </div>

            {/* Active Plan Badge (clean topbar — switching happens in sidebar) */}
            <div className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFECE4] border border-[#E2DBD0] text-[11px] font-semibold text-[#3B3E45]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B85A28]" />
              {previewPlan === 'base'
                ? 'Plan Base MVP · $800.000'
                : 'Modelo Full Suite + IA · $1.400.000'}
            </div>

            {/* Right Controls: Search + AI OCR 1-click */}
            <div className="ml-auto flex items-center gap-2">
              <div className="relative hidden md:block">
                <Search className="w-3.5 h-3.5 text-[#6D6A63] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar OT o edificio…"
                  className="w-40 lg:w-48 pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#E2DBD0] text-xs outline-none focus:border-[#B85A28]"
                />
                {searchResults.length > 0 && (
                  <div className="absolute right-0 mt-1.5 w-80 bg-white border border-[#E2DBD0] rounded-xl shadow-xl overflow-hidden z-40">
                    {searchResults.map((ot) => {
                      const b = db.buildings.find((x) => x.id === ot.buildingId);
                      return (
                        <button
                          key={ot.id}
                          onClick={() => {
                            onOpenOt(ot.id);
                            setSearchQuery('');
                          }}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-[#F6F3EC] border-b border-[#ECE7DC] last:border-b-0 cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-[#17191C] truncate">
                            <span className="font-mono-num text-[#B85A28] mr-1.5">
                              {ot.code}
                            </span>
                            {ot.title}
                          </div>
                          <div className="text-[11px] text-[#6D6A63]">{b?.name}</div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {previewPlan === 'full' && activeRole !== 'tecnico' && (
                <button
                  onClick={onOpenOcr}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Escanear Factura IA</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1460px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Create Tenant Modal */}
      <ModalShell
        open={newTenantModal}
        onClose={() => setNewTenantModal(false)}
        title="Agregar nueva empresa al Holding"
        subtitle={`Empresas activas en tu plan: ${db.tenants.length} / ${maxTenants} · aislamiento por RUT`}
        icon={<Building2 className="w-5 h-5 text-[#B85A28]" />}
      >
        <form onSubmit={handleCreateTenant} className="p-5 space-y-4">
          <div className="rounded-xl bg-[#FBF0DC] border border-[#EED3A1] p-3 text-xs text-[#8A5208] flex gap-2">
            <AlertTriangle className="w-4 h-4 flex-none mt-0.5" />
            Cada empresa mantiene su propia razón social, meta de margen, facturas, edificios y reportes, además de sumarse al consolidado Holding.
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Razón social</label>
            <input
              required
              value={ntName}
              onChange={(e) => setNtName(e.target.value)}
              placeholder="Ej: Andes Eléctrica & Control SpA"
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm outline-none focus:border-[#B85A28]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">RUT</label>
              <input
                required
                value={ntRut}
                onChange={(e) => setNtRut(e.target.value)}
                placeholder="77.450.210-9"
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num outline-none focus:border-[#B85A28]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Meta margen %</label>
              <input
                type="number"
                min={10}
                max={80}
                value={ntMargin}
                onChange={(e) => setNtMargin(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num outline-none focus:border-[#B85A28]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Giro principal</label>
            <input
              value={ntGiro}
              onChange={(e) => setNtGiro(e.target.value)}
              placeholder="Ej: Tableros eléctricos, SEC y respaldo"
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm outline-none focus:border-[#B85A28]"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewTenantModal(false)}
              className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold hover:bg-[#9E4B20] cursor-pointer"
            >
              Crear empresa
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
