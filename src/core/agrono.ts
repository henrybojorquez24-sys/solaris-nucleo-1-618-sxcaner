import { AgronoReport, AgronoMetric } from '../types';
import { PHI } from './solarisKernel';
import { APP_CONFIG } from './config';

/**
 * =========================================================================
 * MÓDULO AGRONÓ — SIMULADOR DE REFERENCIA (DATOS DE DEMOSTRACIÓN)
 * Ecosistema: SXcaner · Núcleo Solaris 1.618
 * =========================================================================
 */

export interface AgronoInputData {
  cropType: string;
  zone: string;
  soilMoisturePct?: number;
  temperatureC?: number;
  humidityPct?: number;
  phLevel?: number;
  ecMsm?: number;
  solarRadiationWm2?: number;
  notes?: string;
}

export class AgronoEngine {
  static analyzeCropEnvironment(input: AgronoInputData): AgronoReport {
    const soilMoisture = Number(input.soilMoisturePct ?? 45);
    const temp = Number(input.temperatureC ?? 24);
    const humidity = Number(input.humidityPct ?? 60);
    const ph = Number(input.phLevel ?? 6.4);
    const ec = Number(input.ecMsm ?? 1.62);
    const radiation = Number(input.solarRadiationWm2 ?? 580);

    const metrics: AgronoMetric[] = [
      {
        sensor: 'Humedad de suelo',
        value: soilMoisture,
        unit: '%',
        status: soilMoisture >= 40 && soilMoisture <= 65 ? 'OPTIMO' : soilMoisture < 40 ? 'ALERTA' : 'CRITICO',
        goldenRatioDeviation: Number(Math.abs(soilMoisture - 100 / PHI).toFixed(2)),
      },
      {
        sensor: 'Temperatura ambiente',
        value: temp,
        unit: '°C',
        status: temp >= 18 && temp <= 29 ? 'OPTIMO' : 'ALERTA',
        goldenRatioDeviation: Number(Math.abs(temp - 15 * PHI).toFixed(2)),
      },
      {
        sensor: 'Humedad relativa',
        value: humidity,
        unit: '%',
        status: humidity >= 50 && humidity <= 75 ? 'OPTIMO' : 'ALERTA',
        goldenRatioDeviation: Number(Math.abs(humidity - 100 * (PHI - 1)).toFixed(2)),
      },
      {
        sensor: 'pH del suelo',
        value: ph,
        unit: 'pH',
        status: ph >= 6.0 && ph <= 6.8 ? 'OPTIMO' : ph >= 5.5 && ph <= 7.2 ? 'ALERTA' : 'CRITICO',
        goldenRatioDeviation: Number(Math.abs(ph - 4 * PHI).toFixed(2)),
      },
      {
        sensor: 'Conductividad eléctrica (EC)',
        value: ec,
        unit: 'mS/cm',
        status: ec >= 1.2 && ec <= 2.2 ? 'OPTIMO' : 'ALERTA',
        goldenRatioDeviation: Number(Math.abs(ec - PHI).toFixed(2)),
      },
      {
        sensor: 'Radiación PAR',
        value: radiation,
        unit: 'W/m²',
        status: radiation >= 400 && radiation <= 850 ? 'OPTIMO' : 'ALERTA',
        goldenRatioDeviation: Number(Math.abs(radiation - 500 * (PHI - 1)).toFixed(2)),
      },
    ];

    const waterScore = Math.min(100, Math.max(20, Math.round(100 - Math.abs(soilMoisture - 52) * 1.6)));
    const bioSyntheticEfficiency = Math.min(
      100,
      Math.max(30, Math.round(98 - (Math.abs(ph - 6.5) * 12 + Math.abs(ec - 1.618) * 8)))
    );

    const recommendations: string[] = [];
    if (soilMoisture < 45) {
      recommendations.push(
        `Ejemplo de cálculo: incrementar pulso de riego de referencia (~${Number((1.618 * 12).toFixed(1))} L/m²) según calibración local.`
      );
    } else if (soilMoisture > 65) {
      recommendations.push('Reducir frecuencia de riego para evitar exceso de humedad radicular.');
    } else {
      recommendations.push('La humedad simulada se encuentra dentro del rango de referencia (45%–65%).');
    }

    if (ph < 6.0) {
      recommendations.push('Revisar acidez del sustrato; rango de referencia sugerido entre 6.0 y 6.8 pH.');
    } else if (ph > 7.0) {
      recommendations.push('Evaluar acidificación controlada según análisis real de laboratorio.');
    }

    if (ec > 2.2) {
      recommendations.push('Revisar concentración de sales disueltas antes de fertilizar.');
    }

    recommendations.push(
      `Estos cálculos son orientativos (Datos de demostración · ${APP_CONFIG.ecosystemName} / Solaris ${APP_CONFIG.solarisVersion}); valida siempre con sensores reales.`
    );

    const automationScript = {
      language: 'python' as const,
      description: 'Plantilla educativa en Python (simulación local, sin conexión directa a hardware)',
      code: `# Plantilla educativa — Módulo Agronó · ${APP_CONFIG.ecosystemName}
# Núcleo Solaris ${APP_CONFIG.solarisVersion} (Datos de demostración)

PHI = 1.618033988749895
SOIL_TARGET_MOISTURE = 55.0  # % de referencia

def calcular_pulso_riego(humedad_actual, temp_ambiente):
    deficit = max(0, SOIL_TARGET_MOISTURE - humedad_actual)
    coeficiente_termico = 1.0 + ((temp_ambiente - 20) * 0.02)
    duracion_segundos = deficit * PHI * coeficiente_termico
    return round(duracion_segundos, 2)

def ciclo_ejemplo():
    humedad_simulada = ${soilMoisture}
    temp_simulada = ${temp}
    segundos_valvula = calcular_pulso_riego(humedad_simulada, temp_simulada)

    print(f"[AGRONÓ · DEMO] Humedad: {humedad_simulada}% | Temp: {temp_simulada}°C")
    print(f"[SOLARIS ${APP_CONFIG.solarisVersion}] Pulso estimado (referencia): {segundos_valvula}s")

if __name__ == "__main__":
    ciclo_ejemplo()
`,
    };

    return {
      id: `agrono-${Date.now()}`,
      timestamp: new Date().toISOString(),
      cropType: input.cropType || 'Cultivo de prueba',
      zone: input.zone || 'Zona de demostración',
      waterOptimizationScore: waterScore,
      bioSyntheticEfficiency,
      metrics,
      recommendations,
      automationScript,
      summary: `Simulación local Agronó completada para [${input.cropType || 'Cultivo'}]. Índice hídrico de demostración: ${waterScore}% | Eficiencia simulada: ${bioSyntheticEfficiency}%.`,
      isDemo: true,
    };
  }
}

export const agronoEngine = AgronoEngine;
