import { useCallback, useEffect, useState } from 'react';
import seedJson from '@content/seed-data.json';
import type {
  AppMode,
  AppView,
  Building,
  ChecklistItem,
  ClientInvoice,
  Database,
  OtPriority,
  OtStatus,
  OtType,
  PlanId,
  SupplierInvoice,
  Tenant,
  ToastItem,
  WorkOrder,
} from '../types/domain';
import { addDays, TODAY_ISO } from '../utils/format';

const LS_KEY = 'bitacora-editorial-v4';

function loadInitialDb(): Database {
  const freshSeed = structuredClone(seedJson as unknown as Database);
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Database;
      if (parsed?.tenants?.length && parsed?.workOrders?.length && parsed?.supplierInvoices) {
        return {
          ...parsed,
          pricingPlans: freshSeed.pricingPlans,
          ocrSamples: freshSeed.ocrSamples,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return freshSeed;
}

export function useAppStore() {
  const [db, setDb] = useState<Database>(loadInitialDb);
  const [activeMode, setActiveMode] = useState<AppMode>('propuesta');
  const [activeView, setActiveView] = useState<AppView>('resumen');
  const [activeTenantId, setActiveTenantId] = useState<string>('holding');
  const [previewPlan, setPreviewPlan] = useState<PlanId>('ia');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [selectedOtId, setSelectedOtId] = useState<string | null>(null);
  const [ocrModalOpen, setOcrModalOpen] = useState(false);
  const [ocrInitialOtId, setOcrInitialOtId] = useState<string | null>(null);
  const [fieldModeOpen, setFieldModeOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

  const notify = useCallback((message: string, type: 'ok' | 'warn' | 'err' = 'ok') => {
    const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const enterDemoWithPlan = useCallback(
    (plan: PlanId, targetView: AppView = 'resumen') => {
      setPreviewPlan(plan);
      if (plan === 'base') {
        setActiveTenantId(db.tenants[0]?.id ?? 't-hvac');
      } else {
        setActiveTenantId((prev) => (prev === db.tenants[0]?.id ? 'holding' : prev || 'holding'));
      }
      setActiveMode('app');
      setActiveView(targetView);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [db.tenants],
  );

  const openOcrForOt = useCallback((otId: string | null = null) => {
    setOcrInitialOtId(otId);
    setOcrModalOpen(true);
  }, []);

  const resetDemo = useCallback(() => {
    localStorage.removeItem(LS_KEY);
    setDb(structuredClone(seedJson as unknown as Database));
    setActiveTenantId('holding');
    setSelectedBuildingId(null);
    setSelectedOtId(null);
    notify('Demo restablecida a los datos originales', 'ok');
  }, [notify]);

  const addTenant = useCallback(
    (input: { name: string; rut: string; giro: string; metaMargenPct: number }) => {
      const id = `t-${Date.now()}`;
      const shortName = input.name.split(' ').slice(0, 2).join(' ');
      const newTenant: Tenant = {
        id,
        holdingId: db.holding.id,
        name: input.name,
        shortName,
        rut: input.rut,
        giro: input.giro,
        metaMargenPct: input.metaMargenPct,
        accent: '#1A7F5A',
        fixedCosts: {
          sueldosAdmin: 950000,
          arriendoBodega: 380000,
          vehiculosCombustible: 420000,
          segurosLicencias: 160000,
          softwareContabilidad: 180000,
        },
      };
      setDb((prev) => ({
        ...prev,
        tenants: [...prev.tenants, newTenant],
        monthlyHistory: {
          ...prev.monthlyHistory,
          [id]: prev.monthlyHistory['t-hvac'].map((m) => ({
            ...m,
            ingresos: Math.round(m.ingresos * 0.45),
            costos: Math.round(m.costos * 0.45),
            hhTotal: Math.round(m.hhTotal * 0.45),
            hhProd: Math.round(m.hhProd * 0.45),
            prev: Math.max(6, Math.round(m.prev * 0.4)),
            corr: Math.max(2, Math.round(m.corr * 0.4)),
          })),
        },
      }));
      setActiveTenantId(id);
      notify(`Empresa «${shortName}» creada con aislamiento propio`, 'ok');
    },
    [db.holding.id, notify],
  );

  const addBuilding = useCallback(
    (input: Omit<Building, 'id'>) => {
      const nb: Building = { ...input, id: `b-${Date.now()}` };
      setDb((prev) => ({ ...prev, buildings: [nb, ...prev.buildings] }));
      notify(`Edificio «${nb.name}» registrado`, 'ok');
    },
    [notify],
  );

  const createWorkOrder = useCallback(
    (input: {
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
    }) => {
      const tenant = db.tenants.find((t) => t.id === input.tenantId);
      const nextNum = 49 + db.workOrders.length;
      const code = `OT-2612-${String(nextNum).padStart(3, '0')}`;
      const newOt: WorkOrder = {
        id: `ot-${Date.now()}`,
        code,
        tenantId: input.tenantId,
        buildingId: input.buildingId,
        assetId: input.assetId,
        tipo: input.tipo,
        title: input.title,
        prioridad: input.prioridad,
        estado: 'programada',
        fecha: input.fecha,
        hora: input.hora || '09:00',
        techId: input.techId,
        hhEst: input.hhEst,
        hhReal: null,
        presupuestoIngreso: input.presupuestoIngreso,
        presupuestoCosto: input.presupuestoCosto,
        metaMargenPct: tenant?.metaMargenPct ?? 35,
        facturada: false,
        fotos: 0,
        checkin: null,
        checkout: null,
        desc: input.desc,
        diagnostico: null,
        trabajoRealizado: null,
        observaciones: null,
        recibidoPor: null,
        cargoReceptor: null,
        checklist: [
          { label: 'Inspección y seguridad LOTO', st: null },
          { label: 'Ejecución de pauta técnica', st: null },
          { label: 'Pruebas de operación conforme', st: null },
          { label: 'Limpieza y entrega de área', st: null },
        ],
      };
      setDb((prev) => ({ ...prev, workOrders: [newOt, ...prev.workOrders] }));
      notify(`${code} creada y asignada`, 'ok');
      return newOt;
    },
    [db.tenants, db.workOrders.length, notify],
  );

  const updateOtStatus = useCallback(
    (otId: string, estado: OtStatus) => {
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) => {
          if (o.id !== otId) return o;
          if (estado === 'cerrada') {
            return {
              ...o,
              estado,
              hhReal: o.hhReal ?? o.hhEst,
              checkin: o.checkin ?? '09:00',
              checkout: o.checkout ?? '17:00',
              diagnostico: o.diagnostico ?? 'Intervención completada según pauta de servicio.',
              trabajoRealizado: o.trabajoRealizado ?? o.desc,
              recibidoPor: o.recibidoPor ?? 'Administración en sitio',
              cargoReceptor: o.cargoReceptor ?? 'Encargado de operaciones',
              checklist: o.checklist.map((c) => ({ ...c, st: c.st ?? 'ok' })),
            };
          }
          return { ...o, estado };
        }),
      }));
      notify(
        estado === 'cerrada'
          ? 'OT cerrada · ya está disponible en Historial de Visitas'
          : 'Estado de orden actualizado',
        'ok',
      );
    },
    [notify],
  );

  const rescheduleOt = useCallback(
    (otId: string, fecha: string | null) => {
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) => (o.id === otId ? { ...o, fecha } : o)),
      }));
      notify(fecha ? `OT reprogramada para el ${fecha}` : 'OT enviada a Sin programar', 'ok');
    },
    [notify],
  );

  const toggleChecklistItem = useCallback((otId: string, index: number) => {
    setDb((prev) => ({
      ...prev,
      workOrders: prev.workOrders.map((o) => {
        if (o.id !== otId) return o;
        const next: ChecklistItem[] = o.checklist.map((c, idx) => {
          if (idx !== index) return c;
          const nextSt = c.st === null ? 'ok' : c.st === 'ok' ? 'fail' : c.st === 'fail' ? 'na' : null;
          return { ...c, st: nextSt };
        });
        return { ...o, checklist: next };
      }),
    }));
  }, []);

  const addSupplierInvoice = useCallback(
    (input: Omit<SupplierInvoice, 'id'>) => {
      const si: SupplierInvoice = { ...input, id: `si-${Date.now()}` };
      setDb((prev) => ({
        ...prev,
        supplierInvoices: [si, ...prev.supplierInvoices],
      }));
      const ot = db.workOrders.find((o) => o.id === input.workOrderId);
      notify(
        `${input.folio} imputada a ${ot?.code ?? 'OT'} · margen recalculado en vivo`,
        'ok',
      );
    },
    [db.workOrders, notify],
  );

  const toggleSupplierInvoicePaid = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      supplierInvoices: prev.supplierInvoices.map((si) =>
        si.id === id
          ? { ...si, estadoPago: si.estadoPago === 'pagada' ? 'pendiente' : 'pagada' }
          : si,
      ),
    }));
  }, []);

  const applyBudgetAdditional = useCallback(
    (otId: string, additionalClp: number) => {
      if (additionalClp <= 0) return;
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) =>
          o.id === otId
            ? {
                ...o,
                presupuestoIngreso: o.presupuestoIngreso + additionalClp,
                observaciones: `${o.observaciones ? o.observaciones + ' · ' : ''}Presupuesto adicional aprobado por $${additionalClp.toLocaleString('es-CL')} + IVA.`,
              }
            : o,
        ),
      }));
      notify(`Adicional de $${additionalClp.toLocaleString('es-CL')} aplicado · margen restaurado`, 'ok');
    },
    [notify],
  );

  const createClientInvoiceFromOts = useCallback(
    (workOrderIds: string[]) => {
      const selected = db.workOrders.filter((o) => workOrderIds.includes(o.id));
      if (!selected.length) return;
      const first = selected[0];
      const building = db.buildings.find((b) => b.id === first.buildingId);
      const neto = selected.reduce((s, o) => s + o.presupuestoIngreso, 0);
      const folioNum = 2045 + db.clientInvoices.length;
      const newInv: ClientInvoice = {
        id: `ci-${Date.now()}`,
        tenantId: first.tenantId,
        buildingId: first.buildingId,
        folio: `FV-${folioNum}`,
        client: building?.client ?? 'Cliente Corporativo',
        workOrderIds: selected.map((o) => o.id),
        neto,
        emision: TODAY_ISO,
        vence: addDays(TODAY_ISO, 30),
        base: 'emitida',
        abonos: [],
      };
      setDb((prev) => ({
        ...prev,
        clientInvoices: [newInv, ...prev.clientInvoices],
        workOrders: prev.workOrders.map((o) =>
          workOrderIds.includes(o.id) ? { ...o, facturada: true } : o,
        ),
      }));
      notify(`Factura ${newInv.folio} emitida por $${Math.round(neto * 1.19).toLocaleString('es-CL')} c/IVA`, 'ok');
    },
    [db.buildings, db.clientInvoices.length, db.workOrders, notify],
  );

  const recordClientPayment = useCallback(
    (invoiceId: string, monto: number) => {
      setDb((prev) => ({
        ...prev,
        clientInvoices: prev.clientInvoices.map((ci) =>
          ci.id === invoiceId
            ? { ...ci, abonos: [...ci.abonos, { fecha: TODAY_ISO, monto }] }
            : ci,
        ),
      }));
      notify(`Abono de $${monto.toLocaleString('es-CL')} registrado`, 'ok');
    },
    [notify],
  );

  const closeOtFromField = useCallback(
    (payload: {
      otId: string;
      checkin: string;
      checkout: string;
      hhReal: number;
      checklist: ChecklistItem[];
      diagnostico: string;
      trabajoRealizado: string;
      observaciones?: string;
      recibidoPor: string;
      cargoReceptor: string;
      firmaDataUrl: string | null;
      gastoDesc?: string;
      gastoNeto?: number;
      fotosAdded: number;
    }) => {
      const targetOt = db.workOrders.find((o) => o.id === payload.otId);
      setDb((prev) => {
        const extraInvoice: SupplierInvoice[] =
          payload.gastoDesc && payload.gastoNeto && payload.gastoNeto > 0 && targetOt
            ? [
                {
                  id: `si-fd-${Date.now()}`,
                  tenantId: targetOt.tenantId,
                  workOrderId: targetOt.id,
                  tipo: 'boleta_terreno',
                  folio: `B-${Math.floor(10000 + Math.random() * 89999)}`,
                  proveedor: 'Rendición en terreno',
                  rutProveedor: '77.000.123-4',
                  fecha: TODAY_ISO,
                  descripcion: payload.gastoDesc,
                  items: [payload.gastoDesc],
                  neto: payload.gastoNeto,
                  iva: Math.round(payload.gastoNeto * 0.19),
                  total: Math.round(payload.gastoNeto * 1.19),
                  estadoPago: 'pagada',
                  origen: 'manual',
                },
              ]
            : [];
        return {
          ...prev,
          supplierInvoices: [...extraInvoice, ...prev.supplierInvoices],
          workOrders: prev.workOrders.map((o) =>
            o.id === payload.otId
              ? {
                  ...o,
                  estado: 'cerrada',
                  checkin: payload.checkin,
                  checkout: payload.checkout,
                  hhReal: payload.hhReal,
                  checklist: payload.checklist,
                  diagnostico: payload.diagnostico || o.diagnostico || 'Revisión ejecutada en terreno.',
                  trabajoRealizado: payload.trabajoRealizado || o.trabajoRealizado || o.desc,
                  observaciones: payload.observaciones?.trim() || o.observaciones || null,
                  recibidoPor: payload.recibidoPor || 'Cliente en sitio',
                  cargoReceptor: payload.cargoReceptor || 'Responsable de edificio',
                  firmaDataUrl: payload.firmaDataUrl,
                  fotos: o.fotos + payload.fotosAdded,
                }
              : o,
          ),
        };
      });
      notify(
        `${targetOt?.code ?? 'OT'} cerrada con firma · disponible en Historial y Consolidación`,
        'ok',
      );
    },
    [db.workOrders, notify],
  );

  const updateOtFieldProgress = useCallback(
    (otId: string, patch: { estado?: OtStatus; checkin?: string | null }) => {
      const targetOt = db.workOrders.find((o) => o.id === otId);
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) =>
          o.id === otId
            ? {
                ...o,
                ...(patch.estado ? { estado: patch.estado } : {}),
                ...(patch.checkin !== undefined ? { checkin: patch.checkin } : {}),
              }
            : o,
        ),
      }));
      if (patch.estado) {
        const label =
          patch.estado === 'en-curso'
            ? 'En curso'
            : patch.estado === 'en-espera'
              ? 'En espera'
              : patch.estado === 'programada'
                ? 'Programada'
                : 'Cerrada';
        notify(`${targetOt?.code ?? 'OT'} actualizada a ${label}`, 'ok');
      }
    },
    [db.workOrders, notify],
  );

  const createPortalRequest = useCallback(
    (payload: { buildingId: string; title: string; prioridad: OtPriority; desc: string }) => {
      const building = db.buildings.find((b) => b.id === payload.buildingId);
      if (!building) return;
      const asset = db.assets.find((a) => a.buildingId === building.id) ?? db.assets[0];
      const tech = db.technicians.find((t) => t.tenantId === building.tenantId) ?? db.technicians[0];
      createWorkOrder({
        tenantId: building.tenantId,
        buildingId: building.id,
        assetId: asset.id,
        tipo: 'correctiva',
        title: `Portal: ${payload.title}`,
        prioridad: payload.prioridad,
        fecha: addDays(TODAY_ISO, 1),
        hora: '09:00',
        techId: tech.id,
        hhEst: 4,
        presupuestoIngreso: 380000,
        presupuestoCosto: 190000,
        desc: `Solicitud ingresada desde Portal Cliente: ${payload.desc || payload.title}`,
      });
    },
    [createWorkOrder, db.assets, db.buildings, db.technicians],
  );

  return {
    db,
    activeMode,
    setActiveMode,
    activeView,
    setActiveView,
    activeTenantId,
    setActiveTenantId,
    previewPlan,
    setPreviewPlan,
    selectedBuildingId,
    setSelectedBuildingId,
    selectedOtId,
    setSelectedOtId,
    ocrModalOpen,
    setOcrModalOpen,
    ocrInitialOtId,
    openOcrForOt,
    fieldModeOpen,
    setFieldModeOpen,
    toasts,
    dismissToast,
    notify,
    enterDemoWithPlan,
    resetDemo,
    addTenant,
    addBuilding,
    createWorkOrder,
    updateOtStatus,
    rescheduleOt,
    toggleChecklistItem,
    addSupplierInvoice,
    toggleSupplierInvoicePaid,
    applyBudgetAdditional,
    createClientInvoiceFromOts,
    recordClientPayment,
    closeOtFromField,
    updateOtFieldProgress,
    createPortalRequest,
  };
}
