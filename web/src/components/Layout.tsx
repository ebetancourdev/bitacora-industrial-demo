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
import type { AppView, Database, PlanId } from '../types/domain';
import { computeOtFinancials, derivedStatus } from '../utils/format';
import { ModalShell } from './ui';

interface NavItem {
  id: AppView;
  label: string;
  icon: React.ElementType;
  section?: string;
  minPlan: PlanId;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard, section: 'Operación', minPlan: 'base' },
  { id: 'consolidacion', label: 'Consolidación OT', icon: FileSpreadsheet, minPlan: 'base' },
  { id: 'historial', label: 'Historial de visitas', icon: ClipboardCheck, minPlan: 'base' },
  { id: 'edificios', label: 'Edificios', icon: Building2, minPlan: 'base' },
  { id: 'ordenes', label: 'Órdenes de trabajo', icon: Wrench, minPlan: 'base' },
  { id: 'agenda', label: 'Agenda y despacho', icon: Calendar, minPlan: 'base' },
  { id: 'facturacion', label: 'Facturas y cobranza', icon: Receipt, section: 'Comercial', minPlan: 'base' },
  { id: 'finanzas', label: 'Reporte mensual', icon: BarChart3, minPlan: 'base' },
  { id: 'inventario', label: 'Inventario', icon: Package, section: 'Operación ampliada', minPlan: 'base' },
  { id: 'portal', label: 'Portal cliente', icon: Globe, minPlan: 'multi' },
  { id: 'ia', label: 'Inteligencia Artificial', icon: Sparkles, section: 'Inteligencia', minPlan: 'ia' },
];

const PLAN_RANK: Record<PlanId, number> = { base: 1, multi: 2, ia: 3 };

