import React, { useState, useEffect } from 'react';
import API from '../../services/api';
import { Shield } from 'lucide-react';

const AdminPaymentLogs = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const res = await API.get('/admin/payments');
        if (res.data.success) {
          setPayments(res.data.payments);
        }
      } catch (err) {
        console.warn('Error fetching payment logs:', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPayments();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="space-y-1 border-b border-slate-200 dark:border-slate-800 pb-6">
        <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" /> Razorpay Test Mode Audit
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">Payment Transaction Logs</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Audit trail of orders created, signatures verified, and course enrollments.
        </p>
      </div>

      {/* Mobile Card View (< md) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="surface-card p-6 rounded-xl text-center text-sm text-slate-500">Loading transaction logs...</div>
        ) : payments.length === 0 ? (
          <div className="surface-card p-6 rounded-xl text-center text-sm text-slate-500">No payment transactions recorded yet.</div>
        ) : (
          payments.map((p) => (
            <div key={p._id} className="surface-card p-4 rounded-xl space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-semibold text-sm text-slate-900 dark:text-white truncate">{p.course?.title || 'Course'}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{p.user?.name || 'Student'}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-md font-semibold text-[11px] border shrink-0 ${
                  p.status === 'successful'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                    : p.status === 'pending'
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                }`}>
                  {p.status?.toUpperCase()}
                </span>
              </div>
              <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                {p.razorpayOrderId}
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="font-bold text-emerald-700 dark:text-emerald-400">₹{p.amount}</span>
                <span className="text-slate-500 dark:text-slate-400">{new Date(p.createdAt).toLocaleDateString()}</span>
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
                <th className="p-4">Order / Payment ID</th>
                <th className="p-4">Student</th>
                <th className="p-4">Course</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500 dark:text-slate-400">
                    Loading transaction logs...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-slate-500 dark:text-slate-400">
                    No payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                    <td className="p-4 font-mono text-xs text-blue-600 dark:text-blue-400">
                      <div>{p.razorpayOrderId}</div>
                      <div className="text-[11px] text-slate-500">{p.razorpayPaymentId || 'N/A'}</div>
                    </td>
                    <td className="p-4 font-semibold text-slate-900 dark:text-white">{p.user?.name || 'Student'}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-300 font-medium">{p.course?.title || 'Course'}</td>
                    <td className="p-4 font-bold text-emerald-700 dark:text-emerald-400">₹{p.amount}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] border ${
                        p.status === 'successful'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : p.status === 'pending'
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                      }`}>
                        {p.status?.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500 dark:text-slate-400 text-xs">{new Date(p.createdAt).toLocaleString()}</td>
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

export default AdminPaymentLogs;
