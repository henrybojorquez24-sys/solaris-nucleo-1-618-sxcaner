import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Configuración opcional con valores por defecto seguros (sin exigir variables de entorno)
const SOLARIS_VERSION = (process.env.VITE_NUCLEO_SOLARIS_VERSION || '').trim() || '1.618';
const SOLARIS_AUTHOR = (process.env.VITE_AUTHOR || '').trim() || 'SXcaner';
const SOLARIS_APP_URL = (process.env.VITE_APP_URL || '').trim() || '';

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Clave de Gemini exclusivamente en el servidor
const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
const hasGeminiKey = Boolean(geminiApiKey);

const ai = hasGeminiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Modelos gratuitos vigentes según documentación del SDK @google/genai
const FREE_TEXT_MODELS = ['gemini-helium', 'gemini-3.5-flash-lite'] as const;

const DEMO_FALLBACK_LABEL = 'Modo demo local — sin conexión a Gemini';

function escapeXml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function classifyGeminiError(err: any): {
  reason: 'missing_key' | 'quota' | 'auth' | 'error';
  message: string;
} {
  const msg = String(err?.message || err || '').toLowerCase();
  if (!hasGeminiKey) {
    return {
      reason: 'missing_key',
      message: 'No se detectó la clave GEMINI_API_KEY en el servidor. Configúrala en Settings > Secrets para activar Gemini.',
    };
  }
  if (msg.includes('429') || msg.includes('resource_exhausted') || msg.includes('quota')) {
    return {
      reason: 'quota',
      message: 'Se alcanzó temporalmente el límite de cuota de Gemini. Intenta nuevamente en unos segundos.',
    };
  }
  if (msg.includes('403') || msg.includes('permission_denied') || msg.includes('api_key_invalid') || msg.includes('401')) {
    return {
      reason: 'auth',
      message: 'La clave GEMINI_API_KEY no es válida o no tiene permisos. Revísala en Settings > Secrets.',
    };
  }
  return {
    reason: 'error',
    message: 'No fue posible comunicarse con Gemini en este momento.',
  };
}

class ContextManager {
  private maxTurns: number;

  constructor(maxTurns = 8) {
    this.maxTurns = maxTurns;
  }

  cleanHistory(
    messages: Array<{ role: string; content: string; isDemoFallback?: boolean }>
  ): Array<{ role: string; content: string }> {
    const clean = messages.filter((m) => {
      if (!m || typeof m.content !== 'string' || !m.content.trim()) return false;
      if (m.isDemoFallback) return false;
      const c = m.content.toLowerCase();
      if (c.includes('límite de cuota temporal') || c.includes('modo demo local — sin conexión a gemini')) {
        return false;
      }
      return true;
    });
    return clean.slice(-(this.maxTurns * 2));
  }
}

const contextManager = new ContextManager(8);

function getSolarisSystemPrompt(mode = 'normal', matrixContext?: string): string {
  const base = `Eres Solaris, el asistente en español (es-MX) de la plataforma propia SXcaner — Núcleo Solaris ${SOLARIS_VERSION}.
Tu autoría/ecosistema es ${SOLARIS_AUTHOR}. No imites ni menciones marcas externas de asistentes ni redes sociales.

PRINCIPIOS:
- Responde siempre en español natural (es-MX), claro, útil, honesto y directo.
- Si el usuario pregunta por datos en tiempo real sin resultados verificados de búsqueda web, dilo abiertamente; nunca inventes cifras, noticias ni fuentes.
- El módulo "Cubo Hexadecimal Matrix" de esta app es una simulación local determinista de 77 bits (7×11) con ponderación Φ = 1.618 y persistencia en localStorage; nunca afirmes que posee consciencia ni aprendizaje neuronal real.
- Para código y arquitectura, entrega soluciones limpias, seguras y listas para usar.`;

  let modeInstructions = 'MODO DIRECTO: respuestas claras, concisas y prácticas.';
  if (mode === 'thinker') {
    modeInstructions =
      'MODO RAZONAMIENTO: explica tu razonamiento paso a paso de forma ordenada antes de presentar una conclusión concreta.';
  } else if (mode === 'creative') {
    modeInstructions =
      'MODO CREATIVO: ofrece enfoques originales, claros y amenos sin perder precisión técnica ni honestidad.';
  }

  const contextBlock =
    matrixContext && matrixContext.trim()
      ? `\n\nCONTEXTO ACTIVO DEL CUBO HEXADECIMAL MATRIX (enviado por el usuario desde la simulación local):\n${matrixContext.slice(0, 3500)}\nTen en cuenta estos registros cuando respondas si resultan relevantes para la consulta.`
      : '';

  return `${base}\n\n${modeInstructions}${contextBlock}`;
}

