import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import API from '../../services/api';
import { Send, X, ExternalLink, Loader2, RotateCcw } from 'lucide-react';

const INITIAL_GREETING = {
  role: 'assistant',
  content: 'Hi! Need quick help with a concept, code, or course question? Ask me anything.'
};

const StudyToolsWidget = () => {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState('direct');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([INITIAL_GREETING]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  const hidden =
    location.pathname.startsWith('/ai-tools') ||
    location.pathname.includes('/learn') ||
    location.pathname.startsWith('/admin');

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, loading]);

  if (hidden) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const recentHistory = messages
      .slice(1)
      .filter((m) => typeof m.content === 'string' && !m.content.startsWith('Error:'))
      .slice(-8);

    const nextMessages = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await API.post('/ai/tutor', {
        message: text,
        mode,
        history: recentHistory
      });
      if (res.data.success) {
        setMessages([...nextMessages, { role: 'assistant', content: res.data.reply }]);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to reach Study Tutor right now.';
      setMessages([...nextMessages, { role: 'assistant', content: `Error: ${msg}` }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
      {isOpen && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-96 max-h-[75vh] flex flex-col surface-card rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {/* Header */}
          <div className="p-3.5 bg-blue-600 text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg leading-none" aria-hidden="true">🎓</span>
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate">Learnova Study Tutor</h3>
                <p className="text-[11px] text-blue-100 truncate">Quick doubts, hints &amp; Hinglish help</p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Link
                to="/ai-tools"
                onClick={() => setIsOpen(false)}
                className="px-2 py-1 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                title="Open full Study Tools"
              >
                All Tools <ExternalLink className="w-3 h-3" />
              </Link>
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={() => setMessages([INITIAL_GREETING])}
                  className="p-1.5 rounded-md hover:bg-white/15 transition-colors"
                  title="Clear chat"
                  aria-label="Clear chat"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-md hover:bg-white/15 transition-colors"
                title="Close"
                aria-label="Close Study Tutor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mode selector */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center gap-1.5 overflow-x-auto">
            {['direct', 'hint', 'hinglish', 'summary'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-semibold uppercase transition-colors border shrink-0 ${
                  mode === m
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 min-h-[240px] max-h-[360px] overflow-y-auto p-3.5 space-y-3 bg-white dark:bg-slate-950">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-3 py-2.5 rounded-xl text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white font-medium'
                      : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" /> Thinking...
              </div>
            )}
          </div>

          {/* Input */}
          <form onSubmit={handleSend} className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a doubt..."
              className="flex-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-blue-600 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50 flex items-center justify-center"
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="ml-auto w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all flex items-center justify-center border-2 border-white dark:border-slate-800"
        title="Open Study Tutor"
        aria-label={isOpen ? 'Close Study Tutor' : 'Open Study Tutor'}
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <span className="text-2xl leading-none" role="img" aria-label="Study Tutor">🎓</span>
        )}
      </button>
    </div>
  );
};

export default StudyToolsWidget;
