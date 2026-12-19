import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import CertificateModal from '../components/common/CertificateModal';
import {
  Play,
  CheckCircle2,
  MessageSquare,
  Send,
  BookOpen,
  FileText,
  HelpCircle,
  ArrowLeft,
  Save,
  X,
  ExternalLink,
  Loader2,
  Award
} from 'lucide-react';

const getVideoEmbedUrl = (url) => {
  if (!url) return '';

  const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/\s]{11})/i);
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }

  const vimeoMatch = url.match(/(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  return url;
};

const LearningPlayerPage = () => {
  const { courseId } = useParams();
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [completedLessons, setCompletedLessons] = useState([]);
  const [progressPercentage, setProgressPercentage] = useState(0);
  const [certificate, setCertificate] = useState(null);
  const [showCertModal, setShowCertModal] = useState(false);
  const [allModulesUploaded, setAllModulesUploaded] = useState(false);
  const [notesByLesson, setNotesByLesson] = useState({});
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);

  const [mobileTab, setMobileTab] = useState('content');

  // Study Tutor State
  const [aiInput, setAiInput] = useState('');
  const [aiMode, setAiMode] = useState('direct');
  const [aiMessages, setAiMessages] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);

  const [centerTab, setCenterTab] = useState('lesson');

  // Quiz Modal State
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizSubmitting, setQuizSubmitting] = useState(false);

  useEffect(() => {
    const fetchLearningData = async () => {
      try {
        const [courseRes, progRes] = await Promise.all([
          API.get(`/courses/${courseId}`),
          API.get(`/learning/progress/${courseId}`)
        ]);

        if (courseRes.data.success) {
          setCourse(courseRes.data.course);
          const mods = courseRes.data.course.modules || [];
          setModules(mods);

          if (mods.length > 0 && mods[0].lessons && mods[0].lessons.length > 0) {
            setActiveLesson(mods[0].lessons[0]);
          }
        }

        if (progRes.data.success) {
          setCompletedLessons(progRes.data.progress?.completedLessons || []);
          setProgressPercentage(progRes.data.progress?.percentage || 0);
          setCertificate(progRes.data.certificate || null);
          setAllModulesUploaded(Boolean(progRes.data.allModulesUploaded));
          const map = {};
          (progRes.data.notes || []).forEach((n) => {
            if (n.lesson) map[n.lesson] = n.content;
          });
          setNotesByLesson(map);
        }
      } catch (err) {
        console.warn('Learning player fetch error:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchLearningData();
  }, [courseId]);

  useEffect(() => {
    if (activeLesson && course) {
      setNotes(notesByLesson[activeLesson._id] || '');
      setAiMessages([
        {
          role: 'assistant',
          content: `Hi ${user?.name || 'Student'}, I'm ready to help with ${course.title} — ${activeLesson.title}. Ask a question or pick an explanation mode above.`
        }
      ]);
    }
  }, [activeLesson, course]);

  const handleMarkComplete = async () => {
    if (!activeLesson) return;
    try {
      const res = await API.post('/learning/complete-lesson', {
        courseId,
        lessonId: activeLesson._id
      });
      if (res.data.success) {
        const updatedProgress = res.data.progress;
        setCompletedLessons(updatedProgress?.completedLessons || []);
        setProgressPercentage(updatedProgress?.percentage || 0);
        if (typeof res.data.allModulesUploaded === 'boolean') {
          setAllModulesUploaded(res.data.allModulesUploaded);
        }
        if (typeof res.data.streak === 'number' && user) {
          updateUser({ ...user, streak: res.data.streak });
        }
        if (res.data.certificate) {
          setCertificate(res.data.certificate);
          addToast(`Certificate unlocked: ${res.data.certificate.certificateCode}`, 'success', 6000);
        } else if ((updatedProgress?.percentage || 0) >= 100 && !res.data.allModulesUploaded) {
          addToast('All current lessons completed! Certificate unlocks once admin marks all course modules uploaded.', 'info', 6000);
        } else {
          addToast('Lesson marked as complete!', 'success');
        }
      }
    } catch (err) {
      addToast('Failed to update progress', 'error');
    }
  };

  const handleSaveNotes = async () => {
    if (!activeLesson) return;
    try {
      const res = await API.post('/learning/notes', {
        courseId,
        lessonId: activeLesson._id,
        content: notes
      });
      if (res.data.success) {
        setNotesByLesson((prev) => ({ ...prev, [activeLesson._id]: notes }));
        addToast('Notes saved successfully!', 'success');
      }
    } catch (err) {
      addToast('Failed to save notes', 'error');
    }
  };

  const handleSendAITutor = async () => {
    if (!aiInput.trim() || aiLoading || !activeLesson) return;

    const text = aiInput;
    const newMsgs = [...aiMessages, { role: 'user', content: text }];
    setAiMessages(newMsgs);
    setAiInput('');
    setAiLoading(true);

    try {
      const recentHistory = aiMessages
        .slice(1)
        .filter((m) => typeof m.content === 'string' && !m.content.startsWith('Unable to reach'))
        .slice(-8);

      const res = await API.post('/ai/tutor', {
        message: text,
        courseId: course._id,
        lessonId: activeLesson._id,
        courseTitle: course.title,
        lessonTitle: activeLesson.title,
        mode: aiMode,
        history: recentHistory
      });

      if (res.data.success) {
        setAiMessages([...newMsgs, { role: 'assistant', content: res.data.reply }]);
      }
    } catch (err) {
      setAiMessages([
        ...newMsgs,
        {
          role: 'assistant',
          content: err.response?.data?.message || 'Unable to reach the Study Tutor service. Please make sure the backend is running.'
        }
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleOpenQuiz = async (quizId) => {
    try {
      const res = await API.get(`/quizzes/${quizId}`);
      if (res.data.success) {
        setActiveQuiz(res.data.quiz);
        setQuizAnswers({});
        setQuizResult(null);
      }
    } catch (err) {
      addToast('Failed to load quiz data', 'error');
    }
  };

  const handleOptionSelect = (questionId, optionIndex) => {
    setQuizAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setQuizSubmitting(true);

    try {
      const formattedAnswers = Object.entries(quizAnswers).map(([qId, optIdx]) => ({
        questionId: qId,
        selectedOption: optIdx
      }));

      const res = await API.post(`/quizzes/${activeQuiz._id}/submit`, {
        userAnswers: formattedAnswers
      });

      if (res.data.success) {
        setQuizResult(res.data);
        addToast(`Quiz Completed! Score: ${res.data.score}%`, 'success');
      }
    } catch (err) {
      addToast('Error submitting quiz attempt', 'error');
    } finally {
      setQuizSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-500 dark:text-slate-400">Loading course player...</div>;
  }

  return (
    <div className="h-[100dvh] flex flex-col bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Top Header Bar */}
      <div className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => navigate('/dashboard')}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label="Back to dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">{course?.title}</h1>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
              {activeLesson?.title || 'Overview'}
            </span>
          </div>
        </div>

        {/* Progress Bar & Mark Complete */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <span className="sm:hidden text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
            {progressPercentage}%
          </span>
          <div className="hidden sm:flex items-center gap-2.5">
            <span className="text-xs text-slate-600 dark:text-slate-400 font-semibold">{progressPercentage}% Complete</span>
            <div className="w-28 bg-slate-200 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
              <div className="bg-blue-600 h-full transition-all rounded-full" style={{ width: `${progressPercentage}%` }} />
            </div>
          </div>

          {certificate && (
            <button
              onClick={() => setShowCertModal(true)}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Award className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Certificate</span>
            </button>
          )}

          <button
            onClick={handleMarkComplete}
            className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap ${
              completedLessons.includes(activeLesson?._id)
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>{completedLessons.includes(activeLesson?._id) ? 'Completed' : 'Complete'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Tab Controls */}
      <div className="md:hidden flex border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <button
          onClick={() => setMobileTab('curriculum')}
          className={`flex-1 py-2.5 text-center flex items-center justify-center gap-1.5 ${mobileTab === 'curriculum' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 bg-slate-50 dark:bg-slate-950' : ''}`}
        >
          <BookOpen className="w-3.5 h-3.5" /> Modules
        </button>
        <button
          onClick={() => setMobileTab('content')}
          className={`flex-1 py-2.5 text-center flex items-center justify-center gap-1.5 ${mobileTab === 'content' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 bg-slate-50 dark:bg-slate-950' : ''}`}
        >
          <Play className="w-3.5 h-3.5" /> Lesson
        </button>
        <button
          onClick={() => setMobileTab('ai-tutor')}
          className={`flex-1 py-2.5 text-center flex items-center justify-center gap-1.5 ${mobileTab === 'ai-tutor' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 bg-slate-50 dark:bg-slate-950' : ''}`}
        >
          <MessageSquare className="w-3.5 h-3.5" /> Tutor
        </button>
      </div>

      {/* 3-Pane Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* PANE 1: LEFT SIDEBAR (Curriculum Tree) */}
        <div className={`${mobileTab === 'curriculum' ? 'flex w-full' : 'hidden'} md:flex md:w-80 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-col overflow-hidden shrink-0`}>
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Course Modules
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">{modules.length} Modules</span>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
            {modules.map((mod) => (
              <div key={mod._id} className="space-y-1">
                <div className="p-2 text-xs font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/70 rounded-lg flex items-center justify-between gap-2">
                  <span className="truncate">{mod.title}</span>
                  {mod.quiz && (
                    <button
                      onClick={() => handleOpenQuiz(mod.quiz._id || mod.quiz)}
                      className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-semibold border border-blue-200 dark:border-blue-800 flex items-center gap-1 shrink-0"
                    >
                      <HelpCircle className="w-3 h-3" /> Quiz
                    </button>
                  )}
                </div>

                <div className="space-y-1 pl-1">
                  {(mod.lessons || []).map((les) => {
                    const isDone = completedLessons.includes(les._id);
                    const isActive = activeLesson?._id === les._id;

                    return (
                      <button
                        key={les._id}
                        onClick={() => {
                          setActiveLesson(les);
                          setMobileTab('content');
                        }}
                        className={`w-full text-left p-2.5 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                          isActive
                            ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          {isDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <Play className="w-3 h-3 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{les.title}</span>
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">{les.durationMinutes || 15}m</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PANE 2: CENTER CONTENT READER / VIDEO PLAYER */}
        <div className={`${mobileTab === 'content' ? 'flex' : 'hidden'} md:flex flex-1 flex-col bg-slate-50 dark:bg-slate-950 overflow-y-auto p-4 sm:p-6 space-y-4`}>
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <button
              onClick={() => setCenterTab('lesson')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                centerTab === 'lesson'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Lesson Content
            </button>
            <button
              onClick={() => setCenterTab('notes')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                centerTab === 'notes'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> My Notes
            </button>
          </div>

          {centerTab === 'lesson' ? (
            <div className="space-y-6">
              {progressPercentage >= 100 && !certificate && !allModulesUploaded && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                  You have completed all currently available lessons. Your certificate will unlock automatically once the instructor marks all course modules as uploaded.
                </div>
              )}
              {activeLesson?.type === 'video' ? (
                <div className="space-y-3">
                  <div className="w-full aspect-video bg-slate-900 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm relative">
                    {(() => {
                      const url = activeLesson.videoUrl;
                      if (!url) {
                        return <div className="flex items-center justify-center h-full text-slate-400 text-sm font-medium">No video URL provided</div>;
                      }

                      const isDirectVideo = url.toLowerCase().endsWith('.mp4') || url.toLowerCase().endsWith('.webm');

                      if (isDirectVideo || url.includes('cloudinary.com')) {
                        return (
                          <video
                            src={url}
                            controls
                            controlsList="nodownload"
                            className="w-full h-full outline-none bg-black"
                          />
                        );
                      }

                      const embedUrl = getVideoEmbedUrl(url);

                      return (
                        <iframe
                          src={embedUrl}
                          title={activeLesson.title}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          loading="lazy"
                        />
                      );
                    })()}
                  </div>

                  {activeLesson?.videoUrl && !activeLesson.videoUrl.includes('cloudinary.com') && !activeLesson.videoUrl.toLowerCase().endsWith('.mp4') && (
                    <div className="flex items-center justify-between px-4 py-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                      <span>Having trouble playing this embed?</span>
                      <a
                        href={activeLesson.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Open Video Source <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="surface-card p-6 rounded-xl space-y-4 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">
                    {activeLesson?.title}
                  </h2>
                  <div>{activeLesson?.content || 'No text content available for this lesson.'}</div>
                </div>
              )}
            </div>
          ) : (
            <div className="surface-card p-4 sm:p-6 rounded-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className="truncate">Notes: {activeLesson?.title}</span>
                </h3>
                <button
                  onClick={handleSaveNotes}
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <Save className="w-3.5 h-3.5" /> Save Notes
                </button>
              </div>
              <textarea
                rows={12}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Write your notes or key takeaways here..."
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-lg p-4 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* PANE 3: RIGHT SIDEBAR (Lesson Study Tutor) */}
        <div className={`${mobileTab === 'ai-tutor' ? 'flex w-full' : 'hidden'} md:flex md:w-96 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex-col overflow-hidden shrink-0`}>
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="text-xs font-bold text-slate-900 dark:text-white">Lesson Study Tutor</span>
            </div>
            <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold px-2 py-0.5 rounded uppercase border border-slate-200 dark:border-slate-700">
              {aiMode}
            </span>
          </div>

          <div className="p-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-1 bg-slate-50 dark:bg-slate-950/50">
            {[
              { id: 'direct', label: 'Direct' },
              { id: 'hint', label: 'Hints' },
              { id: 'hinglish', label: 'Hinglish' },
              { id: 'summary', label: 'Summary' }
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setAiMode(m.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  aiMode === m.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {aiMessages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[90%] p-3 rounded-xl text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white font-medium rounded-br-xs'
                      : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-xs'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {aiLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-2.5 rounded-xl text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" /> Thinking...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendAITutor();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask a question about this lesson..."
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-600 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={aiLoading}
              className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* MODULE QUIZ MODAL */}
      {activeQuiz && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="surface-card w-full max-w-2xl rounded-2xl p-6 shadow-xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{activeQuiz.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{activeQuiz.topic} • Passing Score: {activeQuiz.passingScore || 70}%</p>
              </div>
              <button onClick={() => setActiveQuiz(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {quizResult ? (
              <div className="space-y-6 text-center">
                <div className={`inline-flex flex-col items-center justify-center w-28 h-28 rounded-full border-4 mx-auto ${
                  quizResult.passed ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40' : 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                }`}>
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-white">{quizResult.score}%</span>
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">
                    {quizResult.passed ? 'PASSED' : 'RETRY'}
                  </span>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300">
                  You answered <strong className="text-slate-900 dark:text-white">{quizResult.correctAnswersCount}</strong> out of{' '}
                  <strong className="text-slate-900 dark:text-white">{quizResult.totalQuestions}</strong> questions correctly.
                </p>

                {quizResult.weakTopics && quizResult.weakTopics.length > 0 && (
                  <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-200 space-y-1 text-left">
                    <p className="font-bold">Topics to Review:</p>
                    <ul className="list-disc list-inside">
                      {quizResult.weakTopics.map((wt, idx) => <li key={idx}>{wt}</li>)}
                    </ul>
                  </div>
                )}

                <button
                  onClick={() => setActiveQuiz(null)}
                  className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm"
                >
                  Return to Lesson
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {(activeQuiz.questions || []).map((q, idx) => (
                  <div key={q._id || idx} className="bg-slate-50 dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">Q{idx + 1}: {q.questionText}</p>
                    <div className="space-y-2">
                      {(q.options || []).map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          onClick={() => handleOptionSelect(q._id, oIdx)}
                          className={`w-full text-left p-3 rounded-lg text-xs sm:text-sm border transition-colors ${
                            quizAnswers[q._id] === oIdx
                              ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-500 text-blue-800 dark:text-blue-200 font-semibold'
                              : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  onClick={handleSubmitQuiz}
                  disabled={quizSubmitting}
                  className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors disabled:opacity-50"
                >
                  {quizSubmitting ? 'Evaluating Score...' : 'Submit Quiz Attempt'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
      {showCertModal && certificate && (
        <CertificateModal
          certificate={{ ...certificate, course }}
          studentName={user?.name}
          onClose={() => setShowCertModal(false)}
        />
      )}
    </div>
  );
};

export default LearningPlayerPage;
