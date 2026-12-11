import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import API from '../../services/api';
import { useTheme } from '../../context/ThemeContext';
import {
  Users,
  BookOpen,
  DollarSign,
  TrendingUp,
  Award,
  BarChart3,
  Shield,
  Plus,
  ArrowRight,
  Activity
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();

  useEffect(() => {
    const fetchAdminStats = async () => {
      try {
        const res = await API.get('/admin/dashboard');
        if (res.data.success) {
          setStats(res.data.stats);
          setCharts(res.data.charts);
        }
      } catch (err) {
        console.warn('Admin stats fetch error:', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchAdminStats();
  }, []);

  if (loading) {
    return <div className="p-12 text-center text-slate-500 dark:text-slate-400 font-medium">Loading admin analytics...</div>;
  }

  const isDark = theme === 'dark';

  const userGrowthData = {
    labels: charts?.userGrowth?.map((u) => u.month) || ['Current'],
    datasets: [
      {
        fill: true,
        label: 'Active Students',
        data: charts?.userGrowth?.map((u) => u.students) || [0],
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        tension: 0.35,
      },
    ],
  };

  const revenueData = {
    labels: charts?.revenueGrowth?.map((r) => r.month) || ['Current'],
    datasets: [
      {
        label: 'Revenue (₹)',
        data: charts?.revenueGrowth?.map((r) => r.revenue) || [0],
        backgroundColor: '#2563eb',
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: {
        grid: { color: isDark ? 'rgba(51, 65, 85, 0.4)' : 'rgba(226, 232, 240, 0.8)' },
        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
      },
      y: {
        grid: { color: isDark ? 'rgba(51, 65, 85, 0.4)' : 'rgba(226, 232, 240, 0.8)' },
        ticks: { color: isDark ? '#94a3b8' : '#64748b' },
      },
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="surface-card p-5 sm:p-6 rounded-2xl border-l-4 border-l-amber-500 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
            <Shield className="w-4 h-4" /> Platform Administration
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Admin Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Monitor student growth, manage courses, and review payment logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 w-full md:w-auto">
          <Link
            to="/admin/courses"
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" /> Manage Courses
          </Link>
          <Link
            to="/admin/students"
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Students
          </Link>
        </div>
      </div>

      {/* 6 Key Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="surface-card p-5 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Students</span>
            <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{stats?.totalStudents || 0}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Registered student accounts</p>
        </div>

        <div className="surface-card p-5 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Gross Revenue (Razorpay)</span>
            <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">₹{stats?.totalRevenue?.toLocaleString() || 0}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total course enrollment revenue</p>
        </div>

        <div className="surface-card p-5 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Active Courses</span>
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{stats?.totalCourses || 0}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Published courses in catalog</p>
        </div>

        <div className="surface-card p-5 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Total Enrollments</span>
            <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{stats?.totalEnrollments || 0}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Active course seats</p>
        </div>

        <div className="surface-card p-5 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Completion Rate</span>
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{stats?.completionRate ?? 0}%</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Students finishing courses</p>
        </div>

        <div className="surface-card p-5 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Average Quiz Score</span>
            <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{stats?.avgScore ?? 0}%</div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Across all quiz attempts</p>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card p-6 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Student Growth Trend
            </h3>
            <span className="text-[11px] text-blue-700 dark:text-blue-300 font-semibold bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded">
              Monthly
            </span>
          </div>
          <div className="h-64">
            <Line data={userGrowthData} options={chartOptions} />
          </div>
        </div>

        <div className="surface-card p-6 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-blue-600 dark:text-blue-400" /> Gross Revenue (INR)
            </h3>
            <span className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded">
              Razorpay Test
            </span>
          </div>
          <div className="h-64">
            <Bar data={revenueData} options={chartOptions} />
          </div>
        </div>
      </div>

      {/* Admin Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/admin/courses"
          className="surface-card surface-card-hover p-5 rounded-xl flex items-center justify-between group"
        >
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              Courses & Categories
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">Create, edit, or delete courses</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          to="/admin/students"
          className="surface-card surface-card-hover p-5 rounded-xl flex items-center justify-between group"
        >
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              Student Directory
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">Manage student accounts</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          to="/admin/payments"
          className="surface-card surface-card-hover p-5 rounded-xl flex items-center justify-between group"
        >
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              Payment Logs
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">View Razorpay transactions</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          to="/admin/ai-tools"
          className="surface-card surface-card-hover p-5 rounded-xl flex items-center justify-between group"
        >
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              Course Outline Builder
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">Draft syllabus & objectives</p>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;
