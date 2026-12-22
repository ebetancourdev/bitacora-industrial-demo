import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ExternalLink,
  FileUp,
  History,
  Landmark,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type {
  ActorRole,
  Asset,
  AssetCategory,
  AssetChangeLog,
  Building,
  ClientCategory,
  Database,
  MercadoPublicoDoc,
  UserRole,
} from '../types/domain';
import {
  ASSET_CATEGORY_LABEL,
  ASSET_SPEC_TEMPLATES,
  clientInvoiceBalance,
  clientInvoiceStatus,
  clientInvoiceTotal,
  clp,
  computeOtFinancials,
  derivedStatus,
  formatDateFull,
  formatDateShort,
  TODAY_ISO,
} from '../utils/format';
import {
  ClientCategoryBadge,
  ClientInvoiceBadge,
  MarginBadge,
  ModalShell,
  OtStatusBadge,
  OtTypeTag,
  TenantBadge,
} from './ui';

const ROLE_LABEL: Record<ActorRole, string> = {
  jefatura: 'Jefatura',
  admin: 'Administrador',
  tecnico: 'Técnico',
};

const MP_STATUS_LABEL = {
  en_preparacion: 'En preparación',
  postulada: 'Postulada',
  adjudicada: 'Adjudicada',
  en_ejecucion: 'En ejecución',
  cerrada: 'Cerrada',
};

