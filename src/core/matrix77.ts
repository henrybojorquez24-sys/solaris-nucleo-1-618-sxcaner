import { MatrixEntry, MatrixChatContextPayload } from '../types';

export const MATRIX_ROWS = 7;
export const MATRIX_COLS = 11;
export const MATRIX_TOTAL_BITS = MATRIX_ROWS * MATRIX_COLS; // 77 bits
export const MATRIX_PHI = 1.618;
export const MATRIX_PHI_PRECISE = 1.618033988749895;
export const MATRIX_STORAGE_KEY = 'solaris_matrix_77_history_v1';

// Peso máximo precalculado de la matriz 7x11 con ponderación Phi = 1.618
// en ejes estructurantes (fila 0, columna 0, índices múltiplos de 7 u 11)
export function getCellPhiWeight(index: number): number {
  const row = Math.floor(index / MATRIX_COLS);
  const col = index % MATRIX_COLS;
  const isStructuralAxis = row === 0 || col === 0 || index % MATRIX_ROWS === 0 || index % MATRIX_COLS === 0;
  return isStructuralAxis ? MATRIX_PHI : 1;
}

const MAX_WEIGHT_SUM = Array.from({ length: MATRIX_TOTAL_BITS }, (_, i) => (i + 1) * getCellPhiWeight(i)).reduce(
  (acc, val) => acc + val,
  0
);

/**
 * Mezcla determinista de 32 bits (estilo FNV-1a + avalancha áurea).
 * No es un algoritmo criptográfico ni de IA; sirve exclusivamente para
 * codificación local reproducible en la simulación del Cubo 77 bits.
 */
