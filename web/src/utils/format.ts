import type {
  AssetCategory,
  ClientCategory,
  ClientInvoice,
  CorrectiveStage,
  CreditInstallment,
  CreditRow,
  CreditSummary,
  Database,
  DerivedOtStatus,
  OtFinancials,
  WorkOrder,
} from '../types/domain';

export const TODAY_ISO = '2026-12-22';
export const CURRENT_MONTH = '2026-12';

export function clp(n: number): string {
  const val = Math.round(n || 0);
  const abs = Math.abs(val).toLocaleString('es-CL');
  return val < 0 ? `-$${abs}` : `$${abs}`;
}

export function clpMM(n: number): string {
  const m = n / 1_000_000;
  return `$${m.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} MM`;
}

export function pct(n: number): string {
  return `${Math.round(n)}%`;
}

export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, days: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

export function addMonthsToYm(ym: string, offset: number): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  const str = d.toLocaleDateString('es-CL', { month: 'short', year: 'numeric' }).replace('.', '');
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function weekMonday(iso: string): string {
  const d = parseIso(iso);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return toIso(d);
}

export function formatDateShort(iso: string | null): string {
  if (!iso) return 'Sin programar';
  const d = parseIso(iso);
  return d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' }).replace('.', '');
}

export function formatDateFull(iso: string | null): string {
  if (!iso) return 'Sin programar';
  const d = parseIso(iso);
  return d.toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function daysOverdue(venceIso: string): number {
  const diff = parseIso(TODAY_ISO).getTime() - parseIso(venceIso).getTime();
  return Math.floor(diff / 86_400_000);
}

export function durationLabel(checkin: string | null, checkout: string | null): string {
  if (!checkin || !checkout) return '—';
  const [h1, m1] = checkin.split(':').map(Number);
  const [h2, m2] = checkout.split(':').map(Number);
  const mins = h2 * 60 + m2 - (h1 * 60 + m1);
  if (mins <= 0) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

export function derivedStatus(ot: WorkOrder): DerivedOtStatus {
  if (ot.estado === 'cerrada') return 'cerrada';
  if (ot.fecha && ot.fecha < TODAY_ISO && ot.estado !== 'en-curso') return 'vencida';
  return ot.estado;
}

export function clientInvoiceTotal(inv: ClientInvoice): number {
  return Math.round(inv.neto * 1.19);
}

export function clientInvoicePaid(inv: ClientInvoice): number {
  return inv.abonos.reduce((sum, a) => sum + a.monto, 0);
}

export function clientInvoiceBalance(inv: ClientInvoice): number {
  return Math.max(0, clientInvoiceTotal(inv) - clientInvoicePaid(inv));
}

export type ClientInvoiceStatus = 'emitida' | 'parcial' | 'vencida' | 'pagada' | 'borrador';

export function clientInvoiceStatus(inv: ClientInvoice): ClientInvoiceStatus {
  if (inv.base === 'borrador') return 'borrador';
  if (clientInvoiceBalance(inv) <= 0) return 'pagada';
  if (inv.vence < TODAY_ISO) return 'vencida';
  if (clientInvoicePaid(inv) > 0) return 'parcial';
  return 'emitida';
}

export const CLIENT_CATEGORY_LABEL: Record<ClientCategory, string> = {
  condominio: 'Condominio',
  mercado_publico: 'Mercado Público',
};

export const ASSET_CATEGORY_LABEL: Record<AssetCategory, string> = {
  bomba: 'Bomba hidráulica',
  valvula: 'Válvula / Línea',
  tablero: 'Tablero eléctrico',
  caldera: 'Caldera / Vapor',
  clima: 'Climatización',
  otro: 'Otro equipo',
};

export const ASSET_SPEC_TEMPLATES: Record<AssetCategory, string[]> = {
  bomba: ['Potencia (HP)', 'Caudal (L/min)', 'Altura (m.c.a.)', 'Presión trabajo', 'Diámetro succión/desc.', 'Sello mecánico'],
  valvula: ['Tipo válvula', 'Diámetro nominal', 'Presión nominal (PN)', 'Material cuerpo', 'Fluido', 'Temperatura máx.'],
  tablero: ['Tensión nominal', 'Corriente máx. (A)', 'N° circuitos', 'Protección diferencial', 'Grado IP', 'Certificación SEC'],
  caldera: ['Capacidad (BHP)', 'Presión diseño', 'Combustible', 'Año fabricación', 'N° Registro DS 10', 'Última prueba hidrost.'],
  clima: ['Capacidad (TR/BTU)', 'Refrigerante', 'Tensión/Fases', 'Caudal aire (CFM)', 'Tipo filtro', 'Nivel ruido (dB)'],
  otro: ['Capacidad', 'Alimentación', 'Dimensiones', 'Normativa aplicable'],
};

export const CORRECTIVE_STAGES: Array<{
  id: CorrectiveStage;
  label: string;
  bg: string;
  text: string;
}> = [
  { id: 'detectada', label: 'Detectada', bg: 'bg-[#FBF0DC]', text: 'text-[#8A5208]' },
  { id: 'cotizada', label: 'Cotizada', bg: 'bg-[#E8F0F8]', text: 'text-[#1E4B7A]' },
  { id: 'aprobada', label: 'Aprobada', bg: 'bg-[#E3F2FD]', text: 'text-[#1565C0]' },
  { id: 'en_ejecucion', label: 'En ejecución', bg: 'bg-[#EDE9FE]', text: 'text-[#5B21B6]' },
  { id: 'terminada', label: 'Terminada', bg: 'bg-[#E0F2FE]', text: 'text-[#075985]' },
  { id: 'pendiente_facturar', label: 'Pend. facturar', bg: 'bg-[#FEF3C7]', text: 'text-[#92400E]' },
  { id: 'facturada', label: 'Facturada', bg: 'bg-[#E4F3EC]', text: 'text-[#15694A]' },
  { id: 'pagada', label: 'Pagada', bg: 'bg-[#D1FAE5]', text: 'text-[#065F46]' },
];

export function correctiveStageMeta(stage?: CorrectiveStage) {
  return (
    CORRECTIVE_STAGES.find((s) => s.id === stage) ?? CORRECTIVE_STAGES[0]
  );
}

export function buildInstallments(
  purchaseDateIso: string,
  totalAmount: number,
  count: number,
  firstMonthOffset = 0,
): CreditInstallment[] {
  const n = Math.max(1, Math.min(24, Math.round(count)));
  const startYm = purchaseDateIso.slice(0, 7);
  const baseAmt = Math.floor(totalAmount / n);
  const remainder = totalAmount - baseAmt * n;
  return Array.from({ length: n }, (_, idx) => ({
    number: idx + 1,
    dueMonth: addMonthsToYm(startYm, idx + firstMonthOffset),
    amount: idx === 0 ? baseAmt + remainder : baseAmt,
    paid: false,
  }));
}

export function computeCreditSummary(
  db: Database,
  activeTenantId: string,
  targetMonth: string,
): CreditSummary {
  const isHolding = activeTenantId === 'holding';
  const creditDocs = db.supplierInvoices.filter(
    (si) =>
      si.paymentModality === 'credito' &&
      (isHolding ? true : si.tenantId === activeTenantId),
  );

  const rows: CreditRow[] = [];
  let saldoCuotasFuturas = 0;

  for (const doc of creditDocs) {
    const ot = db.workOrders.find((o) => o.id === doc.workOrderId);
    const bId = doc.buildingId ?? ot?.buildingId;
    const building = db.buildings.find((b) => b.id === bId);
    const tech = doc.purchasedByTechId
      ? db.technicians.find((t) => t.id === doc.purchasedByTechId)
      : undefined;
    const purchaseMonth = doc.fecha.slice(0, 7);
    const installments = doc.installments ?? [];

    for (const inst of installments) {
      if (!inst.paid && inst.dueMonth > targetMonth) {
        saldoCuotasFuturas += inst.amount;
      }
      if (inst.dueMonth === targetMonth) {
        rows.push({
          invoiceId: doc.id,
          folio: doc.folio,
          fechaCompra: doc.fecha,
          purchaseMonth,
          origin: purchaseMonth === targetMonth ? 'este_mes' : 'mes_anterior',
          proveedor: doc.proveedor,
          creditProvider: doc.creditProvider ?? 'Crédito proveedor',
          descripcion: doc.descripcion,
          receiptFileName: doc.receiptFileName,
          techName: tech?.name ?? 'Oficina / Admin',
          buildingId: building?.id,
          buildingName: building?.name ?? 'General',
          workOrderId: doc.workOrderId,
          workOrderCode: ot?.code ?? 'SIN-OT',
          workOrderTitle: ot?.title ?? doc.descripcion,
          installmentNumber: inst.number,
          installmentsCount: doc.installmentsCount ?? installments.length,
          dueMonth: inst.dueMonth,
          amount: inst.amount,
          paid: inst.paid,
          totalCompra: doc.total,
        });
      }
    }
  }

  const creditoDelMes = rows.reduce((s, r) => s + r.amount, 0);
  const compradoEsteMes = rows
    .filter((r) => r.origin === 'este_mes')
    .reduce((s, r) => s + r.amount, 0);
  const vieneDeAntes = rows
    .filter((r) => r.origin === 'mes_anterior')
    .reduce((s, r) => s + r.amount, 0);
  const pagadoDelMes = rows.filter((r) => r.paid).reduce((s, r) => s + r.amount, 0);
  const pendienteDelMes = creditoDelMes - pagadoDelMes;

  return {
    month: targetMonth,
    rows,
    creditoDelMes,
    compradoEsteMes,
    vieneDeAntes,
    pendienteDelMes,
    pagadoDelMes,
    saldoCuotasFuturas,
  };
}

export function computeOtFinancials(db: Database, ot: WorkOrder): OtFinancials {
  const tech = db.technicians.find((t) => t.id === ot.techId);
  const tech2 = ot.tech2Id ? db.technicians.find((t) => t.id === ot.tech2Id) : undefined;
  const hhRate = (tech?.costoHH ?? 12000) + (tech2 ? Math.round(tech2.costoHH * 0.45) : 0);
  const hhEfectivas =
    ot.estado === 'cerrada'
      ? ot.hhReal ?? ot.hhEst
      : Math.max(ot.hhEst, ot.hhReal ?? ot.hhEst);
  const costoHH = Math.round(hhEfectivas * hhRate);

  const docsCompra = db.supplierInvoices.filter((si) => si.workOrderId === ot.id);
  const facturasCompra = docsCompra
    .filter((d) => d.tipo === 'factura_compra')
    .reduce((s, d) => s + d.neto, 0);
  const boletasTerreno = docsCompra
    .filter((d) => d.tipo === 'boleta_terreno')
    .reduce((s, d) => s + d.neto, 0);
  const subcontratos = docsCompra
    .filter((d) => d.tipo === 'subcontrato')
    .reduce((s, d) => s + d.neto, 0);

  const costoTotal = costoHH + facturasCompra + boletasTerreno + subcontratos;
  const presupuestoCosto = ot.presupuestoCosto || Math.round(ot.presupuestoIngreso * 0.55);
  const desviacionCosto = costoTotal - presupuestoCosto;
  const desviacionPct = presupuestoCosto > 0 ? (desviacionCosto / presupuestoCosto) * 100 : 0;

  const ingresoNeto = ot.presupuestoIngreso || 0;
  const beneficioNeto = ingresoNeto - costoTotal;
  const margenPct = ingresoNeto > 0 ? (beneficioNeto / ingresoNeto) * 100 : 0;

  const enRiesgo =
    ingresoNeto > 0 && (margenPct < ot.metaMargenPct || desviacionCosto > presupuestoCosto * 0.05);

  const targetIncome =
    ot.metaMargenPct < 90 ? costoTotal / (1 - ot.metaMargenPct / 100) : costoTotal * 1.5;
  const adicionalSugerido =
    ingresoNeto < targetIncome
      ? Math.ceil((targetIncome - ingresoNeto) / 5000) * 5000
      : 0;

  let causaRiesgo = 'Dentro de presupuesto y margen objetivo';
  if (enRiesgo) {
    const causes: string[] = [];
    if (subcontratos > 0 && subcontratos > presupuestoCosto * 0.3) {
      causes.push(`Subcontratos no previstos (${clp(subcontratos)})`);
    }
    if (facturasCompra > presupuestoCosto * 0.45) {
      causes.push(`Repuestos/facturas sobre lo estimado (${clp(facturasCompra)})`);
    }
    if (hhEfectivas > ot.hhEst * 1.1) {
      causes.push(`Exceso de HH (${hhEfectivas} vs ${ot.hhEst} h est.)`);
    }
    if (causes.length === 0) {
      causes.push(`Desviación total de ${clp(desviacionCosto)} sobre costo presupuestado`);
    }
    causaRiesgo = causes.join(' · ');
  }

  const facturaVenta =
    db.clientInvoices.find((ci) => ci.workOrderIds.includes(ot.id)) ?? null;

  return {
    hhEfectivas,
    costoHH,
    facturasCompra,
    boletasTerreno,
    subcontratos,
    costoTotal,
    presupuestoCosto,
    desviacionCosto,
    desviacionPct,
    ingresoNeto,
    beneficioNeto,
    margenPct,
    metaMargenPct: ot.metaMargenPct,
    enRiesgo,
    adicionalSugerido,
    causaRiesgo,
    docsCompra,
    facturaVenta,
  };
}

export function exportCsv(filename: string, rows: Array<Array<string | number>>) {
  const escaped = rows.map((r) =>
    r
      .map((cell) => {
        const str = String(cell ?? '');
        if (str.includes(';') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      })
      .join(';'),
  );
  const blob = new Blob(['\uFEFF' + escaped.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 400);
}
