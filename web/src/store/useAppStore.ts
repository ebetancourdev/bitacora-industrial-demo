import { useCallback, useEffect, useState } from 'react';
import seedJson from '@content/seed-data.json';
import type {
  ActorRole,
  AppMode,
  AppView,
  Asset,
  AssetChangeLog,
  Building,
  ChecklistItem,
  ClientInvoice,
  CorrectiveQuoteMaterial,
  CorrectiveStage,
  Database,
  MercadoPublicoDoc,
  OtPriority,
  OtStatus,
  OtType,
  PaymentModality,
  PlanId,
  SupplierInvoice,
  TechParameterReading,
  Tenant,
  ToastItem,
  UserRole,
  WorkOrder,
  WorkPlanStep,
} from '../types/domain';
import { addDays, buildInstallments, CURRENT_MONTH, TODAY_ISO } from '../utils/format';

const LS_KEY = 'bitacora-mvp-v5';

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
          pricingAddons: freshSeed.pricingAddons,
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
  const [previewPlan, setPreviewPlan] = useState<PlanId>('full');
  const [activeRole, setActiveRole] = useState<UserRole>('jefatura');
  const [activeTechId, setActiveTechId] = useState<string>(db.technicians[0]?.id ?? 'tech-1');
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

  const switchRole = useCallback(
    (role: UserRole) => {
      setActiveRole(role);
      setSelectedBuildingId(null);
      setSelectedOtId(null);
      if (role === 'jefatura') {
        setActiveView((prev) =>
          prev === 'tech-fichas' || prev === 'tech-compras' ? 'resumen' : prev,
        );
      } else if (role === 'finanzas') {
        setActiveView((prev) =>
          ['resumen', 'facturacion', 'finanzas', 'consolidacion', 'edificios', 'ia'].includes(prev)
            ? prev
            : 'facturacion',
        );
      } else {
        setActiveView((prev) =>
          ['tech-fichas', 'agenda', 'edificios', 'tech-compras', 'historial', 'inventario'].includes(prev)
            ? prev
            : 'tech-fichas',
        );
      }
      const label =
        role === 'jefatura'
          ? 'Jefatura / Administración'
          : role === 'finanzas'
            ? 'Finanzas y Facturación'
            : 'Técnico en terreno';
      notify(`Vista cambiada a perfil: ${label}`, 'ok');
    },
    [notify],
  );

  const enterDemoWithPlan = useCallback(
    (plan: PlanId, targetView: AppView = 'resumen', targetRole?: UserRole) => {
      setPreviewPlan(plan);
      if (targetRole) {
        setActiveRole(targetRole);
      } else if (targetView === 'tech-fichas' || targetView === 'tech-compras') {
        setActiveRole('tecnico');
      } else if (targetView === 'finanzas' || targetView === 'facturacion') {
        setActiveRole((prev) => (prev === 'tecnico' ? 'finanzas' : prev));
      } else {
        setActiveRole((prev) => (prev === 'tecnico' ? 'jefatura' : prev));
      }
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
      notify(
        nb.clientCategory === 'mercado_publico'
          ? `Licitación / cliente MP «${nb.name}» registrado`
          : `Condominio «${nb.name}» registrado`,
        'ok',
      );
    },
    [notify],
  );

  const addMercadoPublicoDoc = useCallback(
    (buildingId: string, doc: Omit<MercadoPublicoDoc, 'id'>) => {
      const newDoc: MercadoPublicoDoc = { ...doc, id: `mpd-${Date.now()}` };
      setDb((prev) => ({
        ...prev,
        buildings: prev.buildings.map((b) =>
          b.id === buildingId && b.mercadoPublico
            ? {
                ...b,
                mercadoPublico: {
                  ...b.mercadoPublico,
                  documentos: [newDoc, ...b.mercadoPublico.documentos],
                },
              }
            : b,
        ),
      }));
      notify(`Documento «${doc.name}» adjuntado a la postulación`, 'ok');
    },
    [notify],
  );

  const addAsset = useCallback(
    (input: Omit<Asset, 'id' | 'changeHistory'> & { initialNote?: string }) => {
      const { initialNote, ...rest } = input;
      const newAsset: Asset = {
        ...rest,
        id: `a-${Date.now()}`,
        changeHistory: [
          {
            id: `ach-${Date.now()}`,
            date: TODAY_ISO,
            description: initialNote || 'Alta de ficha técnica en inventario del cliente.',
            by: rest.createdBy,
            role: rest.createdByRole,
          },
        ],
      };
      setDb((prev) => ({ ...prev, assets: [newAsset, ...prev.assets] }));
      notify(`Equipo «${newAsset.name}» agregado al inventario del cliente`, 'ok');
      return newAsset;
    },
    [notify],
  );

  const addAssetChangeLog = useCallback(
    (assetId: string, entry: Omit<AssetChangeLog, 'id'>) => {
      const log: AssetChangeLog = { ...entry, id: `ach-${Date.now()}` };
      setDb((prev) => ({
        ...prev,
        assets: prev.assets.map((a) =>
          a.id === assetId
            ? {
                ...a,
                lastService: entry.date,
                changeHistory: [log, ...a.changeHistory],
              }
            : a,
        ),
      }));
      notify('Cambio registrado en el historial técnico del equipo', 'ok');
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
      initialPlanSteps?: string[];
      planRole?: ActorRole;
    }) => {
      const tenant = db.tenants.find((t) => t.id === input.tenantId);
      const nextNum = 49 + db.workOrders.length;
      const code = `OT-2612-${String(nextNum).padStart(3, '0')}`;
      const planSteps: WorkPlanStep[] = (
        input.initialPlanSteps?.filter((s) => s.trim()) ?? [
          'Inspección visual y seguridad en área de trabajo',
          'Ejecución de tarea principal según pauta',
          'Registro de parámetros y evidencia fotográfica',
          'Limpieza y recepción conforme del cliente',
        ]
      ).map((text, idx) => ({
        id: `wp-${Date.now()}-${idx}`,
        text: text.trim(),
        done: false,
        createdByRole: input.planRole ?? 'jefatura',
      }));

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
        photoCaptions: [],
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
        workPlan: planSteps,
        technicalParams: [],
        correctiveStage: input.tipo === 'correctiva' ? 'detectada' : undefined,
        billingCutoffMonth: input.fecha ? input.fecha.slice(0, 7) : CURRENT_MONTH,
        deliveredToSecretary: false,
      };
      setDb((prev) => ({ ...prev, workOrders: [newOt, ...prev.workOrders] }));
      notify(`${code} creada con plan de trabajo (${planSteps.length} pasos)`, 'ok');
      return newOt;
    },
    [db.tenants, db.workOrders.length, notify],
  );

  const createCorrectiveFromPreventive = useCallback(
    (payload: {
      originPreventiveOtId: string;
      title: string;
      prioridad: OtPriority;
      desc: string;
      hhEst: number;
      hhRate: number;
      materials: Array<{ name: string; qty: number; unitCost: number }>;
      notes?: string;
    }) => {
      const origin = db.workOrders.find((o) => o.id === payload.originPreventiveOtId);
      if (!origin) return null;
      const matItems: CorrectiveQuoteMaterial[] = payload.materials
        .filter((m) => m.name.trim() && m.qty > 0)
        .map((m, i) => ({
          id: `qm-${Date.now()}-${i}`,
          name: m.name.trim(),
          qty: Number(m.qty),
          unitCost: Number(m.unitCost),
        }));
      const matTotal = matItems.reduce((s, m) => s + m.qty * m.unitCost, 0);
      const hhTotal = Math.round(payload.hhEst * payload.hhRate);
      const totalNeto = hhTotal + matTotal;
      const nextNum = 49 + db.workOrders.length;
      const code = `OT-2612-${String(nextNum).padStart(3, '0')}`;
      const tech = db.technicians.find((t) => t.id === origin.techId);
      const estCosto = Math.round(payload.hhEst * (tech?.costoHH ?? 12000) + matTotal * 0.72);

      const newOt: WorkOrder = {
        id: `ot-${Date.now()}`,
        code,
        tenantId: origin.tenantId,
        buildingId: origin.buildingId,
        assetId: origin.assetId,
        tipo: 'correctiva',
        title: payload.title.trim(),
        prioridad: payload.prioridad,
        estado: 'programada',
        fecha: null,
        hora: '09:00',
        techId: origin.techId,
        hhEst: payload.hhEst,
        hhReal: null,
        presupuestoIngreso: totalNeto,
        presupuestoCosto: estCosto,
        metaMargenPct: origin.metaMargenPct,
        facturada: false,
        fotos: 0,
        photoCaptions: [],
        checkin: null,
        checkout: null,
        desc: payload.desc.trim() || payload.title.trim(),
        diagnostico: `Detectada durante mantención preventiva ${origin.code}.`,
        trabajoRealizado: null,
        observaciones: payload.notes || null,
        recibidoPor: null,
        cargoReceptor: null,
        checklist: [
          { label: 'Confirmar repuestos y materiales cotizados', st: null },
          { label: 'Aislación y seguridad en equipo', st: null },
          { label: 'Reparación y pruebas operativas', st: null },
          { label: 'Recepción conforme del cliente', st: null },
        ],
        workPlan: [
          { id: `wp-${Date.now()}-1`, text: 'Preparar materiales cotizados y herramientas', done: false, createdByRole: 'tecnico' },
          { id: `wp-${Date.now()}-2`, text: `Intervenir equipo según hallazgo en ${origin.code}`, done: false, createdByRole: 'tecnico' },
          { id: `wp-${Date.now()}-3`, text: 'Verificar parámetros post-reparación y tomar fotos', done: false, createdByRole: 'tecnico' },
        ],
        technicalParams: [],
        correctiveStage: 'cotizada',
        originPreventiveOtId: origin.id,
        quote: {
          id: `qt-${Date.now()}`,
          hhEst: payload.hhEst,
          hhRate: payload.hhRate,
          materials: matItems,
          totalNeto,
          createdAt: TODAY_ISO,
          status: 'borrador',
          notes: payload.notes,
        },
        billingCutoffMonth: CURRENT_MONTH,
        deliveredToSecretary: false,
      };
      setDb((prev) => ({ ...prev, workOrders: [newOt, ...prev.workOrders] }));
      notify(
        `Correctiva ${code} creada desde ${origin.code} con cotización por $${totalNeto.toLocaleString('es-CL')} + IVA`,
        'ok',
      );
      return newOt;
    },
    [db.technicians, db.workOrders, notify],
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
              correctiveStage:
                o.tipo === 'correctiva' && (!o.correctiveStage || ['detectada', 'cotizada', 'aprobada', 'en_ejecucion'].includes(o.correctiveStage))
                  ? 'pendiente_facturar'
                  : o.correctiveStage,
            };
          }
          return { ...o, estado };
        }),
      }));
      notify(
        estado === 'cerrada'
          ? 'OT cerrada · disponible en Ficha/Historial y Corte Día 15'
          : 'Estado de orden actualizado',
        'ok',
      );
    },
    [notify],
  );

  const updateCorrectiveStage = useCallback(
    (otId: string, stage: CorrectiveStage) => {
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) => {
          if (o.id !== otId) return o;
          const patch: Partial<WorkOrder> = { correctiveStage: stage };
          if (stage === 'en_ejecucion') patch.estado = 'en-curso';
          if (stage === 'terminada' || stage === 'pendiente_facturar' || stage === 'facturada' || stage === 'pagada') {
            patch.estado = 'cerrada';
            patch.hhReal = o.hhReal ?? o.hhEst;
          }
          if (stage === 'facturada' || stage === 'pagada') patch.facturada = true;
          if (stage === 'aprobada' && o.quote) {
            patch.quote = { ...o.quote, status: 'aprobada' };
          }
          return { ...o, ...patch };
        }),
      }));
      notify('Estado de correctiva actualizado', 'ok');
    },
    [notify],
  );

  const toggleSecretaryDelivery = useCallback(
    (otId: string) => {
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) =>
          o.id === otId ? { ...o, deliveredToSecretary: !o.deliveredToSecretary } : o,
        ),
      }));
    },
    [],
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

  const updateOtSchedule = useCallback(
    (otId: string, patch: { fecha?: string | null; hora?: string; techId?: string }) => {
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) => (o.id === otId ? { ...o, ...patch } : o)),
      }));
      notify('Planificación actualizada', 'ok');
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

  const addWorkPlanStep = useCallback(
    (otId: string, text: string, createdByRole: ActorRole) => {
      if (!text.trim()) return;
      const step: WorkPlanStep = {
        id: `wp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        text: text.trim(),
        done: false,
        createdByRole,
      };
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) =>
          o.id === otId ? { ...o, workPlan: [...(o.workPlan ?? []), step] } : o,
        ),
      }));
      notify(`Paso agregado por ${createdByRole === 'jefatura' ? 'Jefatura' : createdByRole === 'tecnico' ? 'Técnico' : 'Admin'}`, 'ok');
    },
    [notify],
  );

  const toggleWorkPlanStep = useCallback((otId: string, stepId: string) => {
    setDb((prev) => ({
      ...prev,
      workOrders: prev.workOrders.map((o) =>
        o.id === otId
          ? {
              ...o,
              workPlan: (o.workPlan ?? []).map((s) =>
                s.id === stepId ? { ...s, done: !s.done } : s,
              ),
            }
          : o,
      ),
    }));
  }, []);

  const removeWorkPlanStep = useCallback((otId: string, stepId: string) => {
    setDb((prev) => ({
      ...prev,
      workOrders: prev.workOrders.map((o) =>
        o.id === otId
          ? { ...o, workPlan: (o.workPlan ?? []).filter((s) => s.id !== stepId) }
          : o,
      ),
    }));
  }, []);

  const updateOtTechnicalParams = useCallback(
    (otId: string, params: TechParameterReading[]) => {
      setDb((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((o) =>
          o.id === otId ? { ...o, technicalParams: params } : o,
        ),
      }));
      notify('Parámetros de ficha de atención guardados', 'ok');
    },
    [notify],
  );

  const addSupplierInvoice = useCallback(
    (input: Omit<SupplierInvoice, 'id'>) => {
      const ot = db.workOrders.find((o) => o.id === input.workOrderId);
      const isCredit = input.paymentModality === 'credito';
      const count = isCredit ? Math.max(1, input.installmentsCount ?? 3) : undefined;
      const installments = isCredit
        ? input.installments && input.installments.length > 0
          ? input.installments
          : buildInstallments(input.fecha, input.total, count ?? 3, 0)
        : undefined;
      const si: SupplierInvoice = {
        ...input,
        id: `si-${Date.now()}`,
        buildingId: input.buildingId ?? ot?.buildingId,
        installmentsCount: count,
        installments,
      };
      setDb((prev) => ({
        ...prev,
        supplierInvoices: [si, ...prev.supplierInvoices],
      }));
      notify(
        isCredit
          ? `${input.folio} registrada a CRÉDITO (${count} cuotas) · enviada a Finanzas`
          : `${input.folio} imputada a ${ot?.code ?? 'OT'} · margen recalculado en vivo`,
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

  const toggleInstallmentPaid = useCallback(
    (invoiceId: string, installmentNumber: number) => {
      setDb((prev) => ({
        ...prev,
        supplierInvoices: prev.supplierInvoices.map((si) => {
          if (si.id !== invoiceId || !si.installments) return si;
          const nextInst = si.installments.map((inst) =>
            inst.number === installmentNumber
              ? { ...inst, paid: !inst.paid, paidDate: !inst.paid ? TODAY_ISO : undefined }
              : inst,
          );
          const allPaid = nextInst.every((i) => i.paid);
          return {
            ...si,
            installments: nextInst,
            estadoPago: allPaid ? 'pagada' : 'pendiente',
          };
        }),
      }));
    },
    [],
  );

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
        client: building?.client ?? 'Cliente',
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
          workOrderIds.includes(o.id)
            ? {
                ...o,
                facturada: true,
                correctiveStage: o.tipo === 'correctiva' ? 'facturada' : o.correctiveStage,
              }
            : o,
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
      workPlan?: WorkPlanStep[];
      technicalParams?: TechParameterReading[];
      diagnostico: string;
      trabajoRealizado: string;
      observaciones?: string;
      recibidoPor: string;
      cargoReceptor: string;
      firmaDataUrl: string | null;
      gastoDesc?: string;
      gastoNeto?: number;
      gastoModality?: PaymentModality;
      gastoCuotas?: number;
      gastoBoleta?: string;
      gastoTechId?: string;
      fotosAdded: number;
    }) => {
      const targetOt = db.workOrders.find((o) => o.id === payload.otId);
      setDb((prev) => {
        const neto = payload.gastoNeto ?? 0;
        const modality: PaymentModality = payload.gastoModality ?? 'contado';
        const total = Math.round(neto * 1.19);
        const cuotas = modality === 'credito' ? Math.max(1, payload.gastoCuotas ?? 3) : undefined;
        const extraInvoice: SupplierInvoice[] =
          payload.gastoDesc && neto > 0 && targetOt
            ? [
                {
                  id: `si-fd-${Date.now()}`,
                  tenantId: targetOt.tenantId,
                  buildingId: targetOt.buildingId,
                  workOrderId: targetOt.id,
                  purchasedByTechId: payload.gastoTechId ?? targetOt.techId,
                  tipo: 'boleta_terreno',
                  folio: `B-${Math.floor(10000 + Math.random() * 89999)}`,
                  proveedor: modality === 'credito' ? 'Compra a crédito en terreno' : 'Rendición en terreno',
                  rutProveedor: '77.000.123-4',
                  fecha: TODAY_ISO,
                  descripcion: payload.gastoDesc,
                  items: [payload.gastoDesc],
                  neto,
                  iva: total - neto,
                  total,
                  estadoPago: modality === 'contado' ? 'pagada' : 'pendiente',
                  origen: 'manual',
                  paymentModality: modality,
                  creditProvider: modality === 'credito' ? 'Tarjeta empresa / Crédito' : undefined,
                  installmentsCount: cuotas,
                  installments:
                    modality === 'credito'
                      ? buildInstallments(TODAY_ISO, total, cuotas ?? 3, 0)
                      : undefined,
                  receiptFileName: payload.gastoBoleta || `boleta-${targetOt.code.toLowerCase()}.jpg`,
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
                  workPlan: payload.workPlan ?? o.workPlan,
                  technicalParams: payload.technicalParams ?? o.technicalParams,
                  diagnostico: payload.diagnostico || o.diagnostico || 'Revisión ejecutada en terreno.',
                  trabajoRealizado: payload.trabajoRealizado || o.trabajoRealizado || o.desc,
                  observaciones: payload.observaciones?.trim() || o.observaciones || null,
                  recibidoPor: payload.recibidoPor || 'Cliente en sitio',
                  cargoReceptor: payload.cargoReceptor || 'Responsable de condominio',
                  firmaDataUrl: payload.firmaDataUrl,
                  fotos: o.fotos + payload.fotosAdded,
                  correctiveStage: o.tipo === 'correctiva' ? 'pendiente_facturar' : o.correctiveStage,
                }
              : o,
          ),
        };
      });
      notify(
        `${targetOt?.code ?? 'OT'} cerrada con ficha técnica y firma · lista para Corte Día 15`,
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
    activeRole,
    switchRole,
    activeTechId,
    setActiveTechId,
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
    addMercadoPublicoDoc,
    addAsset,
    addAssetChangeLog,
    createWorkOrder,
    createCorrectiveFromPreventive,
    updateOtStatus,
    updateCorrectiveStage,
    toggleSecretaryDelivery,
    rescheduleOt,
    updateOtSchedule,
    toggleChecklistItem,
    addWorkPlanStep,
    toggleWorkPlanStep,
    removeWorkPlanStep,
    updateOtTechnicalParams,
    addSupplierInvoice,
    toggleSupplierInvoicePaid,
    toggleInstallmentPaid,
    applyBudgetAdditional,
    createClientInvoiceFromOts,
    recordClientPayment,
    closeOtFromField,
    updateOtFieldProgress,
    createPortalRequest,
  };
}