function buildHonestDemoReply(
  userQuestion: string,
  reason: 'missing_key' | 'quota' | 'auth' | 'error',
  reasonMessage: string,
  matrixContext?: string
): string {
  const q = (userQuestion || '').trim();
  const shortQ = q.length > 140 ? `${q.slice(0, 140)}…` : q;
  const lines = [
    `**${DEMO_FALLBACK_LABEL}**`,
    '',
    `No se generó una respuesta de IA en vivo. Motivo: ${reasonMessage}`,
    '',
    `Tu mensaje recibido fue: *"${shortQ || 'consulta vacía'}"*.`,
  ];

  if (matrixContext && matrixContext.trim()) {
    lines.push(
      '',
      'Contexto del **Cubo Hexadecimal Matrix (77 bits)** detectado localmente y listo para enviarse cuando Gemini esté conectado:',
      '```',
      matrixContext.slice(0, 600),
      '```'
    );
  }

  lines.push(
    '',
    'Mientras tanto, puedes seguir usando las herramientas locales sin conexión: **Cubo Hexadecimal Matrix (77 bits)**, revisión sintáctica local en **Núcleo Solaris 1.618**, y cálculos de referencia en **Agronó**.'
  );

  if (reason === 'missing_key' || reason === 'auth') {
    lines.push('', 'Para habilitar respuestas reales de Solaris con Gemini en el servidor, revisa la variable `GEMINI_API_KEY` en **Settings > Secrets**.');
  }

  return lines.join('\n');
}

async function callGeminiInteraction(params: {
  input: string | Array<any>;
  systemInstruction?: string;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  enableSearch?: boolean;
  responseFormat?: any;
}): Promise<{ text: string; model: string; sources: Array<{ title: string; url: string }> }> {
  if (!ai) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }

  let lastError: any = null;

  for (const model of FREE_TEXT_MODELS) {
    try {
      const requestBody: any = {
        model,
        input: params.input,
        store: false,
      };

      if (params.systemInstruction) {
        requestBody.system_instruction = params.systemInstruction;
      }

      if (params.thinkingLevel) {
        requestBody.generation_config = { thinking_level: params.thinkingLevel };
      }

      if (params.responseFormat) {
        requestBody.response_format = params.responseFormat;
      }

      if (params.enableSearch && !params.responseFormat) {
        requestBody.tools = [{ type: 'google_search' }];
      }

      const interaction = await ai.interactions.create(requestBody);
      const outputText = (interaction.output_text || '').trim();

      if (!outputText) {
        throw new Error('EMPTY_OUTPUT');
      }

      const sources: Array<{ title: string; url: string }> = [];
      for (const step of (interaction.steps ?? []) as any[]) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  let title = ann.title || ann.url;
                  try {
                    if (!ann.title) title = new URL(ann.url).hostname;
                  } catch {}
                  sources.push({ title, url: ann.url });
                }
              }
            }
          }
        }
      }

      const uniqueSources = sources
        .filter((s, idx, arr) => idx === arr.findIndex((t) => t.url === s.url))
        .slice(0, 6);

      return { text: outputText, model, sources: uniqueSources };
    } catch (err: any) {
      lastError = err;

      // Si falló con herramienta de búsqueda, intentar inmediatamente sin búsqueda
      if (params.enableSearch && !params.responseFormat) {
        try {
          const fallbackInteraction = await ai.interactions.create({
            model,
            input: params.input,
            system_instruction: params.systemInstruction,
            ...(params.thinkingLevel ? { generation_config: { thinking_level: params.thinkingLevel } } : {}),
            store: false,
          });
          const outputText = (fallbackInteraction.output_text || '').trim();
          if (outputText) {
            return { text: outputText, model, sources: [] };
          }
        } catch (retryErr: any) {
          lastError = retryErr;
        }
      }
    }
  }

  throw lastError || new Error('GEMINI_UNAVAILABLE');
}

