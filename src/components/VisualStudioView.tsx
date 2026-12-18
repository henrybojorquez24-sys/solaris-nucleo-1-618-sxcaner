import React, { useState, useRef } from 'react';
import {
  Image as ImageIcon,
  Mic,
  MicOff,
  Download,
  Copy,
  Check,
  RefreshCw,
  Sliders,
  Layers,
  X,
  Maximize2,
  AlertCircle,
} from 'lucide-react';
import { VisualMediaItem } from '../types';
import coreArchImg from '../assets/images/solaris_core_architecture_1797621580285.jpg';
import agronoGreenhouseImg from '../assets/images/solaris_agrono_greenhouse_1797621579998.jpg';
import matrixLatticeImg from '../assets/images/solaris_matrix_lattice_1797621580002.jpg';
import photonicCircuitImg from '../assets/images/solaris_photonic_circuit_1797621580922.jpg';

export interface VisualStudioViewProps {
  initialPrompt?: string;
  onSendToChat?: (text: string) => void;
}

export const VisualStudioView: React.FC<VisualStudioViewProps> = ({
  initialPrompt = '',
  onSendToChat,
}) => {
  const [prompt, setPrompt] = useState(initialPrompt);
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16' | '4:3'>('1:1');
  const [style, setStyle] = useState('photorealistic');
  const [filterStyle, setFilterStyle] = useState<string>('all');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [selectedImage, setSelectedImage] = useState<VisualMediaItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [referencePreview, setReferencePreview] = useState<{ name: string; preview: string } | null>(null);

  const [gallery, setGallery] = useState<VisualMediaItem[]>([
    {
      id: 'demo-solaris-1',
      prompt: 'Núcleo geométrico en espiral áurea (1.618) de obsidiana y latón cálido en laboratorio minimalista',
      imageUrl: coreArchImg,
      aspectRatio: '16:9',
      style: 'photorealistic',
      createdAt: 'Ejemplo incluido',
      isDemo: true,
    },
    {
      id: 'demo-solaris-2',
      prompt: 'Cubo reticular oscuro con nodos de luz ámbar y pizarra inspirado en el Cubo Hexadecimal Matrix',
      imageUrl: matrixLatticeImg,
      aspectRatio: '1:1',
      style: 'geometric',
      createdAt: 'Ejemplo incluido',
      isDemo: true,
    },
    {
      id: 'demo-solaris-3',
      prompt: 'Invernadero hidropónico de precisión al atardecer con iluminación ambiental tenue',
      imageUrl: agronoGreenhouseImg,
      aspectRatio: '1:1',
      style: 'cinematic',
      createdAt: 'Ejemplo incluido',
      isDemo: true,
    },
    {
      id: 'demo-solaris-4',
      prompt: 'Macro de placa de circuito fotónico con trazas doradas y reflejos cian tenues',
      imageUrl: photonicCircuitImg,
      aspectRatio: '16:9',
      style: 'scifi',
      createdAt: 'Ejemplo incluido',
      isDemo: true,
    },
  ]);

  const styles = [
    { id: 'photorealistic', label: 'Fotorrealista' },
    { id: 'geometric', label: 'Geométrico' },
    { id: 'cinematic', label: 'Cinematográfico' },
    { id: 'scifi', label: 'Tecnológico' },
    { id: 'digital_art', label: 'Arte digital' },
    { id: 'minimalist', label: 'Minimalista' },
  ];

  const aspectRatios = [
    { id: '1:1', label: '1:1 Cuadrado' },
    { id: '16:9', label: '16:9 Panorámico' },
    { id: '9:16', label: '9:16 Vertical' },
    { id: '4:3', label: '4:3 Fotografía' },
  ];

  const toggleVoiceRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setStatusMessage({
        type: 'error',
        text: 'Tu navegador no soporta dictado por voz. Escribe tu descripción manualmente.',
      });
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'es-MX';
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsRecording(true);
        setStatusMessage(null);
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsRecording(false);
      };

      recognition.onerror = () => {
        setIsRecording(false);
        setStatusMessage({
          type: 'error',
          text: 'No se pudo capturar audio. Revisa los permisos del micrófono o escribe el texto.',
        });
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } catch {
      setIsRecording(false);
      setStatusMessage({
        type: 'error',
        text: 'Error al iniciar el reconocimiento de voz.',
      });
    }
  };

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setReferencePreview({ name: file.name, preview: result });
        setStatusMessage({
          type: 'info',
          text: `Imagen de referencia "${file.name}" cargada localmente como apoyo visual.`,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    try {
      setIsGenerating(true);
      setStatusMessage(null);

      const res = await fetch('/api/visual-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspectRatio, style }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'No se pudo generar la vista previa.');
      }

      if (data.imageUrl) {
        const newItem: VisualMediaItem = {
          id: `img-${Date.now()}`,
          prompt: prompt.trim(),
          imageUrl: data.imageUrl,
          aspectRatio,
          style,
          createdAt: 'Generado ahora',
          isDemo: Boolean(data.isDemo),
        };
        setGallery((prev) => [newItem, ...prev]);
        setSelectedImage(newItem);
        if (data.notice) {
          setStatusMessage({ type: 'info', text: data.notice });
        }
      }
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err?.message || 'Error al generar la vista previa local.',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const copyPrompt = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const downloadImage = (url: string, name: string) => {
    const a = document.createElement('a');
    a.href = url;
    const ext = url.startsWith('data:image/svg') ? 'svg' : 'jpg';
    const safeSlug =
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24) || 'imagen';
    a.download = `solaris-estudio-${safeSlug}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const filteredGallery =
    filterStyle === 'all'
      ? gallery
      : gallery.filter((item) => item.style === filterStyle);

  return (
    <div className="flex flex-col h-full bg-[#090c12]/95 text-white overflow-y-auto">
      <header className="px-5 py-5 sm:px-8 border-b border-[#1a2232] bg-[#0b0f17]/90">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-purple-300 font-medium">
              <ImageIcon className="w-4 h-4" />
              <span>Solaris · SXcaner</span>
              <span aria-hidden="true" className="text-neutral-600">
                ·
              </span>
              <span className="text-amber-300">Datos de demostración</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Estudio Visual Solaris
            </h1>
            <p className="text-sm text-neutral-400">
              Galería de ejemplos locales y generador geométrico SVG de demostración.
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full px-5 py-6 sm:px-8 space-y-6">
        {statusMessage && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start justify-between gap-3 px-4 py-3 rounded-xl border text-xs ${
              statusMessage.type === 'error'
                ? 'bg-rose-950/35 border-rose-500/40 text-rose-200'
                : 'bg-[#151824] border-amber-500/35 text-amber-100'
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>{statusMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="text-neutral-300 hover:text-white underline shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Generador local SVG */}
        <form
          onSubmit={handleGenerate}
          className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-4"
        >
          {referencePreview && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#141c2b] border border-[#243046]">
              <div className="flex items-center gap-3">
                <img
                  src={referencePreview.preview}
                  alt="Referencia cargada"
                  className="w-12 h-12 object-cover rounded-lg border border-neutral-700"
                />
                <div className="text-xs">
                  <div className="font-semibold text-white">
                    Referencia local: {referencePreview.name}
                  </div>
                  <div className="text-neutral-400">
                    Cargada únicamente en tu navegador.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReferencePreview(null)}
                aria-label="Quitar imagen de referencia"
                className="p-1.5 text-neutral-400 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="relative">
            <label htmlFor="visual-studio-prompt-input" className="sr-only">
              Descripción para generar vista previa visual
            </label>
            <textarea
              id="visual-studio-prompt-input"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe el concepto visual para generar una composición geométrica de demostración..."
              rows={3}
              className="w-full p-4 pr-24 rounded-xl bg-[#080b11] border border-[#243046] text-sm text-white placeholder-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            />
            <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleVoiceRecording}
                aria-label={
                  isRecording ? 'Detener dictado' : 'Dictar descripción por voz'
                }
                className={`p-2 rounded-lg border transition-colors ${
                  isRecording
                    ? 'bg-rose-500 text-white border-rose-400'
                    : 'bg-[#141c2b] text-neutral-300 border-[#26334d] hover:text-white'
                }`}
              >
                {isRecording ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleReferenceUpload}
                accept="image/*"
                className="hidden"
                aria-label="Cargar imagen de referencia"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Cargar imagen de referencia local"
                className="p-2 rounded-lg bg-[#141c2b] text-neutral-300 border border-[#26334d] hover:text-white transition-colors"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-amber-300" />
                Estilo visual:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {styles.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStyle(s.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                      style === s.id
                        ? 'bg-amber-400/20 text-amber-200 border-amber-400/50'
                        : 'bg-[#121825] text-neutral-400 border-[#1d2739] hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1a2232]">
              <span className="text-xs font-medium text-neutral-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-400" />
                Proporción:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {aspectRatios.map((ar) => (
                  <button
                    key={ar.id}
                    type="button"
                    onClick={() =>
                      setAspectRatio(
                        ar.id as '1:1' | '16:9' | '9:16' | '4:3'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                      aspectRatio === ar.id
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/50'
                        : 'bg-[#121825] text-neutral-400 border-[#1d2739] hover:text-white'
                    }`}
                  >
                    {ar.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!prompt.trim() || isGenerating}
            className="flex items-center justify-center w-full gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold text-sm disabled:opacity-35 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isGenerating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Generando render local...</span>
              </>
            ) : (
              <span>Generar vista previa local (SVG de demostración)</span>
            )}
          </button>
        </form>

        {/* Galería con filtro real */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white">
              Galería de demostración ({filteredGallery.length})
            </h2>
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0e131d] border border-[#1d2739]">
              <button
                type="button"
                onClick={() => setFilterStyle('all')}
                className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                  filterStyle === 'all'
                    ? 'bg-[#1e293b] text-white font-medium'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                Todos
              </button>
              {styles.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFilterStyle(s.id)}
                  className={`px-2.5 py-1 rounded-md text-xs transition-colors ${
                    filterStyle === s.id
                      ? 'bg-[#1e293b] text-white font-medium'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {filteredGallery.length === 0 ? (
            <div className="py-12 text-center rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-2">
              <p className="text-sm text-neutral-300">
                No hay elementos con el estilo seleccionado.
              </p>
              <button
                type="button"
                onClick={() => setFilterStyle('all')}
                className="text-xs text-amber-300 hover:underline"
              >
                Mostrar todos los estilos
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredGallery.map((item) => (
                <article
                  key={item.id}
                  className="group rounded-2xl overflow-hidden bg-[#0e131d] border border-[#1d2739] hover:border-amber-400/40 transition-colors flex flex-col"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedImage(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedImage(item);
                      }
                    }}
                    className="relative cursor-pointer overflow-hidden bg-[#070a10] aspect-video"
                  >
                    {brokenIds[item.id] ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#111827] to-[#090c12] text-neutral-400 gap-2">
                        <ImageIcon className="w-8 h-8 text-neutral-600" />
                        <span className="text-xs">{item.prompt}</span>
                      </div>
                    ) : (
                      <img
                        src={item.imageUrl}
                        alt={item.prompt}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenIds((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          downloadImage(item.imageUrl, item.prompt);
                        }}
                        aria-label="Descargar imagen"
                        className="p-2 rounded-lg bg-black/75 hover:bg-black text-white"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedImage(item);
                        }}
                        aria-label="Ampliar vista"
                        className="p-2 rounded-lg bg-black/75 hover:bg-black text-white"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 flex flex-col justify-between flex-1 gap-3">
                    <p className="text-xs text-neutral-200 leading-relaxed line-clamp-2">
                      {item.prompt}
                    </p>
                    <div className="flex items-center justify-between text-xs text-neutral-500 pt-2 border-t border-[#1a2232]">
                      <span className="tabular-nums">
                        {item.style} · {item.aspectRatio} · Datos de demostración
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyPrompt(item.prompt, item.id)}
                          aria-label="Copiar descripción"
                          className="hover:text-white transition-colors"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPrompt(item.prompt);
                            setStyle(item.style);
                          }}
                          aria-label="Reutilizar descripción"
                          className="hover:text-amber-300 transition-colors"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Vista ampliada"
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl overflow-hidden bg-[#0d121c] border border-[#243046] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative max-h-[70vh] flex items-center justify-center bg-black">
              <img
                src={selectedImage.imageUrl}
                alt={selectedImage.prompt}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setSelectedImage(null)}
                aria-label="Cerrar vista ampliada"
                className="absolute top-3 right-3 p-2 rounded-full bg-black/75 hover:bg-black text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-[#1a2232]">
              <div className="space-y-1">
                <div className="text-xs text-amber-300 font-medium">
                  Estudio Visual Solaris · Datos de demostración
                </div>
                <div className="text-sm font-semibold text-white">
                  {selectedImage.prompt}
                </div>
                <div className="text-xs text-neutral-400 tabular-nums">
                  {selectedImage.style} · {selectedImage.aspectRatio} · {selectedImage.createdAt}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadImage(selectedImage.imageUrl, selectedImage.prompt)
                  }
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-neutral-950 font-semibold text-xs hover:bg-neutral-200 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar</span>
                </button>
                {onSendToChat && (
                  <button
                    type="button"
                    onClick={() => {
                      onSendToChat(
                        `Analiza esta idea visual del Estudio Visual Solaris: "${selectedImage.prompt}"`
                      );
                      setSelectedImage(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#1a2335] text-white font-medium text-xs hover:bg-[#25324b] transition-colors"
                  >
                    Llevar al chat
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
