import { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Shield, Loader2 } from 'lucide-react';
import { sendChatMessage } from '../services/api';

function stripThinkBlocks(text = '') {
  return String(text).replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      isGreeting: true,
      content: 'Hi! I am the Stravotech AI Assistant. Ask me anything about disposable email detection, API integration, or signup protection.',
    },
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const nextMessages = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const data = await sendChatMessage(
        nextMessages
          .filter((m) => !m.isError && !m.isGreeting)
          .map((m) => ({ role: m.role, content: m.content }))
      );
      const rawContent = data?.choices?.[0]?.message?.content || '';
      const cleanContent = stripThinkBlocks(rawContent) || 'Sorry, I could not generate a response.';
      setMessages((prev) => [...prev, { role: 'assistant', content: cleanContent }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err?.message || 'Unable to connect to the AI assistant right now. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 font-['Instrument_Sans',sans-serif]">
      {open ? (
        <div
          className="w-[340px] sm:w-[380px] h-[500px] max-h-[80vh] bg-white border border-[#D5DFDA] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          role="dialog"
          aria-label="Stravotech AI Assistant"
        >
          {/* Header */}
          <div className="bg-[#0F5E4B] text-white px-4 py-3.5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
                <Shield className="w-4 h-4 text-white" />
              </span>
              <div className="flex flex-col">
                <span className="font-['Wix_Madefor_Display',sans-serif] font-bold text-sm leading-tight">
                  Stravotech AI
                </span>
                <span className="text-[11px] text-emerald-100/90">Online • Qwen Assistant</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Chat History */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F7FAF7]"
          >
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={idx}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                      isUser
                        ? 'bg-[#0F5E4B] text-white rounded-br-sm'
                        : msg.isError
                        ? 'bg-[#FCECEB] text-[#8C1D18] border border-[#F3C5C2] rounded-bl-sm'
                        : 'bg-white text-[#141D1A] border border-[#D5DFDA] rounded-bl-sm'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-white text-[#4B5954] border border-[#D5DFDA] px-3.5 py-2.5 rounded-2xl rounded-bl-sm text-sm shadow-sm flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0F5E4B]" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSend}
            className="p-3 bg-white border-t border-[#D5DFDA] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Stravotech AI..."
              disabled={loading}
              className="flex-1 px-3.5 py-2 text-sm bg-[#F7FAF7] border border-[#D5DFDA] rounded-xl text-[#141D1A] placeholder-[#7B8B85] focus:outline-none focus:ring-2 focus:ring-[#0F5E4B]/20 focus:border-[#0F5E4B] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="w-9 h-9 rounded-xl bg-[#0F5E4B] text-white flex items-center justify-center hover:bg-[#0B4A3B] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI chat"
          className="w-13 h-13 px-4 py-3.5 rounded-full bg-[#0F5E4B] text-white shadow-lg hover:bg-[#0B4A3B] hover:shadow-xl transition-all flex items-center gap-2 cursor-pointer"
        >
          <MessageSquare className="w-5 h-5" />
          <span className="font-semibold text-sm hidden sm:inline">Ask AI</span>
        </button>
      )}
    </div>
  );
}
