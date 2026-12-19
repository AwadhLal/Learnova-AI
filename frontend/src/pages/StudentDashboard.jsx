import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../services/api';
import CertificateModal from '../components/common/CertificateModal';
import {
  Flame,
  Award,
  CheckCircle2,
  BarChart3,
  MessageSquare,
  Play,
  ArrowRight,
  BookOpen,
  Calendar,
  TrendingUp,
  Lightbulb,
  Download
} from 'lucide-react';

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [enrollments, setEnrollments] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [selectedCert, setSelectedCert] = useState(null);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [aiInsight, setAiInsight] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [studyPlan, setStudyPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [enRes, recRes, planRes, quizRes, certRes] = await Promise.all([
          API.get('/enrollments/my'),
          API.get('/ai/recommendations'),
          API.get('/ai/study-plan/my'),
          API.get('/quizzes/my-attempts'),
          API.get('/learning/certificates/my')
        ]);

        if (enRes.data.success) setEnrollments(enRes.data.enrollments || []);
        if (recRes.data.success) {
          setAiInsight(recRes.data.insightMessage);
          setRecommendations(recRes.data.recommendations || []);
        }
        if (planRes.data.success) setStudyPlan(planRes.data.studyPlan);
        if (quizRes.data.success) setQuizAttempts(quizRes.data.attempts || []);
        if (certRes.data.success) setCertificates(certRes.data.certificates || []);
      } catch (err) {
        console.warn('Dashboard fetch error:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getGreeting = () => {
    const hrs = new Date().getHours();
    if (hrs < 12) return 'Good morning';
    if (hrs < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const completedCount = enrollments.filter((e) => e.progressPercentage === 100).length;
  const totalLessonsDone = enrollments.reduce((acc, e) => acc + (e.completedLessonsCount || 0), 0);
  const avgQuizScore = quizAttempts.length > 0
    ? Math.round(quizAttempts.reduce((acc, a) => acc + (a.score || 0), 0) / quizAttempts.length)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Greeting Banner */}
      <div className="surface-card p-4 sm:p-6 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-5">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <img
            src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80'}
            alt={user?.name}
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
              {getGreeting()}, {user?.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Your enrolled courses, quiz performance, and study roadmap.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Link
            to="/ai-tools"
            className="flex-1 md:flex-none px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquare className="w-4 h-4" /> Open Study Tools
          </Link>
        </div>
      </div>

      {/* 4 Real Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="surface-card p-5 rounded-xl space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{user?.streak || 1} Days</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Active consecutive study days</p>
        </div>

        <div className="surface-card p-5 rounded-xl space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Courses Completed</span>
            <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{certificates.length}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{completedCount} of {enrollments.length} courses completed</p>
        </div>

        <div className="surface-card p-5 rounded-xl space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Lessons Completed</span>
            <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{totalLessonsDone}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Across {enrollments.length} enrolled courses</p>
        </div>

        <div className="surface-card p-5 rounded-xl space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Average Quiz Score</span>
            <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {avgQuizScore !== null ? `${avgQuizScore}%` : '—'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {quizAttempts.length > 0 ? `Across ${quizAttempts.length} quiz attempts` : 'No quiz attempts yet'}
          </p>
        </div>
      </div>

      {/* Study Insight Callout */}
      {aiInsight && (
        <div className="surface-card p-5 rounded-xl border-l-4 border-l-blue-600 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
              <Lightbulb className="w-4 h-4" /> Study Recommendation
            </div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
              {aiInsight}
            </p>
          </div>

          <Link
            to="/ai-tools"
            className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shrink-0 transition-colors"
          >
            Practice Topics
          </Link>
        </div>
      )}

      {/* Enrolled Courses */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" /> My Courses ({enrollments.length})
          </h2>
          <Link to="/courses" className="text-xs sm:text-sm text-blue-600 dark:text-blue-400 font-semibold hover:underline">
            Browse Catalog
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2].map((i) => (
              <div key={i} className="surface-card rounded-xl p-5 h-44 animate-pulse" />
            ))}
          </div>
        ) : enrollments.length === 0 ? (
          <div className="surface-card rounded-xl p-10 text-center space-y-3">
            <p className="text-sm text-slate-500 dark:text-slate-400">You haven't enrolled in any courses yet.</p>
            <Link to="/courses" className="inline-block px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors">
              Browse Course Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {enrollments.map((en) => (
              <div key={en._id} className="surface-card p-5 rounded-xl space-y-4 flex flex-col justify-between">
                <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
                  <img
                    src={en.course?.thumbnail}
                    alt={en.course?.title}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                  <div className="space-y-1 min-w-0">
                    <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">
                      {en.course?.level || 'Intermediate'}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-2">{en.course?.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{en.completedLessonsCount || 0} lessons completed</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-500 dark:text-slate-400">Progress</span>
                    <span className="text-blue-600 dark:text-blue-400">{en.progressPercentage || 0}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full transition-all" style={{ width: `${en.progressPercentage || 0}%` }} />
                  </div>
                </div>

                <Link
                  to={`/course/${en.course?._id}/learn`}
                  className="w-full py-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-600 text-blue-700 dark:text-blue-300 hover:text-white font-semibold text-xs sm:text-sm border border-blue-200 dark:border-blue-800 text-center transition-colors flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> {en.progressPercentage === 100 ? 'Review Course' : 'Resume Lesson'}
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Earned Certificates */}
      {certificates.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> Earned Certificates ({certificates.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {certificates.map((cert) => (
              <div key={cert._id} className="surface-card p-5 rounded-xl flex flex-col justify-between gap-4 border-l-4 border-l-emerald-600">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    {cert.issueType === 'admin' ? 'Issued by Admin' : 'Verified Completion'}
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-2">
                    {cert.course?.title || 'Course Certificate'}
                  </h3>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400">ID: {cert.certificateCode}</p>
                </div>

                <button
                  onClick={() => setSelectedCert(cert)}
                  className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-4 h-4" /> View &amp; Download Certificate
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Courses & Study Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /> Recommended Courses
          </h2>
          {recommendations.length === 0 ? (
            <div className="surface-card p-6 rounded-xl text-sm text-slate-500 dark:text-slate-400">
              No recommendations available yet.
            </div>
          ) : (
            <div className="space-y-3">
              {recommendations.map((rec) => (
                <div
                  key={rec._id}
                  onClick={() => navigate(`/courses/${rec.slug || rec._id}`)}
                  className="surface-card surface-card-hover p-4 rounded-xl flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={rec.thumbnail}
                      alt={rec.title}
                      className="w-14 h-14 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">{rec.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{rec.subtitle || rec.description}</p>
                      <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">₹{rec.price} • {rec.level}</span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Study Roadmap
            </h2>
            <Link to="/ai-tools" className="text-xs sm:text-sm text-blue-600 dark:text-blue-400 font-semibold hover:underline">
              {studyPlan ? 'Update Plan' : 'Create Plan'}
            </Link>
          </div>

          {studyPlan ? (
            <div className="surface-card p-5 rounded-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{studyPlan.goal}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {studyPlan.availableHoursPerDay} hrs/day • {studyPlan.skillLevel}
                  </p>
                </div>
                <span className="text-[11px] bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-semibold px-2.5 py-0.5 rounded-md">
                  Active
                </span>
              </div>

              <div className="space-y-3">
                {(studyPlan.schedule || []).map((s, idx) => (
                  <div key={idx} className="bg-slate-50 dark:bg-slate-900 p-3.5 rounded-lg space-y-2 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{s.title}</div>
                    <div className="space-y-1.5">
                      {(s.tasks || []).map((t, tIdx) => (
                        <div key={tIdx} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                          <span className="flex items-center gap-1.5">
                            <CheckCircle2 className={`w-3.5 h-3.5 ${t.completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-600'}`} />
                            {t.task}
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium">{t.time}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="surface-card p-6 rounded-xl text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No study roadmap created yet. Generate a personalized day-by-day plan in Study Tools.
              </p>
              <Link
                to="/ai-tools"
                className="inline-block px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                Build Study Plan
              </Link>
            </div>
          )}
        </div>
      </div>
      <CertificateModal
        certificate={selectedCert}
        studentName={user?.name}
        onClose={() => setSelectedCert(null)}
      />
    </div>
  );
};

export default StudentDashboard;
