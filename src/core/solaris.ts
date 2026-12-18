import { SolarisScanPayload, SolarisScanReport } from '../types';
import { APP_CONFIG } from './config';

/**
 * =========================================================================
 * NÚCLEO SOLARIS 1.618 — COMPONENTE MAESTRO
 * Ecosistema: SXcaner
 * Versión por defecto: 1.618 (configurable vía VITE_NUCLEO_SOLARIS_VERSION)
 * =========================================================================
 */

export const PHI = APP_CONFIG.phi;
export const BITS_MATRIX = 144000;

export class NucleoSolaris1618 {
  estado: string;
  frecuencia: number;
  matrizBits: Uint8Array;
  semillaOrigen: number;
  seguridadH2O: boolean;
  coordenadasInmortales: number;
  autor: string;
  ecosistema: string;
  version: string;
  ultimoPulso: number;
  hashValidacion: string;
  fechaActivacion: string;

  constructor() {
    this.estado = 'INACTIVO';
    this.frecuencia = 0;
    this.matrizBits = new Uint8Array(BITS_MATRIX / 8);
    this.semillaOrigen = 0.126185397;
    this.seguridadH2O = true;
    this.coordenadasInmortales = 17;
    this.autor = APP_CONFIG.author;
    this.ecosistema = APP_CONFIG.ecosystemName;
    this.version = APP_CONFIG.solarisVersion;
    this.ultimoPulso = 0;
    this.hashValidacion = '';
    this.fechaActivacion = '';
  }

  captarEnergia(potenciaEntrada = 1.0): number {
    return potenciaEntrada * PHI;
  }

  activar() {
    const energia = this.captarEnergia(1.0);
    this.frecuencia = Number((energia * PHI).toFixed(6));

    const hashValidacionRaw = (this.frecuencia * this.semillaOrigen).toString(16);
    this.hashValidacion = `0x${hashValidacionRaw.substring(2, 10).toUpperCase().padEnd(8, '0')}`;

    for (let i = 0; i < this.coordenadasInmortales; i++) {
      this.matrizBits[i] = Math.floor((i + 1) * PHI) % 256;
    }

    this.estado = 'SIMULACIÓN_LOCAL_ACTIVA';
    this.fechaActivacion = new Date().toISOString();
    this.ultimoPulso = Number(((Math.sin(Date.now() / 1000) + 1) * PHI).toFixed(6));

    return {
      status: this.estado,
      frecuencia: this.frecuencia,
      matriz: `${BITS_MATRIX} bits`,
      hash: this.hashValidacion,
      coordenadasInmortales: this.coordenadasInmortales,
      seguridadH2O: this.seguridadH2O,
      autor: this.autor,
      ecosistema: this.ecosistema,
      version: this.version,
      ultimoPulso: this.ultimoPulso,
      fechaActivacion: this.fechaActivacion,
      isDemo: true,
    };
  }

  ejecutarCicloVigilancia() {
    if (this.estado !== 'SIMULACIÓN_LOCAL_ACTIVA') {
      this.activar();
    }
    const pulso = (Math.sin(Date.now() / 1000) + 1) * PHI;
    this.ultimoPulso = Number(pulso.toFixed(6));
    return {
      pulso: this.ultimoPulso,
      aislamientoH2O: 'SIMULADO_OK',
      frecuencia: this.frecuencia,
      estado: this.estado,
      timestamp: new Date().toISOString(),
      isDemo: true,
    };
  }

  obtenerTelemetria() {
    if (this.estado !== 'SIMULACIÓN_LOCAL_ACTIVA') {
      this.activar();
    }
    return {
      estado: this.estado,
      frecuencia: this.frecuencia,
      matrizBits: `${BITS_MATRIX} bits (${BITS_MATRIX / 8} bytes)`,
      semillaOrigen: this.semillaOrigen,
      seguridadH2O: this.seguridadH2O ? 'SIMULADO_OK' : 'NO_CONFIGURADO',
      coordenadasInmortales: this.coordenadasInmortales,
      hashValidacion: this.hashValidacion,
      ultimoPulso: this.ultimoPulso || Number(((Math.sin(Date.now() / 1000) + 1) * PHI).toFixed(6)),
      autor: this.autor,
      ecosistema: this.ecosistema,
      version: this.version,
      phi: PHI,
      isDemo: true,
    };
  }
}

