import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Paperclip,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Globe,
  Brain,
  Zap,
  Sparkles,
  X,
  ExternalLink,
  ChevronDown,
  Image as ImageIcon,
  Grid3X3,
  AlertTriangle,
} from 'lucide-react';
import { Message, SolarisMode, Attachment, MatrixChatContextPayload } from '../types';
import { APP_CONFIG } from '../core/config';

interface ChatViewProps {
  messages: Message[];
  onSendMessage: (content: string, attachments: Attachment[]) => void;
  isLoading: boolean;
  mode: SolarisMode;
  setMode: (mode: SolarisMode) => void;
  enableRealtimeSearch: boolean;
  setEnableRealtimeSearch: (enabled: boolean) => void;
  onOpenVisualStudioWithPrompt: (prompt: string) => void;
  onOpenVoice: () => void;
  matrixContext: MatrixChatContextPayload | null;
  onClearMatrixContext: () => void;
  onOpenMatrix: () => void;
}

function renderFormattedContent(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  onSendMessage,
  isLoading,
  mode,
  setMode,
  enableRealtimeSearch,
  setEnableRealtimeSearch,
  onOpenVisualStudioWithPrompt,
  onOpenVoice,
  matrixContext,
  onClearMatrixContext,
  onOpenMatrix,
}) => {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [isModeDropdownOpen, setIsModeDropdownOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!input.trim() && attachments.length === 0) || isLoading) return;

    onSendMessage(input, attachments);
    setInput('');
    setAttachments([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          const base64Data = result.split(',')[1];
          setAttachments((prev) => [
            ...prev,
            {
              name: file.name,
              mimeType: file.type || 'application/octet-stream',
              data: base64Data,
              previewUrl: file.type.startsWith('image/') ? result : undefined,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handlePlayVoice = (text: string, id: string) => {
    if (playingAudioId === id) {
      window.speechSynthesis?.cancel();
      setPlayingAudioId(null);
      return;
    }

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const cleanText = text
        .replace(/[#*_`~>-]/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .slice(0, 700);

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'es-MX';
      utterance.rate = 1.0;

      const voices = window.speechSynthesis.getVoices();
      const spanishVoice =
        voices.find((v) => v.lang.toLowerCase() === 'es-mx') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('es'));
      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }

      setPlayingAudioId(id);
      utterance.onend = () => setPlayingAudioId(null);
      utterance.onerror = () => setPlayingAudioId(null);
      window.speechSynthesis.speak(utterance);
    }
  };

  const starterSuggestions = [
    {
      title: 'Arquitectura y código',
      prompt: 'Diseña una función en TypeScript para validar un JSON exportado y mostrar errores claros en español.',
      icon: <Zap className="w-4 h-4 text-sky-400" />,
    },
    {
      title: 'Proporción áurea 1.618',
      prompt: 'Explícame paso a paso cómo se usa el número áureo (1.618) en algoritmos de dispersión y diseño visual.',
      icon: <Brain className="w-4 h-4 text-amber-400" />,
    },
    {
      title: 'Abrir Cubo Hexadecimal Matrix',
      prompt: '',
      isMatrix: true,
      icon: <Grid3X3 className="w-4 h-4 text-amber-300" />,
    },
    {
      title: 'Estudio Visual Solaris',
      prompt: 'Estructura geométrica inspirada en la proporción áurea sobre fondo oscuro de obsidiana',
      isVisualStudio: true,
      icon: <Sparkles className="w-4 h-4 text-purple-300" />,
    },
  ];

  return (
    <div className="flex flex-col h-full bg-[#090c12]/95 text-neutral-100">
      {/* Barra superior del chat */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#1a2232] bg-[#0b0f17]/95 z-20">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsModeDropdownOpen(!isModeDropdownOpen)}
              aria-haspopup="menu"
              aria-expanded={isModeDropdownOpen}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#131a27] border border-[#243046] hover:border-neutral-500 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap"
            >
              {mode === 'normal' && (
                <>
                  <Zap className="w-3.5 h-3.5 text-sky-400" />
                  <span>Modo Directo</span>
                </>
              )}
              {mode === 'thinker' && (
                <>
                  <Brain className="w-3.5 h-3.5 text-amber-400" />
                  <span>Razonamiento</span>
                </>
              )}
              {mode === 'creative' && (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Modo Creativo</span>
                </>
              )}
              <ChevronDown className="w-3 h-3 text-neutral-400" />
            </button>

            {isModeDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setIsModeDropdownOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  className="absolute left-0 mt-1.5 w-64 rounded-xl bg-[#111824] border border-[#243046] shadow-2xl p-1.5 z-40 space-y-1"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMode('normal');
                      setIsModeDropdownOpen(false);
                    }}
                    className={`flex items-start gap-2.5 w-full p-2.5 rounded-lg text-left text-xs transition-colors ${
                      mode === 'normal' ? 'bg-sky-500/15 text-white' : 'hover:bg-neutral-800/60 text-neutral-300'
                    }`}
                  >
                    <Zap className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
                    <div>
                      <div className="font-semibold text-white">Modo Directo</div>
                      <div className="text-[11px] text-neutral-400">Respuestas ágiles y concretas en español.</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMode('thinker');
                      setIsModeDropdownOpen(false);
                    }}
                    className={`flex items-start gap-2.5 w-full p-2.5 rounded-lg text-left text-xs transition-colors ${
                      mode === 'thinker' ? 'bg-amber-500/15 text-white' : 'hover:bg-neutral-800/60 text-neutral-300'
                    }`}
                  >
                    <Brain className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                    <div>
                      <div className="font-semibold text-white">Razonamiento</div>
                      <div className="text-[11px] text-neutral-400">Análisis paso a paso para código y lógica.</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMode('creative');
                      setIsModeDropdownOpen(false);
                    }}
                    className={`flex items-start gap-2.5 w-full p-2.5 rounded-lg text-left text-xs transition-colors ${
                      mode === 'creative' ? 'bg-emerald-500/15 text-white' : 'hover:bg-neutral-800/60 text-neutral-300'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                    <div>
                      <div className="font-semibold text-white">Modo Creativo</div>
                      <div className="text-[11px] text-neutral-400">Ideas claras y enfoques alternativos.</div>
                    </div>
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setEnableRealtimeSearch(!enableRealtimeSearch)}
            aria-pressed={enableRealtimeSearch}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap ${
              enableRealtimeSearch
                ? 'bg-sky-500/15 text-sky-200 border-sky-400/40'
                : 'bg-[#131a27] text-neutral-400 border-[#243046] hover:text-neutral-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Búsqueda web (Gemini)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenVoice}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 whitespace-nowrap"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Modo Voz</span>
        </button>
      </header>

      {/* Indicador visible cuando el contexto del Cubo Hexadecimal Matrix está activo */}
      {matrixContext && (
        <div
          role="region"
          aria-label="Contexto activo del Cubo Hexadecimal Matrix"
          className="px-4 py-2.5 bg-amber-950/35 border-b border-amber-500/35"
        >
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-200 min-w-0">
              <Grid3X3 className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-semibold">Contexto activo: Cubo Hexadecimal Matrix</span>
              <span aria-hidden="true" className="text-amber-500/60">·</span>
              <span className="text-amber-100/80 tabular-nums truncate">
                {matrixContext.entriesCount} registros · Último {matrixContext.latestHex} (Φ {matrixContext.latestPhiScore.toFixed(2)})
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenMatrix}
                className="text-amber-300 hover:text-amber-100 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-1"
              >
                Ver cubo
              </button>
              <button
                type="button"
                onClick={onClearMatrixContext}
                aria-label="Quitar contexto del Cubo Hexadecimal Matrix"
                className="flex items-center gap-1 text-neutral-300 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Quitar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Área de mensajes */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {messages.length === 0 ? (
          <div className="max-w-3xl mx-auto py-12 flex flex-col items-center justify-center text-center space-y-6">
            <div
              aria-hidden="true"
              className="w-16 h-16 rounded-2xl bg-amber-400 text-neutral-950 flex items-center justify-center text-3xl font-extrabold"
            >
              Φ
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
                {APP_CONFIG.appName}
              </h1>
              <p className="text-sm text-neutral-400 max-w-lg mx-auto leading-relaxed">
                Asistente en español conectado a Gemini desde el servidor. Si no hay clave configurada o surge un error, el sistema responde de forma honesta en modo demo local.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl text-left pt-2">
              {starterSuggestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (item.isMatrix) {
                      onOpenMatrix();
                    } else if (item.isVisualStudio) {
                      onOpenVisualStudioWithPrompt(item.prompt);
                    } else {
                      onSendMessage(item.prompt, []);
                    }
                  }}
                  className="group flex flex-col justify-between p-4 rounded-2xl bg-[#0f1520] border border-[#1d2739] hover:border-amber-400/50 transition-colors text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <div className="flex items-center justify-between w-full mb-1.5">
                    <span className="font-semibold text-neutral-100 flex items-center gap-2">
                      {item.icon}
                      {item.title}
                    </span>
                    <span className="text-neutral-500">→</span>
                  </div>
                  <p className="text-neutral-400 line-clamp-2 leading-relaxed">
                    {item.isMatrix
                      ? 'Codifica pensamientos en una matriz de 77 bits (7×11), exporta/importa JSON y envía el contexto aquí.'
                      : item.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'model' && (
                  <div
                    aria-hidden="true"
                    className="w-8 h-8 rounded-xl bg-amber-400 text-neutral-950 font-extrabold flex items-center justify-center text-sm shrink-0 mt-0.5"
                  >
                    Φ
                  </div>
                )}

                <div
                  className={`flex flex-col max-w-[88%] sm:max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#1a2436] text-white rounded-br-sm border border-[#2a3852]'
                      : msg.isDemoFallback
                      ? 'bg-[#181512] text-neutral-100 rounded-bl-sm border border-amber-500/40'
                      : 'bg-[#0f1520] text-neutral-100 rounded-bl-sm border border-[#1d2739]'
                  }`}
                >
                  {/* Etiqueta visible y honesta cuando la respuesta es fallback local */}
                  {msg.isDemoFallback && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300 pb-2 mb-2 border-b border-amber-500/25">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Modo demo local — sin conexión a Gemini</span>
                    </div>
                  )}

                  {msg.matrixContextAttached && msg.role === 'user' && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-300 pb-1.5 mb-1.5 border-b border-white/10">
                      <Grid3X3 className="w-3 h-3" />
                      <span>Con contexto del Cubo Hexadecimal Matrix</span>
                    </div>
                  )}

                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {msg.attachments.map((att, idx) => (
                        <div key={idx} className="relative rounded-lg overflow-hidden border border-neutral-700 bg-neutral-900">
                          {att.previewUrl ? (
                            <img src={att.previewUrl} alt={att.name} className="w-24 h-24 object-cover" />
                          ) : (
                            <div className="p-2 text-xs font-mono text-neutral-300">
                              Archivo: {att.name}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap break-words">{renderFormattedContent(msg.content)}</div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-neutral-800">
                      <div className="flex items-center gap-1.5 text-xs text-sky-400 font-semibold mb-2">
                        <Globe className="w-3.5 h-3.5" />
                        <span>Fuentes consultadas por Gemini:</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.sources.map((src, idx) => (
                          <a
                            key={idx}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#161f30] hover:bg-[#202d45] border border-[#24314a] text-xs text-neutral-200 transition-colors"
                          >
                            <span className="truncate max-w-[180px]">{src.title}</span>
                            <ExternalLink className="w-3 h-3 text-neutral-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.role === 'model' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 text-neutral-400 text-xs border-t border-neutral-800/70">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handlePlayVoice(msg.content, msg.id)}
                          className={`flex items-center gap-1 px-2 py-1 rounded-md hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                            playingAudioId === msg.id ? 'text-emerald-400 font-medium' : ''
                          }`}
                        >
                          {playingAudioId === msg.id ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5" />
                              <span>Detener</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Escuchar</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(msg.content, msg.id)}
                          className="flex items-center gap-1 px-2 py-1 rounded-md hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                      <span className="text-[11px] text-neutral-500 font-mono tabular-nums">
                        {msg.isDemoFallback ? 'Demo local' : msg.modelUsed || 'Gemini'} ·{' '}
                        {new Date(msg.timestamp).toLocaleTimeString('es-MX', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 justify-start" role="status" aria-live="polite">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-xl bg-amber-400 text-neutral-950 font-extrabold flex items-center justify-center text-sm shrink-0 mt-0.5"
                >
                  Φ
                </div>
                <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-[#0f1520] border border-[#1d2739] text-xs text-neutral-300">
                  <span>
                    {mode === 'thinker'
                      ? 'Solaris analizando paso a paso con Gemini...'
                      : enableRealtimeSearch
                      ? 'Consultando Gemini con búsqueda web...'
                      : 'Solaris generando respuesta con Gemini...'}
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Área de entrada */}
      <div className="p-4 border-t border-[#1a2232] bg-[#0b0f17]/95">
        <div className="max-w-3xl mx-auto">
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2 p-2 bg-[#111722] rounded-xl border border-[#243046]">
              {attachments.map((att, idx) => (
                <div key={idx} className="relative rounded-lg overflow-hidden border border-neutral-700 bg-neutral-900">
                  {att.previewUrl ? (
                    <img src={att.previewUrl} alt={att.name} className="w-16 h-16 object-cover" />
                  ) : (
                    <div className="w-16 h-16 flex items-center justify-center p-1 text-[10px] font-mono text-neutral-300 text-center break-all">
                      {att.name.slice(0, 12)}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAttachment(idx)}
                    aria-label={`Quitar archivo ${att.name}`}
                    className="absolute top-1 right-1 p-0.5 bg-black/80 rounded-full text-white hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex flex-col rounded-2xl bg-[#111824] border border-[#243046] focus-within:border-amber-400/60 transition-colors"
          >
            <label htmlFor="solaris-chat-input" className="sr-only">
              Escribe tu mensaje para Solaris
            </label>
            <textarea
              id="solaris-chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                matrixContext
                  ? 'Pregunta a Solaris sobre el contexto activo del Cubo Hexadecimal Matrix...'
                  : 'Escribe a Solaris para código, análisis técnico o consultas generales...'
              }
              rows={2}
              className="w-full px-4 py-3 bg-transparent text-sm text-white placeholder-neutral-500 resize-none focus:outline-none"
            />

            <div className="flex items-center justify-between px-3 pb-2.5 pt-1">
              <div className="flex items-center gap-1.5">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  multiple
                  className="hidden"
                  accept="image/*,application/pdf,text/*"
                  aria-label="Adjuntar archivo"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  aria-label="Adjuntar imagen o documento"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVisualStudioWithPrompt(input || 'Estructura geométrica áurea minimalista')}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-neutral-300 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-purple-300" />
                  <span className="hidden sm:inline">Estudio Visual</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[11px] text-neutral-500 font-mono hidden sm:inline">
                  {enableRealtimeSearch ? 'Búsqueda web activa' : 'Solo texto'}
                </span>
                <button
                  type="submit"
                  disabled={(!input.trim() && attachments.length === 0) || isLoading}
                  aria-label="Enviar mensaje"
                  className="p-2 rounded-xl bg-amber-400 text-neutral-950 font-semibold hover:bg-amber-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>

          <div className="text-center mt-2 text-[11px] text-neutral-500">
            {APP_CONFIG.appName} · Verifica siempre la información importante antes de usarla.
          </div>
        </div>
      </div>
    </div>
  );
};
