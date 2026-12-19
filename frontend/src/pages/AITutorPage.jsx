import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import API from '../services/api';
import { MessageSquare, HelpCircle, Calendar, FileText, Send, CheckCircle2, Loader2 } from 'lucide-react';

const AITutorPage = () => {
  const [activeTab, setActiveTab] = useState('tutor');
  const { user } = useAuth();
  const { addToast } = useToast();

  // Tutor state
  const [tutorMessage, setTutorMessage] = useState('');
  const [tutorMode, setTutorMode] = useState('direct');
  const [chatHistory, setChatHistory] = useState([
    { role: 'assistant', content: 'Hello! I am your Learnova Study Tutor. Ask me any concept, debugging question, or problem-solving prompt.' }
  ]);
  const [tutorLoading, setTutorLoading] = useState(false);

  // Quiz state (interactive self-test)
  const [quizTopic, setQuizTopic] = useState('');
  const [numQuestions, setNumQuestions] = useState(5);
  const [quizDifficulty, setQuizDifficulty] = useState('Medium');
  const [generatedQuiz, setGeneratedQuiz] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizChecked, setQuizChecked] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);

  // Study plan state
  const [planGoal, setPlanGoal] = useState('');
  const [planHours, setPlanHours] = useState(2);
  const [planLevel, setPlanLevel] = useState('Beginner');
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(false);

  // Summarizer state
  const [summaryText, setSummaryText] = useState('');
  const [summaryResult, setSummaryResult] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const handleTutorSubmit = async (e) => {
    e.preventDefault();
    const currentMessage = tutorMessage.trim();
    if (!currentMessage || tutorLoading) return;

    const recentHistory = chatHistory
      .slice(1)
      .filter((m) => typeof m.content === 'string' && !m.content.startsWith('Error:'))
      .slice(-8);

    const newMsgs = [...chatHistory, { role: 'user', content: currentMessage }];
    setChatHistory(newMsgs);
    setTutorMessage('');
    setTutorLoading(true);

    try {
      const res = await API.post('/ai/tutor', {
        message: currentMessage,
        mode: tutorMode,
        history: recentHistory
      });
      if (res.data.success) {
        setChatHistory([...newMsgs, { role: 'assistant', content: res.data.reply }]);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Study Tutor error';
      addToast(msg, 'error');
      setChatHistory([...newMsgs, { role: 'assistant', content: `Error: ${msg}` }]);
    } finally {
      setTutorLoading(false);
    }
  };

  const handleGenerateQuiz = async (e) => {
    e.preventDefault();
    if (!quizTopic.trim() || quizLoading) return;
    setQuizLoading(true);
    setSelectedAnswers({});
    setQuizChecked(false);
    try {
      const res = await API.post('/ai/generate-quiz', {
        topic: quizTopic,
        numQuestions: Number(numQuestions),
        difficulty: quizDifficulty
      });
      if (res.data.success) {
        setGeneratedQuiz(res.data.quiz);
        addToast('Practice quiz generated!', 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Quiz generation error', 'error');
    } finally {
      setQuizLoading(false);
    }
  };

  const handleGeneratePlan = async (e) => {
    e.preventDefault();
    if (!planGoal.trim() || planLoading) return;
    setPlanLoading(true);
    try {
      const res = await API.post('/ai/study-plan', {
        goal: planGoal,
        availableHoursPerDay: planHours,
        skillLevel: planLevel
      });
      if (res.data.success) {
        setGeneratedPlan(res.data.studyPlan);
        addToast('Study plan created!', 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Study plan error', 'error');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleSummarize = async (e) => {
    e.preventDefault();
    if (!summaryText.trim() || summaryLoading) return;
    setSummaryLoading(true);
    try {
      const res = await API.post('/ai/summarize', { title: 'User Input', content: summaryText });
      if (res.data.success) {
        setSummaryResult(res.data);
        addToast('Summary ready!', 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Summarize error', 'error');
    } finally {
      setSummaryLoading(false);
    }
  };

  const quizScoreCount = generatedQuiz?.questions?.reduce(
    (acc, q, idx) => (selectedAnswers[idx] === q.correctAnswerIndex ? acc + 1 : acc),
    0
  ) || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Learning Utilities
          </span>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Study Tools
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Interactive study tutor, practice quizzes, study planner, and note summarizer.
          </p>
        </div>

        {!user && (
          <div className="text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2">
            <Link to="/login" className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">
              Sign in
            </Link>{' '}
            to save quizzes &amp; study plans to your dashboard.
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'tutor', label: 'Study Tutor', icon: MessageSquare },
          { id: 'quiz', label: 'Quiz Generator', icon: HelpCircle },
          { id: 'study-plan', label: 'Study Planner', icon: Calendar },
          { id: 'summarizer', label: 'Note Summarizer', icon: FileText }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center sm:justify-start gap-2 ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <tab.icon className="w-4 h-4 shrink-0" /> <span className="truncate">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: STUDY TUTOR */}
      {activeTab === 'tutor' && (
        <div className="surface-card rounded-2xl p-4 sm:p-6 space-y-4 max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Study Tutor Chat</h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {['direct', 'hint', 'hinglish', 'summary'].map((mode) => (
                <button
                  key={mode}
                  onClick={() => setTutorMode(mode)}
                  className={`px-3 py-1 rounded-md text-[11px] font-semibold uppercase transition-colors border ${
                    tutorMode === mode
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {mode}
                </button>
              ))}
              {chatHistory.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setChatHistory([
                      { role: 'assistant', content: 'Hello! I am your Learnova Study Tutor. Ask me any concept, debugging question, or problem-solving prompt.' }
                    ])
                  }
                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                  title="Clear chat history"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="h-72 sm:h-96 overflow-y-auto space-y-3 pr-1 sm:pr-2">
            {chatHistory.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] p-3.5 rounded-xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-blue-600 text-white font-medium rounded-br-xs'
                      : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-xs'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {tutorLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 rounded-xl text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Preparing answer...
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleTutorSubmit} className="flex items-center gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <input
              type="text"
              placeholder="Ask a question about any topic..."
              value={tutorMessage}
              onChange={(e) => setTutorMessage(e.target.value)}
              className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-lg px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={tutorLoading}
              className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: QUIZ GENERATOR */}
      {activeTab === 'quiz' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleGenerateQuiz} className="lg:col-span-5 surface-card p-6 rounded-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Generate Practice Quiz</h3>
            <div className="space-y-1.5">
              <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">Topic / Skill</label>
              <input
                type="text"
                required
                placeholder="e.g. MERN Middleware, Binary Trees, Docker"
                value={quizTopic}
                onChange={(e) => setQuizTopic(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">Questions</label>
                <select
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">Difficulty</label>
                <select
                  value={quizDifficulty}
                  onChange={(e) => setQuizDifficulty(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={quizLoading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {quizLoading ? 'Generating Questions...' : 'Generate Practice Quiz'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {generatedQuiz ? (
              <div className="surface-card p-6 rounded-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">{generatedQuiz.title}</h4>
                  <span className="text-xs text-blue-700 dark:text-blue-300 font-semibold bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2.5 py-0.5 rounded-md">
                    {quizChecked
                      ? `Score: ${quizScoreCount}/${generatedQuiz.questions?.length}`
                      : `${generatedQuiz.questions?.length} Questions`}
                  </span>
                </div>
                <div className="space-y-4">
                  {generatedQuiz.questions?.map((q, qIdx) => (
                    <div key={q._id || qIdx} className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">Q{qIdx + 1}: {q.questionText}</p>
                      <div className="space-y-1.5">
                        {q.options?.map((opt, oIdx) => {
                          const isSelected = selectedAnswers[qIdx] === oIdx;
                          const isCorrect = oIdx === q.correctAnswerIndex;
                          let optStyle = 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-400';

                          if (quizChecked) {
                            if (isCorrect) {
                              optStyle = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-800 dark:text-emerald-200 font-semibold';
                            } else if (isSelected) {
                              optStyle = 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-800 dark:text-rose-200';
                            }
                          } else if (isSelected) {
                            optStyle = 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-800 dark:text-blue-200 font-semibold';
                          }

                          return (
                            <button
                              type="button"
                              key={oIdx}
                              disabled={quizChecked}
                              onClick={() => setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={`w-full text-left p-2.5 rounded-lg text-xs sm:text-sm border transition-colors ${optStyle}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizChecked && q.explanation && (
                        <p className="text-xs text-blue-700 dark:text-blue-300 pt-1">
                          Explanation: {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {!quizChecked ? (
                  <button
                    type="button"
                    onClick={() => setQuizChecked(true)}
                    className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors"
                  >
                    Check Answers
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAnswers({});
                      setQuizChecked(false);
                    }}
                    className="w-full py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm transition-colors"
                  >
                    Retake Quiz
                  </button>
                )}
              </div>
            ) : (
              <div className="surface-card p-12 rounded-xl text-center text-slate-500 dark:text-slate-400 text-sm">
                Fill in the topic form on the left to generate a practice quiz.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: STUDY PLANNER */}
      {activeTab === 'study-plan' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleGeneratePlan} className="lg:col-span-5 surface-card p-6 rounded-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Create Study Roadmap</h3>
            <div className="space-y-1.5">
              <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">Goal / Target Skill</label>
              <input
                type="text"
                required
                placeholder="e.g. Master Full-Stack Web Dev in 4 Weeks"
                value={planGoal}
                onChange={(e) => setPlanGoal(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">Daily Study Hours</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={planHours}
                  onChange={(e) => setPlanHours(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-700 dark:text-slate-300 font-semibold">Skill Level</label>
                <select
                  value={planLevel}
                  onChange={(e) => setPlanLevel(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:outline-none"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={planLoading}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {planLoading ? 'Building Roadmap...' : 'Generate Roadmap'}
            </button>
          </form>

          <div className="lg:col-span-7">
            {generatedPlan ? (
              <div className="surface-card p-6 rounded-xl space-y-4">
                <h4 className="text-base font-bold text-slate-900 dark:text-white">{generatedPlan.goal}</h4>
                <div className="space-y-3">
                  {generatedPlan.schedule?.map((item, idx) => (
                    <div key={idx} className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                      <h5 className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{item.title}</h5>
                      <div className="space-y-1.5">
                        {item.tasks?.map((t, tIdx) => (
                          <div key={tIdx} className="flex items-center justify-between text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                            <span>• {t.task}</span>
                            <span className="text-xs text-slate-500 font-medium">{t.time}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="surface-card p-12 rounded-xl text-center text-slate-500 dark:text-slate-400 text-sm">
                Fill in your target goal on the left to view your study schedule.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SUMMARIZER */}
      {activeTab === 'summarizer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={handleSummarize} className="lg:col-span-5 surface-card p-6 rounded-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Summarize Lesson Notes</h3>
            <textarea
              rows={8}
              required
              placeholder="Paste lecture transcript, notes, or article content here..."
              value={summaryText}
              onChange={(e) => setSummaryText(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-lg p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={summaryLoading}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {summaryLoading ? 'Summarizing...' : 'Extract Key Takeaways'}
            </button>
          </form>

          <div className="lg:col-span-7">
            {summaryResult ? (
              <div className="surface-card p-6 rounded-xl space-y-4">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Summary</h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{summaryResult.summary}</p>

                <h4 className="text-sm font-bold text-blue-600 dark:text-blue-400 pt-2">Key Takeaways</h4>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {summaryResult.keyPoints?.map((kp, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{kp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="surface-card p-12 rounded-xl text-center text-slate-500 dark:text-slate-400 text-sm">
                Paste content on the left to extract concise summaries and key bullet points.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AITutorPage;