export const solarisKernel = new NucleoSolaris1618();
solarisKernel.activar();
solarisKernel.ejecutarCicloVigilancia();

export class GeoMiddleware {
  static resolveJurisdiction(rawHeaderOrParam?: string): 'MX' | 'INTL' {
    if (!rawHeaderOrParam) return 'MX';
    const val = rawHeaderOrParam.toUpperCase();
    if (val.includes('MX') || val.includes('MEX') || val.includes('AMERICA/MEXICO')) {
      return 'MX';
    }
    return 'INTL';
  }

  static sanitizePayload(payload: SolarisScanPayload): { sanitizedContent: string; jurisdiction: 'MX' | 'INTL' } {
    const jurisdiction = payload.jurisdiction || 'MX';
    const sanitizedContent = payload.content.trim();
    return { sanitizedContent, jurisdiction };
  }
}

export class SolarisScanner {
  static staticAnalyze(content: string) {
    const issues: Array<{
      severity: 'ALTA' | 'MEDIA' | 'BAJA' | 'INFO';
      title: string;
      description: string;
      remediation?: string;
    }> = [];

    if (/eval\(|new Function\(|Function\(/i.test(content)) {
      issues.push({
        severity: 'ALTA',
        title: 'Ejecución de código arbitrario (eval)',
        description: 'Uso de eval() o constructor Function() detectado. Permite inyección de código dinámico no controlado.',
        remediation: 'Sustituye por parseo estructurado seguro (p. ej. JSON.parse) o despacho explícito de funciones.',
      });
    }

    if (/SELECT\s+.*FROM\s+.*\+.*['"]|DROP\s+TABLE/i.test(content)) {
      issues.push({
        severity: 'ALTA',
        title: 'Riesgo de inyección SQL / concatenación de consultas',
        description: 'Se detectó concatenación directa de cadenas dentro de una sentencia SQL.',
        remediation: 'Utiliza consultas preparadas con parámetros vinculados.',
      });
    }

    if (/password\s*=\s*['"][^'"]+['"]|api_?key\s*=\s*['"][^'"]+['"]/i.test(content)) {
      issues.push({
        severity: 'ALTA',
        title: 'Credencial o clave en texto plano',
        description: 'Se detectó una posible clave o contraseña escrita directamente en el código.',
        remediation: 'Mueve las credenciales a variables de entorno del servidor.',
      });
    }

    if (/while\s*\(\s*true\s*\)|for\s*\(\s*;\s*;\s*\)/.test(content) && !/break|return/.test(content)) {
      issues.push({
        severity: 'ALTA',
        title: 'Bucle potencialmente infinito',
        description: 'Condición de bucle sin criterio explícito de salida.',
        remediation: 'Agrega un límite de iteraciones o condición de ruptura medible.',
      });
    }

    if (/\.forEach\s*\(.*async/i.test(content)) {
      issues.push({
        severity: 'MEDIA',
        title: 'forEach asíncrono no esperado',
        description: 'Array.prototype.forEach no espera promesas devueltas por callbacks async.',
        remediation: 'Usa un bucle for...of o Promise.all(array.map(...)).',
      });
    }

    return issues;
  }
}

export async function executeSolarisScan(
  payload: SolarisScanPayload,
  remoteEnginePrompt?: (prompt: string) => Promise<string>
): Promise<SolarisScanReport> {
  const startTime = Date.now();
  const { sanitizedContent, jurisdiction } = GeoMiddleware.sanitizePayload(payload);
  const localIssues = SolarisScanner.staticAnalyze(sanitizedContent);

  let aiReportText = '';
  if (remoteEnginePrompt && sanitizedContent.length > 0) {
    try {
      const prompt = `Analiza con rigor técnico el siguiente texto o código en español para el módulo Núcleo Solaris (${APP_CONFIG.solarisVersion}) de ${APP_CONFIG.ecosystemName}:
Contenido a revisar:
"""${sanitizedContent.slice(0, 4000)}"""

Tipo de escaneo: ${payload.scanType}
Jurisdicción de referencia: ${jurisdiction}

Responde únicamente en JSON válido con esta estructura exacta:
{
  "veracityScore": 0,
  "securityScore": 0,
  "efficiencyScore": 0,
  "verdict": "APROBADO",
  "summary": "Resumen analítico en 2 oraciones en español.",
  "vulnerabilities": [{"severity": "ALTA", "title": "...", "description": "...", "remediation": "..."}],
  "factualChecks": [{"claim": "...", "status": "VERIFICADO", "details": "..."}],
  "optimizedArtifact": "Versión sugerida del código o texto si aplica"
}`;
      aiReportText = await remoteEnginePrompt(prompt);
    } catch {
      aiReportText = '';
    }
  }

  let parsed: any = null;
  if (aiReportText) {
    try {
      const cleanJson = aiReportText.replace(/^```json\s*/im, '').replace(/```\s*$/m, '').trim();
      parsed = JSON.parse(cleanJson);
    } catch {
      parsed = null;
    }
  }

  const isDemoFallback = !parsed;
  const hasCritical = localIssues.some((i) => i.severity === 'ALTA');
  const hasWarning = localIssues.length > 0;

  const finalVeracity = typeof parsed?.veracityScore === 'number' ? parsed.veracityScore : isDemoFallback ? 75 : 90;
  const finalSecurity =
    typeof parsed?.securityScore === 'number' ? parsed.securityScore : hasCritical ? 42 : hasWarning ? 74 : 96;
  const finalEfficiency = typeof parsed?.efficiencyScore === 'number' ? parsed.efficiencyScore : hasWarning ? 70 : 88;

  const validVerdicts = ['APROBADO', 'ADVERTENCIA', 'CRÍTICO'];
  const finalVerdict = validVerdicts.includes(parsed?.verdict)
    ? parsed.verdict
    : hasCritical
    ? 'CRÍTICO'
    : hasWarning
    ? 'ADVERTENCIA'
    : 'APROBADO';

  const combinedVulnerabilities = [
    ...localIssues,
    ...((Array.isArray(parsed?.vulnerabilities) ? parsed.vulnerabilities : []).filter(
      (v: any) => v?.title && !localIssues.some((l) => l.title.toLowerCase() === String(v.title).toLowerCase())
    )),
  ];

  const factualChecks = Array.isArray(parsed?.factualChecks)
    ? parsed.factualChecks
    : [
        {
          claim: 'Análisis estático local ejecutado en navegador/servidor',
          status: 'NO_CONFIRMABLE' as const,
          details: 'Solo se verificaron patrones sintácticos locales; la verificación factual externa requiere conexión activa con Gemini.',
        },
        {
          claim: `Etiqueta de jurisdicción de referencia [${jurisdiction}]`,
          status: 'VERIFICADO' as const,
          details: 'Aplicada como parámetro informativo local del reporte.',
        },
      ];

  return {
    id: `solaris-${Date.now()}`,
    timestamp: new Date().toISOString(),
    veracityScore: Math.min(100, Math.max(0, Math.round(finalVeracity))),
    securityScore: Math.min(100, Math.max(0, Math.round(finalSecurity))),
    efficiencyScore: Math.min(100, Math.max(0, Math.round(finalEfficiency))),
    jurisdiction,
    verdict: finalVerdict,
    summary:
      parsed?.summary ||
      `Análisis estático local completado (${jurisdiction}). Se detectaron ${combinedVulnerabilities.length} observaciones sintácticas. Sin conexión a Gemini para evaluación semántica profunda.`,
    vulnerabilities: combinedVulnerabilities,
    factualChecks,
    optimizedArtifact:
      parsed?.optimizedArtifact ||
      (localIssues.length > 0
        ? `// Sugerencia básica local — revisa y corrige las observaciones listadas arriba\n${sanitizedContent}`
        : undefined),
    executionTimeMs: Date.now() - startTime,
    isDemoFallback,
  };
}
