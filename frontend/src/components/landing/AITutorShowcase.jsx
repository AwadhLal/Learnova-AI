import React, { useState } from 'react';
import { MessageSquare, Send, Loader2 } from 'lucide-react';
import API from '../../services/api';

const samplePrompts = [
  'Explain MongoDB Indexing in simple Hinglish',
  'Give me 2 hints to solve Recursion Tree problems',
  'Summarize JWT authentication flow in 3 bullet points'
];

const AITutorShowcase = () => {
  const [inputMsg, setInputMsg] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm your Learnova Study Tutor. Ask me any question or pick a sample prompt on the left to try it out."
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [activeMode, setActiveMode] = useState('direct');

  const handleSend = async (textToSend) => {
    const msg = textToSend || inputMsg;
    if (!msg.trim() || loading) return;

    const newMsgs = [...messages, { role: 'user', content: msg }];
    setMessages(newMsgs);
    setInputMsg('');
    setLoading(true);

    try {
      const res = await API.post('/ai/tutor', {
        message: msg,
        topic: 'Full-Stack Architecture & AI',
        mode: activeMode
      });
      if (res.data.success) {
        setMessages([...newMsgs, { role: 'assistant', content: res.data.reply }]);
      }
    } catch (err) {
      setMessages([
        ...newMsgs,
        {
          role: 'assistant',
          content: 'Hint: When building REST APIs, validate incoming request payloads before hitting your database layer—express middleware is ideal for this step.'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-14 sm:py-20 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Content */}
          <div className="lg:col-span-5 space-y-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Interactive Study Support
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white leading-tight tracking-tight">
              A tutor that guides your thinking, not just a search box
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Switch between direct explanations, step-by-step Socratic hints, Hinglish explanations, or concise summaries depending on how you study best.
            </p>

            {/* Mode Selectors */}
            <div className="space-y-2.5 pt-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block uppercase tracking-wider">
                Tutoring Mode
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'direct', label: 'Direct Explanation' },
                  { id: 'hint', label: 'Hints First' },
                  { id: 'hinglish', label: 'Hinglish' },
                  { id: 'summary', label: 'Concise Summary' }
                ].map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setActiveMode(mode.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                      activeMode === mode.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt Buttons */}
            <div className="space-y-2 pt-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
                Try a sample question:
              </span>
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(p)}
                  className="block w-full text-left px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300 hover:border-blue-400 dark:hover:border-blue-600 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  "{p}"
                </button>
              ))}
            </div>
          </div>

          {/* Right Live Chat Box */}
          <div className="lg:col-span-7 surface-card rounded-2xl p-4 sm:p-6 space-y-4 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Course Study Tutor</h4>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    Ready to assist
                  </span>
                </div>
              </div>
              <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700">
                Mode: {activeMode}
              </span>
            </div>

            {/* Chat Body */}
            <div className="h-64 sm:h-76 overflow-y-auto space-y-3 pr-1">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-4 py-3 rounded-xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-xs'
                        : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-xs'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 rounded-xl text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" /> Preparing explanation...
                  </div>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800"
            >
              <input
                type="text"
                placeholder="Ask a question about a concept..."
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5"
                aria-label="Send question"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AITutorShowcase;
