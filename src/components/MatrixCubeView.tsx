import React, { useEffect, useRef, useState } from 'react';
import {
  Grid3X3,
  Download,
  Upload,
  Send,
  Copy,
  Check,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Info,
  RotateCcw,
} from 'lucide-react';
import { MatrixEntry, MatrixChatContextPayload } from '../types';
import {
  MATRIX_ROWS,
  MATRIX_COLS,
  MATRIX_TOTAL_BITS,
  MATRIX_PHI,
  encodeThoughtTo77Bits,
  formatHexGrouped,
  getCellPhiWeight,
  loadMatrixHistory,
  saveMatrixHistory,
  exportMatrixHistoryJson,
  validateMatrixImport,
  buildMatrixChatContext,
} from '../core/matrix77';

interface MatrixCubeViewProps {
  onSendContextToChat: (context: MatrixChatContextPayload) => void;
  hasActiveContext: boolean;
}

const EXAMPLE_THOUGHTS = [
  'Diseñar interfaces claras donde la precisión matemática sirva a las personas.',
  'Documentar cada decisión de arquitectura con honestidad y sin ruido.',
  'Proporción áurea 1.618 aplicada a estructuras de datos reproducibles.',
];

export const MatrixCubeView: React.FC<MatrixCubeViewProps> = ({
  onSendContextToChat,
  hasActiveContext,
}) => {
  const [entries, setEntries] = useState<MatrixEntry[]>(() => loadMatrixHistory());
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const initial = loadMatrixHistory();
    return initial[0]?.id || null;
  });
  const [thoughtInput, setThoughtInput] = useState('');
  const [hoveredBit, setHoveredBit] = useState<number | null>(null);
  const [copiedHex, setCopiedHex] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveMatrixHistory(entries);
  }, [entries]);

  const activeEntry: MatrixEntry | null =
    entries.find((e) => e.id === selectedId) || entries[0] || null;

  const emptyBits = Array.from({ length: MATRIX_TOTAL_BITS }, () => 0);
  const displayBits = activeEntry ? activeEntry.bits : emptyBits;

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  };

  const handleProcessThought = (e?: React.FormEvent, presetText?: string) => {
    if (e) e.preventDefault();
    const raw = (presetText ?? thoughtInput).trim();
    if (!raw) {
      showFeedback('error', 'Escribe un pensamiento antes de procesarlo en la matriz de 77 bits.');
      return;
    }
    if (raw.length > 2000) {
      showFeedback('error', 'El pensamiento no puede exceder 2,000 caracteres.');
      return;
    }

    const encoded = encodeThoughtTo77Bits(raw);
    setEntries((prev) => [encoded, ...prev]);
    setSelectedId(encoded.id);
    if (!presetText) setThoughtInput('');
    setConfirmClearAll(false);
    showFeedback(
      'success',
      `Pensamiento codificado en 77 bits (${encoded.activeBits}/77 activos · ${encoded.hex}) y guardado en almacenamiento local.`
    );
  };

  const handleCopyHex = () => {
    if (!activeEntry) return;
    navigator.clipboard.writeText(activeEntry.hex).then(() => {
      setCopiedHex(true);
      setTimeout(() => setCopiedHex(false), 1800);
    });
  };

  const handleDeleteEntry = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEntries((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id || null);
      }
      return next;
    });
    showFeedback('success', 'Registro eliminado del historial local.');
  };

  const handleClearAll = () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    setEntries([]);
    setSelectedId(null);
    setConfirmClearAll(false);
    showFeedback('success', 'Se limpió el historial local del Cubo Hexadecimal Matrix.');
  };

  const handleExportJson = () => {
    if (entries.length === 0) {
      showFeedback('error', 'No hay registros en el historial para exportar.');
      return;
    }
    const jsonString = exportMatrixHistoryJson(entries);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `cubo-hexadecimal-matrix-77bits-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showFeedback('success', `Se exportaron ${entries.length} registros en formato JSON.`);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          showFeedback('error', 'El archivo seleccionado no es un JSON válido. Revisa su sintaxis.');
          return;
        }

        const validation = validateMatrixImport(parsed);
        if (!validation.ok) {
          showFeedback('error', validation.error);
          return;
        }

        setEntries((prev) => {
          const existingIds = new Set(prev.map((item) => item.id));
          const merged = [
            ...validation.entries.filter((item) => !existingIds.has(item.id)),
            ...prev,
          ];
          return merged.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
        });

        if (validation.entries[0]) {
          setSelectedId(validation.entries[0].id);
        }

        showFeedback(
          'success',
          `Importación exitosa: ${validation.entries.length} registros validados e integrados en almacenamiento local.`
        );
      } catch {
        showFeedback('error', 'No se pudo leer el archivo JSON seleccionado.');
      }
    };
    reader.onerror = () => {
      showFeedback('error', 'Error de lectura del archivo. Inténtalo de nuevo.');
    };
    reader.readAsText(file, 'utf-8');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSendContext = () => {
    if (entries.length === 0) {
      showFeedback('error', 'Codifica al menos un pensamiento antes de enviar contexto al chat.');
      return;
    }
    const payload = buildMatrixChatContext(entries, 5);
    if (payload) {
      onSendContextToChat(payload);
    }
  };

  const hoveredRow = hoveredBit !== null ? Math.floor(hoveredBit / MATRIX_COLS) + 1 : null;
  const hoveredCol = hoveredBit !== null ? (hoveredBit % MATRIX_COLS) + 1 : null;
  const hoveredWeight = hoveredBit !== null ? getCellPhiWeight(hoveredBit) : null;

  return (
    <div className="flex flex-col h-full bg-[#090c12]/95 text-neutral-100 overflow-y-auto">
      {/* Encabezado limpio */}
      <header className="px-5 py-5 sm:px-8 border-b border-[#1b2333] bg-[#0b0f17]/90">
        <div className="max-w-5xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-amber-400 font-medium">
              <Grid3X3 className="w-4 h-4" />
              <span>Núcleo Solaris 1.618</span>
              <span aria-hidden="true" className="text-neutral-600">·</span>
              <span className="text-neutral-300">Simulación local de demostración</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Cubo Hexadecimal Matrix
            </h1>
            <p className="text-sm text-neutral-400 max-w-2xl leading-relaxed">
              Codificación determinista local en matriz de 77 bits (7×11) con representación hexadecimal y ponderación Φ = {MATRIX_PHI}. El registro se guarda en tu navegador; no representa consciencia ni aprendizaje real de IA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSendContext}
              disabled={entries.length === 0}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold text-xs transition-colors disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{hasActiveContext ? 'Actualizar contexto en chat' : 'Enviar contexto al chat'}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full px-5 py-6 sm:px-8 space-y-6">
        {/* Aviso honesto / feedback de acciones */}
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start justify-between gap-3 px-4 py-3 rounded-xl border text-xs ${
              feedback.type === 'error'
                ? 'bg-rose-950/35 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/30 border-emerald-500/35 text-emerald-200'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {feedback.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-neutral-400 hover:text-white text-xs underline shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded px-1"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Entrada de pensamiento */}
        <section
          aria-labelledby="matrix-input-heading"
          className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label
              id="matrix-input-heading"
              htmlFor="matrix-thought-input"
              className="text-sm font-semibold text-white"
            >
              Nuevo pensamiento para codificar
            </label>
            <span className="text-xs text-neutral-400 tabular-nums">
              {thoughtInput.length} / 2000 caracteres · Hash local determinista
            </span>
          </div>

          <form onSubmit={handleProcessThought} className="space-y-3">
            <textarea
              id="matrix-thought-input"
              value={thoughtInput}
              onChange={(e) => setThoughtInput(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Escribe una idea, nota técnica o hipótesis para proyectarla en la matriz de 77 bits..."
              className="w-full px-4 py-3 rounded-xl bg-[#080b11] border border-[#243046] text-sm text-white placeholder-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 resize-y leading-relaxed"
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-neutral-500">Ejemplos rápidos:</span>
                {EXAMPLE_THOUGHTS.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleProcessThought(undefined, sample)}
                    className="px-2.5 py-1 rounded-lg bg-[#141c2a] hover:bg-[#1c273b] border border-[#243046] text-neutral-300 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    Ejemplo {idx + 1}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={!thoughtInput.trim()}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-neutral-200 text-neutral-950 font-semibold text-xs transition-colors disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap self-end sm:self-auto"
              >
                Procesar y guardar
              </button>
            </div>
          </form>
        </section>

        {/* Matriz 7×11 + Métricas */}
        <section
          aria-labelledby="matrix-grid-heading"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          {/* Cuadrícula 7×11 */}
          <div className="lg:col-span-7 p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="matrix-grid-heading" className="text-sm font-semibold text-white">
                Matriz visual de 77 bits ({MATRIX_ROWS}×{MATRIX_COLS})
              </h2>
              <span className="text-xs text-neutral-400 tabular-nums">
                {hoveredBit !== null
                  ? `Celda #${hoveredBit + 1} (F${hoveredRow}·C${hoveredCol}) · Peso Φ=${hoveredWeight} · Valor ${displayBits[hoveredBit]}`
                  : 'Pasa el cursor o enfoca una celda'}
              </span>
            </div>

            <div
              role="grid"
              aria-label="Matriz de 77 bits dividida en 7 filas por 11 columnas"
              className="grid grid-cols-11 gap-1.5 sm:gap-2 p-3 rounded-xl bg-[#070a10] border border-[#192233]"
            >
              {displayBits.map((bit, idx) => {
                const row = Math.floor(idx / MATRIX_COLS) + 1;
                const col = (idx % MATRIX_COLS) + 1;
                const weight = getCellPhiWeight(idx);
                const isPhiAxis = weight > 1;
                const isActive = bit === 1;

                return (
                  <button
                    key={idx}
                    type="button"
                    onMouseEnter={() => setHoveredBit(idx)}
                    onMouseLeave={() => setHoveredBit(null)}
                    onFocus={() => setHoveredBit(idx)}
                    onBlur={() => setHoveredBit(null)}
                    aria-label={`Bit ${idx + 1}, fila ${row}, columna ${col}, estado ${isActive ? 'activo 1' : 'inactivo 0'}, peso ${weight}`}
                    className={`aspect-square rounded-md flex items-center justify-center font-mono text-xs sm:text-sm font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                      isActive
                        ? isPhiAxis
                          ? 'bg-amber-400 text-neutral-950 border border-amber-200'
                          : 'bg-sky-500/85 text-neutral-950 border border-sky-300/70'
                        : isPhiAxis
                        ? 'bg-[#121824] text-amber-200/50 border border-amber-500/25'
                        : 'bg-[#0d121b] text-neutral-600 border border-[#1c2638]'
                    }`}
                  >
                    {bit}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
              <div className="flex flex-wrap items-center gap-3">
                <span>1 ámbar = bit activo en eje Φ (1.618)</span>
                <span aria-hidden="true">·</span>
                <span>1 azul = bit activo estándar (1.0)</span>
                <span aria-hidden="true">·</span>
                <span>0 = bit inactivo</span>
              </div>
            </div>
          </div>

          {/* Ficha de codificación actual */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">Representación actual</h2>
                <span className="text-xs text-neutral-400">Simulación local</span>
              </div>

              {activeEntry ? (
                <>
                  <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1.5">
                    <div className="text-xs text-neutral-400">Pensamiento seleccionado</div>
                    <p className="text-sm text-white leading-relaxed break-words">
                      “{activeEntry.thought}”
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-neutral-400">Código hexadecimal (77 bits)</span>
                      <button
                        type="button"
                        onClick={handleCopyHex}
                        className="flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-1"
                      >
                        {copiedHex ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="font-mono text-sm font-semibold text-amber-300 break-all tabular-nums">
                      {formatHexGrouped(activeEntry.hex)}
                    </div>
                    <div className="text-xs text-neutral-500 font-mono tabular-nums">
                      Semilla: 0x{activeEntry.hashSeed}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233]">
                      <div className="text-xs text-neutral-400">Bits activos</div>
                      <div className="text-xl font-bold text-white tabular-nums mt-0.5">
                        {activeEntry.activeBits}
                        <span className="text-sm font-normal text-neutral-500"> / 77</span>
                      </div>
                      <div className="text-xs text-neutral-400 tabular-nums mt-0.5">
                        Densidad: {activeEntry.densityPct}%
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233]">
                      <div className="text-xs text-neutral-400">Valor Φ ({MATRIX_PHI})</div>
                      <div className="text-xl font-bold text-amber-300 tabular-nums mt-0.5">
                        {activeEntry.phiScore.toFixed(2)}
                      </div>
                      <div className="text-xs text-neutral-400 tabular-nums mt-0.5">
                        Máx. teórico: 161.80
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-neutral-400 tabular-nums">
                    Fecha de registro:{' '}
                    <span className="text-neutral-200">
                      {new Date(activeEntry.timestamp).toLocaleString('es-MX', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </span>
                  </div>
                </>
              ) : (
                <div className="py-10 text-center space-y-2 border border-dashed border-[#243046] rounded-xl px-4">
                  <p className="text-sm text-neutral-300 font-medium">Aún no hay pensamientos registrados</p>
                  <p className="text-xs text-neutral-500">
                    Escribe un texto arriba o pulsa un ejemplo rápido para generar tu primera matriz de 77 bits.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#1b2333] flex items-start gap-2 text-xs text-neutral-400 leading-relaxed">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-neutral-500" />
              <span>
                Fórmula local: suma ponderada de bits activos (peso 1.618 en ejes fila 1, columna 1 y múltiplos de 7 u 11) dividida entre el peso máximo y multiplicada por 161.8.
              </span>
            </div>
          </div>
        </section>

        {/* Historial local + Exportar / Importar JSON */}
        <section
          aria-labelledby="matrix-history-heading"
          className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1b2333]">
            <div>
              <h2 id="matrix-history-heading" className="text-sm font-semibold text-white">
                Historial local de registros ({entries.length})
              </h2>
              <p className="text-xs text-neutral-400">
                Persistido en localStorage de este navegador (se conserva al recargar la página).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
                aria-label="Seleccionar archivo JSON para importar"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#141c2a] hover:bg-[#1c273b] border border-[#243046] text-xs font-medium text-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Importar JSON</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                disabled={entries.length === 0}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#141c2a] hover:bg-[#1c273b] border border-[#243046] text-xs font-medium text-neutral-200 transition-colors disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar JSON</span>
              </button>

              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAll}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
                    confirmClearAll
                      ? 'bg-rose-600/25 border-rose-400 text-rose-200'
                      : 'bg-[#141c2a] hover:bg-rose-950/30 border-[#243046] text-neutral-300 hover:text-rose-200'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{confirmClearAll ? 'Confirmar limpieza' : 'Limpiar todo'}</span>
                </button>
              )}
            </div>
          </div>

          {entries.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500">
              El historial está vacío. Procesa un pensamiento o importa un archivo JSON válido.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#1b2333] text-neutral-400">
                    <th className="py-2.5 pr-4 font-medium">Pensamiento</th>
                    <th className="py-2.5 px-3 font-medium">Hexadecimal</th>
                    <th className="py-2.5 px-3 font-medium text-right">Bits</th>
                    <th className="py-2.5 px-3 font-medium text-right">Valor Φ</th>
                    <th className="py-2.5 px-3 font-medium text-right">Fecha</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171f2e]">
                  {entries.map((item) => {
                    const isSelected = activeEntry?.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-amber-500/10' : 'hover:bg-[#131a27]'
                        }`}
                      >
                        <td className="py-3 pr-4 max-w-xs">
                          <span className={`block truncate ${isSelected ? 'text-white font-semibold' : 'text-neutral-200'}`}>
                            {item.thought}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono text-amber-300/90 tabular-nums whitespace-nowrap">
                          {item.hex}
                        </td>
                        <td className="py-3 px-3 font-mono text-neutral-300 text-right tabular-nums whitespace-nowrap">
                          {item.activeBits}/77
                        </td>
                        <td className="py-3 px-3 font-mono text-white text-right tabular-nums whitespace-nowrap">
                          {item.phiScore.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-neutral-400 text-right tabular-nums whitespace-nowrap">
                          {new Date(item.timestamp).toLocaleString('es-MX', {
                            dateStyle: 'short',
                            timeStyle: 'short',
                          })}
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => handleDeleteEntry(item.id, e)}
                            aria-label={`Eliminar pensamiento: ${item.thought}`}
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-300 hover:bg-rose-950/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
