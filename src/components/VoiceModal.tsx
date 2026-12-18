import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  X,
  Volume2,
  VolumeX,
  AlertTriangle,
  Radio,
} from 'lucide-react';

interface VoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendTranscriptToChat: (
    userText: string,
    aiText: string,
    isDemoFallback?: boolean
  ) => void;
}

type SpeechRatePreset = 'slow' | 'normal' | 'fast';

const RATE_VALUES: Record<SpeechRatePreset, { label: string; rate: number }> = {
  slow: { label: 'Pausado (0.88x)', rate: 0.88 },
  normal: { label: 'Normal (1.0x)', rate: 1.0 },
  fast: { label: 'Rápido (1.15x)', rate: 1.15 },
};

export const VoiceModal: React.FC<VoiceModalProps> = ({
  isOpen,
  onClose,
  onSendTranscriptToChat,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [userTranscript, setUserTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isDemoFallback, setIsDemoFallback] = useState(false);
  const [demoReason, setDemoReason] = useState('');
  const [speechRate, setSpeechRate] = useState<SpeechRatePreset>('normal');
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceError, setVoiceError] = useState('');
  const [manualText, setManualText] = useState('');

  const recognitionRef = useRef<any>(null);
  const transcriptRef = useRef<string>('');
  const sentToChatRef = useRef<boolean>(false);

  // Load browser Spanish voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const spanishVoices = voices.filter((v) =>
        v.lang.toLowerCase().startsWith('es')
      );
      setAvailableVoices(spanishVoices);
      if (spanishVoices.length > 0) {
        const mxVoice = spanishVoices.find((v) =>
          v.lang.toLowerCase().includes('es-mx')
        );
        setSelectedVoiceURI((prev) => prev || mxVoice?.voiceURI || spanishVoices[0].voiceURI);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  // Close on Escape and stop audio when closed
  useEffect(() => {
    if (!isOpen) {
      stopVoice();
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopVoice();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const stopVoice = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsListening(false);
    setIsSpeaking(false);
    setIsThinking(false);
  };

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError(
        'Tu navegador no admite entrada de voz. Puedes escribir tu pregunta en el campo inferior.'
      );
      return;
    }

    stopVoice();
    setVoiceError('');
    setAiResponse('');
    setIsDemoFallback(false);
    setDemoReason('');
    transcriptRef.current = '';
    setUserTranscript('');

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'es-MX';
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let fullText = '';
        for (let i = 0; i < event.results.length; ++i) {
          fullText += event.results[i][0].transcript;
        }
        transcriptRef.current = fullText;
        setUserTranscript(fullText);
      };

      recognition.onerror = (e: any) => {
        setIsListening(false);
        const errType = e?.error || '';
        if (errType === 'not-allowed') {
          setVoiceError(
            'Permiso de micrófono denegado. Habilítalo en tu navegador o escribe tu mensaje abajo.'
          );
        } else if (errType === 'no-speech') {
          setVoiceError(
            'No se detectó voz. Pulsa el micrófono de nuevo cuando estés listo.'
          );
        } else if (errType === 'audio-capture') {
          setVoiceError(
            'No se detectó un micrófono disponible. Puedes escribir abajo para escuchar a Solaris.'
          );
        } else {
          setVoiceError(
            'Ocurrió un problema con el reconocimiento de voz. Intenta de nuevo o escribe tu pregunta.'
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        const finalQuery = transcriptRef.current.trim();
        if (finalQuery) {
          processVoiceQuery(finalQuery);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError(
        'No se pudo iniciar el micrófono. Escribe tu pregunta en el campo inferior.'
      );
    }
  };

  const commitTranscriptOnce = (
    queryText: string,
    replyText: string,
    fallbackFlag: boolean
  ) => {
    if (sentToChatRef.current) return;
    if (queryText.trim() && replyText.trim()) {
      sentToChatRef.current = true;
      onSendTranscriptToChat(queryText, replyText, fallbackFlag);
    }
  };

  const speakWithBrowser = (
    queryText: string,
    replyText: string,
    fallbackFlag: boolean
  ) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsSpeaking(false);
      setVoiceError(
        'Tu navegador no admite síntesis de voz en audio. La respuesta se muestra en pantalla.'
      );
      commitTranscriptOnce(queryText, replyText, fallbackFlag);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const cleanText = replyText
        .replace(/[#*_`~>]/g, '')
        .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
        .slice(0, 700);

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'es-MX';
      utterance.rate = RATE_VALUES[speechRate].rate;

      const matchedVoice = availableVoices.find(
        (v) => v.voiceURI === selectedVoiceURI
      );
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        commitTranscriptOnce(queryText, replyText, fallbackFlag);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        commitTranscriptOnce(queryText, replyText, fallbackFlag);
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
      commitTranscriptOnce(queryText, replyText, fallbackFlag);
    }
  };

  const processVoiceQuery = async (queryText: string) => {
    sentToChatRef.current = false;
    setIsThinking(true);
    setVoiceError('');
    setAiResponse('');
    setIsDemoFallback(false);
    setDemoReason('');

    try {
      const chatRes = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: queryText }],
          mode: 'normal',
          enableRealtimeSearch: false,
        }),
      });

      const chatData = await chatRes.json().catch(() => null);

      if (!chatRes.ok || !chatData) {
        const msg =
          chatData?.error ||
          'El servidor no pudo procesar la consulta de voz. Intenta de nuevo.';
        setIsThinking(false);
        setVoiceError(msg);
        return;
      }

      const reply =
        typeof chatData.text === 'string' && chatData.text.trim()
          ? chatData.text
          : 'No se recibió contenido de respuesta.';
      const fallbackFlag = Boolean(chatData.isDemoFallback);

      setAiResponse(reply);
      setIsDemoFallback(fallbackFlag);
      setDemoReason(fallbackFlag ? chatData.demoReason || '' : '');
      setIsThinking(false);

      speakWithBrowser(queryText, reply, fallbackFlag);
    } catch {
      setIsThinking(false);
      setVoiceError(
        'No se pudo conectar con el servidor de Solaris. Verifica que la vista previa siga activa.'
      );
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = manualText.trim();
    if (!text || isThinking) return;
    transcriptRef.current = text;
    setUserTranscript(text);
    setManualText('');
    processVoiceQuery(text);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="solaris-voice-title"
    >
      <div className="relative w-full max-w-xl rounded-3xl bg-[#0c1017] border border-[#1e273a] p-6 sm:p-8 flex flex-col items-center justify-between min-h-[560px] shadow-2xl text-center">
        {/* Top Header */}
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-sky-400" aria-hidden="true" />
            <span
              id="solaris-voice-title"
              className="text-xs uppercase font-mono font-semibold tracking-wider text-sky-300"
            >
              Modo de Voz Solaris · SXcaner
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              stopVoice();
              onClose();
            }}
            aria-label="Cerrar modo de voz"
            className="p-2 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Central Visual Indicator */}
        <div className="my-auto flex flex-col items-center justify-center py-6">
          <div className="relative flex items-center justify-center">
            <div
              className={`absolute w-52 h-52 rounded-full border transition-all duration-500 ${
                isSpeaking
                  ? 'border-emerald-400/50 scale-105'
                  : isListening
                  ? 'border-sky-400/50 scale-105'
                  : 'border-neutral-800/60'
              }`}
            />

            <div
              className={`w-36 h-36 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl border ${
                isSpeaking
                  ? 'bg-gradient-to-tr from-emerald-500/90 via-teal-400/90 to-sky-400/90 border-emerald-300/60 scale-105'
                  : isListening
                  ? 'bg-gradient-to-tr from-sky-600 via-blue-500 to-cyan-400 border-sky-300/60 scale-105'
                  : isThinking
                  ? 'bg-gradient-to-tr from-amber-500/80 to-sky-600/80 border-amber-300/50'
                  : 'bg-[#151c29] border-[#263248]'
              }`}
              aria-hidden="true"
            >
              {isSpeaking ? (
                <Volume2 className="w-10 h-10 text-neutral-950" />
              ) : isListening ? (
                <Mic className="w-10 h-10 text-white" />
              ) : (
                <span className="text-2xl font-mono font-bold text-sky-300 select-none">
                  Φ
                </span>
              )}
            </div>
          </div>

          {/* Honest Status Label */}
          <div className="mt-8 space-y-2.5 max-w-md">
            <h3 className="text-lg font-semibold text-white tracking-tight">
              {isSpeaking
                ? 'Reproduciendo respuesta con voz del navegador…'
                : isThinking
                ? 'Consultando a Solaris…'
                : isListening
                ? 'Escuchando tu voz (es-MX)…'
                : 'Pulsa el micrófono para hablar con Solaris'}
            </h3>

            {isDemoFallback && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[11px] font-medium text-amber-200">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Modo demo local — sin conexión a Gemini</span>
              </div>
            )}

            {demoReason && isDemoFallback && (
              <p className="text-[11px] text-amber-200/80">{demoReason}</p>
            )}

            {voiceError ? (
              <p
                role="alert"
                className="text-xs text-amber-200 bg-amber-500/15 border border-amber-500/30 px-3 py-2 rounded-xl"
              >
                {voiceError}
              </p>
            ) : (
              <p className="text-xs text-neutral-300 min-h-[40px] px-3 leading-relaxed">
                {userTranscript && !aiResponse
                  ? `Tú: "${userTranscript}"`
                  : aiResponse
                  ? `Solaris: "${aiResponse.slice(0, 180)}${
                      aiResponse.length > 180 ? '…' : ''
                    }"`
                  : 'Usa el micrófono o escribe tu pregunta. El audio se reproduce con el motor de voz local de tu navegador.'}
              </p>
            )}
          </div>
        </div>

        {/* Controls & Text Fallback */}
        <div className="w-full space-y-3">
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={isListening ? stopVoice : startListening}
              aria-label={isListening ? 'Detener micrófono' : 'Activar micrófono'}
              className={`p-4 rounded-full shadow-lg transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1017] ${
                isListening
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-sky-500 text-neutral-950 hover:bg-sky-400'
              }`}
            >
              {isListening ? (
                <MicOff className="w-6 h-6" />
              ) : (
                <Mic className="w-6 h-6" />
              )}
            </button>

            {isSpeaking && (
              <button
                type="button"
                onClick={stopVoice}
                aria-label="Detener audio"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              >
                <VolumeX className="w-4 h-4" />
                <span>Silenciar</span>
              </button>
            )}
          </div>

          <form
            onSubmit={handleManualSubmit}
            className="flex gap-2 max-w-md mx-auto w-full pt-1"
          >
            <label htmlFor="solaris-voice-input" className="sr-only">
              Escribe tu pregunta para escuchar a Solaris
            </label>
            <input
              id="solaris-voice-input"
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="O escribe aquí tu pregunta para Solaris…"
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#141b27] border border-[#243046] text-xs text-white placeholder-neutral-400 focus-visible:outline-none focus-visible:border-sky-400 focus-visible:ring-1 focus-visible:ring-sky-400"
            />
            <button
              type="submit"
              disabled={!manualText.trim() || isThinking}
              className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-neutral-950 font-semibold text-xs disabled:opacity-40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              Enviar
            </button>
          </form>

          {/* Voice & Rate Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs text-neutral-300">
            <div className="flex items-center gap-2 bg-[#141a24] px-3 py-1.5 rounded-xl border border-[#222c3f]">
              <label
                htmlFor="solaris-voice-select"
                className="text-neutral-400 font-mono text-[11px]"
              >
                Voz local:
              </label>
              <select
                id="solaris-voice-select"
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="bg-transparent text-white text-xs max-w-[160px] truncate focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400 rounded cursor-pointer"
              >
                {availableVoices.length === 0 ? (
                  <option value="" className="bg-[#141a24]">
                    Predeterminada (es)
                  </option>
                ) : (
                  availableVoices.map((voice) => (
                    <option
                      key={voice.voiceURI}
                      value={voice.voiceURI}
                      className="bg-[#141a24]"
                    >
                      {voice.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="flex items-center gap-2 bg-[#141a24] px-3 py-1.5 rounded-xl border border-[#222c3f]">
              <label
                htmlFor="solaris-rate-select"
                className="text-neutral-400 font-mono text-[11px]"
              >
                Ritmo:
              </label>
              <select
                id="solaris-rate-select"
                value={speechRate}
                onChange={(e) =>
                  setSpeechRate(e.target.value as SpeechRatePreset)
                }
                className="bg-transparent text-white text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400 rounded cursor-pointer"
              >
                {(Object.keys(RATE_VALUES) as SpeechRatePreset[]).map((key) => (
                  <option key={key} value={key} className="bg-[#141a24]">
                    {RATE_VALUES[key].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="text-[11px] text-neutral-400">
            Síntesis de audio mediante Web Speech API local del navegador.
          </p>
        </div>
      </div>
    </div>
  );
};
