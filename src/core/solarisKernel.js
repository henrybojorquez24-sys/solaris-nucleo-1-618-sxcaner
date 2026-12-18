/**
 * NÚCLEO SOLARIS 1.618 — SERVICIO LOCAL DE DEMOSTRACIÓN
 * Ecosistema: SXcaner
 * Versión por defecto: 1.618 (configurable vía VITE_NUCLEO_SOLARIS_VERSION)
 */

export const PHI = 1.618033988749895;
export const BITS_MATRIX = 144000;

function getOptionalEnv(key, fallback) {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      return String(import.meta.env[key]).trim() || fallback;
    }
  } catch {}
  try {
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
      return String(process.env[key]).trim() || fallback;
    }
  } catch {}
  return fallback;
}

export class NucleoSolaris1618 {
  constructor() {
    this.estado = 'INACTIVO';
    this.frecuencia = 0;
    this.matrizBits = new Uint8Array(BITS_MATRIX / 8);
    this.semillaOrigen = 0.126185397;
    this.seguridadH2O = true;
    this.coordenadasInmortales = 17;
    this.autor = getOptionalEnv('VITE_AUTHOR', 'SXcaner');
    this.ecosistema = 'SXcaner';
    this.version = getOptionalEnv('VITE_NUCLEO_SOLARIS_VERSION', '1.618');
    this.ultimoPulso = 0;
    this.hashValidacion = '';
    this.fechaActivacion = '';
    this.historialEscaneos = [];

    this.activar();
  }

  captarEnergia(potenciaEntrada = 1.0) {
    return potenciaEntrada * PHI;
  }

  activar() {
    const energia = this.captarEnergia(1.0);
    this.frecuencia = Number((energia * PHI).toFixed(6));

    const hash = (this.frecuencia * this.semillaOrigen).toString(16);
    this.hashValidacion = `0x${hash.substring(2, 10).toUpperCase().padEnd(8, '0')}`;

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

  async gestionarEscaneo({ content, scanType = 'all', jurisdiction = 'MX' }) {
    const startTime = Date.now();
    this.ejecutarCicloVigilancia();

    const text = (content || '').trim();
    const issues = [];

    if (/eval\(|new Function\(|Function\(/i.test(text)) {
      issues.push({
        severity: 'ALTA',
        title: 'Ejecución de código arbitrario (eval)',
        description: 'Uso de evaluación dinámica detectado. Permite inyección y ejecución no controlada.',
        remediation: 'Sustituye por parseo estructurado seguro (p. ej. JSON.parse).',
      });
    }

    if (/SELECT\s+.*FROM\s+.*\+.*['"]|DROP\s+TABLE/i.test(text)) {
      issues.push({
        severity: 'ALTA',
        title: 'Riesgo de inyección SQL / concatenación',
        description: 'Concatenación directa de cadenas dentro de sentencias de base de datos.',
        remediation: 'Utiliza consultas preparadas con parámetros vinculados.',
      });
    }

    if (/password\s*=\s*['"][^'"]+['"]|api_?key\s*=\s*['"][^'"]+['"]/i.test(text)) {
      issues.push({
        severity: 'ALTA',
        title: 'Credencial expuesta en texto plano',
        description: 'Se detectó una variable de clave o credencial escrita directamente en el código.',
        remediation: 'Aísla los secretos en variables de entorno del servidor.',
      });
    }

    if (/while\s*\(\s*true\s*\)|for\s*\(\s*;\s*;\s*\)/.test(text) && !/break|return/.test(text)) {
      issues.push({
        severity: 'ALTA',
        title: 'Bucle potencialmente infinito',
        description: 'Bucle sin condición de corte cuantificable detectado.',
        remediation: 'Establece un límite de iteraciones o condición de parada medible.',
      });
    }

    if (/\.forEach\s*\(.*async/i.test(text)) {
      issues.push({
        severity: 'MEDIA',
        title: 'Callback async en Array.forEach',
        description: 'Array.forEach no espera promesas; puede producir condiciones de carrera.',
        remediation: 'Usa un bucle for...of o Promise.all(array.map(...)).',
      });
    }

    let remoteReport = null;
    try {
      const response = await fetch('/api/solaris/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text, scanType, jurisdiction }),
      });
      if (response.ok) {
        const data = await response.json();
        remoteReport = data.report;
      }
    } catch {
      // Procede con análisis estático local honesto
    }

    const hasCritical = issues.some((i) => i.severity === 'ALTA');
    const hasWarning = issues.length > 0;
    const isDemoFallback = !remoteReport || Boolean(remoteReport.isDemoFallback);

    const baseVeracity = remoteReport ? remoteReport.veracityScore : 75;
    const baseSecurity = remoteReport
      ? remoteReport.securityScore
      : hasCritical
      ? 42
      : hasWarning
      ? 74
      : 96;
    const baseEfficiency = remoteReport ? remoteReport.efficiencyScore : hasWarning ? 70 : 88;

    const verdict = remoteReport?.verdict || (hasCritical ? 'CRÍTICO' : hasWarning ? 'ADVERTENCIA' : 'APROBADO');

    const mergedVulnerabilities = [
      ...issues,
      ...((remoteReport && remoteReport.vulnerabilities) || []).filter(
        (rv) => !issues.some((l) => l.title.toLowerCase() === (rv.title || '').toLowerCase())
      ),
    ];

    const factualChecks = (remoteReport && remoteReport.factualChecks) || [
      {
        claim: 'Revisión sintáctica local ejecutada',
        status: 'NO_CONFIRMABLE',
        details: 'Solo se evaluaron reglas locales deterministas. Sin conexión a Gemini para contraste externo.',
      },
      {
        claim: `Etiqueta de jurisdicción [${jurisdiction}]`,
        status: 'VERIFICADO',
        details: 'Aplicada como metadato local del reporte.',
      },
    ];

    const report = {
      id: `solaris-${this.version}-${Date.now()}`,
      timestamp: new Date().toISOString(),
      veracityScore: baseVeracity,
      securityScore: baseSecurity,
      efficiencyScore: baseEfficiency,
      jurisdiction,
      verdict,
      summary:
        (remoteReport && remoteReport.summary) ||
        `Análisis estático local completado (${this.ecosistema} · v${this.version}). Dictamen: ${verdict}. Sin conexión a Gemini para evaluación profunda.`,
      vulnerabilities: mergedVulnerabilities,
      factualChecks,
      optimizedArtifact:
        (remoteReport && remoteReport.optimizedArtifact) ||
        (issues.length > 0 ? `// Revisión sugerida localmente — corrige las observaciones anteriores\n${text}` : undefined),
      executionTimeMs: Date.now() - startTime,
      isDemoFallback,
      kernelTelemetry: this.obtenerTelemetria(),
    };

    this.historialEscaneos.unshift(report);
    if (this.historialEscaneos.length > 20) {
      this.historialEscaneos.pop();
    }

    return report;
  }
}

export const solarisKernelService = new NucleoSolaris1618();
export default solarisKernelService;
