import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatView } from './components/ChatView';
import { MatrixCubeView } from './components/MatrixCubeView';
import { VisualStudioView } from './components/VisualStudioView';
import { VoiceModal } from './components/VoiceModal';
import { TrendsView } from './components/TrendsView';
import { SolarisEncyclopediaView } from './components/SolarisEncyclopediaView';
import { SolarisScannerView } from './components/SolarisScannerView';
import { AgronoView } from './components/AgronoView';
import { MotherboardLiveBackground } from './components/MotherboardLiveBackground';
import { ContextTransferModal } from './components/ContextTransferModal';
import { LegalModal } from './components/LegalModal';
import { AppTab, Conversation, Message, SolarisMode, Attachment, MatrixChatContextPayload } from './types';
import { APP_CONFIG } from './core/config';
import { Menu, Grid3X3 } from 'lucide-react';

const CONVERSATIONS_STORAGE_KEY = 'solaris_conversations_v1';

function createInitialConversation(): Conversation {
  return {
    id: 'conv-solaris-default',
    title: 'Inicio con Solaris',
    updatedAt: new Date().toISOString(),
    messages: [
      {
        id: 'msg-solaris-welcome',
        role: 'model',
        content:
          `Bienvenido a ${APP_CONFIG.appName}.\n\nDesde aquí puedes conversar con Solaris (conectado a Gemini en el servidor cuando la clave esté configurada, o en modo demo local honesto cuando no haya conexión), usar el nuevo Cubo Hexadecimal Matrix de 77 bits (7×11) con historial en localStorage, revisar código en Núcleo Solaris ${APP_CONFIG.solarisVersion}, explorar la Enciclopedia Solaris y probar el simulador Agronó.\n\n¿Qué te gustaría trabajar hoy?`,
        timestamp: new Date().toISOString(),
      },
    ],
  };
}

