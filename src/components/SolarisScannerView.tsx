import React, { useState, useEffect } from 'react';
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  Copy,
  Check,
  RefreshCw,
  Terminal,
  FileCode,
  Globe,
  Zap,
  Activity,
} from 'lucide-react';
import { SolarisScanReport, SolarisScanType } from '../types';
import { solarisKernelService } from '../core/solarisKernel';
import { APP_CONFIG } from '../core/config';

interface SolarisScannerViewProps {
  onSendToChat?: (text: string) => void;
}

export const SolarisScannerView: React.FC<SolarisScannerViewProps> = ({ onSendToChat }) => {
  const [content, setContent] = useState('');
  const [scanType, setScanType] = useState<SolarisScanType>('all');
  const [jurisdiction, setJurisdiction] = useState<'MX' | 'INTL'>('MX');
  const [isScanning, setIsScanning] = useState(false);
  const [report, setReport] = useState<SolarisScanReport | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [kernelTelemetry, setKernelTelemetry] = useState(() => solarisKernelService.obtenerTelemetria());
  const [isPulsing, setIsPulsing] = useState(false);

  useEffect(() => {
    setKernelTelemetry(solarisKernelService.obtenerTelemetria());

    fetch('/api/solaris/kernel')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.estado) {
          setKernelTelemetry(data);
        }
      })
      .catch(() => {});
  }, []);

  const handleTriggerPulse = async () => {
    try {
      setIsPulsing(true);
      solarisKernelService.ejecutarCicloVigilancia();
      setKernelTelemetry(solarisKernelService.obtenerTelemetria());

      fetch('/api/solaris/kernel/pulse', { method: 'POST' })
        .then((res) => res.json())
        .then((data) => {
          if (data && data.pulso) {
            setKernelTelemetry((prev) => ({ ...prev, ultimoPulso: data.pulso }));
          }
        })
        .catch(() => {});
    } finally {
      setTimeout(() => setIsPulsing(false), 350);
    }
  };

  const presets = [
    {
      title: 'Código con riesgos comunes',
      type: 'code' as SolarisScanType,
      sample: `// Ejemplo de código con riesgos de seguridad para revisión
async function handleUserLogin(userInput, db) {
  const query = "SELECT * FROM users WHERE username = '" + userInput.user + "'";
  eval("console.log('Validando: ' + userInput.user)");
  return await db.query(query);
}`,
    },
    {
      title: 'Texto técnico de ejemplo',
      type: 'truth' as SolarisScanType,
      sample: `La constante áurea (1.6180339887) se utiliza como referencia de ponderación determinista en el Cubo Hexadecimal Matrix de 77 bits (7×11) del Núcleo Solaris.`,
    },
    {
      title: 'Bucle asíncrono a revisar',
      type: 'all' as SolarisScanType,
      sample: `const items = [{ id: 1 }, { id: 2 }, { id: 3 }];
items.forEach(async (item) => {
  await fetch('/api/ejemplo', { method: 'POST', body: JSON.stringify(item) });
});`,
    },
  ];

  const handleScan = async (overrideContent?: string, overrideType?: SolarisScanType) => {
    const targetContent = overrideContent !== undefined ? overrideContent : content;
    const targetType = overrideType || scanType;
    if (!targetContent.trim() || isScanning) return;

    try {
      setIsScanning(true);
      setErrorMsg('');
      const scanReport = await solarisKernelService.gestionarEscaneo({
        content: targetContent,
        scanType: targetType,
        jurisdiction,
      });
      setReport(scanReport);
      setKernelTelemetry(solarisKernelService.obtenerTelemetria());
    } catch {
      setErrorMsg('No se pudo completar el análisis en este momento.');
    } finally {
      setIsScanning(false);
    }
  };

  const copyArtifact = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col h-full bg-[#090c12]/95 text-neutral-100 overflow-y-auto">
      <header className="px-5 py-5 sm:px-8 border-b border-[#1a2232] bg-[#0b0f17]/90">
        <div className="max-w-5xl mx-auto space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                <Shield className="w-4 h-4 text-sky-400" />
                <span>{APP_CONFIG.ecosystemName}</span>
                <span aria-hidden="true" className="text-neutral-600">·</span>
                <span className="tabular-nums">Versión {APP_CONFIG.solarisVersion}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                Núcleo Solaris {APP_CONFIG.solarisVersion}
              </h1>
              <p className="text-sm text-neutral-400">
                Revisión estática local de código y texto con análisis opcional asistido por Gemini en el servidor.
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-[#0f1520] p-1 rounded-xl border border-[#1d2739] self-start sm:self-auto text-xs">
              <Globe className="w-3.5 h-3.5 text-neutral-400 ml-1.5" />
              <button
                type="button"
                onClick={() => setJurisdiction('MX')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  jurisdiction === 'MX'
                    ? 'bg-sky-500/20 text-sky-200 font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                MX
              </button>
              <button
                type="button"
                onClick={() => setJurisdiction('INTL')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  jurisdiction === 'INTL'
                    ? 'bg-sky-500/20 text-sky-200 font-semibold'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                INTL
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-neutral-500">Ejemplos rápidos:</span>
            {presets.map((p) => (
              <button
                key={p.title}
                type="button"
                onClick={() => {
                  setContent(p.sample);
                  setScanType(p.type);
                  handleScan(p.sample, p.type);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#111722] hover:bg-[#1a2335] border border-[#1d2739] text-neutral-300 hover:text-white transition-colors"
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full px-5 py-6 sm:px-8 space-y-6">
        {/* Panel de métricas simuladas del Núcleo (etiquetado explícitamente) */}
        <section className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1a2232]">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-white">
                  Parámetros de referencia · Núcleo Solaris {APP_CONFIG.solarisVersion}
                </h2>
                <span className="text-xs text-amber-300 font-medium">· Datos de demostración</span>
              </div>
              <div className="text-xs text-neutral-400">
                Autor: {kernelTelemetry.autor} · Estado: {kernelTelemetry.estado}
              </div>
            </div>

            <button
              type="button"
              onClick={handleTriggerPulse}
              disabled={isPulsing}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 text-xs font-medium transition-colors self-start sm:self-auto"
            >
              <Activity className={`w-3.5 h-3.5 ${isPulsing ? 'animate-spin' : ''}`} />
              <span>{isPulsing ? 'Recalculando...' : 'Recalcular pulso demo'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1">
              <span className="text-neutral-400 block">Constante áurea (Φ)</span>
              <span className="text-amber-300 font-mono font-bold text-sm tabular-nums">
                {kernelTelemetry.phi}
              </span>
              <span className="text-[11px] text-neutral-500 block">Constante matemática</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1">
              <span className="text-neutral-400 block">Frecuencia simulada</span>
              <span className="text-sky-300 font-mono font-bold text-sm tabular-nums">
                {kernelTelemetry.frecuencia}
              </span>
              <span className="text-[11px] text-neutral-500 block">Datos de demostración</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1">
              <span className="text-neutral-400 block">Arreglo de bytes local</span>
              <span className="text-neutral-100 font-mono font-bold text-sm tabular-nums">
                18,000 B
              </span>
              <span className="text-[11px] text-neutral-500 block">Simulación en memoria</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1">
              <span className="text-neutral-400 block">Pulso calculado</span>
              <span className="text-emerald-300 font-mono font-bold text-sm tabular-nums">
                {kernelTelemetry.ultimoPulso}
              </span>
              <span className="text-[11px] text-neutral-500 block">Hash {kernelTelemetry.hashValidacion}</span>
            </div>
          </div>
        </section>

        {/* Entrada de análisis */}
        <section className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <label htmlFor="solaris-scan-input" className="flex items-center gap-2 font-semibold text-white">
              <Terminal className="w-4 h-4 text-sky-400" />
              <span>Texto o código para analizar</span>
            </label>

            <div className="flex flex-wrap gap-1">
              {[
                { id: 'all', label: 'Completo' },
                { id: 'code', label: 'Código y seguridad' },
                { id: 'truth', label: 'Revisión de texto' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setScanType(st.id as SolarisScanType)}
                  className={`px-2.5 py-1 rounded-lg text-xs transition-colors ${
                    scanType === st.id
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40 font-medium'
                      : 'bg-[#121825] text-neutral-400 border border-[#1d2739] hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="solaris-scan-input"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Pega código JavaScript/SQL/Python o texto técnico para revisar riesgos básicos..."
            rows={6}
            className="w-full p-4 rounded-xl bg-[#080b11] border border-[#243046] font-mono text-xs text-white placeholder-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 leading-relaxed"
          />

          {errorMsg && (
            <div className="text-xs text-rose-300">{errorMsg}</div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-neutral-500 font-mono tabular-nums">
              {content.length} caracteres · Referencia: {jurisdiction}
            </span>

            <button
              type="button"
              onClick={() => handleScan()}
              disabled={!content.trim() || isScanning}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-neutral-950 font-semibold text-xs hover:bg-neutral-200 transition-colors disabled:opacity-35"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Analizando...</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  <span>Ejecutar análisis</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Resultados */}
        {report && (
          <section className="p-6 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1a2232]">
              <div className="space-y-1">
                <div className="text-xs text-neutral-400">
                  Reporte {report.id}
                  {report.isDemoFallback && ' · Modo demo local — sin conexión a Gemini'}
                </div>
                <div className="text-base font-bold text-white flex items-center gap-2">
                  <span>Dictamen:</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-mono font-bold ${
                      report.verdict === 'APROBADO'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : report.verdict === 'ADVERTENCIA'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {report.verdict}
                  </span>
                </div>
              </div>

              <div className="text-xs text-neutral-400 font-mono tabular-nums">
                {report.executionTimeMs} ms · {report.jurisdiction}
              </div>
            </div>

            {/* Indicadores */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1.5">
                <div className="text-xs text-neutral-400">Claridad / consistencia (Demo)</div>
                <div className="text-2xl font-mono font-bold text-sky-300 tabular-nums">
                  {report.veracityScore}%
                </div>
                <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-sky-400 h-full rounded-full" style={{ width: `${report.veracityScore}%` }} />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1.5">
                <div className="text-xs text-neutral-400">Seguridad sintáctica (Local)</div>
                <div className="text-2xl font-mono font-bold text-amber-300 tabular-nums">
                  {report.securityScore}%
                </div>
                <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      report.securityScore >= 80
                        ? 'bg-emerald-400'
                        : report.securityScore >= 50
                        ? 'bg-amber-400'
                        : 'bg-rose-400'
                    }`}
                    style={{ width: `${report.securityScore}%` }}
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1.5">
                <div className="text-xs text-neutral-400">Eficiencia estimada (Demo)</div>
                <div className="text-2xl font-mono font-bold text-neutral-100 tabular-nums">
                  {report.efficiencyScore}%
                </div>
                <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-neutral-300 h-full rounded-full" style={{ width: `${report.efficiencyScore}%` }} />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#080b11] border border-[#192233] text-xs leading-relaxed text-neutral-200">
              <strong className="text-amber-300 mr-1.5">Resumen:</strong>
              {report.summary}
            </div>

            {report.vulnerabilities.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-neutral-200 flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Observaciones detectadas ({report.vulnerabilities.length})</span>
                </h3>
                {report.vulnerabilities.map((v, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{v.title}</span>
                      <span
                        className={`text-[11px] font-mono font-semibold ${
                          v.severity === 'ALTA'
                            ? 'text-rose-400'
                            : v.severity === 'MEDIA'
                            ? 'text-amber-300'
                            : 'text-sky-300'
                        }`}
                      >
                        {v.severity}
                      </span>
                    </div>
                    <p className="text-neutral-400">{v.description}</p>
                    {v.remediation && (
                      <p className="text-emerald-300 pt-0.5">
                        <strong>Sugerencia:</strong> {v.remediation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {report.factualChecks.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-neutral-200 flex items-center gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Comprobaciones registradas</span>
                </h3>
                {report.factualChecks.map((fc, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-[#080b11] border border-[#192233] flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-medium text-white">{fc.claim}</div>
                      <div className="text-neutral-400">{fc.details}</div>
                    </div>
                    <span className="text-[11px] font-mono text-neutral-300 shrink-0">{fc.status}</span>
                  </div>
                ))}
              </div>
            )}

            {report.optimizedArtifact && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-neutral-300">
                  <span className="font-medium flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-sky-400" />
                    Sugerencia de código
                  </span>
                  <button
                    type="button"
                    onClick={() => copyArtifact(report.optimizedArtifact!)}
                    className="flex items-center gap-1 hover:text-white"
                  >
                    {copied ? (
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
                <pre className="p-4 rounded-xl bg-[#06080d] border border-[#192233] font-mono text-xs text-emerald-200 overflow-x-auto leading-relaxed">
                  <code>{report.optimizedArtifact}</code>
                </pre>
              </div>
            )}

            {onSendToChat && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onSendToChat(
                      `Revisemos este reporte de Núcleo Solaris ${APP_CONFIG.solarisVersion} (Dictamen: ${report.verdict}): ${report.summary}`
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#151d2d] hover:bg-[#1e2940] text-xs font-medium text-white border border-[#243046]"
                >
                  Discutir reporte en el chat →
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
