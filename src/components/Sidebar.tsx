import React from 'react';
import {
  MessageSquare,
  Grid3X3,
  Image as ImageIcon,
  Mic,
  Compass,
  BookOpen,
  ArrowRightLeft,
  FileText,
  Plus,
  Trash2,
  ChevronLeft,
  Shield,
  Sprout,
} from 'lucide-react';
import { AppTab, Conversation } from '../types';
import { APP_CONFIG } from '../core/config';

interface SidebarProps {
  currentTab: AppTab;
  setCurrentTab: (tab: AppTab) => void;
  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string, e: React.MouseEvent) => void;
  onOpenContextTransfer: () => void;
  onOpenLegal: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  hasMatrixContext: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onOpenContextTransfer,
  onOpenLegal,
  isOpen,
  onToggleOpen,
  hasMatrixContext,
}) => {
  const navItems: Array<{
    id: AppTab;
    label: string;
    icon: React.ReactNode;
    meta?: string;
  }> = [
    {
      id: 'chat',
      label: 'Chat Solaris',
      icon: <MessageSquare className="w-4 h-4 shrink-0" />,
      meta: hasMatrixContext ? 'Contexto activo' : undefined,
    },
    {
      id: 'matrix',
      label: 'Cubo Hexadecimal Matrix',
      icon: <Grid3X3 className="w-4 h-4 shrink-0 text-amber-400" />,
      meta: '77 bits',
    },
    {
      id: 'solaris',
      label: 'Núcleo Solaris',
      icon: <Shield className="w-4 h-4 shrink-0 text-sky-400" />,
      meta: APP_CONFIG.solarisVersion,
    },
    {
      id: 'imagine',
      label: 'Estudio Visual',
      icon: <ImageIcon className="w-4 h-4 shrink-0 text-purple-300" />,
    },
    {
      id: 'voice',
      label: 'Modo de Voz',
      icon: <Mic className="w-4 h-4 shrink-0 text-emerald-400" />,
    },
    {
      id: 'trends',
      label: 'Tendencias',
      icon: <Compass className="w-4 h-4 shrink-0 text-sky-300" />,
      meta: 'Demo',
    },
    {
      id: 'wiki',
      label: 'Enciclopedia Solaris',
      icon: <BookOpen className="w-4 h-4 shrink-0 text-amber-300" />,
    },
    {
      id: 'agrono',
      label: 'Agronó',
      icon: <Sprout className="w-4 h-4 shrink-0 text-emerald-400" />,
      meta: 'Demo',
    },
  ];

  const handleSelectTab = (tab: AppTab) => {
    setCurrentTab(tab);
    if (isOpen) onToggleOpen();
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onToggleOpen}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navegación principal"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col w-72 bg-[#090c12] border-r border-[#1a2232] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Identidad propia Solaris / SXcaner */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-[#1a2232]">
          <div className="flex items-center gap-3 min-w-0">
            <div
              aria-hidden="true"
              className="flex items-center justify-center w-9 h-9 rounded-xl bg-amber-400 text-neutral-950 font-extrabold text-base shrink-0"
            >
              Φ
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm tracking-tight text-white truncate">
                {APP_CONFIG.brandName}
              </div>
              <div className="text-xs text-neutral-400 truncate">
                Núcleo {APP_CONFIG.solarisVersion} · {APP_CONFIG.ecosystemName}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            aria-label="Cerrar menú lateral"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Nueva conversación */}
        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              onNewConversation();
              handleSelectTab('chat');
            }}
            className="flex items-center justify-center w-full gap-2 px-4 py-2.5 rounded-xl bg-white text-neutral-950 font-semibold text-sm hover:bg-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva conversación</span>
          </button>
        </div>

        {/* Módulos */}
        <nav className="px-3 py-1 space-y-1" aria-label="Módulos de Solaris">
          {navItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-between w-full gap-2 px-3 py-2 rounded-xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  isActive
                    ? 'bg-[#172030] text-white font-semibold'
                    : 'text-neutral-300 hover:bg-[#111722] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.meta && (
                  <span className="text-[11px] font-mono text-neutral-400 shrink-0 tabular-nums">
                    {item.meta}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Transferir contexto */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={onOpenContextTransfer}
            className="flex items-center w-full gap-2 px-3 py-2 text-xs font-medium rounded-xl bg-[#111723] border border-[#222e44] text-neutral-200 hover:border-amber-400/50 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">Transferir contexto a Solaris</span>
          </button>
        </div>

        {/* Conversaciones recientes */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-2 pb-1.5 text-xs font-medium text-neutral-500">
            Conversaciones recientes
          </div>
          {conversations.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-neutral-500">
              No hay conversaciones guardadas.
            </div>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  onSelectConversation(conv.id);
                  handleSelectTab('chat');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectConversation(conv.id);
                    handleSelectTab('chat');
                  }
                }}
                className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  activeConversationId === conv.id && currentTab === 'chat'
                    ? 'bg-[#141c29] text-white font-medium border border-[#24314a]'
                    : 'text-neutral-400 hover:bg-[#0f1520] hover:text-neutral-200'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  <span className="truncate">{conv.title}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => onDeleteConversation(conv.id, e)}
                  className="opacity-70 lg:opacity-0 lg:group-hover:opacity-100 p-1 hover:text-rose-400 transition-opacity rounded focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  aria-label={`Eliminar conversación ${conv.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Pie legal limpio */}
        <div className="p-3 border-t border-[#1a2232] bg-[#070a0f] space-y-2">
          <button
            type="button"
            onClick={onOpenLegal}
            className="flex items-center justify-between w-full px-2.5 py-1.5 text-xs text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <span className="flex items-center gap-2">
              <FileText className="w-3.5 h-3.5" />
              <span>Información y términos</span>
            </span>
          </button>

          <div className="px-2 pt-0.5 flex items-center justify-between text-[11px] text-neutral-500 font-mono tabular-nums">
            <span>© {APP_CONFIG.author}</span>
            <span>v{APP_CONFIG.solarisVersion}</span>
          </div>
        </div>
      </aside>
    </>
  );
};
