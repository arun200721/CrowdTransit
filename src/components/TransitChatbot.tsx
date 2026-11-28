import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  Bot,
  User,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  MapPin,
  Ticket,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { Language, TRANSLATIONS } from '../data/translations.ts';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  action?: {
    type: 'map' | 'schedule' | 'tickets';
    label: string;
    tripId?: string;
  };
}

interface TransitChatbotProps {
  language: Language;
  onNavigateTab: (tab: 'map' | 'schedule' | 'tickets', tripId?: string) => void;
}

export const TransitChatbot: React.FC<TransitChatbotProps> = ({
  language,
  onNavigateTab,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [hasUnread, setHasUnread] = useState<boolean>(false);

  const getGreeting = (lang: Language) => {
    switch (lang) {
      case 'ta':
        return 'வணக்கம்! நான் உங்கள் கிரவுடிரான்சிட் ரூட் சாட்பாட். மதுரை பேருந்து வழிகள், நேரங்கள், கட்டணம், மூத்த குடிமக்கள் இருக்கை முன்பதிவு அல்லது ஜிபிஎஸ் பகிர்வு பற்றி கேளுங்கள்.\n\n*உதாரணம்: "பெரியாரிலிருந்து மாட்டுத்தாவணிக்கு எப்படி செல்வது?"*';
      case 'hi':
        return 'नमस्ते! मैं आपका क्राउडट्रांजिट रूट चैटबॉट हूँ। मदुरै बस मार्गों, समय-सारणी, वरिष्ठ नागरिक सीट आरक्षण, या जीपीएस शेयरिंग के बारे में पूछें।\n\n*उदाहरण: "पेरियार से मट्टुथावनी कैसे पहुँचें?"*';
      case 'ml':
        return 'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ ട്രാൻസിറ്റ് ചാറ്റ്ബോട്ടാണ്. മധുര ബസ് റൂട്ടുകൾ, സമയം, മുതിർന്ന പൗരന്മാർക്കുള്ള സീറ്റ് റിസർവേഷൻ എന്നിവ ചോദിക്കാം.\n\n*ഉദാഹരണം: "പെരിയാറിൽ നിന്ന് മാട്ടുത്താവണിയിലേക്ക് എങ്ങനെ പോകാം?"*';
      case 'te':
        return 'నమస్కారం! నేను మీ క్రౌడ్‌ట్రాన్సిట్ రూట్ చాట్‌బాట్‌ని. మధురై బస్సు రూట్లు, సమయాలు, సీనియర్ సిటిజన్ సీటు రిజర్వేషన్ గురించి అడగండి.\n\n*ఉదాహరణ: "పెరియార్ నుండి మట్టుతావణికి ఎలా వెళ్ళాలి?"*';
      default:
        return 'Hello! I am your CrowdTransit Route Chatbot. Ask me about Madurai bus corridors, departure times, fares, Senior Citizen (Above 60) seat reservations, or live passenger GPS sharing.\n\n*Try asking: "How do I get from Periyar to Mattuthavani?"*';
    }
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: getGreeting(language),
    },
  ]);
  const [input, setInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messages.length <= 1) {
      setMessages([{ role: 'assistant', content: getGreeting(language) }]);
    }
  }, [language]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      scrollToBottom();
    }
  }, [messages, isLoading, isOpen, isMinimized]);

  const sendMessage = async (userText: string) => {
    if (!userText.trim() || isLoading) return;

    const newMessages: ChatMessage[] = [
      ...messages,
      { role: 'user', content: userText.trim() },
    ];

    setMessages(newMessages);
    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          messages: newMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!res.ok) {
        throw new Error(`Server status ${res.status}`);
      }

      const data = await res.json();
      const answer = data?.answer || 'I can help with Madurai bus routes and schedules. What is your destination?';

      // Detect relevant action based on answer contents
      let action: ChatMessage['action'] = undefined;
      const lower = answer.toLowerCase();
      if (lower.includes('route 77') || lower.includes('periyar') || lower.includes('map')) {
        action = { type: 'map', label: 'View Route 77 on Map', tripId: 'trip-77-0830' };
      } else if (lower.includes('ticket') || lower.includes('seat') || lower.includes('senior')) {
        action = { type: 'tickets', label: 'Book Ticket & Reserve Seat' };
      } else if (lower.includes('schedule') || lower.includes('timetable') || lower.includes('frequency')) {
        action = { type: 'schedule', label: 'Open Journey & Timetable' };
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: answer, action },
      ]);

      if (!isOpen) {
        setHasUnread(true);
      }
    } catch (err: unknown) {
      console.warn('Chatbot error:', err);
      setError('Transit assistant is temporarily offline. Showing local route guide.');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'You can take Route 77 between Periyar and Mattuthavani (every 10 mins) or Route 48 between Arappalayam and Tirunagar. Senior citizen (above 60) priority seating is available in the ticket booking section.',
          action: { type: 'map', label: 'View Live Map' },
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const getQuickQuestions = (lang: Language) => {
    switch (lang) {
      case 'ta':
        return [
          'பெரியாரிலிருந்து மாட்டுத்தாவணிக்கு எப்படி செல்வது?',
          'மூத்த குடிமக்கள் இருக்கை முன்பதிவு செய்வது எப்படி?',
          'ரூட் 77 பேருந்து கட்டணம் மற்றும் நேரம் என்ன?',
        ];
      case 'hi':
        return [
          'पेरियार से मट्टुथावनी कैसे पहुँचें?',
          'वरिष्ठ नागरिक सीट कैसे आरक्षित करें?',
          'रूट 77 का किराया और समय क्या है?',
        ];
      case 'ml':
        return [
          'പെരിയാറിൽ നിന്ന് മാട്ടുത്താവണിയിലേക്ക് എങ്ങനെ പോകാം?',
          'മുതിർന്ന പൗരന്മാർക്കുള്ള മുൻഗണനാ സീറ്റ് എങ്ങനെ ബുക്ക് ചെയ്യാം?',
        ];
      case 'te':
        return [
          'పెరియార్ నుండి మట్టుతావణికి ఎలా వెళ్ళాలి?',
          'సీనియర్ సిటిజన్ సీటు ఎలా రిజర్వ్ చేసుకోవాలి?',
        ];
      default:
        return [
          'How do I get from Periyar to Mattuthavani?',
          'How do I reserve a Senior Citizen seat in the bus?',
          'What is the fare and frequency of Route 77?',
        ];
    }
  };

  const quickQuestions = getQuickQuestions(language);

  const resetChat = () => {
    setMessages([{ role: 'assistant', content: getGreeting(language) }]);
    setError(null);
  };

  return (
    <aside aria-label="Transit Chatbot" className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
      {/* Floating Chat Modal Panel */}
      {isOpen && (
        <div
          className={`mb-3 w-[calc(100vw-2rem)] sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col transition-all duration-200 ${
            isMinimized ? 'h-14' : 'h-[500px] max-h-[80vh]'
          }`}
        >
          {/* Header */}
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-xs sm:text-sm tracking-tight text-white flex items-center gap-1.5">
                  <span>{t.chatbotTitle || 'Transit Chatbot'}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                </h3>
                <p className="text-[10px] text-slate-400">
                  Route helper & transit guidance
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={resetChat}
                className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                title="Restart conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                title={isMinimized ? 'Expand' : 'Minimize'}
              >
                {isMinimized ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
                title="Close chatbot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body & Messages */}
          {!isMinimized && (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 text-xs">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={`flex gap-2.5 ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="w-7 h-7 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-2xl p-3 shadow-2xs leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-emerald-600 text-white rounded-tr-none'
                          : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{msg.content}</div>

                      {/* Interactive Route Helper Quick Action */}
                      {msg.action && (
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (msg.action) {
                                onNavigateTab(msg.action.type, msg.action.tripId);
                              }
                            }}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-md border border-emerald-200 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            {msg.action.type === 'map' && <MapPin className="w-3 h-3 text-emerald-600" />}
                            {msg.action.type === 'tickets' && <Ticket className="w-3 h-3 text-emerald-600" />}
                            {msg.action.type === 'schedule' && <Calendar className="w-3 h-3 text-emerald-600" />}
                            <span>{msg.action.label}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {msg.role === 'user' && (
                      <div className="w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0 mt-0.5 text-[11px] font-bold">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                ))}

                {isLoading && (
                  <div className="flex gap-2.5 items-center text-slate-500 text-xs">
                    <div className="w-7 h-7 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce"></span>
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                      <span className="text-[11px] text-slate-500 ml-1">Checking routes...</span>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Quick Prompt Chips */}
              <div className="px-3 py-2 bg-white border-t border-slate-100 overflow-x-auto flex items-center gap-1.5">
                {quickQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(q)}
                    disabled={isLoading}
                    className="shrink-0 text-[11px] bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 px-2.5 py-1 rounded-full transition-colors border border-slate-200"
                  >
                    {q}
                  </button>
                ))}
              </div>

              {/* Input Footer */}
              <form
                onSubmit={handleFormSubmit}
                className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t.askPlaceholder || 'Ask routes, timings, fares...'}
                  className="flex-1 text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus:ring-2 focus:ring-emerald-500 text-slate-900 placeholder:text-slate-400"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 transition-colors shadow-xs"
                  title={t.send || 'Send'}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Floating Action Button (FAB) */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          setIsMinimized(false);
          setHasUnread(false);
        }}
        className="group relative flex items-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-full shadow-xl border border-slate-700 transition-all hover:scale-105 active:scale-95 cursor-pointer ring-4 ring-emerald-500/10"
        title={t.chatbotTitle || 'Transit Chatbot'}
      >
        <div className="relative">
          <Bot className="w-5 h-5 text-emerald-400 group-hover:rotate-6 transition-transform" />
          {hasUnread && !isOpen && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-400 rounded-full animate-ping"></span>
          )}
        </div>
        <span className="text-xs font-bold tracking-wide">
          {t.chatbotTitle || 'Transit Chatbot'}
        </span>
        <span className="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-700 px-1.5 py-0.5 rounded font-mono font-semibold">
          AI
        </span>
      </button>
    </aside>
  );
};
