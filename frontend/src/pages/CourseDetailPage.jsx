import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Star,
  Users,
  CheckCircle,
  Play,
  ShieldCheck,
  Award,
  MessageSquare,
  BookOpen
} from 'lucide-react';

const CourseDetailPage = () => {
  const { idOrSlug } = useParams();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [progress, setProgress] = useState(null);

  const [userRating, setUserRating] = useState(5);
  const [userComment, setUserComment] = useState('');

  useEffect(() => {
    const fetchCourseDetails = async () => {
      try {
        const res = await API.get(`/courses/${idOrSlug}`);
        if (res.data.success) {
          setCourse(res.data.course);
          setModules(res.data.course.modules || []);

          if (user) {
            const enRes = await API.get(`/enrollments/check/${res.data.course._id}`);
            if (enRes.data.success) {
              setIsEnrolled(enRes.data.isEnrolled);
              if (enRes.data.isEnrolled) {
                try {
                  const progRes = await API.get(`/learning/progress/${res.data.course._id}`);
                  if (progRes.data.success) {
                    setProgress(progRes.data.progress);
                  }
                } catch (e) {
                  console.warn('Progress fetch error');
                }
              }
            }
          }

          const revRes = await API.get(`/reviews/course/${res.data.course._id}`);
          if (revRes.data.success) setReviews(revRes.data.reviews || []);
        }
      } catch (err) {
        console.warn('Course fetch error:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseDetails();
  }, [idOrSlug, user]);

  const loadRazorpayScript = () => {
    if (window.Razorpay) return Promise.resolve(true);
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleEnrollClick = async () => {
    if (!user) {
      addToast('Please sign in to enroll in this course.', 'info');
      navigate('/login');
      return;
    }

    if (isEnrolled) {
      navigate(`/course/${course._id}/learn`);
      return;
    }

    setPaymentProcessing(true);

    try {
      const [orderRes, rzpReady] = await Promise.all([
        API.post('/payments/create-order', { courseId: course._id }),
        loadRazorpayScript(),
      ]);

      if (!orderRes.data.success) {
        throw new Error('Order creation failed');
      }

      const { orderId, amount, keyId } = orderRes.data;

      const options = {
        key: keyId,
        amount: amount * 100,
        currency: 'INR',
        name: 'Learnova',
        description: `Enrollment: ${course.title}`,
        order_id: orderId.startsWith('order_test_') ? undefined : orderId,
        handler: async (response) => {
          try {
            const verifyRes = await API.post('/payments/verify', {
              razorpayOrderId: orderId,
              razorpayPaymentId: response.razorpay_payment_id || `pay_test_${Date.now()}`,
              razorpaySignature: response.razorpay_signature || 'test_sig',
              courseId: course._id,
            });

            if (verifyRes.data.success) {
              addToast('Payment successful! Course unlocked.', 'success');
              setIsEnrolled(true);
              navigate(`/course/${course._id}/learn`);
            }
          } catch (err) {
            addToast('Payment verification error', 'error');
          }
        },
        prefill: {
          name: user.name,
          email: user.email,
        },
        theme: {
          color: '#2563eb',
        },
      };

      if (rzpReady && window.Razorpay) {
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        const verifyRes = await API.post('/payments/verify', {
          razorpayOrderId: orderId,
          razorpayPaymentId: `pay_demo_${Date.now()}`,
          courseId: course._id,
        });
        if (verifyRes.data.success) {
          addToast('Test Payment Completed! Enrolled successfully.', 'success');
          setIsEnrolled(true);
          navigate(`/course/${course._id}/learn`);
        }
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Enrollment failed', 'error');
    } finally {
      setPaymentProcessing(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!userComment.trim()) return;
    try {
      const res = await API.post('/reviews', {
        courseId: course._id,
        rating: userRating,
        comment: userComment,
      });
      if (res.data.success) {
        addToast('Review submitted! Thank you.', 'success');
        setUserComment('');
        const revRes = await API.get(`/reviews/course/${course._id}`);
        if (revRes.data.success) setReviews(revRes.data.reviews || []);
      }
    } catch (err) {
      addToast('Failed to submit review', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500 dark:text-slate-400">
        Loading course curriculum...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500 dark:text-slate-400">
        Course not found.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Top Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Info */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-semibold">
              {course.category?.name || 'Software Engineering'}
            </span>
            <span className="px-3 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
              {course.level}
            </span>
            <span className="text-xs text-slate-700 dark:text-slate-300 font-semibold flex items-center gap-1 ml-1">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {course.rating} ({course.reviewCount || 0} reviews)
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white leading-tight tracking-tight">
            {course.title}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            {course.subtitle || course.description}
          </p>

          <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 pt-1">
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" /> {course.enrolledStudentsCount || 120} Students Enrolled
            </span>
            <span className="flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400" /> 24/7 Lesson Tutor Included
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Verified Certificate
            </span>
          </div>
        </div>

        {/* Right Sticky Checkout Card */}
        <div className="lg:col-span-4 surface-card rounded-2xl p-5 sm:p-6 space-y-5 shadow-md lg:sticky lg:top-24">
          <div className="relative h-48 rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800">
            <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg">
                <Play className="w-5 h-5 fill-white ml-0.5" />
              </div>
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-xs text-slate-400 line-through mr-2">₹{course.originalPrice || course.price * 2}</span>
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">₹{course.price}</span>
            </div>
            <span className="text-xs bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold px-2.5 py-1 rounded-md">
              50% OFF
            </span>
          </div>

          <button
            onClick={handleEnrollClick}
            disabled={paymentProcessing}
            className="w-full py-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {isEnrolled ? (
              <>Go to Course Player <Play className="w-4 h-4 fill-white" /></>
            ) : paymentProcessing ? (
              'Opening Checkout...'
            ) : (
              <>Enroll Now (Razorpay Test Mode) <ShieldCheck className="w-4 h-4" /></>
            )}
          </button>

          {isEnrolled && progress && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300 font-semibold">
                <span>Course Progress</span>
                <span className="text-emerald-600 dark:text-emerald-400">{progress.percentage || 0}% Complete</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${progress.percentage || 0}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                {progress.completedLessons?.length || 0} lessons completed
              </p>
            </div>
          )}

          <p className="text-xs text-center text-slate-500 dark:text-slate-400">
            Test Mode Enabled • 30-Day Money-Back Guarantee
          </p>
        </div>
      </div>

      {/* Curriculum Breakdown */}
      <div className="space-y-5 pt-8 border-t border-slate-200 dark:border-slate-800">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
          <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" /> Course Curriculum & Modules
        </h2>

        <div className="space-y-4">
          {modules.map((mod) => (
            <div key={mod._id} className="surface-card rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{mod.title}</h3>
                <div className="text-right shrink-0">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold block">
                    {mod.lessons ? mod.lessons.length : 0} Lessons
                  </span>
                  {isEnrolled && progress && (
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      {mod.lessons?.filter(l => progress.completedLessons?.includes(l._id)).length || 0} / {mod.lessons?.length || 0} completed
                    </span>
                  )}
                </div>
              </div>
              {mod.description && <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{mod.description}</p>}

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {(mod.lessons || []).map((les) => {
                  const isCompleted = progress?.completedLessons?.includes(les._id);
                  return (
                    <div
                      key={les._id}
                      className={`flex items-center justify-between gap-3 text-xs sm:text-sm p-3 rounded-lg border ${
                        isCompleted
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <span className={`font-medium flex items-center gap-2.5 min-w-0 ${isCompleted ? 'text-emerald-800 dark:text-emerald-300' : 'text-slate-700 dark:text-slate-300'}`}>
                        {isCompleted ? <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" /> : <Play className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
                        <span className="truncate">{les.title}</span>
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium shrink-0 whitespace-nowrap">{les.durationMinutes || 10} mins</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Student Reviews Section */}
      <div className="space-y-5 pt-8 border-t border-slate-200 dark:border-slate-800">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Star className="w-5 h-5 text-amber-400 fill-amber-400" /> Student Reviews ({reviews.length})
        </h2>

        {isEnrolled && (
          <form onSubmit={handleReviewSubmit} className="surface-card p-5 rounded-xl space-y-4">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Leave Your Feedback</h4>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Rating:</span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setUserRating(star)}
                  className="text-amber-400"
                >
                  <Star className={`w-5 h-5 ${userRating >= star ? 'fill-amber-400' : 'text-slate-300 dark:text-slate-600'}`} />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={userComment}
              onChange={(e) => setUserComment(e.target.value)}
              placeholder="Share your learning experience..."
              className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-600"
            />
            <button type="submit" className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors">
              Submit Review
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div key={rev._id} className="surface-card p-5 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src={rev.user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                    alt={rev.user?.name}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">{rev.user?.name || 'Student'}</span>
                </div>
                <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {rev.rating}
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">"{rev.comment}"</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CourseDetailPage;
