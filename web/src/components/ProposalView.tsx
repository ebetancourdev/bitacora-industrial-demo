import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  ClipboardCheck,
  CreditCard,
  Download,
  FileText,
  Landmark,
  Layers,
  Package,
  ScanLine,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AppView, PlanId, PricingAddon, PricingPlan, UserRole } from '../types/domain';
import { clp } from '../utils/format';

export function ProposalView({
  plans,
  addons,
  onEnterDemo,
}: {
  plans: PricingPlan[];
  addons: PricingAddon[];
  onEnterDemo: (plan: PlanId, view?: AppView, role?: UserRole) => void;
}) {
  const [monthlyOts, setMonthlyOts] = useState(40);
  const [monthlyInvoices, setMonthlyInvoices] = useState(55);
  const [monthlyReports, setMonthlyReports] = useState(25);

  const roi = useMemo(() => {
    const recoveredMargin = Math.round(monthlyOts * 7800);
    const savedAdminHours = Math.round((monthlyInvoices * 6 + monthlyReports * 35) / 60);
    const savedAdminClp = savedAdminHours * 9500;
    const totalMonthly = recoveredMargin + savedAdminClp;
    const paybackMonths = Math.max(0.6, 600000 / Math.max(1, totalMonthly));
    return {
      recoveredMargin,
      savedAdminHours,
      savedAdminClp,
      totalMonthly,
      paybackMonths,
    };
  }, [monthlyOts, monthlyInvoices, monthlyReports]);

  return (
    <div className="min-h-screen bg-[#111315] text-[#F5F2EB]">
      {/* Header */}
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
                Propuesta a Medida · COT-2026-015
              </div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#B8B4AC]">
            <a href="#modulos" className="hover:text-white transition">Qué incluye la Base</a>
            <a href="#planes" className="hover:text-white transition">Planes y Extras</a>
            <a href="#roi" className="hover:text-white transition">Retorno IA</a>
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
              onClick={() => onEnterDemo('full', 'resumen')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C86D3B] hover:bg-[#D77A46] text-white text-xs font-semibold transition cursor-pointer"
            >
              Abrir Demo MVP
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <img
          src="/images/hero-industrial.svg"
          alt="Sala de máquinas industrial Bitácora"
          className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#111315] via-[#111315]/90 to-[#111315]/50 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111315] via-transparent to-[#111315]/40 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-5 sm:px-8 py-18 lg:py-24 grid lg:grid-cols-12 gap-12 items-end">
          <div className="lg:col-span-8 animate-rise">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#C86D3B]/40 bg-[#C86D3B]/12 text-[#F0B48F] text-[11px] font-semibold uppercase tracking-[0.14em] mb-6">
              <Building2 className="w-3.5 h-3.5" />
              Propuesta Post-Reunión · Condominios &amp; Mercado Público
            </div>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[58px] leading-[1.05] tracking-[-0.02em] font-medium">
              Tu operación de <span className="italic text-[#E29362]">Condominios y Mercado Público</span> ordenada de punta a punta.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-[#C9C5BC] max-w-2xl leading-relaxed">
              Planificación mensual y diaria modificable, inventario técnico por cliente, pautas paso a paso, correctivas cotizadas con HH y materiales, <strong className="text-white">corte de facturación día 15 para secretaría</strong> y control completo de <strong className="text-white">compras a crédito y cuotas en Finanzas</strong>.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => onEnterDemo('base', 'edificios')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C86D3B] hover:bg-[#D77A46] text-white text-sm font-semibold transition cursor-pointer"
              >
                Probar Plan Base MVP ($800.000)
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onEnterDemo('full', 'ia')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#27A876]/40 bg-[#27A876]/12 hover:bg-[#27A876]/20 text-[#9FE6C7] text-sm font-semibold transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Ver Generador de Informes IA
              </button>
              <button
                onClick={() => onEnterDemo('base', 'tech-fichas')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#5B9BD5]/40 bg-[#5B9BD5]/12 hover:bg-[#5B9BD5]/20 text-[#BFDBFE] text-sm font-semibold transition cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                Probar Espacio Técnico
              </button>
              <button
                onClick={() => onEnterDemo('base', 'finanzas')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-[#F5F2EB] text-sm font-semibold transition cursor-pointer"
              >
                <CreditCard className="w-4 h-4 text-[#E29362]" />
                Planilla Créditos y Cuotas
              </button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-white/12 bg-[#181B1F]/92 backdrop-blur-md p-6">
              <div className="text-[10.5px] uppercase tracking-[0.16em] text-[#9B9890] font-semibold">
                Resumen de inversión
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <div className="border-b border-white/8 pb-2.5">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[#C9C5BC]">Plan Base Operativo MVP</span>
                    <span className="font-mono-num font-bold text-[#9FE6C7]">$800.000</span>
                  </div>
                  <div className="text-[11px] text-[#8E8B83] mt-0.5">
                    2 semanas · 9 módulos versión web · 3 perfiles
                  </div>
                </div>
                <div className="border-b border-white/8 pb-2.5">
                  <div className="flex justify-between items-baseline">
                    <span className="text-[#E29362] font-medium">Modelo Full Suite + IA ★</span>
                    <span className="font-mono-num font-bold text-[#E29362]">$1.400.000</span>
                  </div>
                  <div className="text-[11px] text-[#B89882] mt-0.5">
                    1 mes (2 + 2 sem.) · +App Móvil PWA + IA + Portal
                  </div>
                </div>
                <div className="flex justify-between items-baseline border-b border-white/8 pb-2.5 text-xs">
                  <span className="text-[#A9A69E]">Upgrade incremental Base → Full</span>
                  <span className="font-mono-num font-semibold text-white">+$600.000</span>
                </div>
                <div className="flex justify-between items-baseline text-xs">
                  <span className="text-[#A9A69E]">Ahorro pack vs. extras sueltos</span>
                  <span className="font-mono-num font-semibold text-[#27A876]">$200.000</span>
                </div>
              </div>
              <div className="mt-4 text-[11px] text-[#9B9890]">
                Valores finales en CLP (transferencia bancaria o boleta de honorarios). 50% adelanto · 50% contra entrega en producción.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9-Module Breakdown of Base MVP */}
      <section id="modulos" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-white/10">
        <div className="max-w-3xl">
          <div className="text-[11px] uppercase tracking-[0.18em] text-[#27A876] font-semibold">
            Desglose Transparente · Plan Base MVP ($800.000 CLP)
          </div>
          <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-2 leading-tight">
            Los 9 módulos operativos completos del Plan Base.
          </h2>
          <p className="mt-2.5 text-sm text-[#A9A69E]">
            Todo lo que necesitas desde el primer día en versión web para Condominios, Mercado Público, técnicos, facturación al día 15, finanzas con crédito y bodega.
          </p>
        </div>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: Landmark, title: '1. Condominios y Mercado Público', desc: 'Etiquetado claro, contratos, ID licitación, monto oferta, link directo y subida de documentos de postulación.', accent: '#5B9BD5', view: 'edificios' as AppView },
            { icon: Building2, title: '2. Inventario Técnico por Cliente', desc: 'Fichas de bombas, válvulas, tableros e historial de cambios; creables por técnico, jefatura o admin.', accent: '#C86D3B', view: 'edificios' as AppView },
            { icon: CalendarClock, title: '3. Agenda Mensual, Diaria y Drag & Drop', desc: 'Preventivas ordenadas por mes, vista diaria modificable (fecha, hora y técnico) y tablero semanal HH.', accent: '#27A876', view: 'agenda' as AppView },
            { icon: ClipboardCheck, title: '4. Planes de Trabajo Dinámicos', desc: 'Pauta paso a paso distinta por visita y cliente. La crea jefatura o el técnico para ese día.', accent: '#27A876', view: 'ordenes' as AppView },
            { icon: Layers, title: '5. Correctivas y Cotización HH/Mat.', desc: 'Solicitadas por cliente o detectadas en preventiva: asigna HH y materiales para cotizar en segundos.', accent: '#E29362', view: 'ordenes' as AppView },
            { icon: FileText, title: '6. Ficha de Atención e Historial (Web)', desc: 'Versión web completa con parámetros medidos, pasos ejecutados, fotos, recepción e historial PDF sin costos.', accent: '#5B9BD5', view: 'historial' as AppView },
            { icon: ScanLine, title: '7. Facturación, Corte Día 15 y Aging', desc: 'Preventivas directas, 8 estados correctivas, nómina día 15 para secretaría y cobranza por vencimiento.', accent: '#E29362', view: 'facturacion' as AppView },
            { icon: CreditCard, title: '8. Centro de Costos y Créditos/Cuotas', desc: 'Consolidación por OT, boletas a crédito en cuotas (mes actual vs. anteriores) y Estado de Resultados.', accent: '#C86D3B', view: 'finanzas' as AppView },
            { icon: Package, title: '9. Bodega, Camionetas y 3 Perfiles', desc: 'Existencias por bodega y móvil con alertas stock mínimo, dashboards y privacidad estricta por rol.', accent: '#5B9BD5', view: 'inventario' as AppView },
          ].map((item) => (
            <button
              key={item.title}
              onClick={() => onEnterDemo('base', item.view)}
              className="text-left rounded-2xl border border-white/10 bg-[#181B1F] hover:border-[#C86D3B]/60 p-5 flex flex-col justify-between transition cursor-pointer"
            >
              <div>
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center mb-3.5"
                  style={{ backgroundColor: `${item.accent}22`, color: item.accent }}
                >
                  <item.icon className="w-4 h-4" />
                </div>
                <h3 className="font-serif-editorial text-lg font-medium text-white leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs text-[#A9A69E] leading-relaxed">{item.desc}</p>
              </div>
              <div className="mt-4 text-[11px] font-semibold text-[#E29362]">
                Ver en la demo →
              </div>
            </button>
          ))}
        </div>

        {/* 3 User Roles Strip */}
        <div className="mt-12 rounded-2xl border border-white/10 bg-[#15181C] p-6">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#5B9BD5] font-semibold">
            <Users className="w-3.5 h-3.5" />
            3 Perfiles de Usuario incluidos desde la Base (Versión Web)
          </div>
          <div className="mt-4 grid md:grid-cols-3 gap-4">
            {[
              {
                title: '1. Jefatura / Administración',
                badge: 'Acceso total',
                badgeCls: 'text-[#9FE6C7] bg-[#27A876]/15 border-[#27A876]/35',
                desc: 'Control integral de Condominios, licitaciones Mercado Público, planificación, órdenes, inventario técnico, facturación y finanzas.',
                cta: 'Probar vista Jefatura →',
                onClick: () => onEnterDemo('base', 'resumen', 'jefatura'),
              },
              {
                title: '2. Finanzas y Facturación',
                badge: 'Enfoque dinero',
                badgeCls: 'text-[#BFDBFE] bg-[#5B9BD5]/15 border-[#5B9BD5]/35',
                desc: 'Área enfocada al dinero: Corte Día 15, estados de correctivas, cobranza (Aging), planillas de créditos/cuotas y Estado de Resultados.',
                cta: 'Probar vista Finanzas →',
                onClick: () => onEnterDemo('base', 'facturacion', 'finanzas'),
              },
              {
                title: '3. Técnicos',
                badge: 'Sin costos ni márgenes',
                badgeCls: 'text-[#F0B48F] bg-[#C86D3B]/15 border-[#C86D3B]/35',
                desc: 'Espacio web exclusivo: Mis visitas y fichas, Planificar visitas, Inventario por cliente, Mis compras y boletas y bodega/camioneta.',
                cta: 'Probar Espacio Técnico →',
                onClick: () => onEnterDemo('base', 'tech-fichas', 'tecnico'),
              },
            ].map((role) => (
              <div
                key={role.title}
                className="rounded-xl border border-white/8 bg-[#1A1E24] p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h4 className="font-serif-editorial text-base font-medium text-white">
                      {role.title}
                    </h4>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${role.badgeCls}`}>
                      {role.badge}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#A9A69E] leading-relaxed">{role.desc}</p>
                </div>
                <button
                  onClick={role.onClick}
                  className="mt-3.5 text-left text-[11px] font-semibold text-[#E29362] hover:text-white transition cursor-pointer"
                >
                  {role.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main 2 Plans + 3 Optional Addons */}
      <section id="planes" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-white/10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-[11px] uppercase tracking-[0.18em] text-[#C86D3B] font-semibold">
              Opciones de Inversión
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-2 leading-tight">
              Parte con la Base MVP y haz upgrade cuando quieras.
            </h2>
            <p className="mt-3 text-sm text-[#A9A69E]">
              Ambas alternativas comparten la misma base de datos y arquitectura. Puedes iniciar en <strong>$800.000</strong> y sumar extras uno a uno o saltar a <strong>Full Suite + IA</strong> pagando solo la diferencia (+$600.000).
            </p>
          </div>
          <div className="text-xs text-[#9B9890] font-mono-num text-left md:text-right">
            <div>Forma de pago: 50% adelanto · 50% contra entrega</div>
            <div className="text-[#27A876] mt-0.5">Hosting Netlify + Supabase incluido · 6 meses garantía</div>
          </div>
        </div>

        <div className="mt-12 grid lg:grid-cols-2 gap-6 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl p-7 flex flex-col justify-between relative transition ${
                plan.recommended
                  ? 'bg-gradient-to-b from-[#231B16] to-[#181B1F] border-2 border-[#C86D3B] shadow-[0_24px_60px_-24px_rgba(200,109,59,0.5)]'
                  : 'bg-[#181B1F] border border-[#27A876]/45'
              }`}
            >
              {plan.recommended ? (
                <div className="absolute -top-3.5 left-6 px-3 py-1 rounded-full bg-[#C86D3B] text-white text-[10px] font-bold uppercase tracking-[0.12em]">
                  Recomendado · Ahorra $200.000
                </div>
              ) : (
                <div className="absolute -top-3.5 left-6 px-3 py-1 rounded-full bg-[#1A7F5A] text-white text-[10px] font-bold uppercase tracking-[0.12em]">
                  Inicio Rápido MVP
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#E29362]">
                    {plan.name.split('·')[0].trim()}
                  </span>
                  <span className="text-xs font-mono-num text-[#9B9890]">{plan.timeline}</span>
                </div>
                <h3 className="font-serif-editorial text-3xl font-medium text-white mt-2">
                  {plan.name.split('·')[1]?.trim() || plan.name}
                </h3>
                <p className="mt-2 text-sm text-[#A9A69E] leading-relaxed">{plan.tagline}</p>

                <div className="mt-6 pb-6 border-b border-white/10">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-4xl font-bold text-white">
                      {clp(plan.priceClp)}
                    </span>
                    <span className="text-xs text-[#9B9890]">CLP · pago único final</span>
                  </div>
                  <div className="mt-2 text-xs text-[#E29362] font-medium">{plan.upgradeText}</div>
                  <div className="mt-1 text-[11px] text-[#8E8B83]">
                    50% inicio ({clp(plan.priceClp / 2)}) · 50% entrega ({clp(plan.priceClp / 2)})
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#A9A69E]">
                    Hosting $0/mes · Garantía 6 meses ($0) · Soporte opcional mes 7+: {clp(plan.supportMonthlyClp)}/mes
                  </div>
                  {plan.id === 'full' && (
                    <div className="mt-1 text-[11px] text-[#F0B48F]">
                      * Gastos de consumo de API de IA son aparte (pago directo al proveedor según uso).
                    </div>
                  )}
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
                  Explorar demo como {plan.id === 'base' ? 'Plan Base MVP' : 'Full Suite + IA'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Optional Addons Strip */}
        <div className="mt-14">
          <div className="text-[11px] uppercase tracking-[0.18em] text-[#E29362] font-semibold">
            Módulos Extra Opcionales · Contratación Individual
          </div>
          <h3 className="font-serif-editorial text-2xl font-medium mt-1 text-white">
            Suma capacidades puntuales sobre el Plan Base MVP cuando las necesites
          </h3>
          <div className="mt-6 grid md:grid-cols-3 gap-5">
            {addons.map((addon) => (
              <div
                key={addon.id}
                className="rounded-2xl border border-white/10 bg-[#181B1F] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#E29362]">
                      {addon.code}
                    </span>
                    <div className="text-right leading-tight">
                      <div className="font-mono-num text-sm font-bold text-[#9FE6C7]">
                        +{clp(addon.priceClp)}
                      </div>
                      {addon.timeline && (
                        <div className="text-[10px] font-mono-num text-[#9B9890] mt-0.5">
                          Plazo: {addon.timeline}
                        </div>
                      )}
                    </div>
                  </div>
                  <h4 className="font-serif-editorial text-xl text-white mt-2">{addon.name}</h4>
                  <p className="text-xs text-[#A9A69E] mt-1.5 leading-relaxed">{addon.tagline}</p>
                  <ul className="mt-4 space-y-2 text-xs text-[#D7D4CC]">
                    {addon.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#27A876] mt-0.5 flex-none" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-5 pt-3 border-t border-white/8 text-[11px] text-[#9B9890]">
                  <div>
                    Incluido sin costo adicional en <strong className="text-[#E29362]">Full Suite + IA</strong>
                  </div>
                  {(addon.id === 'addon-ia-informes' || addon.id === 'addon-ocr-centinela') && (
                    <div className="mt-1 text-[10.5px] text-[#F0B48F]">
                      * Gastos de consumo de API de IA son aparte.
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-[#C86D3B]/40 bg-[#C86D3B]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-[#DEDBD4] leading-relaxed">
              <strong className="text-white font-serif-editorial text-base">
                Pack Modelo Full Suite + IA ({clp(1400000)} CLP):
              </strong>{' '}
              incluye los 3 extras ($800k por separado) más la{' '}
              <strong className="text-[#F0B48F]">App Móvil Terreno (PWA) dedicada para teléfono</strong>, con un ahorro directo de{' '}
              <strong className="text-[#9FE6C7]">$200.000 CLP</strong> (upgrade único desde Base MVP: <strong>+$600.000</strong>).
              <span className="block text-xs text-[#C9C5BC] mt-1">
                * Los gastos de consumo de la API de Inteligencia Artificial van aparte (se pagan directo al proveedor según uso real).
              </span>
            </div>
            <button
              onClick={() => onEnterDemo('full', 'resumen', 'jefatura')}
              className="flex-none inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C86D3B] hover:bg-[#D77A46] text-white text-xs font-semibold transition cursor-pointer"
            >
              Ver Full Suite + IA
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* ROI Calculator for Upgrade to Full Suite + IA */}
      <section id="roi" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 border-b border-white/10">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="text-[11px] uppercase tracking-[0.18em] text-[#27A876] font-semibold">
              Simulador de Retorno · Upgrade +$600.000
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-2 leading-tight">
              ¿En cuánto se paga pasar a Full Suite + IA?
            </h2>
            <p className="mt-3 text-sm text-[#A9A69E] leading-relaxed">
              Ajusta tu volumen mensual para estimar el tiempo ahorrado redactando informes PDF para clientes con IA, digitando boletas a crédito y recuperando márgenes desviados.
            </p>

            <div className="mt-8 space-y-6">
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-[#C9C5BC] font-medium">Mantenciones / OTs al mes</span>
                  <span className="font-mono-num font-bold text-white">{monthlyOts} OT</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={140}
                  step={5}
                  value={monthlyOts}
                  onChange={(e) => setMonthlyOts(Number(e.target.value))}
                  className="w-full accent-[#C86D3B]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-[#C9C5BC] font-medium">Informes PDF enviados a clientes / mes</span>
                  <span className="font-mono-num font-bold text-white">{monthlyReports} informes</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={80}
                  step={5}
                  value={monthlyReports}
                  onChange={(e) => setMonthlyReports(Number(e.target.value))}
                  className="w-full accent-[#C86D3B]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-[#C9C5BC] font-medium">Boletas y facturas de compra / mes</span>
                  <span className="font-mono-num font-bold text-white">{monthlyInvoices} docs</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={5}
                  value={monthlyInvoices}
                  onChange={(e) => setMonthlyInvoices(Number(e.target.value))}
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
                    Payback del upgrade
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
                    Correctivas cotizadas a tiempo y alertas de desvío
                  </div>
                </div>
                <div className="rounded-xl bg-white/4 border border-white/8 p-4">
                  <Sparkles className="w-4 h-4 text-[#5B9BD5] mb-2" />
                  <div className="text-xs text-[#9B9890]">Ahorro informes IA + OCR</div>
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
                  onClick={() => onEnterDemo('full', 'ia')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C86D3B] hover:bg-[#D77A46] text-white text-xs font-semibold transition cursor-pointer"
                >
                  Probar Generador de Informes PDF con IA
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
          Qué incluye cada alternativa al detalle
        </h2>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-white/10 bg-[#181B1F]">
          <table className="w-full text-sm min-w-[680px]">
            <thead>
              <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-[0.12em] text-[#9B9890]">
                <th className="py-4 px-5">Módulo / Requerimiento</th>
                <th className="py-4 px-4 text-center text-[#9FE6C7]">Plan Base MVP · $800.000</th>
                <th className="py-4 px-4 text-center text-[#E29362]">Full Suite + IA · $1.400.000 ★</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-[13px]">
              {[
                ['Condominios + Mercado Público (oferta, link y docs)', '✓ Incluido', '✓ Incluido'],
                ['Preventivas: planificación mensual + diaria modificable', '✓ Incluido', '✓ Incluido'],
                ['Agenda semanal Drag & Drop por capacidad HH', '✓ Incluido', '✓ Incluido'],
                ['Correctivas desde preventiva + cotización (HH y materiales)', '✓ Incluido', '✓ Incluido'],
                ['Inventario técnico por cliente (bombas, válvulas, historial)', '✓ Téc. / Jef. / Admin.', '✓ Téc. / Jef. / Admin.'],
                ['Planes de trabajo paso a paso dinámicos por visita', '✓ Jefatura / Técnico', '✓ Jefatura / Técnico'],
                ['Ficha de atención técnica e historial PDF (versión web)', '✓ Incluido', '✓ Incluido'],
                ['Facturación diferenciada + Corte Día 15 (Secretaría)', '✓ Incluido', '✓ Incluido'],
                ['Cobranza y Aging (al día, 1–30, 31–60, +60 d y abonos)', '✓ Incluido', '✓ Incluido'],
                ['Centro de costos + Créditos y cuotas en Finanzas', '✓ Gral. / Cliente / OT', '✓ Gral. / Cliente / OT'],
                ['Estado de Resultados mensual y exportación CSV contador', '✓ Incluido', '✓ Incluido'],
                ['Bodega central y camionetas (alertas stock mínimo)', '✓ Incluido', '✓ Incluido'],
                ['3 perfiles (Jefatura, Finanzas/Fact. y Técnicos con vistas propias)', '✓ Incluido', '✓ Incluido'],
                ['App Móvil Terreno (PWA) dedicada para teléfono', 'Solo versión web', '✓ Incluida (PWA)'],
                ['Extra 1 · Informes PDF para Clientes con IA Iterativa (API)', 'Opcional (+$350.000)', '✓ Incluido'],
                ['Extra 2 · Escáner OCR IA de Boletas + Centinela Márgenes', 'Opcional (+$250.000)', '✓ Incluido'],
                ['Extra 3 · Portal Cliente + Multi-Empresa / Holding', 'Opcional (+$200.000)', '✓ Incluido'],
                ['Hosting Netlify + BD Supabase ($0/mes) · Garantía 6 meses', '✓ Incluido $0', '✓ Incluido $0'],
                ['Soporte opcional desde el mes 7 (post-garantía)', '$45.000 / mes', '$45.000 / mes'],
                ['Consumo de API externa de IA (p. ej. Gemini)', 'No aplica', 'Aparte (según uso real)'],
                ['Plazo estimado de entrega', '2 semanas', '1 mes (2 sem. Base + 2 sem. resto)'],
              ].map(([feat, b, f]) => (
                <tr key={feat} className="hover:bg-white/[0.02]">
                  <td className="py-3.5 px-5 text-[#E5E2DB] font-medium">{feat}</td>
                  <td className="py-3.5 px-4 text-center text-[#C9C5BC] bg-[#27A876]/5">{b}</td>
                  <td className="py-3.5 px-4 text-center font-semibold text-[#F0B48F] bg-[#C86D3B]/6">
                    {f}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Commercial Terms Strip */}
        <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-white/10 bg-[#181B1F] p-5">
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#27A876] font-bold">
              Hosting online incluido · $0/mes
            </div>
            <h3 className="font-serif-editorial text-lg text-white mt-1">Netlify + Supabase</h3>
            <p className="text-xs text-[#A9A69E] mt-1.5 leading-relaxed">
              Publicación en la nube y base de datos PostgreSQL en capa gratuita para operar online desde el primer día sin cobro fijo de hosting.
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
              Cobertura técnica sin costo durante los primeros 6 meses. A partir del mes 7, soporte opcional por{' '}
              <strong className="text-white font-mono-num">$45.000 / mes</strong>.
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
          <div className="rounded-2xl border border-[#C86D3B]/35 bg-[#181B1F] p-5">
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#F0B48F] font-bold">
              Inteligencia Artificial · API externa
            </div>
            <h3 className="font-serif-editorial text-lg text-white mt-1">
              Gastos de API IA aparte
            </h3>
            <p className="text-xs text-[#A9A69E] mt-1.5 leading-relaxed">
              Los módulos con IA incluyen toda la integración técnica; el consumo de la API (p. ej. Gemini) va aparte y se paga directo al proveedor con llave propia del cliente.
            </p>
          </div>
        </div>

        <footer className="mt-12 pt-8 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-[#8E8B83]">
          <div>Bitácora Industrial · Propuesta comercial COT-2026-015 · Vigencia 30 días</div>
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
              onClick={() => onEnterDemo('full', 'resumen')}
              className="text-[#E29362] hover:text-white font-semibold transition cursor-pointer"
            >
              Entrar a la Demo MVP →
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
