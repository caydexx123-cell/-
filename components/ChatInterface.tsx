import React, { useState, useRef, useEffect } from 'react';
import { Send, Anchor, Copy, Download, Terminal, Folder, Plus, Trash2, X, MessageSquare, ChevronRight, Paperclip, Zap, Brain } from 'lucide-react';
import { Message, Role, ChatSession } from '../types';
import { sendMessageToGemini } from '../services/geminiService';

// --- Code Block Component ---
const CodeBlock = ({ 
  content, 
  language
}: { 
  content: string; 
  language?: string;
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `script.${language || 'txt'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-3 rounded-lg overflow-hidden border border-white/10 bg-[#0f172a] shadow-md group">
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900/50 border-b border-white/5">
        <div className="flex items-center gap-2 text-xs text-indigo-200/70 font-mono">
          <Terminal size={12} />
          {language || 'code'}
        </div>
        <div className="flex items-center gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
           <button 
             onClick={handleCopy} 
             className="p-1 hover:bg-white/10 rounded transition-colors text-xs text-indigo-200 flex items-center gap-1"
             title="Copy Code"
           >
             <Copy size={12} /> {copied ? 'Copied' : ''}
           </button>
           <button 
             onClick={handleDownload} 
             className="p-1 hover:bg-white/10 rounded transition-colors text-xs text-indigo-200"
             title="Download File"
           >
             <Download size={12} />
           </button>
        </div>
      </div>
      <pre className="p-4 overflow-x-auto custom-scrollbar bg-[#020617]/50">
        <code className="text-sm font-mono text-slate-200/90 whitespace-pre leading-relaxed">{content}</code>
      </pre>
    </div>
  );
};

// --- Helper Parser ---
interface ContentBlock {
  type: 'text' | 'code';
  content: string;
  language?: string;
}

const parseMessageContent = (text: string): ContentBlock[] => {
  const blocks: ContentBlock[] = [];
  const regex = /```(\w*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({ type: 'text', content: text.slice(lastIndex, match.index) });
    }
    blocks.push({ type: 'code', language: match[1] || 'text', content: match[2] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    blocks.push({ type: 'text', content: text.slice(lastIndex) });
  }
  return blocks;
};

// --- Main Chat Interface ---

const ChatInterface: React.FC = () => {
  // Constants
  const INITIAL_MESSAGE: Message = {
      id: 'welcome',
      role: Role.MODEL,
      text: 'Приветствую, салага! Я Якорь, твой водный наставник. \nЯ помешан на коде и научу тебя всему: от HTML до обхода DPI. \n\nСпрашивай задачу, и я дам тебе ПОЛНЫЙ рабочий код.',
      timestamp: new Date(),
  };

  // State
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFolderOpen, setIsFolderOpen] = useState(false);
  
  // New States for Image & Mode
  const [attachment, setAttachment] = useState<string | null>(null);
  const [mode, setMode] = useState<'fast' | 'smart'>('fast');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Persistence Logic ---

  useEffect(() => {
    const saved = localStorage.getItem('ocean_deep_projects');
    if (saved) {
      try {
        const loadedSessions: ChatSession[] = JSON.parse(saved);
        loadedSessions.forEach(s => {
            s.messages.forEach(m => m.timestamp = new Date(m.timestamp));
        });
        setSessions(loadedSessions);
      } catch (e) {
        console.error("Failed to load projects", e);
      }
    }
  }, []);

  useEffect(() => {
    if (sessions.length > 0) {
        localStorage.setItem('ocean_deep_projects', JSON.stringify(sessions));
    }
  }, [sessions]);

  useEffect(() => {
      if (currentSessionId && sessions.length > 0) {
          setSessions(prev => prev.map(s => 
              s.id === currentSessionId 
                ? { ...s, messages: messages, updatedAt: Date.now() }
                : s
          ));
      }
  }, [messages, currentSessionId]);

  // --- Session Management ---

  const createNewSession = () => {
      const newId = Date.now().toString();
      const newSession: ChatSession = {
          id: newId,
          title: 'Новый Проект',
          messages: [INITIAL_MESSAGE],
          createdAt: Date.now(),
          updatedAt: Date.now()
      };
      setSessions([newSession, ...sessions]);
      setCurrentSessionId(newId);
      setMessages([INITIAL_MESSAGE]);
      setIsFolderOpen(false); 
  };

  const loadSession = (id: string) => {
      const session = sessions.find(s => s.id === id);
      if (session) {
          setCurrentSessionId(session.id);
          setMessages(session.messages);
          setIsFolderOpen(false);
      }
  };

  const deleteSession = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      const updated = sessions.filter(s => s.id !== id);
      setSessions(updated);
      if (currentSessionId === id) {
          setCurrentSessionId(null);
          setMessages([INITIAL_MESSAGE]);
      }
      if (updated.length === 0) {
          localStorage.removeItem('ocean_deep_projects');
      } else {
          localStorage.setItem('ocean_deep_projects', JSON.stringify(updated));
      }
  };

  // --- File Handling ---

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      processFile(file);
    }
    // Reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const processFile = (file: File) => {
      if (!file.type.startsWith('image/')) return;
      if (file.size > 5 * 1024 * 1024) {
          alert("Файл слишком большой! Максимум 5MB.");
          return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setAttachment(ev.target.result as string);
        }
      };
      reader.readAsDataURL(file);
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (const item of items) {
      if (item.type.indexOf('image') !== -1) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) {
             processFile(file);
        }
        return; // Only take the first image
      }
    }
  };

  // --- Chat Logic ---

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if ((!input.trim() && !attachment) || isLoading) return;

    let activeSessionId = currentSessionId;
    
    // Auto-create session if needed
    if (!activeSessionId) {
        const newId = Date.now().toString();
        const title = input.length > 30 ? input.substring(0, 30) + '...' : (input || 'Изображение');
        
        const newSession: ChatSession = {
            id: newId,
            title: title,
            messages: [INITIAL_MESSAGE],
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        
        setSessions(prev => [newSession, ...prev]);
        setCurrentSessionId(newId);
        activeSessionId = newId;
    } else {
        const currentSession = sessions.find(s => s.id === currentSessionId);
        if (currentSession && currentSession.title === 'Новый Проект') {
            const title = input.length > 30 ? input.substring(0, 30) + '...' : (input || 'Изображение');
            setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, title } : s));
        }
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: Role.USER,
      text: input,
      attachment: attachment || undefined,
      timestamp: new Date(),
    };

    // Keep history for API context
    const history = messages;

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setAttachment(null);
    setIsLoading(true);

    try {
      const responseText = await sendMessageToGemini(userMessage.text, userMessage.attachment, mode, history);
      
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: Role.MODEL,
        text: responseText,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="relative z-40 w-full max-w-5xl mx-auto h-[95vh] flex flex-col p-4">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        accept="image/*" 
        className="hidden" 
        onChange={handleFileSelect}
      />

      {/* Header */}
      <header className="flex items-center gap-4 p-4 mb-4 rounded-xl bg-slate-900/40 backdrop-blur-2xl border border-white/5 shadow-2xl relative z-50">
        <div className="p-2 bg-gradient-to-br from-indigo-500 to-teal-500 rounded-lg shadow-lg">
          <Anchor className="text-white w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight">
            Якорь
          </h1>
          <p className="text-[11px] text-slate-300/80 font-medium uppercase tracking-widest">
             {currentSessionId 
                ? sessions.find(s => s.id === currentSessionId)?.title 
                : 'Твой водный помощник'}
          </p>
        </div>
        <div className="ml-auto flex gap-2">
             <button 
                onClick={() => createNewSession()}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition-all border border-white/5 backdrop-blur-sm"
                title="Новый проект"
             >
                 <Plus size={18} />
             </button>
             <button 
                onClick={() => setIsFolderOpen(!isFolderOpen)}
                className={`p-2 rounded-lg transition-all border ${isFolderOpen ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-white/5 text-slate-300 border-white/5 hover:bg-white/10'}`}
                title="Мои проекты"
             >
                <Folder size={18} />
             </button>
        </div>
      </header>

      {/* Projects Sidebar Overlay */}
      {isFolderOpen && (
        <div className="absolute top-20 right-4 w-72 max-h-[70vh] bg-[#020617]/95 backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-4 duration-200">
          <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
            <h3 className="font-semibold text-sm text-white flex items-center gap-2">
              <Folder size={16} className="text-indigo-400"/> Проекты
            </h3>
            <button onClick={() => setIsFolderOpen(false)} className="text-slate-400 hover:text-white transition-colors"><X size={16}/></button>
          </div>
          
          <div className="overflow-y-auto p-2 flex-1 custom-scrollbar space-y-1">
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-sm flex flex-col items-center gap-2">
                <MessageSquare size={24} className="opacity-30"/>
                <p>Пусто...</p> 
              </div>
            ) : (
              sessions.map(session => (
                <div 
                    key={session.id} 
                    onClick={() => loadSession(session.id)}
                    className={`group p-3 rounded-lg border transition-all cursor-pointer relative overflow-hidden ${
                        currentSessionId === session.id 
                            ? 'bg-indigo-600/10 border-indigo-500/30' 
                            : 'bg-transparent hover:bg-white/5 border-transparent hover:border-white/5'
                    }`}
                >
                  <div className="flex justify-between items-center mb-1 relative z-10">
                    <span className={`text-xs font-medium truncate pr-4 ${currentSessionId === session.id ? 'text-indigo-200' : 'text-slate-300'}`}>
                        {session.title}
                    </span>
                    <button 
                        onClick={(e) => deleteSession(e, session.id)} 
                        className="text-slate-600 hover:text-red-400 transition-colors p-1"
                    >
                        <Trash2 size={12}/>
                    </button>
                  </div>
                  <div className="flex justify-between items-end relative z-10">
                    <span className="text-[10px] text-slate-500">
                        {new Date(session.updatedAt).toLocaleDateString()}
                    </span>
                    {currentSessionId === session.id && (
                        <ChevronRight size={12} className="text-indigo-400"/>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="p-3 border-t border-white/5 bg-slate-900/50">
             <button 
                onClick={() => createNewSession()}
                className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-lg tracking-wide uppercase"
             >
                <Plus size={14}/> Новый проект
             </button>
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto mb-4 rounded-2xl bg-[#0f172a]/20 backdrop-blur-sm border border-white/5 p-4 custom-scrollbar shadow-inner relative">
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none rounded-2xl"></div>
        
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex mb-6 ${
              msg.role === Role.USER ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[90%] md:max-w-[80%] rounded-xl p-4 shadow-xl backdrop-blur-2xl transition-all duration-300 relative group border ${
                msg.role === Role.USER
                  ? 'bg-[#1e293b]/80 text-white border-white/10 rounded-br-sm'
                  : 'bg-[#020617]/80 text-slate-200 border-white/5 rounded-bl-sm'
              }`}
            >
              {/* Image Attachment Display */}
              {msg.attachment && (
                <div className="mb-3 rounded-lg overflow-hidden border border-white/10 shadow-lg">
                  <img src={msg.attachment} alt="Attachment" className="w-full max-h-64 object-cover" />
                </div>
              )}
              
              <div className="text-sm md:text-[15px] font-light leading-7 tracking-wide text-slate-100">
                {parseMessageContent(msg.text).map((block, idx) => (
                  <React.Fragment key={idx}>
                    {block.type === 'text' ? (
                      <span className="whitespace-pre-wrap">{block.content}</span>
                    ) : (
                      <CodeBlock 
                        content={block.content} 
                        language={block.language} 
                      />
                    )}
                  </React.Fragment>
                ))}
              </div>
              <div
                className={`text-[10px] mt-2 font-medium opacity-40 flex items-center gap-1 uppercase tracking-widest ${
                  msg.role === Role.USER ? 'justify-end' : ''
                }`}
              >
                {msg.role === Role.MODEL && <Anchor size={10} />}
                {msg.timestamp.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start mb-4">
            <div className="bg-[#020617]/50 rounded-xl p-4 rounded-bl-sm flex gap-2 items-center border border-white/5">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="relative group mx-auto w-full max-w-4xl flex flex-col gap-2">
        {/* Attachment Preview */}
        {attachment && (
            <div className="relative inline-block self-start bg-slate-900/90 p-1.5 rounded-lg border border-white/10 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-2 shadow-2xl">
                <img src={attachment} alt="Preview" className="h-16 w-auto rounded" />
                <button 
                    onClick={() => setAttachment(null)}
                    className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-md transition-transform hover:scale-110"
                >
                    <X size={10} />
                </button>
            </div>
        )}

        <div className="relative">
             <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-teal-500/20 rounded-xl blur opacity-0 group-hover:opacity-100 transition duration-700"></div>
             
             {/* Main Input Container */}
             <div className="relative flex flex-col p-1.5 rounded-xl bg-[#0f172a]/80 backdrop-blur-2xl border border-white/10 shadow-2xl">
                
                {/* Text Area */}
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    placeholder="Спрашивай код... (Ctrl+V для скринов)"
                    className="w-full bg-transparent text-white placeholder-slate-500 p-3 outline-none resize-none max-h-32 min-h-[48px] custom-scrollbar text-[15px] font-light"
                    rows={1}
                    style={{ height: 'auto', minHeight: '48px' }}
                />

                {/* Toolbar */}
                <div className="flex justify-between items-center px-2 pb-1 pt-2 border-t border-white/5">
                    <div className="flex items-center gap-3">
                         {/* Attachment Button */}
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            className="text-slate-400 hover:text-white transition-colors"
                            title="Прикрепить скриншот"
                        >
                            <Paperclip size={18} />
                        </button>

                         {/* Mode Switcher */}
                        <div className="flex items-center bg-black/40 rounded-lg p-0.5 border border-white/5">
                            <button
                                onClick={() => setMode('fast')}
                                className={`flex items-center gap-1 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${mode === 'fast' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                <Zap size={10} /> Быстрый
                            </button>
                            <button
                                onClick={() => setMode('smart')}
                                className={`flex items-center gap-1 px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${mode === 'smart' ? 'bg-purple-600 text-white shadow' : 'text-slate-500 hover:text-slate-300'}`}
                                title="Режим глубокого анализа"
                            >
                                <Brain size={10} /> Умный
                            </button>
                        </div>
                    </div>

                    <button
                        onClick={handleSend}
                        disabled={(!input.trim() && !attachment) || isLoading}
                        className="p-2 bg-white text-black rounded-lg shadow-lg hover:shadow-indigo-500/20 hover:bg-indigo-50 hover:text-indigo-900 transition-all disabled:opacity-30 disabled:cursor-not-allowed transform hover:-translate-y-0.5"
                    >
                        <Send className="w-4 h-4" />
                    </button>
                </div>
             </div>
        </div>
      </div>
      
      <div className="text-center mt-3">
        <p className="text-[10px] text-slate-600 font-bold tracking-[0.2em] uppercase opacity-70">Якорь • System Ready</p>
      </div>
    </div>
  );
};

export default ChatInterface;