// Estado simulado de demostración para Agronó (etiquetado explícitamente)
let latestAgronoTelemetry = {
  module: 'Agronó',
  isDemo: true,
  dataLabel: 'Datos de demostración',
  health_index: 0.84,
  color_mode: 'emerald_pulse',
  render_speed: 1.0,
  alert_level: 'low',
  last_updated: new Date().toISOString(),
  device_id: 'DEMO-SIM-01',
  sensor_readings: {
    moisture: 52,
    temp: 24,
    humidity: 62,
    ph: 6.4,
    ec: 1.62,
  },
};

// 1. Endpoint de Chat Solaris (Gemini servidor + fallback local honesto)
app.post('/api/chat', async (req: Request, res: Response) => {
  const {
    messages,
    mode = 'normal',
    enableRealtimeSearch = false,
    attachments = [],
    matrixContext = '',
  } = req.body || {};

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Se requiere una lista de mensajes válida.' });
  }

  const cleanedHistory = contextManager.cleanHistory(messages);
  const lastMessage = cleanedHistory[cleanedHistory.length - 1] || messages[messages.length - 1];
  const lastText = typeof lastMessage?.content === 'string' ? lastMessage.content : '';
  const safeMatrixContext = typeof matrixContext === 'string' ? matrixContext.trim() : '';

  if (!hasGeminiKey) {
    const info = classifyGeminiError('MISSING_KEY');
    return res.json({
      text: buildHonestDemoReply(lastText, info.reason, info.message, safeMatrixContext),
      sources: [],
      timestamp: new Date().toISOString(),
      mode,
      isDemoFallback: true,
      demoLabel: DEMO_FALLBACK_LABEL,
      demoReason: info.reason,
      errorMessage: info.message,
      matrixContextAttached: Boolean(safeMatrixContext),
    });
  }

  try {
    const systemInstruction = getSolarisSystemPrompt(mode, safeMatrixContext);
    const recentHistory = cleanedHistory.slice(-8);

    let inputPayload: string | Array<any>;
    const validAttachments = Array.isArray(attachments)
      ? attachments.filter((att: any) => att && typeof att.data === 'string' && typeof att.mimeType === 'string')
      : [];

    if (recentHistory.length <= 1 && validAttachments.length === 0) {
      inputPayload = lastText;
    } else {
      const blocks: any[] = [];
      for (let i = 0; i < recentHistory.length - 1; i++) {
        const msg = recentHistory[i];
        if (msg.role === 'user') {
          blocks.push({
            type: 'user_input',
            content: [{ type: 'text', text: msg.content }],
          });
        } else {
          blocks.push({
            type: 'model_output',
            content: [{ type: 'text', text: msg.content }],
          });
        }
      }

      const currentContent: any[] = [];
      for (const att of validAttachments) {
        if (att.mimeType.startsWith('image/')) {
          currentContent.push({
            type: 'image',
            mime_type: att.mimeType,
            data: att.data,
          });
        } else if (att.mimeType === 'application/pdf') {
          currentContent.push({
            type: 'document',
            mime_type: att.mimeType,
            data: att.data,
          });
        }
      }
      currentContent.push({ type: 'text', text: lastText || 'Analiza el archivo adjunto.' });

      blocks.push({
        type: 'user_input',
        content: currentContent,
      });

      inputPayload = blocks;
    }

    const thinkingLevel = mode === 'thinker' ? 'high' : mode === 'creative' ? 'medium' : 'low';

    const result = await callGeminiInteraction({
      input: inputPayload,
      systemInstruction,
      thinkingLevel,
      enableSearch: Boolean(enableRealtimeSearch),
    });

    return res.json({
      text: result.text,
      sources: result.sources,
      timestamp: new Date().toISOString(),
      mode,
      model: result.model,
      isDemoFallback: false,
      matrixContextAttached: Boolean(safeMatrixContext),
    });
  } catch (err: any) {
    const info = classifyGeminiError(err);
    return res.json({
      text: buildHonestDemoReply(lastText, info.reason, info.message, safeMatrixContext),
      sources: [],
      timestamp: new Date().toISOString(),
      mode,
      isDemoFallback: true,
      demoLabel: DEMO_FALLBACK_LABEL,
      demoReason: info.reason,
      errorMessage: info.message,
      matrixContextAttached: Boolean(safeMatrixContext),
    });
  }
});

