import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play, CheckCircle2, BookOpen, MessageSquare, Clock } from 'lucide-react';

const Hero = () => {
  return (
    <section className="bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 pt-12 pb-16 lg:pt-16 lg:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-semibold">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Online Courses & Guided Study</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
              Master practical skills with guided courses.
            </h1>

            <p className="text-base text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              Structured video courses, personal lesson notes, practice quizzes, and a built-in study tutor in one focused workspace.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Link
                to="/courses"
                className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                Browse Courses
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                to="/ai-tools"
                className="px-6 py-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Open Study Tools
              </Link>
            </div>

            {/* Highlights */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                24/7 Study Tutor
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Practice Quizzes
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Verified Certificates
              </span>
            </div>
          </div>

          {/* Right Workspace Preview */}
          <div className="lg:col-span-6">
            <div className="surface-card rounded-2xl overflow-hidden shadow-md border border-slate-200 dark:border-slate-800">
              <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Course Learning Player
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                  Active
                </span>
              </div>

              <div className="p-5 bg-white dark:bg-slate-950 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">
                      Lesson Preview
                    </p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                      Building REST APIs with Express & JWT
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    <Clock className="w-3.5 h-3.5" /> 18 min
                  </span>
                </div>

                <Link
                  to="/courses"
                  className="w-full h-40 bg-slate-900 rounded-xl relative overflow-hidden flex items-center justify-center border border-slate-200 dark:border-slate-800 group"
                >
                  <div className="text-center space-y-2">
                    <div className="w-11 h-11 rounded-full bg-blue-600 group-hover:bg-blue-700 text-white flex items-center justify-center mx-auto shadow-md transition-colors">
                      <Play className="w-4 h-4 fill-white ml-0.5" />
                    </div>
                    <p className="text-xs text-slate-300 font-medium">Explore Course Lessons</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
