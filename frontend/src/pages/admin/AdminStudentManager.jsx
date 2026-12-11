import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Search, Shield, Flame, Ban, CheckCircle2 } from 'lucide-react';

const AdminStudentManager = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const { addToast } = useToast();

  useEffect(() => {
    fetchStudents();
  }, [search]);

  const fetchStudents = async () => {
    try {
      const res = await API.get(`/admin/students?search=${encodeURIComponent(search)}`);
      if (res.data.success) {
        setStudents(res.data.students);
      }
    } catch (err) {
      console.warn('Error fetching students:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (studentId) => {
    try {
      const res = await API.put(`/admin/students/${studentId}/status`);
      if (res.data.success) {
        addToast(res.data.message, 'success');
        fetchStudents();
      }
    } catch (err) {
      addToast('Failed to change student status', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1">
          <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5" /> User Access Management
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Registered Students</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">View student learning stats and manage account access.</p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:border-blue-600 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Mobile Card View (< md) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="surface-card p-6 rounded-xl text-center text-sm text-slate-500">Loading students...</div>
        ) : students.length === 0 ? (
          <div className="surface-card p-6 rounded-xl text-center text-sm text-slate-500">No students found.</div>
        ) : (
          students.map((st) => (
            <div key={st._id} className="surface-card p-4 rounded-xl space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={st.avatar} alt={st.name} className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
                  <div className="min-w-0">
                    <h4 className="font-semibold text-sm text-slate-900 dark:text-white truncate">{st.name}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{st.email}</p>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded-md font-semibold text-[11px] border shrink-0 ${
                  st.isVerified
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                }`}>
                  {st.isVerified ? 'Active' : 'Suspended'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
                  <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> {st.streak || 0}d
                  </span>
                  <span>{st.enrollmentsCount || 0} courses</span>
                </div>
                <button
                  onClick={() => handleToggleStatus(st._id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors inline-flex items-center gap-1 ${
                    st.isVerified
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  }`}
                >
                  {st.isVerified ? <><Ban className="w-3.5 h-3.5" /> Deactivate</> : <><CheckCircle2 className="w-3.5 h-3.5" /> Activate</>}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table (md+) */}
      <div className="hidden md:block surface-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800 uppercase text-[11px]">
              <tr>
                <th className="p-4">Student</th>
                <th className="p-4">Email</th>
                <th className="p-4">Streak</th>
                <th className="p-4">Enrollments</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500 dark:text-slate-400">
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500 dark:text-slate-400">
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                    <td className="p-4 flex items-center gap-3">
                      <img src={st.avatar} alt={st.name} className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
                      <div>
                        <h4 className="font-semibold text-slate-900 dark:text-white">{st.name}</h4>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">Joined {new Date(st.createdAt).toLocaleDateString()}</span>
                      </div>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300 font-medium">{st.email}</td>
                    <td className="p-4">
                      <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                        <Flame className="w-4 h-4" /> {st.streak || 0} Days
                      </span>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300 font-semibold">{st.enrollmentsCount || 0} courses</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] border ${
                        st.isVerified
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      }`}>
                        {st.isVerified ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleToggleStatus(st._id)}
                        className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors inline-flex items-center gap-1.5 ${
                          st.isVerified
                            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white border border-rose-200 dark:border-rose-800'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white border border-emerald-200 dark:border-emerald-800'
                        }`}
                      >
                        {st.isVerified ? <><Ban className="w-3.5 h-3.5" /> Deactivate</> : <><CheckCircle2 className="w-3.5 h-3.5" /> Activate</>}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminStudentManager;
