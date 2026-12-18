/**
 * Configuración segura con valores por defecto para Solaris — Núcleo 1.618 · SXcaner.
 * Todas las variables VITE_* son estrictamente opcionales.
 */

function readEnv(key: string): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })?.env;
    if (metaEnv && typeof metaEnv[key] === 'string' && metaEnv[key]!.trim() !== '') {
      return metaEnv[key]!.trim();
    }
  } catch {
    // Ejecutando fuera de Vite (p. ej. Node.js / tsx)
  }

  try {
    if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
      const val = process.env[key]!.trim();
      if (val !== '') return val;
    }
  } catch {
    // Sin acceso a process.env en navegador
  }

  return '';
}

export const APP_CONFIG = {
  appName: 'Solaris — Núcleo 1.618 · SXcaner',
  brandName: 'Solaris',
  ecosystemName: 'SXcaner',
  solarisVersion: readEnv('VITE_NUCLEO_SOLARIS_VERSION') || '1.618',
  author: readEnv('VITE_AUTHOR') || 'SXcaner',
  appUrl: readEnv('VITE_APP_URL') || '',
  phi: 1.618033988749895,
  phiShort: 1.618,
} as const;
