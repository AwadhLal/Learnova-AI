import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Shield } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-2">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-lg text-slate-900 dark:text-white">Learnova</span>
            </Link>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md">
              Structured online courses, practice quizzes, and guided study tools.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm font-medium">
            <Link to="/courses" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Courses</Link>
            <Link to="/ai-tools" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Study Tools</Link>
            <Link to="/dashboard" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Student Portal</Link>
            <Link to="/login" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Sign In</Link>
            <Link to="/admin/login" className="text-amber-700 dark:text-amber-400 hover:underline inline-flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Admin
            </Link>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 dark:text-slate-400 gap-2">
          <p>© {new Date().getFullYear()} Learnova Education. All rights reserved.</p>
          <p>Built for structured self-paced learning.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
