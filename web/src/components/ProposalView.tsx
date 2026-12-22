import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  ScanLine,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { AppView, PlanId, PricingPlan } from '../types/domain';
import { clp } from '../utils/format';

export function ProposalView({
  plans,
  onEnterDemo,
}: {
  plans: PricingPlan[];
  onEnterDemo: (plan: PlanId, view?: AppView) => void;
}) {
  const [monthlyOts, setMonthlyOts] = useState(110);
  const [monthlyInvoices, setMonthlyInvoices] = useState(140);
  const [numCompanies, setNumCompanies] = useState(2);

  const roi = useMemo(() => {
    // Estimación conservadora en CLP para mantenimiento industrial en Chile
    const recoveredMargin = Math.round(monthlyOts * 6200 * (numCompanies > 1 ? 1.1 : 1));
    const savedAdminHours = Math.round((monthlyInvoices * 7) / 60); // 7 min por factura digitada
    const savedAdminClp = savedAdminHours * 9500;
    const totalMonthly = recoveredMargin + savedAdminClp;
    const paybackMonths = Math.max(0.8, 1850000 / Math.max(1, totalMonthly));
    return {
      recoveredMargin,
      savedAdminHours,
      savedAdminClp,
      totalMonthly,
      paybackMonths,
    };
  }, [monthlyOts, monthlyInvoices, numCompanies]);

  return (
    <div className="min-h-screen bg-[#111315] text-[#F5F2EB]">
      {/* Sticky Minimal Showcase Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#111315]/88 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg border border-[#C86D3B]/60 bg-[#1A1D22] flex items-center justify-center font-serif-editorial text-xl text-[#F5F2EB]">
              B
            </div>
            <div>
              <div className="font-serif-editorial text-lg leading-none tracking-tight">
                Bitácora <span className="italic text-[#C86D3B]">Industrial</span>
              </div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#9B9890] mt-0.5">
                Propuesta Ejecutiva · Multi-Tenant
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#B8B4AC]">
            <a href="#arquitectura" className="hover:text-white transition">Qué resuelve</a>
            <a href="#planes" className="hover:text-white transition">Presupuestos</a>
            <a href="#roi" className="hover:text-white transition">Calculadora ROI</a>
            <a href="#comparativa" className="hover:text-white transition">Comparativa</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="/Cotizacion-Bitacora-Industrial.pdf"
              download="Cotizacion-Bitacora-Industrial.pdf"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/18 bg-white/5 hover:bg-white/10 text-[#F5F2EB] text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5 text-[#E29362]" />
              Cotización PDF
            </a>
            <button
              onClick={() => onEnterDemo('ia', 'resumen')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C86D3B] hover:bg-[#D77A46] text-white text-xs font-semibold transition cursor-pointer"
            >
              Abrir Demo Interactiva
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Editorial Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <img
          src="/images/hero-industrial.svg"
          alt="Sala de máquinas industrial Bitácora"
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#111315] via-[#111315]/88 to-[#111315]/45 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-transparent to-[#111315]/40 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-20 lg:py-28 grid lg:grid-cols-12 gap-12 items-end">
          <div className="lg:col-span-8 animate-rise">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#C86D3B]/40 bg-[#C86D3B]/12 text-[#F0B48F] text-[11px] font-semibold uppercase tracking-[0.14em] mb-6">
              <Building2 className="w-3.5 h-3.5" />
              Propuesta Incremental · 1 a N Empresas
            </div>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[62px] leading-[1.04] tracking-[-0.02em] font-medium">
              Control total de tus empresas de mantenimiento,{' '}
              <span className="italic text-[#E29362]">cada visita y cada peso de margen.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#C9C5BC] max-w-2xl leading-relaxed">
              Una plataforma multi-empresa que consolida <strong className="text-white">gastos, facturas de compra, horas hombre y beneficio neto por intervención</strong>, con historial completo de visitas realizadas, agenda e inventario desde la base e inteligencia artificial para digitalizar facturas y proteger tu margen.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <button
                onClick={() => onEnterDemo('ia', 'consolidacion')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C86D3B] hover:bg-[#D77A46] text-white text-sm font-semibold transition cursor-pointer"
              >
                Ver Consolidación de Costos y Margen
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onEnterDemo('ia', 'historial')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-[#F5F2EB] text-sm font-semibold transition cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4 text-[#E29362]" />
                Explorar Historial de Visitas
              </button>
              <button
                onClick={() => onEnterDemo('ia', 'ia')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#27A876]/40 bg-[#27A876]/12 hover:bg-[#27A876]/20 text-[#9FE6C7] text-sm font-semibold transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Probar Escáner de Facturas IA
              </button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-white/12 bg-[#181B1F]/90 backdrop-blur-md p-6">
              <div className="text-[10.5px] uppercase tracking-[0.16em] text-[#9B9890] font-semibold">
                Resumen de la propuesta
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between items-baseline border-b border-white/8 pb-2.5">
                  <span className="text-[#C9C5BC]">Plan 1 · Base operativa</span>
                  <span className="font-mono-num font-bold text-white">$650.000</span>
                </div>
                <div className="flex justify-between items-baseline border-b border-white/8 pb-2.5">
                  <span className="text-[#C9C5BC]">Plan 1B · Base + Multi-empresa</span>
                  <span className="font-mono-num font-bold text-white">$800.000</span>
                </div>
                <div className="flex justify-between items-baseline border-b border-white/8 pb-2.5">
                  <span className="text-[#C9C5BC]">Plan 2 · Multi + Terreno</span>
                  <span className="font-mono-num font-bold text-white">$1.250.000</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <span className="text-[#E29362] font-medium">Plan 3 · Suite con IA ★</span>
                  <span className="font-mono-num font-bold text-[#E29362]">$1.850.000</span>
                </div>
              </div>
              <div className="mt-4 text-[11px] text-[#9B9890]">
                Valores finales en CLP (transferencia bancaria o boleta de honorarios). Crecimiento incremental sin perder datos ni rehacer el sistema.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Core Pillars */}
      <section id="arquitectura" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-white/10">
        <div className="max-w-2xl">
          <div className="text-[11px] uppercase tracking-[0.18em] text-[#C86D3B] font-semibold">
            Arquitectura de Valor
          </div>
          <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-2 leading-tight">
            Diseñado para dueños que operan más de una razón social y exigen claridad real.
          </h2>
        </div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Building2,
              title: 'Multi-Tenant & Holding',
              desc: 'Aisla clientes, facturas, técnicos y márgenes por RUT, con un selector superior para alternar entre empresas o ver el consolidado global.',
              accent: '#C86D3B',
            },
            {
              icon: FileSpreadsheet,
              title: 'P&L por Intervención',
              desc: 'Cada OT cruza presupuesto vs. real, horas hombre, facturas de compra, boletas, factura de venta y beneficio neto exacto.',
              accent: '#27A876',
            },
            {
              icon: ClipboardCheck,
              title: 'Historial de Visitas',
              desc: 'Registro detallado de cada visita realizada: check-in/out, diagnóstico, checklist ítem por ítem, evidencia, firma e informe PDF.',
              accent: '#5B9BD5',
            },
            {
              icon: ScanLine,
              title: 'IA Operativa Real',
              desc: 'Escáner OCR de facturas desde foto/PDF y centinela de presupuestos que alerta márgenes bajos antes de cerrar la OT.',
              accent: '#E29362',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-[#181B1F] p-6 flex flex-col justify-between"
            >
              <div>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-4"
                  style={{ backgroundColor: `${item.accent}22`, color: item.accent }}
                >
                  <item.icon className="w-5 h-5" />
                </div>
                <h3 className="font-serif-editorial text-xl font-medium text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-[#A9A69E] leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Incremental Pricing Tiers */}
      <section id="planes" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-white/10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-[11px] uppercase tracking-[0.18em] text-[#C86D3B] font-semibold">
              Presupuestos Incrementales
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-2 leading-tight">
              Empieza donde aportas más valor hoy y escala sin rehacer nada.
            </h2>
            <p className="mt-3 text-sm text-[#A9A69E]">
              Los cuatro planes comparten exactamente la misma base multi-tenant. Puedes partir con 1 empresa o multi-empresa y subir de nivel pagando solo la diferencia incremental.
            </p>
          </div>
          <div className="text-xs text-[#9B9890] font-mono-num text-left md:text-right">
            <div>Forma de pago: 50% adelanto · 50% contra entrega</div>
            <div className="text-[#27A876] mt-0.5">Hosting Netlify + Supabase incluido · 6 meses garantía</div>
          </div>
        </div>

        <div className="mt-12 grid md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl p-6 flex flex-col relative transition ${
                plan.recommended
                  ? 'bg-gradient-to-b from-[#231B16] to-[#181B1F] border-2 border-[#C86D3B] shadow-[0_24px_60px_-24px_rgba(200,109,59,0.5)]'
                  : plan.id === 'base-multi'
                    ? 'bg-[#181B1F] border border-[#27A876]/45'
                    : 'bg-[#181B1F] border border-white/12'
              }`}
            >
              {plan.recommended && (
                <div className="absolute -top-3.5 left-5 px-3 py-1 rounded-full bg-[#C86D3B] text-white text-[10px] font-bold uppercase tracking-[0.12em]">
                  Recomendado · Mayor Retorno
                </div>
              )}
              {plan.id === 'base-multi' && (
                <div className="absolute -top-3.5 left-5 px-3 py-1 rounded-full bg-[#1A7F5A] text-white text-[10px] font-bold uppercase tracking-[0.12em]">
                  Inicio Multi-Empresa
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#E29362]">
                    {plan.name.split('·')[0].trim()}
                  </span>
                  <span className="text-xs font-mono-num text-[#9B9890]">
                    {plan.timeline}
                  </span>
                </div>
                <h3 className="font-serif-editorial text-2xl font-medium text-white mt-2">
                  {plan.name.split('·')[1]?.trim() || plan.name}
                </h3>
                <p className="mt-2 text-sm text-[#A9A69E] leading-relaxed">{plan.tagline}</p>

                <div className="mt-6 pb-6 border-b border-white/10">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-3xl sm:text-4xl font-bold text-white">
                      {clp(plan.priceClp)}
                    </span>
                    <span className="text-xs text-[#9B9890]">CLP</span>
                  </div>
                  <div className="mt-1.5 text-xs text-[#C86D3B] font-medium">
                    {plan.upgradeText}
                  </div>
                  <div className="mt-1 text-[11px] text-[#8E8B83]">
                    Hosting incluido (Netlify + Supabase) · Garantía 6 meses
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#A9A69E]">
                    Soporte opcional desde el mes 7: {clp(plan.supportMonthlyClp)} / mes
                  </div>
                </div>

                <ul className="mt-6 space-y-3 text-sm text-[#DEDBD4]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check
                        className={`w-4 h-4 mt-0.5 flex-none ${
                          plan.recommended ? 'text-[#E29362]' : 'text-[#27A876]'
                        }`}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-4">
                <button
                  onClick={() => onEnterDemo(plan.id, 'resumen')}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    plan.recommended
                      ? 'bg-[#C86D3B] hover:bg-[#D77A46] text-white'
                      : 'border border-white/20 bg-white/5 hover:bg-white/10 text-white'
                  }`}
                >
                  Explorar demo con este plan
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8" />
      </section>

      {/* Interactive ROI Calculator */}
      <section id="roi" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-white/10">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="text-[11px] uppercase tracking-[0.18em] text-[#27A876] font-semibold">
              Simulador de Retorno · Plan 3 Suite IA
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-2 leading-tight">
              ¿En cuántos meses se paga la Suite Inteligente IA?
            </h2>
            <p className="mt-3 text-sm text-[#A9A69E] leading-relaxed">
              Ajusta el volumen aproximado de tu operación para estimar el ahorro mensual en digitación manual de facturas y la recuperación de margen fugado.
            </p>

            <div className="mt-8 space-y-6">
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-[#C9C5BC] font-medium">Órdenes de trabajo / mes</span>
                  <span className="font-mono-num font-bold text-white">{monthlyOts} OT</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={260}
                  step={10}
                  value={monthlyOts}
                  onChange={(e) => setMonthlyOts(Number(e.target.value))}
                  className="w-full accent-[#C86D3B]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-[#C9C5BC] font-medium">Facturas y boletas de gasto / mes</span>
                  <span className="font-mono-num font-bold text-white">{monthlyInvoices} docs</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={350}
                  step={10}
                  value={monthlyInvoices}
                  onChange={(e) => setMonthlyInvoices(Number(e.target.value))}
                  className="w-full accent-[#C86D3B]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-[#C9C5BC] font-medium">Empresas / razones sociales en el Holding</span>
                  <span className="font-mono-num font-bold text-white">
                    {numCompanies} {numCompanies === 1 ? 'empresa' : 'empresas'}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={numCompanies}
                  onChange={(e) => setNumCompanies(Number(e.target.value))}
                  className="w-full accent-[#C86D3B]"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#C86D3B]/35 bg-gradient-to-br from-[#1C1A18] to-[#14171B] p-8">
              <div className="flex items-center justify-between flex-wrap gap-4 pb-6 border-b border-white/10">
                <div>
                  <div className="text-xs uppercase tracking-[0.14em] text-[#9B9890]">
                    Impacto económico estimado / mes
                  </div>
                  <div className="font-mono-num text-4xl sm:text-5xl font-bold text-[#27A876] mt-1">
                    {clp(roi.totalMonthly)}
                  </div>
                </div>
                <div className="px-4 py-3 rounded-xl bg-[#C86D3B]/15 border border-[#C86D3B]/35 text-center">
                  <div className="text-[10.5px] uppercase tracking-[0.12em] text-[#F0B48F]">
                    Payback estimado
                  </div>
                  <div className="font-mono-num text-2xl font-bold text-white mt-0.5">
                    {roi.paybackMonths.toLocaleString('es-CL', { maximumFractionDigits: 1 })}{' '}
                    {Math.round(roi.paybackMonths * 10) === 10 ? 'mes' : 'meses'}
                  </div>
                </div>
              </div>

              <div className="mt-6 grid sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-white/4 border border-white/8 p-4">
                  <TrendingUp className="w-4 h-4 text-[#E29362] mb-2" />
                  <div className="text-xs text-[#9B9890]">Margen recuperado IA</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">
                    {clp(roi.recoveredMargin)}
                  </div>
                  <div className="text-[11px] text-[#8E8B83] mt-1">
                    Alertas tempranas de presupuesto corto y adicionales
                  </div>
                </div>
                <div className="rounded-xl bg-white/4 border border-white/8 p-4">
                  <ScanLine className="w-4 h-4 text-[#5B9BD5] mb-2" />
                  <div className="text-xs text-[#9B9890]">Ahorro digitación OCR</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">
                    {clp(roi.savedAdminClp)}
                  </div>
                  <div className="text-[11px] text-[#8E8B83] mt-1">
                    ~{roi.savedAdminHours} h administrativas ahorradas al mes
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  onClick={() => onEnterDemo('ia', 'ia')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C86D3B] hover:bg-[#D77A46] text-white text-xs font-semibold transition cursor-pointer"
                >
                  Probar Escáner OCR y Centinela IA en vivo
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Matrix */}
      <section id="comparativa" className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="text-[11px] uppercase tracking-[0.18em] text-[#C86D3B] font-semibold">
          Matriz Comparativa
        </div>
        <h2 className="font-serif-editorial text-3xl font-medium mt-2">
          Qué incluye cada inversión al detalle
        </h2>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-white/10 bg-[#181B1F]">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-[0.12em] text-[#9B9890]">
                <th className="py-4 px-5">Módulo / Capacidad</th>
                <th className="py-4 px-3 text-center">Base · $650k</th>
                <th className="py-4 px-3 text-center text-[#9FE6C7]">Base Multi · $800k</th>
                <th className="py-4 px-3 text-center">Multi + Terreno · $1.25M</th>
                <th className="py-4 px-3 text-center text-[#E29362]">Suite IA · $1.85M ★</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-[13px]">
              {[
                ['Empresas activas (Multi-Tenant)', '1 empresa', 'Hasta 3 + Holding', 'Hasta 3 + Holding', 'Hasta 6 + Holding'],
                ['Maestros, activos y bitácora por edificio', '✓', '✓', '✓', '✓'],
                ['Historial completo de visitas e informe PDF', '✓', '✓', '✓', '✓'],
                ['Consolidación de gastos, facturas y beneficio por OT', '✓ Manual', '✓ Multi-empresa', '✓ Multi-empresa', '✓ + Alertas IA'],
                ['Cuentas por cobrar con Aging y CSV contador', '✓', '✓', '✓', '✓'],
                ['Agenda Drag & Drop por capacidad HH', '✓', '✓', '✓', '✓'],
                ['Inventario por bodega y vehículo', '✓', '✓', '✓ (+ terreno)', '✓ (+ terreno)'],
                ['App Móvil Terreno (PWA) con firma digital', '—', '—', '✓', '✓ + Foto OCR'],
                ['Portal de clientes (solo lectura, sin márgenes)', '—', '—', '✓', '✓'],
                ['Escáner OCR de Facturas y Boletas con IA', '—', '—', '—', '✓'],
                ['Centinela IA de Presupuestos y Márgenes Bajos', '—', '—', '—', '✓'],
              ].map(([feat, b, bm, m, i]) => (
                <tr key={feat} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 text-[#E5E2DB] font-medium">{feat}</td>
                  <td className="py-3.5 px-3 text-center text-[#A9A69E]">{b}</td>
                  <td className="py-3.5 px-3 text-center text-[#C9C5BC] bg-[#27A876]/5">{bm}</td>
                  <td className="py-3.5 px-3 text-center text-[#C9C5BC]">{m}</td>
                  <td className="py-3.5 px-3 text-center font-semibold text-[#F0B48F] bg-[#C86D3B]/6">
                    {i}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Commercial Terms Strip */}
        <div className="mt-10 grid md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#181B1F] p-5">
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#27A876] font-bold">
              Hosting online incluido · $0/mes
            </div>
            <h3 className="font-serif-editorial text-lg text-white mt-1">
              Netlify + Supabase
            </h3>
            <p className="text-xs text-[#A9A69E] mt-1.5 leading-relaxed">
              Publicación en la nube y base de datos PostgreSQL en capa gratuita para que la plataforma opere online desde el primer día sin cobro fijo de hosting.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#181B1F] p-5">
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#E29362] font-bold">
              Garantía y soporte
            </div>
            <h3 className="font-serif-editorial text-lg text-white mt-1">
              6 meses de garantía incluidos
            </h3>
            <p className="text-xs text-[#A9A69E] mt-1.5 leading-relaxed">
              Cobertura técnica sin costo durante los primeros 6 meses. A partir del mes 7, soporte opcional por <strong className="text-white font-mono-num">$45.000 / mes</strong>.
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#181B1F] p-5">
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#5B9BD5] font-bold">
              Condiciones de pago
            </div>
            <h3 className="font-serif-editorial text-lg text-white mt-1">
              50% adelanto · 50% entrega
            </h3>
            <p className="text-xs text-[#A9A69E] mt-1.5 leading-relaxed">
              50% por adelantado para iniciar el desarrollo y 50% restante contra entrega funcionando en producción y capacitación del equipo.
            </p>
          </div>
        </div>

        <footer className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-[#8E8B83]">
          <div>Bitácora Industrial · Propuesta comercial incremental · Vigencia 30 días</div>
          <div className="flex items-center gap-5">
            <a
              href="/Cotizacion-Bitacora-Industrial.pdf"
              download="Cotizacion-Bitacora-Industrial.pdf"
              className="text-[#C9C5BC] hover:text-white font-semibold inline-flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5 text-[#E29362]" />
              Descargar PDF
            </a>
            <button
              onClick={() => onEnterDemo('ia', 'resumen')}
              className="text-[#E29362] hover:text-white font-semibold transition cursor-pointer"
            >
              Entrar a la Demo Interactiva →
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