export function BuildingsView({
  db,
  activeTenantId,
  activeRole = 'jefatura',
  activeTechId,
  selectedBuildingId,
  setSelectedBuildingId,
  onOpenOt,
  onAddBuilding,
  onAddMercadoPublicoDoc,
  onAddAsset,
  onAddAssetChangeLog,
}: {
  db: Database;
  activeTenantId: string;
  activeRole?: UserRole;
  activeTechId?: string;
  selectedBuildingId: string | null;
  setSelectedBuildingId: (id: string | null) => void;
  onOpenOt: (id: string) => void;
  onAddBuilding: (b: Omit<Building, 'id'>) => void;
  onAddMercadoPublicoDoc: (buildingId: string, doc: Omit<MercadoPublicoDoc, 'id'>) => void;
  onAddAsset: (asset: Omit<Asset, 'id' | 'changeHistory'> & { initialNote?: string }) => void;
  onAddAssetChangeLog: (assetId: string, entry: Omit<AssetChangeLog, 'id'>) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const isTech = activeRole === 'tecnico';
  const activeTech = activeTechId ? db.technicians.find((t) => t.id === activeTechId) : undefined;
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'todos' | ClientCategory>('todos');
  const [tab, setTab] = useState<'bitacora' | 'activos' | 'licitacion' | 'contrato' | 'facturas'>(
    isTech ? 'activos' : 'bitacora',
  );
  const [createOpen, setCreateOpen] = useState(false);

  // Create Client state
  const [bCat, setBCat] = useState<ClientCategory>('condominio');
  const [bName, setBName] = useState('');
  const [bClient, setBClient] = useState('');
  const [bComuna, setBComuna] = useState('Santiago');
  const [bTenant, setBTenant] = useState(db.tenants[0]?.id ?? 't-hvac');
  const [bMonto, setBMonto] = useState('2800000');
  const [mpId, setMpId] = useState('');
  const [mpOrg, setMpOrg] = useState('');
  const [mpOferta, setMpOferta] = useState('18500000');
  const [mpUrl, setMpUrl] = useState('https://www.mercadopublico.cl/');

  // Upload MP Doc state
  const [docName, setDocName] = useState('');
  const [docCat, setDocCat] = useState<MercadoPublicoDoc['category']>('anexo');

  // Asset Technical Sheet & Create Asset state
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [assetCreateOpen, setAssetCreateOpen] = useState(false);
  const [aName, setAName] = useState('');
  const [aCat, setACat] = useState<AssetCategory>('bomba');
  const [aLoc, setALoc] = useState('');
  const [aBrand, setABrand] = useState('');
  const [aModel, setAModel] = useState('');
  const [aSerial, setASerial] = useState('');
  const [aRole, setARole] = useState<ActorRole>(isTech ? 'tecnico' : 'jefatura');
  const [aBy, setABy] = useState(isTech && activeTech ? activeTech.name : 'Camila Torres');
  const [aSpecs, setASpecs] = useState<Record<string, string>>({});
  const [aNote, setANote] = useState('');

  // Add change log entry inside Asset sheet
  const [chgDesc, setChgDesc] = useState('');
  const [chgBy, setChgBy] = useState(activeTech?.name ?? 'Pedro Muñoz');
  const [chgRole, setChgRole] = useState<ActorRole>('tecnico');

  useEffect(() => {
    if (isTech) {
      setARole('tecnico');
      setABy(activeTech?.name ?? 'Técnico');
      setChgBy(activeTech?.name ?? 'Técnico');
      setChgRole('tecnico');
    } else {
      setARole('jefatura');
      setABy('Camila Torres');
    }
  }, [isTech, activeTech?.name]);

  const buildings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.buildings
      .filter((b) => (isHolding ? true : b.tenantId === activeTenantId))
      .filter((b) => (catFilter === 'todos' ? true : b.clientCategory === catFilter))
      .filter(
        (b) =>
          !q ||
          b.name.toLowerCase().includes(q) ||
          b.client.toLowerCase().includes(q) ||
          b.comuna.toLowerCase().includes(q) ||
          (b.mercadoPublico?.idLicitacion.toLowerCase().includes(q) ?? false),
      );
  }, [db.buildings, activeTenantId, isHolding, catFilter, query]);

  const counts = useMemo(() => {
    const scoped = db.buildings.filter((b) => (isHolding ? true : b.tenantId === activeTenantId));
    return {
      todos: scoped.length,
      condo: scoped.filter((b) => b.clientCategory === 'condominio').length,
      mp: scoped.filter((b) => b.clientCategory === 'mercado_publico').length,
    };
  }, [db.buildings, activeTenantId, isHolding]);

  const selected = selectedBuildingId
    ? db.buildings.find(
        (b) => b.id === selectedBuildingId && (isHolding || b.tenantId === activeTenantId),
      ) ?? null
    : null;

  const selectedAsset = selectedAssetId
    ? db.assets.find((a) => a.id === selectedAssetId) ?? null
    : null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName.trim() || !bClient.trim()) return;
    onAddBuilding({
      tenantId: isHolding ? bTenant : activeTenantId,
      name: bName.trim(),
      client: bClient.trim(),
      comuna: bComuna.trim(),
      type: bCat === 'mercado_publico' ? 'oficina' : 'torre',
      clientCategory: bCat,
      mercadoPublico:
        bCat === 'mercado_publico'
          ? {
              idLicitacion: mpId.trim() || 'PEND-2026',
              organismo: mpOrg.trim() || bClient.trim(),
              montoOferta: Number(mpOferta) || 0,
              portalUrl: mpUrl.trim() || 'https://www.mercadopublico.cl/',
              estadoPostulacion: 'postulada',
              fechaPostulacion: TODAY_ISO,
              documentos: [],
            }
          : undefined,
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
    setMpId('');
    setMpOrg('');
    setCreateOpen(false);
  };

  const handleCreateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !aName.trim()) return;
    const cleanSpecs: Record<string, string> = {};
    for (const [k, v] of Object.entries(aSpecs)) {
      if (v.trim()) cleanSpecs[k] = v.trim();
    }
    onAddAsset({
      tenantId: selected.tenantId,
      buildingId: selected.id,
      name: aName.trim(),
      system: ASSET_CATEGORY_LABEL[aCat],
      category: aCat,
      location: aLoc.trim() || 'Sala técnica',
      brand: aBrand.trim() || 'Sin especificar',
      model: aModel.trim() || '—',
      serialNumber: aSerial.trim() || '—',
      specs: cleanSpecs,
      createdBy: aBy.trim() || ROLE_LABEL[aRole],
      createdByRole: aRole,
      norma: aCat === 'caldera' ? 'DS 10' : aCat === 'tablero' ? 'SEC TE1' : 'DS 594',
      criticity: 'Alta',
      lastService: TODAY_ISO,
      nextService: '2027-01-22',
      status: 'ok',
      initialNote: aNote.trim() || undefined,
    });
    setAName('');
    setALoc('');
    setABrand('');
    setAModel('');
    setASerial('');
    setASpecs({});
    setANote('');
    setAssetCreateOpen(false);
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
          Volver a Condominios y Mercado Público
        </button>

        <div className="card-work p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <ClientCategoryBadge category={selected.clientCategory} />
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#6D6A63] font-bold">
                {selected.client}
              </span>
              {tenant && <TenantBadge name={tenant.shortName} accent={tenant.accent} />}
            </div>
            <h1 className="font-serif-editorial text-3xl font-medium mt-1.5">
              {selected.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6D6A63] mt-1">
              <MapPin className="w-3.5 h-3.5" />
              {selected.comuna} · {assets.length} equipos en inventario
              {!isTech && (
                <>
                  {' '}· Mensualidad{' '}
                  <span className="font-mono-num font-semibold text-[#17191C]">
                    {clp(selected.contract.montoMensual)}/mes
                  </span>
                </>
              )}
            </div>
          </div>
          {!isTech && (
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
          )}
        </div>

        {/* Highlight Banner for Mercado Público */}
        {!isTech && selected.clientCategory === 'mercado_publico' && selected.mercadoPublico && (
          <div className="rounded-2xl border border-[#BFD3EA] bg-[#EEF4FA] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Landmark className="w-4 h-4 text-[#1E4B7A]" />
                <span className="text-xs font-bold uppercase tracking-[0.1em] text-[#1E4B7A]">
                  Licitación Mercado Público · {selected.mercadoPublico.idLicitacion}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white text-[10.5px] font-bold text-[#1E4B7A] border border-[#BFD3EA]">
                  {MP_STATUS_LABEL[selected.mercadoPublico.estadoPostulacion]}
                </span>
              </div>
              <div className="text-sm font-semibold text-[#17191C]">
                {selected.mercadoPublico.organismo} · Oferta:{' '}
                <span className="font-mono-num text-[#1E4B7A]">
                  {clp(selected.mercadoPublico.montoOferta)}
                </span>
                {selected.mercadoPublico.ordenCompra && (
                  <span className="ml-2 text-xs text-[#4B5563] font-normal">
                    · OC: <strong className="font-mono-num">{selected.mercadoPublico.ordenCompra}</strong>
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={selected.mercadoPublico.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E4B7A] text-white text-xs font-semibold hover:brightness-110"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Abrir en Mercado Público
              </a>
              <button
                onClick={() => setTab('licitacion')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#BFD3EA] text-[#1E4B7A] text-xs font-semibold cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5" /> Docs ({selected.mercadoPublico.documentos.length})
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-2 border-b border-[#E2DBD0] overflow-x-auto">
          {[
            ['activos', `Inventario Técnico (${assets.length})`],
            ['bitacora', `Bitácora (${ots.length})`],
            ...(!isTech && selected.clientCategory === 'mercado_publico'
              ? [['licitacion', `Postulación MP (${selected.mercadoPublico?.documentos.length ?? 0})`]]
              : []),
            ...(!isTech ? [['contrato', 'Contrato & SLA'], ['facturas', `Facturas (${invoices.length})`]] : []),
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
                    {!isTech && (
                      <>
                        <span className="font-mono-num">Costo {clp(fin.costoTotal)}</span>
                        <span className="font-mono-num text-[#1A7F5A] font-semibold">
                          Beneficio {clp(fin.beneficioNeto)}
                        </span>
                        <MarginBadge margin={fin.margenPct} target={fin.metaMargenPct} />
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'activos' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif-editorial text-xl font-medium">
                  Fichas técnicas e historial de equipos
                </h3>
                <p className="text-xs text-[#6D6A63]">
                  Haz clic en un equipo para ver su ficha completa (bombas, válvulas, tableros, etc.) e historial de cambios. Pueden crear ítems técnicos, jefatura o administrador.
                </p>
              </div>
              <button
                onClick={() => setAssetCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Nuevo equipo / ítem
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {assets.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedAssetId(a.id)}
                  className="text-left card-work card-work-hover p-5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#EFECE4] text-[#4B5563] text-[10px] font-bold uppercase tracking-[0.06em]">
                      {ASSET_CATEGORY_LABEL[a.category ?? 'otro']}
                    </span>
                    <span className="text-[10.5px] text-[#6D6A63] font-medium">
                      Creado por {ROLE_LABEL[a.createdByRole ?? 'jefatura']}
                    </span>
                  </div>
                  <div className="font-semibold text-base text-[#17191C]">{a.name}</div>
                  <div className="text-xs text-[#6D6A63] mt-0.5">
                    {a.brand ?? '—'} · Modelo {a.model ?? '—'} · {a.location ?? 'Sala técnica'}
                  </div>
                  <div className="mt-3 pt-3 border-t border-[#ECE7DC] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[#1E334A] font-semibold">
                      <History className="w-3.5 h-3.5" />
                      {a.changeHistory?.length ?? 0} cambio(s) en historial
                    </span>
                    <span className="text-[#B85A28] font-semibold">Ver ficha técnica →</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'licitacion' && selected.mercadoPublico && (
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 card-work p-6 space-y-4">
              <h3 className="font-serif-editorial text-xl font-medium">
                Datos de la postulación
              </h3>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between p-2.5 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">ID Licitación</dt>
                  <dd className="font-mono-num font-bold text-[#1E4B7A]">{selected.mercadoPublico.idLicitacion}</dd>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">Organismo</dt>
                  <dd className="font-semibold text-right">{selected.mercadoPublico.organismo}</dd>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">Monto oferta</dt>
                  <dd className="font-mono-num font-bold text-[#1A7F5A]">{clp(selected.mercadoPublico.montoOferta)}</dd>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">Fecha postulación</dt>
                  <dd className="font-mono-num">{formatDateShort(selected.mercadoPublico.fechaPostulacion)}</dd>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-[#FAF8F3]">
                  <dt className="text-[#6D6A63]">Estado</dt>
                  <dd className="font-semibold">{MP_STATUS_LABEL[selected.mercadoPublico.estadoPostulacion]}</dd>
                </div>
                {selected.mercadoPublico.ordenCompra && (
                  <div className="flex justify-between p-2.5 rounded-lg bg-[#FAF8F3]">
                    <dt className="text-[#6D6A63]">Orden de Compra</dt>
                    <dd className="font-mono-num font-bold">{selected.mercadoPublico.ordenCompra}</dd>
                  </div>
                )}
              </dl>
              <a
                href={selected.mercadoPublico.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1E4B7A] text-white text-xs font-semibold hover:brightness-110"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Ir a ficha en Mercado Público
              </a>
            </div>

            <div className="lg:col-span-7 card-work p-6 space-y-4">
              <h3 className="font-serif-editorial text-xl font-medium">
                Documentos de la postulación
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!docName.trim()) return;
                  onAddMercadoPublicoDoc(selected.id, {
                    name: docName.trim(),
                    category: docCat,
                    uploadedAt: TODAY_ISO,
                    sizeLabel: '1.2 MB',
                  });
                  setDocName('');
                }}
                className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DBD0] grid sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-5">
                  <label className="block text-[10.5px] font-bold uppercase text-[#6D6A63] mb-1">
                    Archivo / nombre documento
                  </label>
                  <input
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    placeholder="Ej: Anexo_Tecnico_2026.pdf"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[10.5px] font-bold uppercase text-[#6D6A63] mb-1">
                    Categoría
                  </label>
                  <select
                    value={docCat}
                    onChange={(e) => setDocCat(e.target.value as MercadoPublicoDoc['category'])}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs"
                  >
                    <option value="bases">Bases de licitación</option>
                    <option value="oferta">Oferta económica</option>
                    <option value="anexo">Anexo técnico</option>
                    <option value="oc">Orden de Compra</option>
                    <option value="resolucion">Resolución adjudicación</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer"
                >
                  <FileUp className="w-3.5 h-3.5" /> Subir doc
                </button>
              </form>

              <div className="divide-y divide-[#ECE7DC] rounded-xl border border-[#E2DBD0] overflow-hidden">
                {selected.mercadoPublico.documentos.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#6D6A63]">
                    Sin documentos cargados todavía.
                  </div>
                ) : (
                  selected.mercadoPublico.documentos.map((d) => (
                    <div key={d.id} className="px-4 py-3 bg-white flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{d.name}</div>
                        <div className="text-[11px] text-[#6D6A63] uppercase">
                          {d.category} · {formatDateShort(d.uploadedAt)} · {d.sizeLabel ?? 'PDF'}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-[#E8F0F8] text-[#1E4B7A] font-semibold">
                        Guardado
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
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
                Balance consolidado del cliente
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
                  <span>Beneficio neto</span>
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
                    <td className="py-3 px-4 text-right font-mono-num">{clp(clientInvoiceTotal(inv))}</td>
                    <td className="py-3 px-4 text-right font-mono-num font-bold">{clp(clientInvoiceBalance(inv))}</td>
                    <td className="py-3 px-4">
                      <ClientInvoiceBadge status={clientInvoiceStatus(inv)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal Ficha Técnica Completa de Equipo */}
        <ModalShell
          open={selectedAsset !== null}
          onClose={() => setSelectedAssetId(null)}
          wide
          title={selectedAsset?.name ?? 'Ficha técnica'}
          subtitle={
            selectedAsset
              ? `${ASSET_CATEGORY_LABEL[selectedAsset.category]} · ${selectedAsset.brand ?? ''} ${selectedAsset.model ?? ''} · Serie: ${selectedAsset.serialNumber ?? '—'}`
              : undefined
          }
          icon={<Wrench className="w-5 h-5 text-[#B85A28]" />}
        >
          {selectedAsset && (
            <div className="p-6 space-y-5">
              <div className="grid sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
                  <div className="text-[#6D6A63]">Ubicación</div>
                  <div className="font-semibold mt-0.5">{selectedAsset.location ?? 'Sala técnica'}</div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
                  <div className="text-[#6D6A63]">Marca / Modelo</div>
                  <div className="font-semibold mt-0.5">
                    {selectedAsset.brand ?? '—'} · {selectedAsset.model ?? '—'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
                  <div className="text-[#6D6A63]">N° Serie / Normativa</div>
                  <div className="font-mono-num font-semibold mt-0.5">
                    {selectedAsset.serialNumber ?? '—'} · {selectedAsset.norma}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-white border border-[#E2DBD0]">
                  <div className="text-[#6D6A63]">Creado por</div>
                  <div className="font-semibold mt-0.5">
                    {selectedAsset.createdBy} ({ROLE_LABEL[selectedAsset.createdByRole]})
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#6D6A63] mb-2">
                  Especificaciones técnicas
                </h4>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {Object.entries(selectedAsset.specs ?? {}).map(([k, v]) => (
                    <div key={k} className="px-3 py-2.5 rounded-lg bg-white border border-[#ECE7DC] text-xs">
                      <div className="text-[#6D6A63] text-[10.5px]">{k}</div>
                      <div className="font-mono-num font-bold text-[#17191C] mt-0.5">{v}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#6D6A63] mb-2">
                  Historial de cambios y mantenciones
                </h4>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chgDesc.trim()) return;
                    onAddAssetChangeLog(selectedAsset.id, {
                      date: TODAY_ISO,
                      description: chgDesc.trim(),
                      by: chgBy.trim() || ROLE_LABEL[chgRole],
                      role: chgRole,
                    });
                    setChgDesc('');
                  }}
                  className="mb-3 p-3.5 rounded-xl bg-white border border-[#E2DBD0] grid sm:grid-cols-12 gap-2 items-end"
                >
                  <div className="sm:col-span-6">
                    <label className="block text-[10px] font-bold uppercase text-[#6D6A63] mb-1">
                      Registrar cambio o repuesto
                    </label>
                    <input
                      value={chgDesc}
                      onChange={(e) => setChgDesc(e.target.value)}
                      placeholder="Ej: Cambio sello mecánico y alineación de eje"
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] text-xs"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] font-bold uppercase text-[#6D6A63] mb-1">
                      Registrado por (rol)
                    </label>
                    <select
                      value={chgRole}
                      onChange={(e) => setChgRole(e.target.value as ActorRole)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] text-xs"
                    >
                      <option value="tecnico">Técnico</option>
                      <option value="jefatura">Jefatura</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="sm:col-span-3 py-2 rounded-lg bg-[#1A7F5A] text-white text-xs font-semibold cursor-pointer"
                  >
                    + Agregar al historial
                  </button>
                </form>

                <div className="space-y-2">
                  {(selectedAsset.changeHistory ?? []).map((h) => (
                    <div key={h.id} className="p-3 rounded-xl bg-white border border-[#ECE7DC] text-xs flex justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[#17191C]">{h.description}</div>
                        <div className="text-[11px] text-[#6D6A63] mt-0.5">
                          {h.by} ({ROLE_LABEL[h.role]}) {h.otCode ? `· ${h.otCode}` : ''}
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] text-[#6D6A63] whitespace-nowrap">
                        {formatDateShort(h.date)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </ModalShell>

        {/* Modal Crear Nuevo Equipo / Ítem */}
        <ModalShell
          open={assetCreateOpen}
          onClose={() => setAssetCreateOpen(false)}
          wide
          title={`Agregar equipo al inventario · ${selected.name}`}
          subtitle="Ficha técnica adaptable por tipo de equipo (creable por Técnico, Jefatura o Admin)"
          icon={<Plus className="w-5 h-5 text-[#B85A28]" />}
        >
          <form onSubmit={handleCreateAsset} className="p-5 space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Nombre del equipo / ítem</label>
                <input
                  required
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  placeholder="Ej: Bomba impulsora N°1 agua potable"
                  className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tipo / Categoría</label>
                <select
                  value={aCat}
                  onChange={(e) => {
                    setACat(e.target.value as AssetCategory);
                    setASpecs({});
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
                >
                  {Object.entries(ASSET_CATEGORY_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>{l}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Marca</label>
                <input value={aBrand} onChange={(e) => setABrand(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Modelo</label>
                <input value={aModel} onChange={(e) => setAModel(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">N° Serie</label>
                <input value={aSerial} onChange={(e) => setASerial(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs font-mono-num" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Ubicación</label>
                <input value={aLoc} onChange={(e) => setALoc(e.target.value)} placeholder="Subterráneo -2" className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#6D6A63] mb-2">
                Parámetros técnicos para {ASSET_CATEGORY_LABEL[aCat]}
              </div>
              <div className="grid sm:grid-cols-3 gap-2.5">
                {ASSET_SPEC_TEMPLATES[aCat].map((field) => (
                  <div key={field}>
                    <label className="block text-[10.5px] text-[#6D6A63] mb-0.5">{field}</label>
                    <input
                      value={aSpecs[field] ?? ''}
                      onChange={(e) => setASpecs((prev) => ({ ...prev, [field]: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Rol que crea la ficha</label>
                <select value={aRole} onChange={(e) => setARole(e.target.value as ActorRole)} className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs">
                  <option value="jefatura">Jefatura</option>
                  <option value="admin">Administrador</option>
                  <option value="tecnico">Técnico en terreno</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Responsable</label>
                <input value={aBy} onChange={(e) => setABy(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nota inicial historial</label>
                <input value={aNote} onChange={(e) => setANote(e.target.value)} placeholder="Instalación / levantamiento" className="w-full px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-xs" />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setAssetCreateOpen(false)} className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer">
                Cancelar
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer">
                Guardar ficha técnica
              </button>
            </div>
          </form>
        </ModalShell>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#B85A28]">
            Portafolio Diferenciado + Inventario Técnico
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium mt-1">
            Condominios y <span className="italic text-[#B85A28]">Mercado Público</span>
          </h1>
          <p className="text-xs text-[#6D6A63] mt-1">
            Gestiona contratos de condominios, postulaciones/documentos de Mercado Público y fichas técnicas de equipos por cliente.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6D6A63] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar cliente o ID licitación…"
              className="w-56 pl-8 pr-3 py-2 rounded-lg bg-white border border-[#E2DBD0] text-xs outline-none focus:border-[#B85A28]"
            />
          </div>
          {!isTech && (
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Nuevo cliente
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { k: 'todos', l: `Todos (${counts.todos})` },
          { k: 'condominio', l: `Condominios (${counts.condo})` },
          { k: 'mercado_publico', l: `Mercado Público (${counts.mp})` },
        ].map((item) => (
          <button
            key={item.k}
            onClick={() => setCatFilter(item.k as typeof catFilter)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              catFilter === item.k
                ? 'bg-[#17191C] text-white border-[#17191C]'
                : 'bg-white text-[#5B6472] border-[#E2DBD0] hover:border-[#B85A28]'
            }`}
          >
            {item.l}
          </button>
        ))}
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
          const isMp = b.clientCategory === 'mercado_publico';
          return (
            <button
              key={b.id}
              onClick={() => {
                setSelectedBuildingId(b.id);
                setTab(
                  isTech
                    ? 'activos'
                    : activeRole === 'finanzas'
                      ? isMp
                        ? 'licitacion'
                        : 'facturas'
                      : isMp
                        ? 'licitacion'
                        : 'bitacora',
                );
              }}
              className="text-left card-work card-work-hover p-5 flex flex-col justify-between cursor-pointer"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      isMp ? 'bg-[#E8F0F8] text-[#1E4B7A]' : 'bg-[#EFECE4] text-[#5C4B38]'
                    }`}
                  >
                    {isMp ? <Landmark className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                  </div>
                  <ClientCategoryBadge category={b.clientCategory} />
                </div>
                <h3 className="font-serif-editorial text-xl font-medium text-[#17191C]">
                  {b.name}
                </h3>
                <div className="text-xs text-[#6D6A63] mt-0.5">{b.client}</div>
                <div className="text-[11px] text-[#8E8B83] mt-0.5">{b.comuna}</div>
                {!isTech && isMp && b.mercadoPublico && (
                  <div className="mt-2.5 p-2 rounded-lg bg-[#EEF4FA] border border-[#D4E3F3] text-[11px] text-[#1E4B7A]">
                    <div className="font-mono-num font-bold">
                      ID {b.mercadoPublico.idLicitacion} · Oferta {clp(b.mercadoPublico.montoOferta)}
                    </div>
                    <div>{b.mercadoPublico.documentos.length} docs adjuntos · {MP_STATUS_LABEL[b.mercadoPublico.estadoPostulacion]}</div>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-3 border-t border-[#ECE7DC] flex items-center justify-between text-xs">
                <span className="text-[#6D6A63]">
                  {assets.length} equipos · {ots.length} OTs
                </span>
                {isTech ? (
                  <span className="text-[#B85A28] font-semibold">Ver inventario →</span>
                ) : (
                  <div className="flex items-center gap-2">
                    {tenant && isHolding && <MarginBadge margin={mg} target={tenant.metaMargenPct} />}
                    <span className="font-mono-num font-semibold text-[#1E334A]">
                      {clp(b.contract.montoMensual)}
                    </span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <ModalShell
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Registrar nuevo cliente"
        subtitle="Elige entre Condominio o licitación de Mercado Público"
        icon={<Building2 className="w-5 h-5 text-[#B85A28]" />}
      >
        <form onSubmit={handleCreate} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { k: 'condominio', l: 'Condominio' },
                { k: 'mercado_publico', l: 'Mercado Público' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.k}
                type="button"
                onClick={() => setBCat(opt.k)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                  bCat === opt.k
                    ? opt.k === 'mercado_publico'
                      ? 'bg-[#1E4B7A] text-white border-[#1E4B7A]'
                      : 'bg-[#17191C] text-white border-[#17191C]'
                    : 'bg-white text-[#5B6472] border-[#E2DBD0]'
                }`}
              >
                {opt.l}
              </button>
            ))}
          </div>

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
            <label className="block text-xs font-semibold mb-1">
              {bCat === 'mercado_publico' ? 'Nombre del proyecto / establecimiento' : 'Nombre del condominio'}
            </label>
            <input
              required
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder={bCat === 'mercado_publico' ? 'Ej: Liceo Bicentenario (MP)' : 'Ej: Condominio Los Robles'}
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              {bCat === 'mercado_publico' ? 'Organismo mandante' : 'Comunidad / Administradora'}
            </label>
            <input
              required
              value={bClient}
              onChange={(e) => setBClient(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm"
            />
          </div>

          {bCat === 'mercado_publico' && (
            <div className="p-3.5 rounded-xl bg-[#EEF4FA] border border-[#BFD3EA] space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#1E4B7A]">
                Datos de postulación Mercado Público
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10.5px] font-semibold mb-0.5">ID Licitación</label>
                  <input value={mpId} onChange={(e) => setMpId(e.target.value)} placeholder="2148-45-LP26" className="w-full px-2.5 py-1.5 rounded-lg border border-[#BFD3EA] bg-white text-xs font-mono-num" />
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold mb-0.5">Monto oferta (CLP)</label>
                  <input type="number" value={mpOferta} onChange={(e) => setMpOferta(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#BFD3EA] bg-white text-xs font-mono-num" />
                </div>
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold mb-0.5">Link Mercado Público</label>
                <input value={mpUrl} onChange={(e) => setMpUrl(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-[#BFD3EA] bg-white text-xs" />
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold mb-0.5">Unidad / Organismo</label>
                <input value={mpOrg} onChange={(e) => setMpOrg(e.target.value)} placeholder="Dirección de Salud / Educación" className="w-full px-2.5 py-1.5 rounded-lg border border-[#BFD3EA] bg-white text-xs" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Comuna / ciudad</label>
              <input value={bComuna} onChange={(e) => setBComuna(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mensualidad neta (CLP)</label>
              <input type="number" value={bMonto} onChange={(e) => setBMonto(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-white text-sm font-mono-num" />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-lg border border-[#E2DBD0] bg-white text-xs font-semibold cursor-pointer">
              Cancelar
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#B85A28] text-white text-xs font-semibold cursor-pointer">
              Crear cliente
            </button>
          </div>
        </form>
      </ModalShell>
    </div>
  );
}
