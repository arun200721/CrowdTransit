import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  MessageSquare,
  Bot,
  User,
  AlertCircle,
  HelpCircle,
  Sparkles,
  Info,
  RotateCcw,
} from 'lucide-react';
import { Language, TRANSLATIONS } from '../data/translations.ts';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface TransitAssistantProps {
  language: Language;
}

export const TransitAssistant: React.FC<TransitAssistantProps> = ({ language }) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const getGreeting = (lang: Language) => {
    switch (lang) {
      case 'ta':
        return 'வணக்கம்! நான் உங்கள் கிரவுடிரான்சிட் வழி வழிகாட்டி. மதுரை பேருந்து வழிகள், மாதிரி நேரங்கள், டிக்கெட் முன்பதிவு அல்லது ஜிபிஎஸ் பகிர்வு பற்றி கேளுங்கள்.\n\n*உதாரணம்: "பெரியாரிலிருந்து மாட்டுத்தாவணிக்கு எப்படி செல்வது?"*';
      case 'hi':
        return 'नमस्ते! मैं आपका क्राउडट्रांजिट रूट सहायक हूँ। मदुरै बस मार्गों, समय-सारणी, टिकट बुकिंग या जीपीएस शेयरिंग के बारे में पूछें।\n\n*उदाहरण: "पेरियार से मट्टुथावनी कैसे पहुँचें?"*';
      case 'ml':
        return 'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ റൂട്ട് സഹായിയാണ്. മധുര ബസ് റൂട്ടുകൾ, സമയം, ടിക്കറ്റ് ബുക്കിംഗ് എന്നിവയെക്കുറിച്ച് ചോദിക്കാം.\n\n*ഉദാഹരണം: "പെരിയാറിൽ നിന്ന് മാട്ടുത്താവണിയിലേക്ക് എങ്ങനെ പോകാം?"*';
      case 'te':
        return 'నమస్కారం! నేను మీ క్రౌడ్‌ట్రాన్సిట్ రూట్ గైడ్‌ని. మధురై బస్సు రూట్లు, సమయాలు, టిక్కెట్ బుకింగ్ గురించి అడగండి.\n\n*ఉదాహరణ: "పెరియార్ నుండి మట్టుతావణికి ఎలా వెళ్ళాలి?"*';
      default:
        return 'Hello! I am your CrowdTransit Route Guide. Ask me anything about navigating Madurai bus routes, sample schedules, ticket booking, or how passenger GPS crowdsourcing works.\n\n*Try asking: "How do I get from Periyar to Mattuthavani?"*';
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
    // When language changes, add a localized greeting note if conversation is empty/initial
    if (messages.length <= 1) {
      setMessages([{ role: 'assistant', content: getGreeting(language) }]);
    }
  }, [language]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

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
        throw new Error(`Server responded with status: ${res.status}`);
      }

      const data = await res.json();
      if (data && data.answer) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.answer },
        ]);
      } else {
        throw new Error('Invalid response received from assistant endpoint.');
      }
    } catch (err: unknown) {
      console.error('Assistant error:', err);
      setError('Unable to contact the transit assistant. Please check your connection or try again.');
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
          'சிம்மக்கல் வழியாக செல்லும் பேருந்து எது?',
          'டிக்கெட் முன்பதிவு செய்வது எப்படி?',
          'திருப்பரங்குன்றத்திற்கு ரூட் 48 செல்லுமா?',
        ];
      case 'hi':
        return [
          'पेरियार से मट्टुथावनी कैसे पहुँचें?',
          'सिम्मक्कल होकर कौन सी बस जाती है?',
          'डिजिटल टिकट कैसे बुक करें?',
          'रूट 48 कहाँ-कहाँ रुकती है?',
        ];
      case 'ml':
        return [
          'പെരിയാറിൽ നിന്ന് മാട്ടുത്താവണിയിലേക്ക് എങ്ങനെ പോകാം?',
          'സിമ്മക്കൽ വഴി പോകുന്ന ബസ് ഏതാണ്?',
          'ടിക്കറ്റ് എങ്ങനെ ബുക്ക് ചെയ്യാം?',
          'റൂട്ട് 48 എവിടെയൊക്കെ നിർത്തും?',
        ];
      case 'te':
        return [
          'పెరియార్ నుండి మట్టుతావణికి ఎలా వెళ్ళాలి?',
          'సిమ్మక్కల్ మీదుగా ఏ బస్సు వెళ్తుంది?',
          'టిక్కెట్ ఎలా బుక్ చేయాలి?',
          'రూట్ 48 ఎక్కడెక్కడ ఆగుతుంది?',
        ];
      default:
        return [
          'How do I get from Periyar to Mattuthavani?',
          'Which bus goes via Simmakkal?',
          'How do I book a digital QR ticket?',
          'Where does Route 48 stop?',
        ];
    }
  };

  const sampleQuestions = getQuickQuestions(language);

  const renderMessageContent = (text: string) => {
    return text.split('\n\n').map((paragraph, pIdx) => {
      const lines = paragraph.split('\n');
      return (
        <p key={pIdx} className="mb-2 last:mb-0 leading-relaxed">
          {lines.map((line, lIdx) => {
            const isBullet = line.trim().startsWith('- ') || line.trim().startsWith('* ');
            const cleanedLine = isBullet ? line.trim().substring(2) : line;
            const parts = cleanedLine.split(/(\*\*.*?\*\*)/g);

            return (
              <span
                key={lIdx}
                className={
                  isBullet
                    ? 'block pl-3 text-slate-700 relative before:content-["•"] before:absolute before:left-0'
                    : 'block'
                }
              >
                {parts.map((part, i) => {
                  if (part.startsWith('**') && part.endsWith('**')) {
                    return (
                      <strong key={i} className="font-semibold text-slate-900">
                        {part.slice(2, -2)}
                      </strong>
                    );
                  }
                  if (part.startsWith('*') && part.endsWith('*')) {
                    return (
                      <em key={i} className="italic text-slate-600">
                        {part.slice(1, -1)}
                      </em>
                    );
                  }
                  return part;
                })}
              </span>
            );
          })}
        </p>
      );
    });
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[650px]">
      {/* Header */}
      <div className="p-4 bg-slate-900 text-white border-b border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                {t.assistantTitle}
              </h2>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span>{t.assistantSubtitle}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-medium">Server-side secure</span>
              </div>
            </div>
          </div>

          <button
            onClick={() =>
              setMessages([
                {
                  role: 'assistant',
                  content: getGreeting(language),
                },
              ])
            }
            title="Reset conversation"
            className="p-1.5 text-slate-400 hover:text-white rounded-md transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Spec Disclaimer Notice */}
        <div className="mt-3 bg-slate-800/80 border border-slate-700/80 p-2 rounded text-[11px] text-slate-300 flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>
            {t.assistantDisclaimer}
          </span>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/60">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={index}
              className={`flex items-start gap-3 ${
                isUser ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs ${
                  isUser
                    ? 'bg-slate-800 text-white'
                    : 'bg-emerald-600 text-white shadow-sm'
                }`}
              >
                {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-xs shadow-xs ${
                  isUser
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-800 border border-slate-200/80'
                }`}
              >
                {renderMessageContent(msg.content)}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-500 shadow-xs flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-bounce"></span>
              <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full animate-bounce [animation-delay:0.4s]"></span>
              <span className="ml-1 text-slate-400">Thinking...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span>{error}</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompts */}
      <div className="px-4 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[11px]">
        <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-amber-500" />
          {t.quickPrompt}
        </span>
        {sampleQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => sendMessage(q)}
            disabled={isLoading}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Field */}
      <form
        onSubmit={handleFormSubmit}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.askPlaceholder}
          disabled={isLoading}
          className="flex-1 text-xs bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{t.send}</span>
        </button>
      </form>
    </div>
  );
};
