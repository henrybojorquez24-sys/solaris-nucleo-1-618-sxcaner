import React, { useState, useEffect } from 'react';
import {
  ArrowRightLeft,
  X,
  Sparkles,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';

interface ContextTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTransferComplete: (
    title: string,
    summary: string,
    initialPrompt: string,
    isDemoFallback?: boolean
  ) => void;
}

const SAMPLE_CONVERSATIONS: Record<'Asistente A' | 'Asistente B' | 'Notas locales', string> = {
  'Asistente A': `Usuario: Estoy diseñando una aplicación web modular con React, TypeScript y una API en Express.
Respuesta previa: Conviene separar el estado de navegación del acceso a datos, usar almacenamiento local para borradores y validar cada entrada JSON antes de procesarla.
Usuario: Perfecto. ¿Cómo estructuramos las pruebas de validación y los mensajes de error en español?`,

  'Asistente B': `Usuario: Quiero documentar un experimento de codificación determinista de texto a una matriz de 77 bits (7×11) con representación hexadecimal.
Respuesta previa: Se puede aplicar un hash reproducible de 32 bits mezclado con una constante de proporción áurea para proyectar el texto en 77 celdas y calcular un puntaje ponderado.
Usuario: Continuemos revisando cómo exportar e importar el historial en JSON de forma segura.`,

  'Notas locales': `Proyecto: Panel agrícola de demostración (Agronó).
Pendientes: Etiquetar con claridad todas las lecturas simuladas como "Datos de demostración", verificar contraste accesible en tarjetas de métricas y mantener las recomendaciones claramente separadas de lecturas reales de sensores.`,
};

export const ContextTransferModal: React.FC<ContextTransferModalProps> = ({
  isOpen,
  onClose,
  onTransferComplete,
}) => {
  const [sourcePlatform, setSourcePlatform] = useState<
    'Asistente A' | 'Asistente B' | 'Notas locales' | 'Otro'
  >('Asistente A');
  const [rawText, setRawText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setErrorMessage('');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleUseSample = (
    platform: 'Asistente A' | 'Asistente B' | 'Notas locales'
  ) => {
    setSourcePlatform(platform);
    setRawText(SAMPLE_CONVERSATIONS[platform]);
    setErrorMessage('');
  };

  const handleTransfer = async () => {
    if (!rawText.trim() || isProcessing) return;

    setIsProcessing(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/context-transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourcePlatform,
          rawData: rawText,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data) {
        setErrorMessage(
          data?.error ||
            'No se pudo resumir el contexto en el servidor. Intenta de nuevo.'
        );
        return;
      }

      const fallbackFlag = Boolean(data.isDemoFallback);
      const summary =
        typeof data.summary === 'string' && data.summary.trim()
          ? data.summary
          : 'Resumen local del texto proporcionado.';
      const title = `Contexto: ${sourcePlatform}`;
      const nextStep =
        Array.isArray(data.suggestedNextQuestions) &&
        data.suggestedNextQuestions[0]
          ? data.suggestedNextQuestions[0]
          : 'Solaris, continúa analizando este tema a partir del resumen anterior.';

      const initialPrompt = `He importado un contexto previo desde ${sourcePlatform}.\n\nResumen: ${summary}\n\n${nextStep}`;

      onTransferComplete(title, summary, initialPrompt, fallbackFlag);
      setRawText('');
      onClose();
    } catch {
      // Honest local fallback without claiming server summarization succeeded
      const fallbackSummary = `Modo demo local — sin conexión a Gemini. Se conservó el texto original (${rawText.trim().length} caracteres) de "${sourcePlatform}".`;
      onTransferComplete(
        `Contexto local: ${sourcePlatform}`,
        fallbackSummary,
        `He importado las siguientes notas desde ${sourcePlatform}:\n\n"${rawText
          .trim()
          .slice(0, 1000)}"\n\nPor favor, continúa a partir de este punto.`,
        true
      );
      setRawText('');
      onClose();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="context-transfer-title"
    >
      <div className="relative w-full max-w-2xl rounded-3xl bg-[#0c1018] border border-[#1e273a] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#182030] flex items-center justify-between bg-[#101622]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/15 text-sky-400 border border-sky-500/30">
              <ArrowRightLeft className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="context-transfer-title"
                className="text-lg font-semibold text-white tracking-tight"
              >
                Transferir contexto a Solaris
              </h2>
              <p className="text-xs text-neutral-300">
                Pega notas o una conversación previa para continuar en el chat de Solaris sin empezar de cero.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de transferencia"
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          <fieldset>
            <legend className="text-xs font-semibold text-neutral-200 mb-2 block font-mono">
              1. Origen del texto
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['Asistente A', 'Asistente B', 'Notas locales', 'Otro'] as const).map(
                (plat) => (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => setSourcePlatform(plat)}
                    aria-pressed={sourcePlatform === plat}
                    className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      sourcePlatform === plat
                        ? 'bg-sky-500/20 text-white border-sky-400'
                        : 'bg-[#121722] text-neutral-300 border-[#222d42] hover:text-white hover:border-[#334463]'
                    }`}
                  >
                    {plat}
                  </button>
                )
              )}
            </div>
          </fieldset>

          {/* Preset samples */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-neutral-400 font-mono">
              Ejemplos de demostración:
            </span>
            <button
              type="button"
              onClick={() => handleUseSample('Asistente A')}
              className="px-2.5 py-1 rounded-lg bg-[#141b27] hover:bg-[#1a2333] border border-[#243046] text-sky-300 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Arquitectura web
            </button>
            <button
              type="button"
              onClick={() => handleUseSample('Asistente B')}
              className="px-2.5 py-1 rounded-lg bg-[#141b27] hover:bg-[#1a2333] border border-[#243046] text-amber-300 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              Matriz 77 bits
            </button>
            <button
              type="button"
              onClick={() => handleUseSample('Notas locales')}
              className="px-2.5 py-1 rounded-lg bg-[#141b27] hover:bg-[#1a2333] border border-[#243046] text-emerald-300 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              Notas Agronó
            </button>
          </div>

          {/* Raw Text Input */}
          <div>
            <label
              htmlFor="context-transfer-textarea"
              className="text-xs font-semibold text-neutral-200 mb-1.5 block font-mono"
            >
              2. Pega la conversación o resumen
            </label>
            <textarea
              id="context-transfer-textarea"
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="Pega aquí el texto que deseas incorporar como contexto en Solaris…"
              rows={7}
              className="w-full p-4 rounded-2xl bg-[#0f141e] border border-[#222d42] text-xs text-white placeholder-neutral-400 focus-visible:outline-none focus-visible:border-sky-400 focus-visible:ring-1 focus-visible:ring-sky-400 font-mono leading-relaxed resize-y"
            />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#182030] bg-[#090d14] flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] text-neutral-400">
            Si no hay conexión con Gemini, el resumen se etiqueta como modo demo local.
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-neutral-300 hover:text-white hover:bg-neutral-800 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleTransfer}
              disabled={!rawText.trim() || isProcessing}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500 text-neutral-950 font-semibold text-xs hover:bg-sky-400 transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Procesando…</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Continuar en Solaris</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