export default function App() {
  const [currentTab, setCurrentTab] = useState<AppTab>('chat');
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem(CONVERSATIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Limpiar asteriscos literales si la bienvenida fue guardada previamente con ellos
          return parsed.map((c: Conversation) => ({
            ...c,
            messages: (c.messages || []).map((m: Message) => {
              if (m.id === 'msg-solaris-welcome') {
                return {
                  ...m,
                  content: m.content.replace(/\*\*([^*]+)\*\*/g, '$1'),
                };
              }
              return m;
            }),
          }));
        }
      }
    } catch {}
    return [createInitialConversation()];
  });

  const [activeConversationId, setActiveConversationId] = useState<string>(() => {
    return conversations[0]?.id || 'conv-solaris-default';
  });

  const [mode, setMode] = useState<SolarisMode>('normal');
  const [enableRealtimeSearch, setEnableRealtimeSearch] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isLegalOpen, setIsLegalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [visualStudioPrompt, setVisualStudioPrompt] = useState('');
  const [matrixContext, setMatrixContext] = useState<MatrixChatContextPayload | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
    } catch {}
  }, [conversations]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  const handleNewConversation = () => {
    const newConv: Conversation = {
      id: `conv-${Date.now()}`,
      title: 'Nueva conversación',
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
  };

  const handleDeleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh: Conversation = {
          id: `conv-${Date.now()}`,
          title: 'Nueva conversación',
          updatedAt: new Date().toISOString(),
          messages: [],
        };
        setActiveConversationId(fresh.id);
        return [fresh];
      }
      if (activeConversationId === id) {
        setActiveConversationId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSendMessage = async (content: string, attachments: Attachment[] = []) => {
    if ((!content.trim() && attachments.length === 0) || isLoading) return;

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content,
      attachments,
      timestamp: new Date().toISOString(),
      mode,
      matrixContextAttached: Boolean(matrixContext),
    };

    const currentConv = activeConversation;
    const updatedMessages = [...(currentConv?.messages || []), userMessage];

    let newTitle = currentConv?.title || 'Nueva conversación';
    if ((currentConv?.messages.length || 0) === 0 && content.trim()) {
      newTitle = content.trim().slice(0, 34) + (content.trim().length > 34 ? '…' : '');
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === currentConv.id
          ? {
              ...c,
              title: newTitle,
              messages: updatedMessages,
              updatedAt: new Date().toISOString(),
            }
          : c
      )
    );

    try {
      setIsLoading(true);

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages,
          mode,
          enableRealtimeSearch,
          attachments,
          matrixContext: matrixContext?.summaryText || '',
        }),
      });

      const data = await res.json();

      if (!res.ok && data.error) {
        throw new Error(data.error);
      }

      const botMessage: Message = {
        id: `msg-solaris-${Date.now()}`,
        role: 'model',
        content: data.text || 'No se recibió texto en la respuesta.',
        sources: data.sources || [],
        timestamp: data.timestamp || new Date().toISOString(),
        mode,
        isDemoFallback: Boolean(data.isDemoFallback),
        demoReason: data.demoReason,
        modelUsed: data.model,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === currentConv.id
            ? {
                ...c,
                messages: [...updatedMessages, botMessage],
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      );
    } catch (err: any) {
      const errorMessage: Message = {
        id: `msg-err-${Date.now()}`,
        role: 'model',
        content: `**Modo demo local — sin conexión a Gemini**\n\nNo fue posible contactar con el servidor en este momento. Detalle: ${
          err?.message || 'Error de red inesperado.'
        }\n\nPuedes reintentar o usar los módulos locales (Cubo Hexadecimal Matrix, Núcleo Solaris y Agronó).`,
        timestamp: new Date().toISOString(),
        mode,
        isDemoFallback: true,
        demoReason: 'error',
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === currentConv.id
            ? {
                ...c,
                messages: [...updatedMessages, errorMessage],
                updatedAt: new Date().toISOString(),
              }
            : c
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenStudioWithPrompt = (prompt: string) => {
    setVisualStudioPrompt(prompt);
    setCurrentTab('imagine');
  };

  const handleAskSolarisFromExternal = (query: string) => {
    setCurrentTab('chat');
    handleSendMessage(query, []);
  };

  const handleSendMatrixContextToChat = (context: MatrixChatContextPayload) => {
    setMatrixContext(context);
    setCurrentTab('chat');
  };

  const handleContextTransferComplete = (title: string, summary: string, _initialPrompt: string, isDemoFallback?: boolean) => {
    const newConv: Conversation = {
      id: `conv-transfer-${Date.now()}`,
      title,
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: `msg-transfer-${Date.now()}`,
          role: 'model',
          content: `${isDemoFallback ? '**Modo demo local — sin conexión a Gemini**\n\n' : ''}Contexto importado a Solaris:\n\n${summary}\n\nPuedes escribir tu siguiente instrucción aquí.`,
          timestamp: new Date().toISOString(),
          isDemoFallback,
        },
      ],
    };

    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
    setCurrentTab('chat');
  };

  const handleVoiceTranscriptToChat = (userText: string, aiText: string, isDemoFallback?: boolean) => {
    const userMsg: Message = {
      id: `msg-voice-u-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: new Date().toISOString(),
    };
    const aiMsg: Message = {
      id: `msg-voice-a-${Date.now() + 1}`,
      role: 'model',
      content: aiText,
      timestamp: new Date().toISOString(),
      isDemoFallback,
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversationId
          ? {
              ...c,
              messages: [...c.messages, userMsg, aiMsg],
              updatedAt: new Date().toISOString(),
            }
          : c
      )
    );
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#090c12] antialiased text-neutral-100 relative">
      <MotherboardLiveBackground currentTab={currentTab} />

      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={(id) => setActiveConversationId(id)}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        onOpenContextTransfer={() => setIsTransferOpen(true)}
        onOpenLegal={() => setIsLegalOpen(true)}
        isOpen={isSidebarOpen}
        onToggleOpen={() => setIsSidebarOpen(!isSidebarOpen)}
        hasMatrixContext={Boolean(matrixContext)}
      />

      <main className="flex-1 flex flex-col h-full overflow-hidden relative z-10">
        {/* Encabezado móvil */}
        <div className="flex items-center justify-between px-3.5 py-3 border-b border-[#1a2232] bg-[#0b0f17] lg:hidden z-30">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen(true)}
              className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              aria-label="Abrir menú de navegación"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 font-bold text-sm text-white truncate">
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-lg bg-amber-400 text-neutral-950 flex items-center justify-center font-extrabold text-xs shrink-0"
              >
                Φ
              </span>
              <span className="truncate">{APP_CONFIG.brandName} · {APP_CONFIG.ecosystemName}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentTab('matrix')}
              className="p-1.5 rounded-lg text-amber-300 hover:bg-amber-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              aria-label="Abrir Cubo Hexadecimal Matrix"
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIsVoiceOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              Voz
            </button>
          </div>
        </div>

        {/* Vistas principales */}
        <div className="flex-1 h-full overflow-hidden">
          {currentTab === 'chat' && (
            <ChatView
              messages={activeConversation?.messages || []}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
              mode={mode}
              setMode={setMode}
              enableRealtimeSearch={enableRealtimeSearch}
              setEnableRealtimeSearch={setEnableRealtimeSearch}
              onOpenVisualStudioWithPrompt={handleOpenStudioWithPrompt}
              onOpenVoice={() => setIsVoiceOpen(true)}
              matrixContext={matrixContext}
              onClearMatrixContext={() => setMatrixContext(null)}
              onOpenMatrix={() => setCurrentTab('matrix')}
            />
          )}

          {currentTab === 'matrix' && (
            <MatrixCubeView
              onSendContextToChat={handleSendMatrixContextToChat}
              hasActiveContext={Boolean(matrixContext)}
            />
          )}

          {currentTab === 'imagine' && (
            <VisualStudioView
              initialPrompt={visualStudioPrompt}
              onSendToChat={handleAskSolarisFromExternal}
            />
          )}

          {currentTab === 'voice' && (
            <div className="h-full flex items-center justify-center p-4 bg-[#090c12]/90">
              <div className="max-w-md w-full text-center space-y-4 p-8 rounded-2xl bg-[#0e131d] border border-[#1d2739]">
                <h1 className="text-xl font-bold text-white">Modo de Voz Solaris</h1>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  Habla o escribe en español (es-MX) para consultar a Solaris y escuchar la respuesta usando síntesis de voz del navegador.
                </p>
                <button
                  type="button"
                  onClick={() => setIsVoiceOpen(true)}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
                >
                  Abrir interfaz de voz
                </button>
              </div>
            </div>
          )}

          {currentTab === 'trends' && (
            <TrendsView onAskSolaris={handleAskSolarisFromExternal} />
          )}

          {currentTab === 'wiki' && (
            <SolarisEncyclopediaView onAskSolaris={handleAskSolarisFromExternal} />
          )}

          {currentTab === 'solaris' && (
            <SolarisScannerView onSendToChat={handleAskSolarisFromExternal} />
          )}

          {currentTab === 'agrono' && (
            <AgronoView onAskSolaris={handleAskSolarisFromExternal} />
          )}
        </div>

        <VoiceModal
          isOpen={isVoiceOpen}
          onClose={() => setIsVoiceOpen(false)}
          onSendTranscriptToChat={handleVoiceTranscriptToChat}
        />

        <ContextTransferModal
          isOpen={isTransferOpen}
          onClose={() => setIsTransferOpen(false)}
          onTransferComplete={handleContextTransferComplete}
        />

        <LegalModal
          isOpen={isLegalOpen}
          onClose={() => setIsLegalOpen(false)}
        />
      </main>
    </div>
  );
}
