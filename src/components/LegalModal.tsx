import React, { useState, useRef, useEffect } from 'react';
import { X, Shield, ChevronRight, Scale } from 'lucide-react';
import { APP_CONFIG } from '../core/config';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface InfoSection {
  id: string;
  title: string;
  paragraphs: string[];
}

const INFO_SECTIONS: InfoSection[] = [
  {
    id: 'overview',
    title: '1. Acerca de Solaris',
    paragraphs: [
      `${APP_CONFIG.appName} es una aplicación web modular desarrollada por ${APP_CONFIG.author} (versión del núcleo ${APP_CONFIG.solarisVersion}). Integra chat en español, exploración de temas, enciclopedia asistida, taller visual local, diagnóstico demostrativo del Núcleo Solaris 1.618, panel agrícola demostrativo Agronó y el módulo Cubo Hexadecimal Matrix.`,
      'Toda la interfaz y la información presentada buscan ser transparentes sobre qué funciones usan Gemini del lado del servidor y cuáles operan mediante simulación o demostración local.',
    ],
  },
  {
    id: 'gemini',
    title: '2. Chat con Gemini y modo demo local',
    paragraphs: [
      'Cuando el entorno del servidor dispone de una clave GEMINI_API_KEY válida y cuota disponible, las solicitudes del chat, la enciclopedia y la transferencia de contexto se procesan desde el servidor mediante el SDK oficial @google/genai. La clave nunca se envía ni se expone al navegador.',
      'Si la clave no está configurada, si ocurre un error de red o si se agota la cuota, la aplicación responde con un fallback local honesto visiblemente etiquetado como "Modo demo local — sin conexión a Gemini". Nunca se presentan respuestas locales como si fueran respuestas en vivo de IA.',
    ],
  },
  {
    id: 'demo-data',
    title: '3. Métricas y datos de demostración',
    paragraphs: [
      'Las cifras, tendencias, gráficos, reportes del Núcleo Solaris 1.618, telemetría de Agronó y la galería visual inicial utilizan datos sintéticos o recursos locales generados para fines de demostración.',
      'Toda métrica o cifra no real se marca visiblemente como "Datos de demostración". No representa lecturas reales de sensores, tráfico en vivo, monitoreo externo ni tendencias sociales en tiempo real.',
    ],
  },
  {
    id: 'matrix',
    title: '4. Cubo Hexadecimal Matrix (77 bits)',
    paragraphs: [
      'El módulo Cubo Hexadecimal Matrix transforma cada texto introducido mediante un hash determinista local hacia una matriz visual de 7×11 (77 bits), calcula su representación hexadecimal y aplica una ponderación numérica basada en Φ = 1.618.',
      'Se etiqueta como "Simulación local de demostración". No afirma consciencia, cognición ni aprendizaje real de inteligencia artificial: el término "aprendizaje" se refiere exclusivamente al registro local del historial de entradas en el navegador.',
    ],
  },
  {
    id: 'privacy',
    title: '5. Privacidad y almacenamiento local',
    paragraphs: [
      'Las conversaciones del chat y el historial del Cubo Hexadecimal Matrix se almacenan únicamente en el localStorage de tu navegador para que persistan al recargar la página. Puedes exportar el historial del cubo en formato JSON, importar respaldos validados o eliminar entradas en cualquier momento.',
      'No existe base de datos externa obligatoria ni envío de claves privadas desde el cliente. Si deseas borrar tus datos locales, puedes eliminar las entradas desde la interfaz o limpiar el almacenamiento del sitio en tu navegador.',
    ],
  },
  {
    id: 'terms',
    title: '6. Uso responsable y alcance',
    paragraphs: [
      'Esta aplicación se proporciona "tal cual" con fines informativos, creativos y de demostración técnica. Las respuestas generadas por IA o por simulación local pueden contener errores y no constituyen asesoría médica, legal, financiera ni agronómica profesional.',
      'Verifica siempre la información crítica en fuentes primarias antes de tomar decisiones basadas en los resultados mostrados.',
    ],
  },
];

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, onClose }) => {
  const [activeSection, setActiveSection] = useState<string>(INFO_SECTIONS[0].id);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelectSection = (id: string) => {
    setActiveSection(id);
    const el = sectionRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="relative w-full max-w-4xl rounded-3xl bg-[#0c1017] border border-[#1e273a] shadow-2xl flex flex-col h-[85vh] overflow-hidden text-neutral-200">
        {/* Header */}
        <div className="p-5 border-b border-[#182030] flex items-center justify-between bg-[#0e1420]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-sky-500/15 text-sky-400 border border-sky-500/30">
              <Scale className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="legal-modal-title"
                className="text-lg font-semibold text-white tracking-tight"
              >
                Aviso informativo, privacidad y transparencia
              </h2>
              <p className="text-xs text-neutral-300">
                {APP_CONFIG.appName} · Núcleo Solaris {APP_CONFIG.solarisVersion}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aviso informativo"
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Quick Index */}
        <div className="md:hidden px-4 py-2.5 border-b border-[#182030] bg-[#090d14] flex gap-2 overflow-x-auto">
          {INFO_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSelectSection(s.id)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                activeSection === s.id
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                  : 'text-neutral-300 bg-[#121722] border border-transparent'
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>

        {/* Body Layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* Desktop Sidebar Index */}
          <nav
            aria-label="Secciones informativas"
            className="w-64 border-r border-[#182030] bg-[#090c12] p-3 hidden md:flex flex-col gap-1 overflow-y-auto text-xs"
          >
            <div className="px-2 py-1 font-mono uppercase text-[10px] text-neutral-400 tracking-wider">
              Índice
            </div>
            {INFO_SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSection(s.id)}
                className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  activeSection === s.id
                    ? 'bg-sky-500/15 text-sky-300 font-medium border border-sky-500/30'
                    : 'text-neutral-300 hover:bg-[#121622] hover:text-white border border-transparent'
                }`}
              >
                <span className="truncate">{s.title}</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
              </button>
            ))}
          </nav>

          {/* Content Scroll Area */}
          <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-6 text-sm leading-relaxed text-neutral-300">
            <div className="p-4 rounded-2xl bg-[#111724] border border-[#1d273a] space-y-2 text-xs">
              <div className="font-semibold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-sky-400" aria-hidden="true" />
                <span>Principios de transparencia de {APP_CONFIG.author}</span>
              </div>
              <p className="text-neutral-300">
                Este documento resume cómo opera Solaris, cómo se protege la clave de Gemini en el servidor, qué datos permanecen en tu navegador y cuáles módulos operan como simulación local de demostración.
              </p>
            </div>

            {INFO_SECTIONS.map((section) => (
              <section
                key={section.id}
                ref={(el) => {
                  sectionRefs.current[section.id] = el;
                }}
                id={`legal-section-${section.id}`}
                className="space-y-2 border-t border-[#182030] pt-4 scroll-mt-4"
              >
                <h3 className="text-base font-semibold text-white">
                  {section.title}
                </h3>
                {section.paragraphs.map((paragraph, idx) => (
                  <p key={idx} className="text-xs text-neutral-300 leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#182030] bg-[#07090c] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-neutral-300">
            {APP_CONFIG.appName} · Almacenamiento local en navegador
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-sky-500 text-neutral-950 font-semibold text-xs hover:bg-sky-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
          >
            Entendido y cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
