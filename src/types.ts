export type SolarisMode = 'normal' | 'thinker' | 'creative';

export type AppTab =
  | 'chat'
  | 'matrix'
  | 'imagine'
  | 'voice'
  | 'trends'
  | 'wiki'
  | 'solaris'
  | 'agrono';

export interface Attachment {
  name: string;
  mimeType: string;
  data: string; // base64
  previewUrl?: string;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  mode?: SolarisMode;
  sources?: GroundingSource[];
  attachments?: Attachment[];
  generatedImage?: string;
  isDemoFallback?: boolean;
  demoReason?: 'missing_key' | 'quota' | 'auth' | 'error';
  modelUsed?: string;
  matrixContextAttached?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: string;
}

export interface VisualMediaItem {
  id: string;
  prompt: string;
  imageUrl: string;
  aspectRatio: string;
  style: string;
  createdAt: string;
  isDemo?: boolean;
}


export interface TrendItem {
  id: string;
  category: string;
  topic: string;
  postsCount: string;
  summary: string;
  query: string;
  isDemo?: boolean;
}

export interface WikiArticle {
  title: string;
  subtitle: string;
  summary: string;
  keyFacts: Array<{ label: string; value: string }>;
  sections: Array<{ heading: string; content: string }>;
  trivia?: string;
  relatedTopics: string[];
  isDemo?: boolean;
}

export type SolarisScanType = 'all' | 'code' | 'truth' | 'security' | 'document';

export interface SolarisScanPayload {
  content: string;
  scanType: SolarisScanType;
  jurisdiction?: 'MX' | 'INTL';
  metadata?: Record<string, unknown>;
}

export interface SolarisScanReport {
  id: string;
  timestamp: string;
  veracityScore: number;
  securityScore: number;
  efficiencyScore: number;
  jurisdiction: 'MX' | 'INTL';
  verdict: 'APROBADO' | 'ADVERTENCIA' | 'CRÍTICO';
  summary: string;
  vulnerabilities: Array<{
    severity: 'ALTA' | 'MEDIA' | 'BAJA' | 'INFO';
    title: string;
    description: string;
    remediation?: string;
  }>;
  factualChecks: Array<{
    claim: string;
    status: 'VERIFICADO' | 'FALSO' | 'DISPUTADO' | 'NO_CONFIRMABLE';
    details: string;
  }>;
  optimizedArtifact?: string;
  executionTimeMs: number;
  isDemoFallback?: boolean;
}

export interface AgronoMetric {
  sensor: string;
  value: number;
  unit: string;
  status: 'OPTIMO' | 'ALERTA' | 'CRITICO';
  goldenRatioDeviation: number;
}

export interface AgronoReport {
  id: string;
  timestamp: string;
  cropType: string;
  zone: string;
  waterOptimizationScore: number;
  bioSyntheticEfficiency: number;
  metrics: AgronoMetric[];
  recommendations: string[];
  automationScript?: {
    language: 'python' | 'javascript' | 'appsscript';
    code: string;
    description: string;
  };
  summary: string;
  isDemo: boolean;
}

export interface MatrixEntry {
  id: string;
  thought: string;
  bits: number[]; // Exactamente 77 valores (0 o 1), matriz 7x11
  hex: string; // Formato "0x" + 20 dígitos hexadecimales (77 bits con padding superior de 3 bits en 0)
  activeBits: number; // Conteo de bits en 1 (0..77)
  densityPct: number; // Porcentaje de bits activos (0..100)
  phiScore: number; // Ponderación determinista usando Phi = 1.618 (rango 0..161.80)
  hashSeed: string; // Huella corta de 8 caracteres hex
  timestamp: string; // Fecha ISO 8601
}

export interface MatrixChatContextPayload {
  summaryText: string;
  entriesCount: number;
  latestHex: string;
  latestPhiScore: number;
  updatedAt: string;
}