export function Layout({
  db,
  activeView,
  setActiveView,
  activeTenantId,
  setActiveTenantId,
  previewPlan,
  setPreviewPlan,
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

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    return db.workOrders
      .filter((o) => {
        const b = db.buildings.find((x) => x.id === o.buildingId);
        return (
          o.code.toLowerCase().includes(q) ||
          o.title.toLowerCase().includes(q) ||
          (b?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 6);
  }, [db.buildings, db.workOrders, searchQuery]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeView);
  const isLocked = currentNav && PLAN_RANK[previewPlan] < PLAN_RANK[currentNav.minPlan];

  const handlePlanChange = (next: PlanId) => {
    setPreviewPlan(next);
    if (next === 'base' && activeTenantId === 'holding') {
      setActiveTenantId(db.tenants[0]?.id ?? 't-hvac');
    }
  };

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ntName.trim() || !ntRut.trim()) return;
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
                Multi-Empresa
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
        <div className="px-4 pb-3">
          <button
            onClick={onBackToProposal}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-white/12 bg-white/5 hover:bg-white/10 text-[11.5px] font-semibold text-[#F5F2EB] transition cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5 text-[#E29362]" />
            Volver a Propuesta Económica
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto scroll-thin px-3 pb-4">
          {NAV_ITEMS.map((item) => {
            const locked = PLAN_RANK[previewPlan] < PLAN_RANK[item.minPlan];
            const active = activeView === item.id;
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
                  <span className="truncate">{item.label}</span>
                  {locked ? (
                    <Lock className="w-3 h-3 ml-auto text-[#7B7870]" />
                  ) : item.id === 'ordenes' && overdueCount > 0 ? (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-[#C43E3E]/25 text-[#F6A5A5] text-[10px] font-bold font-mono-num">
                      {overdueCount}
                    </span>
                  ) : item.id === 'ia' && riskCount > 0 ? (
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
          <button
            onClick={onOpenFieldMode}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#1E334A] to-[#26415E] border border-[#3B618A]/50 text-white text-xs font-semibold hover:brightness-110 transition cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-[#93C5FD]" />
            <div className="text-left leading-tight">
              <div>Modo Terreno (PWA)</div>
              <div className="text-[10px] font-normal text-[#BBD2EE]">
                Check-in, firma y gastos
              </div>
            </div>
          </button>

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

            {/* Multi-Tenant Selector */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2DBD0]">
                <Building2 className="w-3.5 h-3.5 text-[#B85A28]" />
                <select
                  value={activeTenantId}
                  onChange={(e) => setActiveTenantId(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-[#17191C] outline-none cursor-pointer pr-1"
                  aria-label="Seleccionar empresa"
                >
                  {previewPlan !== 'base' && (
                    <option value="holding">Holding · Todas ({db.tenants.length})</option>
                  )}
                  {db.tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.shortName} · {t.rut}
                    </option>
                  ))}
                </select>
              </div>
              {previewPlan !== 'base' && (
                <button
                  onClick={() => setNewTenantModal(true)}
                  title="Crear nueva empresa en el Holding"
                  className="w-8 h-8 rounded-lg border border-[#E2DBD0] bg-white hover:border-[#B85A28] hover:text-[#B85A28] flex items-center justify-center transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Plan Simulator Pill */}
            <div className="hidden xl:flex items-center gap-1 p-1 rounded-lg bg-[#EFECE4] border border-[#E2DBD0] text-[11px]">
              <span className="px-2 text-[#6D6A63] font-medium">Simular plan:</span>
              {(['base', 'multi', 'ia'] as PlanId[]).map((p) => (
                <button
                  key={p}
                  onClick={() => handlePlanChange(p)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                    previewPlan === p
                      ? 'bg-[#17191C] text-white'
                      : 'text-[#5B6472] hover:text-[#17191C]'
                  }`}
                >
                  {p === 'base' ? 'Base $750k' : p === 'multi' ? 'Multi $1.25M' : 'IA $1.85M'}
                </button>
              ))}
            </div>

            {/* Right Controls: Search + AI OCR 1-click */}
            <div className="ml-auto flex items-center gap-2">
              <div className="relative hidden md:block">
                <Search className="w-3.5 h-3.5 text-[#6D6A63] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar OT o edificio…"
                  className="w-44 lg:w-56 pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#E2DBD0] text-xs outline-none focus:border-[#B85A28]"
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

              <button
                onClick={onOpenOcr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold transition cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Escanear Factura IA</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1460px] w-full mx-auto">
          {isLocked ? (
            <div className="card-work p-10 max-w-2xl mx-auto text-center mt-8 animate-rise">
              <div className="w-12 h-12 rounded-2xl bg-[#F9ECE5] text-[#B85A28] flex items-center justify-center mx-auto mb-4">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="font-serif-editorial text-2xl font-medium">
                {currentNav?.label} está incluido en{' '}
                {currentNav?.minPlan === 'ia'
                  ? 'Plan 3 · Suite Inteligente IA ($1.850.000)'
                  : 'Plan 2 · Gestión Multi-Empresa ($1.250.000)'}
              </h2>
              <p className="mt-3 text-sm text-[#6D6A63] leading-relaxed">
                Actualmente estás simulando el{' '}
                <strong>{previewPlan === 'base' ? 'Plan 1 · Base Operativa' : 'Plan 2 · Multi-Empresa'}</strong>.
                Puedes activar la vista completa en un clic para evaluar el valor incremental de este módulo.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  onClick={() => handlePlanChange(currentNav?.minPlan ?? 'ia')}
                  className="px-5 py-2.5 rounded-xl bg-[#B85A28] text-white text-sm font-semibold hover:bg-[#9E4B20] transition cursor-pointer"
                >
                  Activar simulación {currentNav?.minPlan === 'ia' ? 'Suite IA' : 'Multi-Empresa'}
                </button>
                <button
                  onClick={onBackToProposal}
                  className="px-5 py-2.5 rounded-xl border border-[#E2DBD0] bg-white text-sm font-semibold text-[#17191C] hover:bg-[#EFECE4] transition cursor-pointer"
                >
                  Ver comparativa de planes
                </button>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Create Tenant Modal */}
      <ModalShell
        open={newTenantModal}
        onClose={() => setNewTenantModal(false)}
        title="Agregar nueva empresa al Holding"
        subtitle="Demostración en vivo de arquitectura Multi-Tenant aislada por RUT"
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