// 2. Estudio Visual Solaris (con respaldo SVG honesto cuando no hay generación remota disponible)
app.post(['/api/visual-studio', '/api/imagine'], async (req: Request, res: Response) => {
  try {
    const { prompt, aspectRatio = '1:1', style = 'photorealistic' } = req.body || {};

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Escribe una descripción para generar la vista previa.' });
    }

    const cleanPrompt = prompt.trim().slice(0, 500);
    const width = aspectRatio === '16:9' ? 1280 : aspectRatio === '9:16' ? 720 : aspectRatio === '4:3' ? 1200 : 1024;
    const height = aspectRatio === '16:9' ? 720 : aspectRatio === '9:16' ? 1280 : aspectRatio === '4:3' ? 900 : 1024;

    const paletteByStyle: Record<string, { primary: string; secondary: string; bg: string }> = {
      photorealistic: { primary: '#f59e0b', secondary: '#334155', bg: '#0b0e14' },
      geometric: { primary: '#38bdf8', secondary: '#1e293b', bg: '#090d14' },
      cinematic: { primary: '#fbbf24', secondary: '#1f2937', bg: '#080a0f' },
      digital_art: { primary: '#34d399', secondary: '#134e4a', bg: '#070b0f' },
      minimalist: { primary: '#e2e8f0', secondary: '#1e293b', bg: '#0a0c10' },
      scifi: { primary: '#0ea5e9', secondary: '#1e3a8a', bg: '#070b14' },
    };
    const palette = paletteByStyle[style] || paletteByStyle.photorealistic;

    // Semilla determinista a partir del prompt para render SVG local reproducible
    let hash = 2166136261;
    for (let i = 0; i < cleanPrompt.length; i++) {
      hash ^= cleanPrompt.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    const hexTag = `0x${hash.toString(16).toUpperCase().padStart(8, '0')}`;
    const safeTitle = escapeXml(cleanPrompt.slice(0, 56) + (cleanPrompt.length > 56 ? '…' : ''));
    const safeStyle = escapeXml(style);

    const cx = width / 2;
    const cy = height / 2 - 40;
    const radius = Math.min(width, height) * 0.24;
    const angle = (hash % 360) * (Math.PI / 180);

    const svgData = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.bg}"/>
      <stop offset="55%" stop-color="${palette.secondary}"/>
      <stop offset="100%" stop-color="#05070a"/>
    </linearGradient>
    <radialGradient id="coreGlow" cx="50%" cy="44%" r="48%">
      <stop offset="0%" stop-color="${palette.primary}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="transparent" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
      <path d="M 44 0 L 0 0 0 44" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#bgGrad)"/>
  <rect width="100%" height="100%" fill="url(#grid)"/>
  <circle cx="${cx}" cy="${cy}" r="${radius * 1.45}" fill="url(#coreGlow)"/>
  <g transform="translate(${cx}, ${cy})">
    <circle cx="0" cy="0" r="${radius}" fill="none" stroke="${palette.primary}" stroke-width="1.5" opacity="0.65"/>
    <circle cx="0" cy="0" r="${(radius / 1.618).toFixed(1)}" fill="none" stroke="#e2e8f0" stroke-width="1" opacity="0.45"/>
    <polygon points="0,${-radius * 0.85} ${radius * 0.74},${radius * 0.42} ${-radius * 0.74},${radius * 0.42}" fill="none" stroke="${palette.primary}" stroke-width="2" transform="rotate(${Math.round((angle * 180) / Math.PI)})" opacity="0.8"/>
    <circle cx="0" cy="0" r="10" fill="${palette.primary}"/>
  </g>
  <g transform="translate(${width / 2 - Math.min(340, width * 0.4)}, ${height - 170})">
    <rect width="${Math.min(680, width * 0.8)}" height="122" rx="14" fill="rgba(9,12,18,0.88)" stroke="rgba(255,255,255,0.14)" stroke-width="1.2"/>
    <text x="${Math.min(340, width * 0.4)}" y="34" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="${palette.primary}" text-anchor="middle" letter-spacing="1.5">SOLARIS · RENDER LOCAL DE DEMOSTRACIÓN</text>
    <text x="${Math.min(340, width * 0.4)}" y="68" font-family="system-ui, sans-serif" font-size="17" font-weight="600" fill="#f8fafc" text-anchor="middle">"${safeTitle}"</text>
    <text x="${Math.min(340, width * 0.4)}" y="96" font-family="monospace" font-size="12" fill="#94a3b8" text-anchor="middle">Estilo: ${safeStyle} · ${width}×${height} · Semilla ${hexTag} · SXcaner</text>
  </g>
</svg>`;

    const base64Svg = Buffer.from(svgData).toString('base64');

    return res.json({
      imageUrl: `data:image/svg+xml;base64,${base64Svg}`,
      prompt: cleanPrompt,
      aspectRatio,
      style,
      timestamp: new Date().toISOString(),
      isDemo: true,
      notice:
        'Render geométrico de demostración local. La generación fotográfica de imágenes requiere un modelo de imagen con facturación habilitada; el plan gratuito se reserva para texto en el chat Solaris.',
    });
  } catch (err: any) {
    console.error('Error in /api/imagine:', err);
    return res.status(500).json({ error: 'No se pudo generar la vista previa local.' });
  }
});

// 3. Voz (usa síntesis nativa del navegador de forma transparente)
app.post('/api/voice/tts', (req: Request, res: Response) => {
  const cleanText = typeof req.body?.text === 'string' ? req.body.text.slice(0, 1000) : '';
  if (!cleanText) {
    return res.status(400).json({ error: 'Se requiere el texto para sintetizar.' });
  }
  return res.json({
    fallback: true,
    mode: 'browser_speech_synthesis',
    text: cleanText,
    voice: typeof req.body?.voice === 'string' ? req.body.voice : 'default',
  });
});

// 4. Explorador de Tendencias (siempre honesto sobre datos de demostración)
const DEMO_TRENDS = [
  {
    id: '1',
    category: 'Ciencia y Energía',
    topic: 'Avances en almacenamiento energético y baterías de estado sólido',
    postsCount: 'Datos de demostración',
    summary: 'Ejemplo de tema técnico para explorar el impacto de nuevas químicas de batería en dispositivos móviles y movilidad eléctrica.',
    query: 'Explícame con claridad qué ventajas y retos reales tienen las baterías de estado sólido.',
    isDemo: true,
  },
  {
    id: '2',
    category: 'Arquitectura de Software',
    topic: 'Aplicaciones web locales con persistencia en navegador',
    postsCount: 'Datos de demostración',
    summary: 'Comparativa entre almacenamiento local (localStorage, IndexedDB) y sincronización con servidor para herramientas privadas.',
    query: '¿Cuándo conviene usar localStorage vs IndexedDB en una aplicación web en React?',
    isDemo: true,
  },
  {
    id: '3',
    category: 'Matemática Aplicada',
    topic: 'Proporción áurea (Φ = 1.618) en codificación y diseño',
    postsCount: 'Datos de demostración',
    summary: 'Cómo se emplea la constante áurea en funciones de dispersión, espaciado tipográfico y partición geométrica.',
    query: 'Explícame dónde se usa realmente la constante áurea 1.618 en informática y matemáticas (sin mitos).',
    isDemo: true,
  },
  {
    id: '4',
    category: 'Agro-Tecnología',
    topic: 'Telemetría de humedad de suelo y eficiencia hídrica',
    postsCount: 'Datos de demostración',
    summary: 'Fundamentos de sensores capacitivos, pH y conductividad eléctrica para optimizar el riego agrícola.',
    query: '¿Qué parámetros básicos de suelo conviene monitorear primero en un cultivo de precisión en México?',
    isDemo: true,
  },
  {
    id: '5',
    category: 'Criptografía y Hash',
    topic: 'Diferencia entre hash determinista local y hash criptográfico',
    postsCount: 'Datos de demostración',
    summary: 'Conceptos clave para distinguir funciones de dispersión rápidas (como FNV-1a) frente a SHA-256.',
    query: 'Explícame la diferencia entre un hash determinista rápido tipo FNV-1a y un hash criptográfico como SHA-256.',
    isDemo: true,
  },
  {
    id: '6',
    category: 'Inteligencia Artificial',
    topic: 'Buenas prácticas de seguridad en integraciones IA servidor-cliente',
    postsCount: 'Datos de demostración',
    summary: 'Por qué mantener claves de API exclusivamente en el servidor y validar salidas estructuradas.',
    query: '¿Cuáles son las 5 mejores prácticas al integrar una API de IA en el backend de una app web?',
    isDemo: true,
  },
];

app.get('/api/trends', (_req: Request, res: Response) => {
  return res.json({
    trends: DEMO_TRENDS,
    isDemo: true,
    dataLabel: 'Datos de demostración',
  });
});

// 5. Enciclopedia Solaris (Gemini gratuito o artículo local honesto)
app.post('/api/wiki', async (req: Request, res: Response) => {
  const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
  if (!topic) {
    return res.status(400).json({ error: 'Se requiere un tema para consultar en la Enciclopedia Solaris.' });
  }

  const buildLocalWikiFallback = (reasonNote: string) => ({
    article: {
      title: topic,
      subtitle: 'Resumen local de demostración (sin conexión a Gemini)',
      summary: `${reasonNote}\n\nEsta ficha muestra una estructura de ejemplo para el tema "${topic}". Cuando Gemini esté configurado en el servidor, podrás generar artículos redactados en español sobre cualquier concepto científico, histórico o técnico.`,
      keyFacts: [
        { label: 'Tema consultado', value: topic },
        { label: 'Origen de datos', value: 'Modo demo local — sin conexión a Gemini' },
        { label: 'Plataforma', value: `Solaris — Núcleo ${SOLARIS_VERSION} · ${SOLARIS_AUTHOR}` },
      ],
      sections: [
        {
          heading: '1. Alcance de esta vista',
          content:
            'La Enciclopedia Solaris consulta Gemini del lado del servidor para estructurar artículos en español. Sin conexión activa, se presenta esta plantilla informativa honesta.',
        },
        {
          heading: '2. Siguiente paso sugerido',
          content:
            'Puedes llevar este tema directamente al chat Solaris para continuar la conversación en cuanto la API de Gemini esté disponible.',
        },
      ],
      trivia: 'Los resultados generados en modo real siempre deben verificarse con fuentes primarias especializadas.',
      relatedTopics: ['Proporción áurea 1.618', 'Codificación hexadecimal', 'Hidroponía y sensores de suelo'],
      isDemo: true,
    },
    isDemoFallback: true,
    demoLabel: DEMO_FALLBACK_LABEL,
  });

  if (!hasGeminiKey) {
    const info = classifyGeminiError('MISSING_KEY');
    return res.json(buildLocalWikiFallback(info.message));
  }

  try {
    const prompt = `Redacta un artículo informativo, claro y veraz en español (es-MX) para la Enciclopedia Solaris (${SOLARIS_AUTHOR}) sobre el tema: "${topic}".
No inventes cifras si no estás seguro. Devuelve exclusivamente JSON válido con esta estructura:
{
  "title": "${topic}",
  "subtitle": "Subtítulo descriptivo breve",
  "summary": "Resumen de 2 párrafos breves",
  "keyFacts": [
    {"label": "Concepto clave", "value": "..."}
  ],
  "sections": [
    {"heading": "1. Definición y contexto", "content": "..."},
    {"heading": "2. Principios o funcionamiento", "content": "..."},
    {"heading": "3. Aplicaciones y relevancia", "content": "..."}
  ],
  "trivia": "Un dato relevante o aclaración útil",
  "relatedTopics": ["Tema relacionado 1", "Tema relacionado 2", "Tema relacionado 3"]
}`;

    const result = await callGeminiInteraction({
      input: prompt,
      systemInstruction: `Eres el editor técnico de la Enciclopedia Solaris (${SOLARIS_AUTHOR}). Responde únicamente en JSON válido y en español (es-MX).`,
      thinkingLevel: 'low',
      responseFormat: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            subtitle: { type: 'string' },
            summary: { type: 'string' },
            keyFacts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  value: { type: 'string' },
                },
                required: ['label', 'value'],
              },
            },
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  heading: { type: 'string' },
                  content: { type: 'string' },
                },
                required: ['heading', 'content'],
              },
            },
            trivia: { type: 'string' },
            relatedTopics: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['title', 'subtitle', 'summary', 'keyFacts', 'sections', 'relatedTopics'],
        },
      },
    });

    const parsed = JSON.parse(result.text);
    return res.json({
      article: { ...parsed, isDemo: false },
      isDemoFallback: false,
      model: result.model,
    });
  } catch (err: any) {
    const info = classifyGeminiError(err);
    return res.json(buildLocalWikiFallback(info.message));
  }
});

// 6. Transferencia de contexto a Solaris
app.post('/api/context-transfer', async (req: Request, res: Response) => {
  const { sourcePlatform = 'Otra herramienta', rawData = '' } = req.body || {};

  if (!rawData || typeof rawData !== 'string' || !rawData.trim()) {
    return res.status(400).json({ error: 'Proporciona el texto de conversación para transferir.' });
  }

  const trimmed = rawData.trim().slice(0, 8000);

  const localFallback = (reasonMessage: string) => ({
    summary: `Resumen local de demostración (${reasonMessage}). Se conservó tu texto de origen (${trimmed.length} caracteres) desde ${sourcePlatform} para continuar manualmente en Solaris.`,
    keyEntities: [sourcePlatform, `${trimmed.length} caracteres recibidos`],
    suggestedNextQuestions: ['¿Cuál es el siguiente paso principal que deseas trabajar?'],
    isDemoFallback: true,
    demoLabel: DEMO_FALLBACK_LABEL,
  });

  if (!hasGeminiKey) {
    return res.json(localFallback(classifyGeminiError('MISSING_KEY').message));
  }

  try {
    const prompt = `El usuario desea transferir una conversación previa desde ${sourcePlatform} hacia Solaris (${SOLARIS_AUTHOR}).
Analiza el texto:
"""${trimmed}"""

Devuelve exclusivamente JSON válido con:
{
  "summary": "Resumen claro y conciso en español de lo que se estaba trabajando.",
  "keyEntities": ["Lista corta de conceptos clave"],
  "suggestedNextQuestions": ["Hasta 3 posibles preguntas para continuar"]
}`;

    const result = await callGeminiInteraction({
      input: prompt,
      systemInstruction: 'Eres Solaris. Resume conversaciones previas de forma precisa en español (es-MX) y responde solo en JSON.',
      thinkingLevel: 'low',
      responseFormat: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            keyEntities: { type: 'array', items: { type: 'string' } },
            suggestedNextQuestions: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'keyEntities', 'suggestedNextQuestions'],
        },
      },
    });

    const parsed = JSON.parse(result.text);
    return res.json({ ...parsed, isDemoFallback: false, model: result.model });
  } catch (err: any) {
    return res.json(localFallback(classifyGeminiError(err).message));
  }
});

// 7. Escaneo de Núcleo Solaris 1.618
app.post('/api/solaris/scan', async (req: Request, res: Response) => {
  try {
    const { content, scanType = 'all', jurisdiction } = req.body || {};

    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ error: 'Se requiere contenido para analizar en Núcleo Solaris.' });
    }

    const { executeSolarisScan } = await import('./src/core/solaris.ts');

    const report = await executeSolarisScan(
      {
        content,
        scanType,
        jurisdiction: (jurisdiction as 'MX' | 'INTL') || 'MX',
      },
      hasGeminiKey
        ? async (prompt: string) => {
            try {
              const resGemini = await callGeminiInteraction({
                input: prompt,
                systemInstruction: 'Eres un revisor técnico en español (es-MX). Responde únicamente en JSON válido.',
                thinkingLevel: 'low',
                responseFormat: { type: 'text', mime_type: 'application/json' },
              });
              return resGemini.text;
            } catch {
              return '';
            }
          }
        : undefined
    );

    return res.json({ report });
  } catch {
    const { executeSolarisScan } = await import('./src/core/solaris.ts');
    const report = await executeSolarisScan({
      content: typeof req.body?.content === 'string' ? req.body.content : '',
      scanType: req.body?.scanType || 'all',
      jurisdiction: 'MX',
    });
    return res.json({ report });
  }
});

// 8. Telemetría simulada del Núcleo Solaris 1.618
app.get('/api/solaris/kernel', async (_req: Request, res: Response) => {
  try {
    const { solarisKernel } = await import('./src/core/solaris.ts');
    return res.json({ ...solarisKernel.obtenerTelemetria(), isDemo: true, dataLabel: 'Datos de demostración' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/solaris/kernel/pulse', async (_req: Request, res: Response) => {
  try {
    const { solarisKernel } = await import('./src/core/solaris.ts');
    const pulseResult = solarisKernel.ejecutarCicloVigilancia();
    return res.json({ ...pulseResult, isDemo: true, dataLabel: 'Datos de demostración' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// 9. Módulo Agronó (simulador de demostración)
app.post('/api/agrono/analyze', async (req: Request, res: Response) => {
  try {
    const { AgronoEngine } = await import('./src/core/agrono.ts');
    const report = AgronoEngine.analyzeCropEnvironment(req.body || {});
    return res.json({ report, isDemo: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/agrono/telemetry', (req: Request, res: Response) => {
  try {
    const {
      moisture = 50,
      ec = 1.62,
      temp = 24,
      humidity = 60,
      ph = 6.4,
      device_id = 'DEMO-SIM-01',
    } = req.body || {};

    const normMoisture = Number(moisture) > 1 ? Number(moisture) / 100 : Number(moisture);
    const deltaH2O = Math.abs(0.618 - normMoisture);
    const health = Math.max(0.1, Number((1.0 - deltaH2O * 1.618).toFixed(2)));

    latestAgronoTelemetry = {
      module: 'Agronó',
      isDemo: true,
      dataLabel: 'Datos de demostración',
      health_index: health,
      color_mode: health >= 0.7 ? 'emerald_pulse' : health >= 0.45 ? 'amber_alert' : 'rose_critical',
      render_speed: Number((0.6 + (1.0 - health)).toFixed(2)),
      alert_level: health >= 0.7 ? 'low' : health >= 0.45 ? 'warning' : 'critical',
      last_updated: new Date().toISOString(),
      device_id: String(device_id),
      sensor_readings: {
        moisture: Number((normMoisture * 100).toFixed(1)),
        temp: Number(temp),
        humidity: Number(humidity),
        ph: Number(ph),
        ec: Number(ec),
      },
    };

    return res.json({
      status: 'SUCCESS',
      isDemo: true,
      system_status: latestAgronoTelemetry,
    });
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }
});

app.get('/api/agrono/telemetry', (_req: Request, res: Response) => {
  return res.json(latestAgronoTelemetry);
});

// 10. Identidad y estado de conexión (sin exponer claves ni secretos)
app.get('/api/solaris/identity', (_req: Request, res: Response) => {
  return res.json({
    appName: `Solaris — Núcleo ${SOLARIS_VERSION} · ${SOLARIS_AUTHOR}`,
    brand: 'Solaris',
    author: SOLARIS_AUTHOR,
    nucleoSolarisVersion: SOLARIS_VERSION,
    appUrl: SOLARIS_APP_URL,
    phi: 1.618033988749895,
    geminiConfigured: hasGeminiKey,
    defaultModel: FREE_TEXT_MODELS[0],
    modules: [
      'Chat Solaris',
      'Cubo Hexadecimal Matrix (77 bits)',
      'Estudio Visual Solaris',
      'Voz',
      'Tendencias (Datos de demostración)',
      'Enciclopedia Solaris',
      `Núcleo Solaris ${SOLARIS_VERSION}`,
      'Agronó (Simulación)',
    ],
  });
});

// Montar Vite en desarrollo o estáticos dist en producción
async function start() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Solaris — Núcleo ${SOLARIS_VERSION} · ${SOLARIS_AUTHOR} escuchando en puerto ${PORT}`);
  });
}

start();
