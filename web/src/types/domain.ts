export type PlanId = 'base' | 'base-multi' | 'multi' | 'ia';
export type AppMode = 'propuesta' | 'app';
export type AppView =
  | 'resumen'
  | 'consolidacion'
  | 'historial'
  | 'edificios'
  | 'ordenes'
  | 'agenda'
  | 'facturacion'
  | 'finanzas'
  | 'inventario'
  | 'portal'
  | 'ia';

export type OtType = 'preventiva' | 'correctiva';
export type OtPriority = 'P1' | 'P2' | 'P3' | 'P4';
export type OtStatus = 'programada' | 'en-curso' | 'en-espera' | 'cerrada';
export type DerivedOtStatus = OtStatus | 'vencida';
export type ChecklistState = 'ok' | 'fail' | 'na' | null;

export interface ChecklistItem {
  label: string;
  st: ChecklistState;
}

export interface Holding {
  id: string;
  name: string;
  owner: string;
  email: string;
}

export interface FixedCosts {
  sueldosAdmin: number;
  arriendoBodega: number;
  vehiculosCombustible: number;
  segurosLicencias: number;
  softwareContabilidad: number;
}

export interface Tenant {
  id: string;
  holdingId: string;
  name: string;
  shortName: string;
  rut: string;
  giro: string;
  metaMargenPct: number;
  accent: string;
  fixedCosts: FixedCosts;
}

export interface Technician {
  id: string;
  tenantId: string;
  name: string;
  esp: string;
  costoHH: number;
  tarifaHH: number;
  initials: string;
  color: string;
}

export interface Contract {
  montoMensual: number;
  visitasMes: number;
  bolsaHoras: number;
  slaP1: string;
  slaP2: string;
  hasta: string;
}

export interface Building {
  id: string;
  tenantId: string;
  name: string;
  client: string;
  comuna: string;
  type: 'torre' | 'oficina' | 'clinica' | 'planta' | 'bodega' | string;
  contract: Contract;
}

export interface Asset {
  id: string;
  tenantId: string;
  buildingId: string;
  name: string;
  system: string;
  norma: string;
  criticity: 'Crítica' | 'Alta' | 'Media' | string;
  lastService: string;
  nextService: string;
  status: 'ok' | 'atencion' | 'vencido' | string;
}

export interface WorkOrder {
  id: string;
  code: string;
  tenantId: string;
  buildingId: string;
  assetId: string;
  tipo: OtType;
  title: string;
  prioridad: OtPriority;
  estado: OtStatus;
  fecha: string | null;
  hora: string;
  techId: string;
  tech2Id?: string;
  hhEst: number;
  hhReal: number | null;
  presupuestoIngreso: number;
  presupuestoCosto: number;
  metaMargenPct: number;
  facturada: boolean;
  fotos: number;
  checkin: string | null;
  checkout: string | null;
  desc: string;
  diagnostico: string | null;
  trabajoRealizado: string | null;
  observaciones: string | null;
  recibidoPor: string | null;
  cargoReceptor: string | null;
  firmaDataUrl?: string | null;
  checklist: ChecklistItem[];
}

export type SupplierDocType = 'factura_compra' | 'boleta_terreno' | 'subcontrato';

export interface SupplierInvoice {
  id: string;
  tenantId: string;
  workOrderId: string;
  tipo: SupplierDocType;
  folio: string;
  proveedor: string;
  rutProveedor: string;
  fecha: string;
  descripcion: string;
  items: string[];
  neto: number;
  iva: number;
  total: number;
  estadoPago: 'pagada' | 'pendiente';
  origen: 'ocr_ia' | 'manual';
  imageUrl?: string;
}

export interface PaymentRecord {
  fecha: string;
  monto: number;
}

export interface ClientInvoice {
  id: string;
  tenantId: string;
  buildingId: string;
  folio: string;
  client: string;
  workOrderIds: string[];
  neto: number;
  emision: string;
  vence: string;
  base: 'emitida' | 'borrador';
  abonos: PaymentRecord[];
}

export interface OcrSample {
  id: string;
  label: string;
  imageUrl: string;
  suggestedTenantId: string;
  suggestedWorkOrderId: string;
  tipo: SupplierDocType;
  folio: string;
  proveedor: string;
  rutProveedor: string;
  fecha: string;
  descripcion: string;
  items: string[];
  neto: number;
  confianza: number;
}

export interface InventoryItem {
  id: string;
  tenantId: string;
  name: string;
  sku: string;
  location: string;
  stock: number;
  min: number;
  unitCost: number;
}

export interface MonthlyPoint {
  month: string;
  label: string;
  ingresos: number;
  costos: number;
  hhTotal: number;
  hhProd: number;
  cumplimiento: number;
  prev: number;
  corr: number;
}

export interface PricingPlan {
  id: PlanId;
  name: string;
  tagline: string;
  priceClp: number;
  timeline: string;
  upgradeText: string;
  supportMonthlyClp: number;
  recommended: boolean;
  features: string[];
}

export interface Database {
  holding: Holding;
  todayIso: string;
  tenants: Tenant[];
  technicians: Technician[];
  buildings: Building[];
  assets: Asset[];
  workOrders: WorkOrder[];
  supplierInvoices: SupplierInvoice[];
  clientInvoices: ClientInvoice[];
  ocrSamples: OcrSample[];
  inventory: InventoryItem[];
  monthlyHistory: Record<string, MonthlyPoint[]>;
  pricingPlans: PricingPlan[];
}

export interface OtFinancials {
  hhEfectivas: number;
  costoHH: number;
  facturasCompra: number;
  boletasTerreno: number;
  subcontratos: number;
  costoTotal: number;
  presupuestoCosto: number;
  desviacionCosto: number;
  desviacionPct: number;
  ingresoNeto: number;
  beneficioNeto: number;
  margenPct: number;
  metaMargenPct: number;
  enRiesgo: boolean;
  adicionalSugerido: number;
  causaRiesgo: string;
  docsCompra: SupplierInvoice[];
  facturaVenta: ClientInvoice | null;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'ok' | 'warn' | 'err';
}
