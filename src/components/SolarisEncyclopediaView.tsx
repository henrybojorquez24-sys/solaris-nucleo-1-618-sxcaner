import React, { useState } from 'react';
import { BookOpen, Search, RefreshCw, Info, AlertTriangle } from 'lucide-react';
import { WikiArticle } from '../types';
import { APP_CONFIG } from '../core/config';

export interface SolarisEncyclopediaViewProps {
  onAskSolaris: (query: string) => void;
}

export const SolarisEncyclopediaView: React.FC<SolarisEncyclopediaViewProps> = ({
  onAskSolaris,
}) => {
  const [searchTopic, setSearchTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [currentArticle, setCurrentArticle] = useState<WikiArticle>({
    title: 'Proporción áurea (Φ = 1.618) en arquitectura de software',
    subtitle: 'Artículo introductorio de demostración · Enciclopedia Solaris',
    summary:
      'El número áureo (Φ = (1 + √5) / 2 ≈ 1.6180339887) aparece en matemáticas, geometría y teoría de algoritmos como una relación armónica entre partes. En esta plataforma de SXcaner se utiliza como constante de ponderación en el Cubo Hexadecimal Matrix (77 bits) y como referencia en los simuladores locales.\n\nEsta ficha inicial es un ejemplo incluido localmente. Puedes buscar cualquier tema en la barra superior para solicitar una síntesis redactada por Gemini desde el servidor (o recibir un resumen de demostración si no hay clave configurada).',
    keyFacts: [
      { label: 'Valor aproximado', value: '1.618033988749895' },
      { label: 'Aplicación local', value: 'Matriz de 77 bits (7×11) · Ponderación Φ' },
      { label: 'Origen del texto', value: 'Datos de demostración' },
      { label: 'Plataforma', value: APP_CONFIG.appName },
    ],
    sections: [
      {
        heading: '1. Qué es la proporción áurea',
        content:
          'Dos cantidades están en proporción áurea si su razón es la misma que la razón de su suma con respecto a la mayor de las dos. Matemáticamente equivale a Φ = 1.6180339887…',
      },
      {
        heading: '2. Uso en dispersión y diseño',
        content:
          'En informática, la constante derivada 2³² / Φ ≈ 0x9e3779b9 se utiliza ampliamente en funciones hash y mezcla de bits porque distribuye los valores de manera uniforme sobre enteros de 32 bits.',
      },
      {
        heading: '3. Rigor y límites',
        content:
          'Aunque es una herramienta matemática útil para particiones y ponderaciones deterministas, su uso no convierte a un programa en inteligencia autónoma ni sustituye mediciones empíricas.',
      },
    ],
    trivia:
      'En el Cubo Hexadecimal Matrix, las celdas de la primera fila, primera columna y múltiplos de 7 u 11 reciben peso Φ = 1.618 dentro del cálculo reproducible.',
    relatedTopics: [
      'Codificación hexadecimal',
      'Funciones hash deterministas',
      'Humedad de suelo en agricultura',
    ],
    isDemo: true,
  });

  const featuredTopics = [
    'Proporción áurea 1.618',
    'Codificación hexadecimal y bits',
    'Arquitectura cliente-servidor segura',
    'Sensores capacitivos de humedad de suelo',
  ];

  const handleSearch = async (topicToSearch: string) => {
    if (!topicToSearch.trim() || isLoading) return;
    try {
      setIsLoading(true);
      setErrorMsg('');
      const res = await fetch('/api/wiki', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topicToSearch.trim() }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'No se pudo consultar el tema.');
      }
      if (data.article && data.article.title) {
        setCurrentArticle({
          ...data.article,
          isDemo: Boolean(data.isDemoFallback || data.article.isDemo),
        });
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al consultar la Enciclopedia Solaris.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#090c12]/95 text-white overflow-y-auto">
      <header className="px-5 py-5 sm:px-8 border-b border-[#1a2232] bg-[#0b0f17]/90">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
              <BookOpen className="w-4 h-4" />
              <span>Solaris · SXcaner</span>
              <span aria-hidden="true" className="text-neutral-600">
                ·
              </span>
              <span className="text-neutral-400">
                Consulta con Gemini o respaldo local
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Enciclopedia Solaris
            </h1>
            <p className="text-sm text-neutral-400">
              Consulta fichas estructuradas en español sobre ciencia, matemáticas, ingeniería y tecnología.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch(searchTopic);
            }}
            className="relative"
          >
            <label htmlFor="solaris-wiki-search-input" className="sr-only">
              Tema a consultar en la Enciclopedia Solaris
            </label>
            <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="solaris-wiki-search-input"
              type="text"
              value={searchTopic}
              onChange={(e) => setSearchTopic(e.target.value)}
              placeholder="Escribe un concepto (p. ej. 'Algoritmo FNV-1a', 'Hidroponía básica', 'Número áureo')..."
              className="w-full pl-11 pr-28 py-3 rounded-xl bg-[#080b11] border border-[#243046] text-sm text-white placeholder-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            />
            <button
              type="submit"
              disabled={!searchTopic.trim() || isLoading}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold text-xs transition-colors disabled:opacity-30 flex items-center gap-1.5"
            >
              {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>Consultar</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-neutral-500 mr-1">Sugerencias:</span>
            {featuredTopics.map((top) => (
              <button
                key={top}
                type="button"
                onClick={() => {
                  setSearchTopic(top);
                  handleSearch(top);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#111722] hover:bg-[#192234] border border-[#1d2739] text-neutral-300 hover:text-white transition-colors"
              >
                {top}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto w-full px-5 py-6 sm:px-8 space-y-6">
        {errorMsg && (
          <div className="px-4 py-3 rounded-xl bg-rose-950/35 border border-rose-500/40 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3 text-xs text-neutral-400">
            <RefreshCw className="w-6 h-6 text-amber-400 animate-spin" />
            <span>Consultando Enciclopedia Solaris...</span>
          </div>
        ) : (
          <article className="space-y-6">
            {currentArticle.isDemo && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#181512] border border-amber-500/35 text-xs text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Modo demo local — sin conexión a Gemini · Datos de demostración</span>
              </div>
            )}

            <div className="border-b border-[#1b2333] pb-4 space-y-1">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                {currentArticle.title}
              </h2>
              {currentArticle.subtitle && (
                <p className="text-sm text-neutral-400">{currentArticle.subtitle}</p>
              )}
            </div>

            {currentArticle.keyFacts && currentArticle.keyFacts.length > 0 && (
              <div className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-3">
                <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" />
                  <span>Ficha de referencia</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {currentArticle.keyFacts.map((fact, idx) => (
                    <div
                      key={idx}
                      className="bg-[#080b11] p-3 rounded-xl border border-[#192233]"
                    >
                      <div className="text-neutral-500">{fact.label}</div>
                      <div className="text-white font-medium mt-0.5">{fact.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="text-sm leading-relaxed text-neutral-200 whitespace-pre-wrap bg-[#0b0f17] p-5 rounded-2xl border border-[#192233]">
              {currentArticle.summary}
            </div>

            <div className="space-y-5">
              {currentArticle.sections?.map((sec, idx) => (
                <section key={idx} className="space-y-1.5">
                  <h3 className="text-base font-semibold text-white">{sec.heading}</h3>
                  <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
                    {sec.content}
                  </p>
                </section>
              ))}
            </div>

            {currentArticle.trivia && (
              <div className="p-4 rounded-xl bg-[#0e131d] border border-[#243046] text-xs space-y-1">
                <div className="font-semibold text-amber-300">Nota técnica</div>
                <p className="text-neutral-300 leading-relaxed">{currentArticle.trivia}</p>
              </div>
            )}

            <div className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-neutral-400">Temas relacionados</div>
                <div className="flex flex-wrap gap-2">
                  {currentArticle.relatedTopics?.map((rel) => (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => {
                        setSearchTopic(rel);
                        handleSearch(rel);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#151d2d] hover:bg-[#1f2a40] text-xs text-sky-300 transition-colors"
                    >
                      {rel} →
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onAskSolaris(`Profundiza de forma clara sobre el tema: ${currentArticle.title}`)
                }
                className="shrink-0 px-4 py-2 rounded-xl bg-white text-neutral-950 font-semibold text-xs hover:bg-neutral-200 transition-colors"
              >
                Conversar en Solaris
              </button>
            </div>
          </article>
        )}
      </div>
    </div>
  );
};

export const WikiView = SolarisEncyclopediaView;
