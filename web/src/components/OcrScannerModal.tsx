import React, { useEffect, useState } from 'react';
import { CheckCircle2, ScanLine, Sparkles, Upload } from 'lucide-react';
import type { Database, OcrSample, SupplierDocType, SupplierInvoice } from '../types/domain';
import { clp } from '../utils/format';
import { ModalShell } from './ui';

export function OcrScannerPanel({
  db,
  activeTenantId = 'holding',
  initialOtId,
  onConfirm,
}: {
  db: Database;
  activeTenantId?: string;
  initialOtId: string | null;
  onConfirm: (invoice: Omit<SupplierInvoice, 'id'>) => void;
}) {
  const isHolding = activeTenantId === 'holding';
  const scopedOts = isHolding
    ? db.workOrders
    : db.workOrders.filter((o) => o.tenantId === activeTenantId);
  const [selectedSampleId, setSelectedSampleId] = useState(db.ocrSamples[0]?.id ?? '');
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [extracted, setExtracted] = useState(false);

  // Editable extracted fields
  const fallbackOtId =
    initialOtId ||
    scopedOts.find((o) => o.id === db.ocrSamples[0]?.suggestedWorkOrderId)?.id ||
    scopedOts[0]?.id ||
    db.workOrders[0]?.id;
  const [targetOtId, setTargetOtId] = useState(fallbackOtId);
  const [tipo, setTipo] = useState<SupplierDocType>('factura_compra');
  const [folio, setFolio] = useState('');
  const [proveedor, setProveedor] = useState('');
  const [rut, setRut] = useState('');
  const [desc, setDesc] = useState('');
  const [neto, setNeto] = useState(0);
  const [confianza, setConfianza] = useState(97);

  useEffect(() => {
    if (initialOtId) {
      setTargetOtId(initialOtId);
    } else if (!scopedOts.some((o) => o.id === targetOtId) && scopedOts[0]) {
      setTargetOtId(scopedOts[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOtId, activeTenantId]);

  const sample: OcrSample | undefined = db.ocrSamples.find((s) => s.id === selectedSampleId);
  const previewSrc = customImageUrl ?? sample?.imageUrl ?? '/images/sample-invoice-cl.svg';

  const runScan = (s?: OcrSample) => {
    const src = s ?? sample;
    setScanning(true);
    setExtracted(false);
    setTimeout(() => {
      setScanning(false);
      setExtracted(true);
      if (src) {
        setTipo(src.tipo);
        setFolio(src.folio);
        setProveedor(src.proveedor);
        setRut(src.rutProveedor);
        setDesc(src.descripcion);
        setNeto(src.neto);
        setConfianza(src.confianza);
        if (!initialOtId) {
          const match = scopedOts.find((o) => o.id === src.suggestedWorkOrderId);
          setTargetOtId(match ? match.id : scopedOts[0]?.id ?? src.suggestedWorkOrderId);
        }
      }
    }, 950);
  };

  useEffect(() => {
    if (sample) runScan(sample);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomImageUrl(url);
    runScan({
      id: 'custom',
      label: file.name,
      imageUrl: url,
      suggestedTenantId: db.tenants[0].id,
      suggestedWorkOrderId: targetOtId,
      tipo: 'factura_compra',
      folio: `F-${Math.floor(40000 + Math.random() * 50000)}`,
      proveedor: 'Proveedor detectado por IA',
      rutProveedor: '76.512.890-4',
      fecha: '2026-12-22',
      descripcion: `Documento procesado: ${file.name.replace(/\.[^.]+$/, '')}`,
      items: ['Ítems extraídos desde imagen adjunta'],
      neto: 245000,
      confianza: 94,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ot = db.workOrders.find((o) => o.id === targetOtId);
    if (!ot || !neto) return;
    onConfirm({
      tenantId: ot.tenantId,
      workOrderId: ot.id,
      tipo,
      folio: folio || 'F-0001',
      proveedor: proveedor || 'Proveedor industrial',
      rutProveedor: rut || '76.000.000-0',
      fecha: '2026-12-22',
      descripcion: desc || 'Repuestos e insumos imputados por OCR IA',
      items: [desc || 'Ítem extraído OCR'],
      neto,
      iva: Math.round(neto * 0.19),
      total: Math.round(neto * 1.19),
      estadoPago: 'pendiente',
      origen: 'ocr_ia',
      paymentModality: 'contado',
      buildingId: ot.buildingId,
      receiptFileName: `${folio || 'F-0001'}.pdf`,
      imageUrl: previewSrc,
    });
  };

  return (
    <div className="space-y-5">
      {/* Sample Selector */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6D6A63] mr-1">
          Facturas de ejemplo:
        </span>
        {db.ocrSamples.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setCustomImageUrl(null);
              setSelectedSampleId(s.id);
              runScan(s);
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
              !customImageUrl && selectedSampleId === s.id
                ? 'bg-[#17191C] text-white border-[#17191C]'
                : 'bg-white text-[#5B6472] border-[#E2DBD0] hover:border-[#B85A28]'
            }`}
          >
            {s.label}
          </button>
        ))}
        <label className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-dashed border-[#B85A28] bg-[#F9ECE5] text-[#B85A28] text-xs font-semibold cursor-pointer hover:bg-[#F4DFD3] transition">
          <Upload className="w-3.5 h-3.5" /> Subir imagen / foto
          <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </label>
      </div>

      <div className="grid md:grid-cols-12 gap-5 items-start">
        {/* Left: Document Preview with live laser sweep */}
        <div className="md:col-span-5 relative rounded-2xl overflow-hidden border border-[#E2DBD0] bg-[#1C1F24]">
          <img
            src={previewSrc}
            alt="Factura para lectura OCR"
            className="w-full h-auto block object-contain max-h-[460px] mx-auto"
          />
          {scanning && (
            <div className="absolute inset-0 bg-[#B85A28]/12 pointer-events-none">
              <div className="absolute left-0 right-0 h-1 bg-[#E29362] shadow-[0_0_20px_4px_rgba(226,147,98,0.85)] animate-scan" />
              <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-lg bg-[#111315]/90 text-[#F5F2EB] text-xs font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#E29362] animate-pulse" />
                Analizando RUT, folio, ítems, neto e IVA…
              </div>
            </div>
          )}
          {!scanning && extracted && (
            <div className="bg-[#15181C] px-3.5 py-2 flex items-center justify-between text-[11px] border-t border-white/10">
              <span className="text-[#9B9890]">Documento analizado</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1A7F5A] text-white font-bold">
                <CheckCircle2 className="w-3 h-3" />
                Confianza {confianza}%
              </span>
            </div>
          )}
        </div>

        {/* Right: Extracted Editable Form */}
        <form
          onSubmit={handleSubmit}
          className="md:col-span-7 rounded-2xl border border-[#E2DBD0] bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#ECE7DC]">
            <div className="flex items-center gap-2">
              <ScanLine className="w-4 h-4 text-[#B85A28]" />
              <h3 className="font-semibold text-sm">Datos extraídos por IA (editables)</h3>
            </div>
            <span className="text-[11px] text-[#1A7F5A] font-semibold">
              {scanning ? 'Procesando…' : 'Listo para imputar'}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Imputar a Orden de Trabajo</label>
            <select
              value={targetOtId}
              onChange={(e) => setTargetOtId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] bg-[#FAF8F3] text-sm font-medium"
            >
              {scopedOts.map((o) => {
                const t = db.tenants.find((x) => x.id === o.tenantId);
                return (
                  <option key={o.id} value={o.id}>
                    {o.code} · {isHolding && t ? `[${t.shortName}] ` : ''}{o.title}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Folio detectado</label>
              <input
                value={folio}
                onChange={(e) => setFolio(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">RUT proveedor</label>
              <input
                value={rut}
                onChange={(e) => setRut(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] text-sm font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Proveedor</label>
              <input
                value={proveedor}
                onChange={(e) => setProveedor(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tipo documento</label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value as SupplierDocType)}
                className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] text-sm"
              >
                <option value="factura_compra">Factura de compra</option>
                <option value="subcontrato">Subcontrato / tercero</option>
                <option value="boleta_terreno">Boleta en terreno</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Detalle / ítems extraídos</label>
            <input
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2DBD0] text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-[#FAF8F3] border border-[#E2DBD0]">
            <div>
              <label className="block text-[10.5px] uppercase font-bold text-[#6D6A63] mb-1">
                Monto Neto
              </label>
              <input
                type="number"
                value={neto}
                onChange={(e) => setNeto(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded border border-[#E2DBD0] bg-white text-sm font-mono-num font-bold"
              />
            </div>
            <div>
              <div className="text-[10.5px] uppercase font-bold text-[#6D6A63] mb-1">IVA 19%</div>
              <div className="py-1.5 text-sm font-mono-num text-[#5B6472]">
                {clp(Math.round(neto * 0.19))}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] uppercase font-bold text-[#6D6A63] mb-1">Total</div>
              <div className="py-1.5 text-sm font-mono-num font-bold text-[#B85A28]">
                {clp(Math.round(neto * 1.19))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={scanning || neto <= 0}
            className="w-full py-3 rounded-xl bg-[#B85A28] hover:bg-[#9E4B20] disabled:opacity-50 text-white text-sm font-semibold transition cursor-pointer"
          >
            Confirmar e imputar a la intervención (recalcula margen en vivo)
          </button>
        </form>
      </div>
    </div>
  );
}

export function OcrScannerModal({
  open,
  onClose,
  db,
  activeTenantId = 'holding',
  initialOtId,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  db: Database;
  activeTenantId?: string;
  initialOtId: string | null;
  onConfirm: (invoice: Omit<SupplierInvoice, 'id'>) => void;
}) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      wide
      title="Escáner OCR de Facturas con IA"
      subtitle="Elimina la digitación manual: extrae datos e imputa costos directo a la OT"
      icon={<Sparkles className="w-5 h-5 text-[#B85A28]" />}
    >
      <div className="p-5 sm:p-6">
        <OcrScannerPanel
          db={db}
          activeTenantId={activeTenantId}
          initialOtId={initialOtId}
          onConfirm={(inv) => {
            onConfirm(inv);
            onClose();
          }}
        />
      </div>
    </ModalShell>
  );
}
