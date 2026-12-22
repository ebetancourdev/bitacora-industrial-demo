import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Smartphone,
  X,
} from 'lucide-react';
import type { ChecklistItem, Database } from '../types/domain';
import { clp } from '../utils/format';

export function FieldModeModal({
  open,
  onClose,
  db,
  onCloseOtFromField,
}: {
  open: boolean;
  onClose: () => void;
  db: Database;
  onCloseOtFromField: (payload: {
    otId: string;
    checkin: string;
    checkout: string;
    hhReal: number;
    checklist: ChecklistItem[];
    diagnostico: string;
    trabajoRealizado: string;
    recibidoPor: string;
    cargoReceptor: string;
    firmaDataUrl: string | null;
    gastoDesc?: string;
    gastoNeto?: number;
    fotosAdded: number;
  }) => void;
}) {
  const openOts = db.workOrders.filter((o) => o.estado !== 'cerrada');
  const [activeOtId, setActiveOtId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [checkin, setCheckin] = useState('09:15');
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [fotosAdded, setFotosAdded] = useState(0);
  const [gastoDesc, setGastoDesc] = useState('');
  const [gastoNeto, setGastoNeto] = useState('');
  const [hhReal, setHhReal] = useState(6);
  const [diagnostico, setDiagnostico] = useState('');
  const [recibidoPor, setRecibidoPor] = useState('Jefe de operaciones');
  const [cargoReceptor, setCargoReceptor] = useState('Administración edificio');
  const [hasSigned, setHasSigned] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    if (!open) {
      setActiveOtId(null);
      setStep(0);
    }
  }, [open]);

  if (!open) return null;

  const activeOt = activeOtId ? db.workOrders.find((o) => o.id === activeOtId) : null;

  const startOt = (otId: string) => {
    const ot = db.workOrders.find((o) => o.id === otId);
    if (!ot) return;
    setActiveOtId(otId);
    setStep(0);
    setCheckin(ot.checkin ?? '09:15');
    setChecklist(ot.checklist.map((c) => ({ ...c })));
    setFotosAdded(0);
    setGastoDesc('');
    setGastoNeto('');
    setHhReal(ot.hhReal ?? ot.hhEst);
    setDiagnostico(ot.diagnostico ?? '');
    setHasSigned(false);
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const handleFinish = () => {
    if (!activeOt) return;
    const now = new Date();
    const checkout = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes(),
    ).padStart(2, '0')}`;
    const firmaDataUrl =
      hasSigned && canvasRef.current ? canvasRef.current.toDataURL('image/png') : null;
    onCloseOtFromField({
      otId: activeOt.id,
      checkin,
      checkout,
      hhReal,
      checklist,
      diagnostico,
      trabajoRealizado: diagnostico || activeOt.desc,
      recibidoPor,
      cargoReceptor,
      firmaDataUrl,
      gastoDesc: gastoDesc.trim() || undefined,
      gastoNeto: Number(gastoNeto) || undefined,
      fotosAdded,
    });
    setActiveOtId(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0B0D10]/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade no-print">
      <div className="w-full max-w-[420px] max-h-[90vh] rounded-[28px] border border-white/15 bg-[#111418] text-[#F5F2EB] shadow-2xl flex flex-col overflow-hidden">
        {/* Top Phone Header */}
        <div className="px-5 py-4 border-b border-white/10 bg-[#171B22] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-[#D47A42]" />
            <div>
              <div className="text-sm font-semibold leading-none">Bitácora Terreno</div>
              <div className="text-[10px] text-[#9B9890] mt-0.5">
                Alto contraste · App móvil técnica
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!activeOt ? (
            <>
              <div className="font-serif-editorial text-2xl font-medium">
                Órdenes asignadas hoy
              </div>
              <p className="text-xs text-[#9B9890]">
                Selecciona una OT para ejecutar el cierre en 5 pasos con firma del cliente. Al cerrar, pasa directo a <strong>Historial de Visitas</strong>.
              </p>
              <div className="space-y-3">
                {openOts.slice(0, 5).map((ot) => {
                  const b = db.buildings.find((x) => x.id === ot.buildingId);
                  return (
                    <button
                      key={ot.id}
                      onClick={() => startOt(ot.id)}
                      className="w-full text-left p-4 rounded-2xl border border-white/12 bg-[#1A1F26] hover:border-[#D47A42] transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono-num text-[#E29362]">
                        <span>{ot.code}</span>
                        <span>{ot.prioridad}</span>
                      </div>
                      <div className="font-semibold text-sm text-white mt-1">{ot.title}</div>
                      <div className="text-xs text-[#9B9890] mt-1">{b?.name}</div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {/* Step Indicator */}
              <div className="flex gap-1.5">
                {['Llegada', 'Pauta', 'Gastos', 'Horas', 'Firma'].map((lbl, idx) => (
                  <div
                    key={lbl}
                    className={`h-1.5 flex-1 rounded-full ${
                      idx <= step ? 'bg-[#D47A42]' : 'bg-white/12'
                    }`}
                  />
                ))}
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-[#E29362] font-bold">
                  Paso {step + 1} de 5
                </div>
                <div className="font-semibold text-base mt-0.5">{activeOt.title}</div>
              </div>

              {step === 0 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#1A1F26] border border-white/10 text-xs text-[#C9C5BC]">
                    {activeOt.desc}
                  </div>
                  <div className="p-4 rounded-2xl bg-[#1E334A]/35 border border-[#3B618A]/50 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <Flag className="w-4 h-4 text-[#27A876]" /> Hora llegada
                    </div>
                    <input
                      type="time"
                      value={checkin}
                      onChange={(e) => setCheckin(e.target.value)}
                      className="bg-[#111418] border border-white/15 rounded-lg px-2 py-1 text-xs font-mono-num"
                    />
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-2.5">
                  {checklist.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() =>
                        setChecklist((prev) =>
                          prev.map((c, i) =>
                            i === idx
                              ? { ...c, st: c.st === 'ok' ? 'fail' : 'ok' }
                              : c,
                          ),
                        )
                      }
                      className="w-full p-3.5 rounded-xl bg-[#1A1F26] border border-white/12 flex items-center justify-between text-xs font-medium cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                          item.st === 'ok'
                            ? 'bg-[#27A876]/25 text-[#86EFAC]'
                            : item.st === 'fail'
                              ? 'bg-[#C43E3E]/30 text-[#FCA5A5]'
                              : 'bg-white/10 text-[#9B9890]'
                        }`}
                      >
                        {item.st === 'ok' ? '✓ OK' : item.st === 'fail' ? '✕ Obs' : 'Marcar'}
                      </span>
                    </button>
                  ))}
                  <button
                    onClick={() => setFotosAdded((f) => f + 1)}
                    className="w-full py-3 rounded-xl border border-dashed border-white/25 text-xs font-semibold flex items-center justify-center gap-2 hover:bg-white/5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#E29362]" />
                    Adjuntar foto evidencia ({fotosAdded} nuevas)
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <div className="text-xs text-[#9B9890]">
                    Registra gastos menores en terreno (boletas, peajes o compras de urgencia). Se suman automáticamente a la consolidación de la OT.
                  </div>
                  <input
                    value={gastoDesc}
                    onChange={(e) => setGastoDesc(e.target.value)}
                    placeholder="Ej: Compra sellante y pernos en ruta"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1A1F26] border border-white/15 text-sm outline-none focus:border-[#D47A42]"
                  />
                  <input
                    type="number"
                    value={gastoNeto}
                    onChange={(e) => setGastoNeto(e.target.value)}
                    placeholder="Monto neto CLP (opcional)"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1A1F26] border border-white/15 text-sm font-mono-num outline-none focus:border-[#D47A42]"
                  />
                  {Number(gastoNeto) > 0 && (
                    <div className="text-xs text-[#27A876] font-mono-num">
                      Total c/IVA: {clp(Math.round(Number(gastoNeto) * 1.19))}
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#1A1F26] border border-white/12 flex items-center justify-between">
                    <button
                      onClick={() => setHhReal((h) => Math.max(0.5, h - 0.5))}
                      className="w-11 h-11 rounded-xl bg-white/10 text-xl font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <div className="text-center">
                      <div className="font-mono-num text-3xl font-bold">{hhReal} h</div>
                      <div className="text-[11px] text-[#9B9890]">Horas reales trabajadas</div>
                    </div>
                    <button
                      onClick={() => setHhReal((h) => h + 0.5)}
                      className="w-11 h-11 rounded-xl bg-white/10 text-xl font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={diagnostico}
                    onChange={(e) => setDiagnostico(e.target.value)}
                    placeholder="Diagnóstico y trabajo realizado para el historial de visitas…"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1A1F26] border border-white/15 text-xs outline-none focus:border-[#D47A42]"
                  />
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3">
                  <input
                    value={recibidoPor}
                    onChange={(e) => setRecibidoPor(e.target.value)}
                    placeholder="Nombre quien recibe"
                    className="w-full px-3 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs"
                  />
                  <input
                    value={cargoReceptor}
                    onChange={(e) => setCargoReceptor(e.target.value)}
                    placeholder="Cargo"
                    className="w-full px-3 py-2 rounded-xl bg-[#1A1F26] border border-white/15 text-xs"
                  />
                  <div className="text-[11px] text-[#9B9890]">Firma conforme del cliente:</div>
                  <canvas
                    ref={canvasRef}
                    width={360}
                    height={130}
                    onPointerDown={(e) => {
                      const ctx = e.currentTarget.getContext('2d');
                      if (!ctx) return;
                      drawingRef.current = true;
                      const p = getPos(e);
                      ctx.strokeStyle = '#17191C';
                      ctx.lineWidth = 2.4;
                      ctx.lineCap = 'round';
                      ctx.beginPath();
                      ctx.moveTo(p.x, p.y);
                    }}
                    onPointerMove={(e) => {
                      if (!drawingRef.current) return;
                      const ctx = e.currentTarget.getContext('2d');
                      if (!ctx) return;
                      const p = getPos(e);
                      ctx.lineTo(p.x, p.y);
                      ctx.stroke();
                      setHasSigned(true);
                    }}
                    onPointerUp={() => {
                      drawingRef.current = false;
                    }}
                    className="w-full h-[130px] rounded-xl bg-[#FAF8F3] touch-none cursor-crosshair"
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {activeOt && (
          <div className="p-4 border-t border-white/10 bg-[#171B22] flex gap-2.5">
            <button
              onClick={() => (step > 0 ? setStep(step - 1) : setActiveOtId(null))}
              className="px-4 py-3 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Atrás
            </button>
            {step < 4 ? (
              <button
                onClick={() => setStep(step + 1)}
                className="flex-1 py-3 rounded-xl bg-[#D47A42] hover:bg-[#E0864D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                Continuar <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="flex-1 py-3 rounded-xl bg-[#27A876] hover:bg-[#2EBA84] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Cerrar visita y firmar
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
