import React, { useState, useEffect } from 'react';
import { Compass, Search, RefreshCw, ArrowUpRight, Info } from 'lucide-react';
import { TrendItem } from '../types';

interface TrendsViewProps {
  onAskSolaris: (query: string) => void;
}

export const TrendsView: React.FC<TrendsViewProps> = ({ onAskSolaris }) => {
  const [trends, setTrends] = useState<TrendItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [errorMsg, setErrorMsg] = useState('');

  const categories = [
    'Todas',
    'Ciencia y Energía',
    'Arquitectura de Software',
    'Matemática Aplicada',
    'Agro-Tecnología',
    'Criptografía y Hash',
    'Inteligencia Artificial',
  ];

  const fetchTrends = async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await fetch('/api/trends');
      const data = await res.json();
      if (data.trends && Array.isArray(data.trends)) {
        setTrends(data.trends);
      }
    } catch {
      setErrorMsg('No se pudieron cargar los temas de demostración en este momento.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrends();
  }, []);

  const handleCustomSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    onAskSolaris(`Explícame de forma clara y verificable el siguiente tema: "${searchQuery.trim()}"`);
  };

  const filteredTrends = trends.filter((item) => {
    const matchesCat = selectedCategory === 'Todas' || item.category === selectedCategory;
    const matchesSearch =
      item.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.summary.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="flex flex-col h-full bg-[#090c12]/95 text-white overflow-y-auto">
      <header className="px-5 py-5 sm:px-8 border-b border-[#1a2232] bg-[#0b0f17]/90">
        <div className="max-w-5xl mx-auto space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                <Compass className="w-4 h-4 text-sky-400" />
                <span>Solaris · SXcaner</span>
                <span aria-hidden="true" className="text-neutral-600">·</span>
                <span>Datos de demostración</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                Explorador de temas y tendencias
              </h1>
              <p className="text-sm text-neutral-400">
                Catálogo curado de ejemplo (no conectado a redes sociales en vivo). Envía cualquier tema al chat Solaris para profundizar.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchTrends}
              disabled={loading}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#131a27] border border-[#243046] hover:bg-[#1a2436] text-xs font-medium text-neutral-200 transition-colors self-start sm:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Recargar lista</span>
            </button>
          </div>

          <form onSubmit={handleCustomSearch} className="relative">
            <label htmlFor="trends-search-input" className="sr-only">
              Filtrar temas o preguntar en Solaris
            </label>
            <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              id="trends-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtra un tema o escribe una consulta para llevarla al chat Solaris..."
              className="w-full pl-11 pr-32 py-3 rounded-xl bg-[#080b11] border border-[#243046] text-sm text-white placeholder-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            />
            <button
              type="submit"
              disabled={!searchQuery.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-neutral-950 font-semibold text-xs transition-colors disabled:opacity-30"
            >
              Ir al chat
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  selectedCategory === cat
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
                    : 'bg-[#111722] text-neutral-400 border border-[#1d2739] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full px-5 py-6 sm:px-8 space-y-4">
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[#121620] border border-amber-500/30 text-xs text-amber-100">
          <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            <strong>Datos de demostración:</strong> las tarjetas siguientes son temas curados de ejemplo y no representan conteos ni tendencias reales de internet en tiempo real.
          </span>
        </div>

        {errorMsg && (
          <div className="px-4 py-3 rounded-xl bg-rose-950/35 border border-rose-500/40 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-3 text-xs text-neutral-400">
            <RefreshCw className="w-6 h-6 text-sky-400 animate-spin" />
            <span>Cargando temas de demostración...</span>
          </div>
        ) : filteredTrends.length === 0 ? (
          <div className="py-12 text-center space-y-2 rounded-2xl bg-[#0e131d] border border-[#1d2739]">
            <p className="text-neutral-300 text-sm">No se encontraron temas con ese filtro.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('Todas');
              }}
              className="text-xs text-amber-300 hover:underline"
            >
              Restablecer filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTrends.map((trend) => (
              <article
                key={trend.id}
                className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] hover:border-sky-400/40 transition-colors flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-neutral-400">
                    <span className="text-sky-300 font-medium">{trend.category}</span>
                    <span>Datos de demostración</span>
                  </div>
                  <h2 className="font-semibold text-base text-white leading-snug">{trend.topic}</h2>
                  <p className="text-xs text-neutral-400 leading-relaxed">{trend.summary}</p>
                </div>

                <div className="pt-3 border-t border-[#1a2232] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-neutral-500">Consulta sugerida</span>
                  <button
                    type="button"
                    onClick={() => onAskSolaris(trend.query)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-neutral-950 font-semibold text-xs hover:bg-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                  >
                    <span>Preguntar a Solaris</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
