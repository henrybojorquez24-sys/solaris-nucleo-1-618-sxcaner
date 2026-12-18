import React, { useState } from 'react';
import {
  Sprout,
  Droplets,
  Sun,
  Activity,
  Code2,
  Copy,
  Check,
  CheckCircle2,
  Zap,
  Info,
} from 'lucide-react';
import { AgronoReport } from '../types';
import { APP_CONFIG } from '../core/config';

interface AgronoViewProps {
  onAskSolaris?: (prompt: string) => void;
}

export const AgronoView: React.FC<AgronoViewProps> = ({ onAskSolaris }) => {
  const [cropType, setCropType] = useState('Aguacate Hass');
  const [zone, setZone] = useState('Occidente (Suelo volcánico)');
  const [soilMoisture, setSoilMoisture] = useState(48);
  const [temperature, setTemperature] = useState(23.5);
  const [humidity, setHumidity] = useState(62);
  const [phLevel, setPhLevel] = useState(6.4);
  const [ecLevel, setEcLevel] = useState(1.62);
  const [radiation, setRadiation] = useState(580);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<AgronoReport | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const presets = [
    { name: 'Aguacate Hass', crop: 'Aguacate Hass', zone: 'Michoacán / Jalisco', moisture: 52, temp: 24, hum: 65, ph: 6.3, ec: 1.62, rad: 620 },
    { name: 'Agave Tequilana', crop: 'Agave Tequilana Weber', zone: 'Valles de Jalisco', moisture: 34, temp: 28, hum: 42, ph: 7.1, ec: 1.45, rad: 780 },
    { name: 'Tomate hidropónico', crop: 'Tomate Saladette', zone: 'Invernadero', moisture: 68, temp: 22, hum: 70, ph: 5.9, ec: 2.1, rad: 510 },
    { name: 'Arándano', crop: 'Arándano Biloxi', zone: 'Bajío', moisture: 58, temp: 21, hum: 58, ph: 5.5, ec: 1.75, rad: 590 },
  ];

  const handleAnalyze = async () => {
    try {
      setIsAnalyzing(true);
      setErrorMsg('');
      const res = await fetch('/api/agrono/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cropType,
          zone,
          soilMoisturePct: soilMoisture,
          temperatureC: temperature,
          humidityPct: humidity,
          phLevel,
          ecMsm: ecLevel,
          solarRadiationWm2: radiation,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'No se pudo ejecutar la simulación.');
      }
      if (data.report) {
        setReport(data.report);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error al ejecutar el cálculo de demostración.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopyScript = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col h-full bg-[#090c12]/95 text-neutral-100 overflow-y-auto">
      <header className="px-5 py-5 sm:px-8 border-b border-[#1a2232] bg-[#0b0f17]/90">
        <div className="max-w-5xl mx-auto space-y-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-medium">
              <Sprout className="w-4 h-4" />
              <span>{APP_CONFIG.ecosystemName} · Núcleo Solaris {APP_CONFIG.solarisVersion}</span>
              <span aria-hidden="true" className="text-neutral-600">·</span>
              <span className="text-amber-300">Datos de demostración</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Agronó</h1>
            <p className="text-sm text-neutral-400">
              Simulador local de referencia para variables agronómicas (sin sensores físicos conectados).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-neutral-500">Perfiles de ejemplo:</span>
            {presets.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setCropType(p.crop);
                  setZone(p.zone);
                  setSoilMoisture(p.moisture);
                  setTemperature(p.temp);
                  setHumidity(p.hum);
                  setPhLevel(p.ph);
                  setEcLevel(p.ec);
                  setRadiation(p.rad);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#111722] hover:bg-[#1a2436] border border-[#1d2739] text-neutral-300 hover:text-white transition-colors"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto w-full px-5 py-6 sm:px-8 space-y-6">
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[#121620] border border-amber-500/30 text-xs text-amber-100">
          <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            <strong>Datos de demostración:</strong> todos los indicadores de esta pantalla se calculan localmente a partir de los controles deslizantes y no provienen de hardware IoT en vivo.
          </span>
        </div>

        <section className="p-5 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="agrono-crop" className="text-xs text-neutral-300 font-medium">
                Cultivo / variedad
              </label>
              <input
                id="agrono-crop"
                type="text"
                value={cropType}
                onChange={(e) => setCropType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#080b11] border border-[#243046] text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="agrono-zone" className="text-xs text-neutral-300 font-medium">
                Zona / región
              </label>
              <input
                id="agrono-zone"
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#080b11] border border-[#243046] text-xs text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-2">
              <label htmlFor="agrono-moisture" className="flex justify-between items-center text-xs">
                <span className="text-neutral-300 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5 text-sky-400" />
                  Humedad de suelo
                </span>
                <span className="text-sky-300 font-mono font-bold tabular-nums">{soilMoisture}%</span>
              </label>
              <input
                id="agrono-moisture"
                type="range"
                min="10"
                max="90"
                value={soilMoisture}
                onChange={(e) => setSoilMoisture(Number(e.target.value))}
                className="w-full accent-sky-400 cursor-pointer"
              />
              <span className="text-[11px] text-neutral-500 block">Referencia: 45%–65%</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-2">
              <label htmlFor="agrono-temp" className="flex justify-between items-center text-xs">
                <span className="text-neutral-300 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  Temperatura
                </span>
                <span className="text-amber-300 font-mono font-bold tabular-nums">{temperature}°C</span>
              </label>
              <input
                id="agrono-temp"
                type="range"
                min="10"
                max="45"
                step="0.5"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <span className="text-[11px] text-neutral-500 block">Rango referencia: 18–28°C</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-2">
              <label htmlFor="agrono-ph" className="flex justify-between items-center text-xs">
                <span className="text-neutral-300 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-purple-300" />
                  pH
                </span>
                <span className="text-purple-200 font-mono font-bold tabular-nums">{phLevel}</span>
              </label>
              <input
                id="agrono-ph"
                type="range"
                min="4.5"
                max="9.0"
                step="0.1"
                value={phLevel}
                onChange={(e) => setPhLevel(Number(e.target.value))}
                className="w-full accent-purple-400 cursor-pointer"
              />
              <span className="text-[11px] text-neutral-500 block">Referencia: 6.0–6.8</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-2">
              <label htmlFor="agrono-ec" className="flex justify-between items-center text-xs">
                <span className="text-neutral-300">Conductividad EC</span>
                <span className="text-emerald-300 font-mono font-bold tabular-nums">{ecLevel} mS/cm</span>
              </label>
              <input
                id="agrono-ec"
                type="range"
                min="0.5"
                max="4.0"
                step="0.05"
                value={ecLevel}
                onChange={(e) => setEcLevel(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <span className="text-[11px] text-neutral-500 block">Referencia Φ: 1.618 mS/cm</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-2">
              <label htmlFor="agrono-rad" className="flex justify-between items-center text-xs">
                <span className="text-neutral-300">Radiación PAR</span>
                <span className="text-yellow-300 font-mono font-bold tabular-nums">{radiation} W/m²</span>
              </label>
              <input
                id="agrono-rad"
                type="range"
                min="100"
                max="1100"
                step="10"
                value={radiation}
                onChange={(e) => setRadiation(Number(e.target.value))}
                className="w-full accent-yellow-400 cursor-pointer"
              />
              <span className="text-[11px] text-neutral-500 block">Simulación diaria</span>
            </div>

            <div className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-2">
              <label htmlFor="agrono-hum" className="flex justify-between items-center text-xs">
                <span className="text-neutral-300">Humedad relativa</span>
                <span className="text-teal-300 font-mono font-bold tabular-nums">{humidity}%</span>
              </label>
              <input
                id="agrono-hum"
                type="range"
                min="20"
                max="95"
                value={humidity}
                onChange={(e) => setHumidity(Number(e.target.value))}
                className="w-full accent-teal-400 cursor-pointer"
              />
              <span className="text-[11px] text-neutral-500 block">Referencia: 50%–75%</span>
            </div>
          </div>

          {errorMsg && <div className="text-xs text-rose-300">{errorMsg}</div>}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold text-xs transition-colors disabled:opacity-40"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Calculando simulación...' : 'Ejecutar simulación local'}</span>
            </button>
          </div>
        </section>

        {report && (
          <section className="p-6 rounded-2xl bg-[#0e131d] border border-[#1d2739] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#1a2232]">
              <div className="space-y-0.5">
                <div className="text-xs text-amber-300">
                  Datos de demostración · {report.id}
                </div>
                <div className="text-base font-bold text-white">
                  {report.cropType} · <span className="text-emerald-300 font-medium">{report.zone}</span>
                </div>
              </div>
              <span className="text-xs text-neutral-400 font-mono">Solaris {APP_CONFIG.solarisVersion}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#080b11] border border-[#192233] space-y-1.5">
                <div className="flex justify-between items-center text-xs text-neutral-300">
                  <span>Índice hídrico (Datos de demostración)</span>
                  <span className="text-sky-300 font-mono font-bold text-base tabular-nums">
                    {report.waterOptimizationScore}%
                  </span>
                </div>
                <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-400 rounded-full" style={{ width: `${report.waterOptimizationScore}%` }} />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#080b11] border border-[#192233] space-y-1.5">
                <div className="flex justify-between items-center text-xs text-neutral-300">
                  <span>Eficiencia estimada (Datos de demostración)</span>
                  <span className="text-emerald-300 font-mono font-bold text-base tabular-nums">
                    {report.bioSyntheticEfficiency}%
                  </span>
                </div>
                <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${report.bioSyntheticEfficiency}%` }} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {report.metrics.map((m) => (
                <div key={m.sensor} className="p-3.5 rounded-xl bg-[#080b11] border border-[#192233] space-y-1">
                  <div className="flex justify-between items-center gap-1 text-xs">
                    <span className="text-neutral-400 truncate">{m.sensor}</span>
                    <span
                      className={`text-[11px] font-mono font-semibold shrink-0 ${
                        m.status === 'OPTIMO'
                          ? 'text-emerald-400'
                          : m.status === 'ALERTA'
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <div className="text-lg font-mono font-bold text-white tabular-nums">
                    {m.value} <span className="text-xs font-normal text-neutral-500">{m.unit}</span>
                  </div>
                  <div className="text-[11px] text-neutral-500 tabular-nums">
                    Desviación Φ: {m.goldenRatioDeviation}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Observaciones de referencia</span>
              </h3>
              <ul className="space-y-1.5">
                {report.recommendations.map((rec, i) => (
                  <li key={i} className="p-3 rounded-lg bg-[#080b11] border border-[#192233] text-xs text-neutral-300">
                    {rec}
                  </li>
                ))}
              </ul>
            </div>

            {report.automationScript && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-neutral-300">
                  <span className="font-medium flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-sky-400" />
                    Plantilla Python de ejemplo ({report.automationScript.language})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyScript(report.automationScript!.code)}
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
                  <code>{report.automationScript.code}</code>
                </pre>
              </div>
            )}

            {onAskSolaris && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onAskSolaris(
                      `Revisemos esta simulación de demostración de Agronó para ${report.cropType} (${report.zone}): humedad ${soilMoisture}%, temperatura ${temperature}°C, pH ${phLevel}, EC ${ecLevel} mS/cm.`
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-[#151d2d] hover:bg-[#1e2940] text-xs font-medium text-white border border-[#243046]"
                >
                  Consultar en el chat Solaris →
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