function deterministicMix32(input: string, seed: number): number {
  let h = (2166136261 ^ seed) >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  // Constante áurea 2^32 / PHI ≈ 0x9e3779b9
  h ^= h >>> 16;
  h = Math.imul(h, 0x9e3779b9) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Convierte un arreglo exacto de 77 bits (0 o 1) en una cadena hexadecimal de 20 caracteres
 * con prefijo "0x". Los 3 bits más significativos del primer nibble quedan en 0.
 */
export function bitsToHex77(bits: number[]): string {
  const padded = [0, 0, 0, ...bits.slice(0, MATRIX_TOTAL_BITS)];
  let hex = '';
  for (let i = 0; i < 80; i += 4) {
    const nibble = (padded[i] << 3) | (padded[i + 1] << 2) | (padded[i + 2] << 1) | padded[i + 3];
    hex += nibble.toString(16).toUpperCase();
  }
  return `0x${hex}`;
}

export function formatHexGrouped(hex: string): string {
  const clean = hex.replace(/^0x/i, '').toUpperCase();
  return '0x ' + (clean.match(/.{1,4}/g)?.join(' ') || clean);
}

export function calculatePhiScoreFromBits(bits: number[]): number {
  let weightSum = 0;
  for (let i = 0; i < MATRIX_TOTAL_BITS; i++) {
    if (bits[i] === 1) {
      weightSum += (i + 1) * getCellPhiWeight(i);
    }
  }
  if (MAX_WEIGHT_SUM === 0) return 0;
  return Number(((weightSum / MAX_WEIGHT_SUM) * MATRIX_PHI * 100).toFixed(2));
}

/**
 * Codifica de forma determinista un texto en una matriz de 77 bits (7×11),
 * su representación hexadecimal y su puntuación ponderada con Phi = 1.618.
 */
export function encodeThoughtTo77Bits(rawThought: string): MatrixEntry {
  const thought = rawThought.trim();
  const w0 = deterministicMix32(thought, 0x16180339);
  const w1 = deterministicMix32(thought, 0x88749895);
  const w2 = deterministicMix32(thought, (w0 ^ w1) >>> 0);

  const bits: number[] = [];
  for (let i = 0; i < MATRIX_TOTAL_BITS; i++) {
    let bit = 0;
    if (i < 32) {
      bit = (w0 >>> (31 - i)) & 1;
    } else if (i < 64) {
      bit = (w1 >>> (63 - i)) & 1;
    } else {
      bit = (w2 >>> (76 - i)) & 1;
    }
    bits.push(bit);
  }

  const activeBits = bits.reduce((sum, b) => sum + b, 0);
  const densityPct = Number(((activeBits / MATRIX_TOTAL_BITS) * 100).toFixed(1));
  const hex = bitsToHex77(bits);
  const phiScore = calculatePhiScoreFromBits(bits);
  const hashSeed = w0.toString(16).toUpperCase().padStart(8, '0');
  const timestamp = new Date().toISOString();

  return {
    id: `mtx-${hashSeed}-${Date.now()}`,
    thought,
    bits,
    hex,
    activeBits,
    densityPct,
    phiScore,
    hashSeed,
    timestamp,
  };
}

export function loadMatrixHistory(): MatrixEntry[] {
  try {
    const saved = localStorage.getItem(MATRIX_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    const validation = validateMatrixImport(parsed);
    return validation.ok ? validation.entries : [];
  } catch {
    return [];
  }
}

export function saveMatrixHistory(entries: MatrixEntry[]): void {
  try {
    localStorage.setItem(MATRIX_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Almacenamiento lleno o no disponible
  }
}

export function exportMatrixHistoryJson(entries: MatrixEntry[]): string {
  const payload = {
    module: 'Cubo Hexadecimal Matrix',
    core: 'Núcleo Solaris 1.618',
    author: 'SXcaner',
    mode: 'Simulación local de demostración',
    dimensions: { rows: MATRIX_ROWS, cols: MATRIX_COLS, totalBits: MATRIX_TOTAL_BITS },
    phi: MATRIX_PHI,
    exportedAt: new Date().toISOString(),
    count: entries.length,
    entries,
  };
  return JSON.stringify(payload, null, 2);
}

export function validateMatrixImport(
  raw: unknown
): { ok: true; entries: MatrixEntry[] } | { ok: false; error: string } {
  let list: unknown;

  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw && typeof raw === 'object' && 'entries' in raw) {
    list = (raw as { entries: unknown }).entries;
  } else {
    return {
      ok: false,
      error: 'Estructura inválida: el archivo JSON debe ser una lista o contener la propiedad "entries".',
    };
  }

  if (!Array.isArray(list)) {
    return {
      ok: false,
      error: 'El campo "entries" debe ser un arreglo de registros.',
    };
  }

  if (list.length === 0) {
    return {
      ok: false,
      error: 'El archivo no contiene registros para importar.',
    };
  }

  const hexRegex = /^0x[0-9a-fA-F]{20}$/;
  const validated: MatrixEntry[] = [];

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    if (!item || typeof item !== 'object') {
      return {
        ok: false,
        error: `El registro #${i + 1} no es un objeto válido.`,
      };
    }

    const obj = item as Record<string, unknown>;
    const thought = typeof obj.thought === 'string' ? obj.thought.trim() : '';
    if (!thought || thought.length > 2000) {
      return {
        ok: false,
        error: `El registro #${i + 1} debe incluir un texto "thought" no vacío (máx. 2,000 caracteres).`,
      };
    }

    if (
      !Array.isArray(obj.bits) ||
      obj.bits.length !== MATRIX_TOTAL_BITS ||
      !obj.bits.every((b) => b === 0 || b === 1)
    ) {
      return {
        ok: false,
        error: `El registro #${i + 1} no tiene exactamente 77 bits válidos (valores 0 o 1).`,
      };
    }

    const bits = obj.bits as number[];
    const expectedHex = bitsToHex77(bits);
    const hex = typeof obj.hex === 'string' && hexRegex.test(obj.hex) ? obj.hex.toUpperCase().replace(/^0X/, '0x') : expectedHex;

    const timestampRaw = typeof obj.timestamp === 'string' ? obj.timestamp : '';
    const parsedDate = Date.parse(timestampRaw);
    if (!timestampRaw || Number.isNaN(parsedDate)) {
      return {
        ok: false,
        error: `El registro #${i + 1} tiene una fecha "timestamp" inválida.`,
      };
    }

    const activeBits = bits.reduce((sum, b) => sum + b, 0);
    const densityPct = Number(((activeBits / MATRIX_TOTAL_BITS) * 100).toFixed(1));
    const phiScore = calculatePhiScoreFromBits(bits);
    const hashSeed =
      typeof obj.hashSeed === 'string' && /^[0-9a-fA-F]{4,16}$/.test(obj.hashSeed)
        ? obj.hashSeed.toUpperCase()
        : expectedHex.slice(2, 10);

    const id =
      typeof obj.id === 'string' && obj.id.trim().length > 0 && obj.id.length <= 80
        ? obj.id.trim()
        : `mtx-imp-${hashSeed}-${i}`;

    validated.push({
      id,
      thought,
      bits,
      hex: expectedHex === hex ? expectedHex : expectedHex,
      activeBits,
      densityPct,
      phiScore,
      hashSeed,
      timestamp: new Date(parsedDate).toISOString(),
    });
  }

  return { ok: true, entries: validated };
}

export function buildMatrixChatContext(entries: MatrixEntry[], maxEntries = 5): MatrixChatContextPayload | null {
  if (!entries || entries.length === 0) return null;
  const recent = entries.slice(0, maxEntries);
  const lines = recent.map((entry, idx) => {
    const fecha = new Date(entry.timestamp).toLocaleString('es-MX', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
    return `${idx + 1}. "${entry.thought}" | Hex: ${entry.hex} | Bits activos: ${entry.activeBits}/77 (${entry.densityPct}%) | Ponderación Φ(1.618): ${entry.phiScore} | Fecha: ${fecha}`;
  });

  const summaryText = [
    `[Contexto activo: Cubo Hexadecimal Matrix — Núcleo Solaris 1.618 (Simulación local de demostración)]`,
    `Total de pensamientos guardados localmente: ${entries.length}`,
    `Últimos ${recent.length} registros:`,
    ...lines,
  ].join('\n');

  return {
    summaryText,
    entriesCount: entries.length,
    latestHex: recent[0].hex,
    latestPhiScore: recent[0].phiScore,
    updatedAt: new Date().toISOString(),
  };
}
