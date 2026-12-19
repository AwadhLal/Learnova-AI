import User from '../models/User.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Payment from '../models/Payment.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Announcement from '../models/Announcement.js';
import Certificate from '../models/Certificate.js';
import Progress from '../models/Progress.js';
import { issueCertificateRecord } from './learningController.js';

// @desc Get Admin Dashboard Statistics & Chart Data (100% Real MongoDB Data)
// @route GET /api/admin/dashboard
export const getDashboardStats = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalStudents,
      totalCourses,
      totalEnrollments,
      activeStudents,
      completedEnrollments,
      revenueAgg,
      quizAgg,
      userGrowthAgg,
      revenueGrowthAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Course.countDocuments(),
      Enrollment.countDocuments(),
      User.countDocuments({ role: 'student', lastLoginDate: { $gte: thirtyDaysAgo } }),
      Enrollment.countDocuments({ status: 'completed' }),
      Payment.aggregate([
        { $match: { status: 'successful' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      QuizAttempt.aggregate([
        { $group: { _id: null, avgScore: { $avg: '$score' } } },
      ]),
      User.aggregate([
        { $match: { role: 'student' } },
        {
          $group: {
            _id: { $dateToString: { format: '%b', date: '$createdAt' } },
            students: { $sum: 1 },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'successful' } },
        {
          $group: {
            _id: { $dateToString: { format: '%b', date: '$createdAt' } },
            revenue: { $sum: '$amount' },
          },
        },
      ]),
    ]);

    const totalRevenue = revenueAgg[0]?.total || 0;
    const avgScore = quizAgg[0]?.avgScore ? Math.round(quizAgg[0].avgScore) : 0;
    const completionRate = totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0;

    const userGrowth = userGrowthAgg.length > 0
      ? userGrowthAgg.map(item => ({ month: item._id, students: item.students }))
      : [{ month: 'Current', students: totalStudents }];

    const revenueGrowth = revenueGrowthAgg.length > 0
      ? revenueGrowthAgg.map(item => ({ month: item._id, revenue: item.revenue }))
      : [{ month: 'Current', revenue: totalRevenue }];

    res.json({
      success: true,
      stats: {
        totalStudents,
        totalCourses,
        totalEnrollments,
        totalRevenue,
        activeStudents,
        completionRate,
        avgScore,
      },
      charts: {
        userGrowth,
        revenueGrowth,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get All Students (Admin)
// @route GET /api/admin/students
export const getAllStudents = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const query = { role: 'student' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [students, total] = await Promise.all([
      User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      User.countDocuments(query),
    ]);

    const studentIds = students.map((s) => s._id);
    const [enrollmentCounts, quizCounts] = await Promise.all([
      Enrollment.aggregate([
        { $match: { user: { $in: studentIds } } },
        { $group: { _id: '$user', count: { $sum: 1 } } },
      ]),
      QuizAttempt.aggregate([
        { $match: { user: { $in: studentIds } } },
        { $group: { _id: '$user', count: { $sum: 1 } } },
      ]),
    ]);

    const enrollmentMap = new Map(enrollmentCounts.map((e) => [e._id.toString(), e.count]));
    const quizMap = new Map(quizCounts.map((q) => [q._id.toString(), q.count]));

    const studentsWithStats = students.map((st) => ({
      ...st,
      enrollmentsCount: enrollmentMap.get(st._id.toString()) || 0,
      quizCount: quizMap.get(st._id.toString()) || 0,
    }));

    res.json({
      success: true,
      students: studentsWithStats,
      total,
      pages: Math.ceil(total / Number(limit)) || 1,
      currentPage: Number(page),
    });
  } catch (error) {
    next(error);
  }
};

// @desc Toggle Student Active Status
// @route PUT /api/admin/students/:id/status
export const toggleStudentStatus = async (req, res, next) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    student.isVerified = !student.isVerified;
    await student.save();

    res.json({
      success: true,
      isVerified: student.isVerified,
      message: `Student account ${student.isVerified ? 'activated' : 'deactivated'}`,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get All Payment Transactions (Admin)
// @route GET /api/admin/payments
export const getAllPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'name email avatar')
      .populate('course', 'title price')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Admin Announcements
// @route POST /api/admin/announcements
export const createAnnouncement = async (req, res, next) => {
  try {
    const { title, content, targetAudience, courseId } = req.body;

    const announcement = await Announcement.create({
      title,
      content,
      author: req.user._id,
      targetAudience: targetAudience || 'all',
      course: courseId || null,
    });

    res.status(201).json({
      success: true,
      announcement,
    });
  } catch (error) {
    next(error);
  }
};

export const getAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find().sort({ createdAt: -1 });
    res.json({ success: true, announcements });
  } catch (error) {
    next(error);
  }
};

// @desc Get Student Enrollments & Certificates (Admin)
// @route GET /api/admin/students/:id/certificates
export const getStudentCertificatesAdmin = async (req, res, next) => {
  try {
    const studentId = req.params.id;
    const [enrollments, progresses, certificates] = await Promise.all([
      Enrollment.find({ user: studentId }).populate('course', 'title level allModulesUploaded').lean(),
      Progress.find({ user: studentId }).lean(),
      Certificate.find({ user: studentId }).lean(),
    ]);

    const progressMap = new Map(progresses.map((p) => [p.course.toString(), p.percentage || 0]));
    const certMap = new Map(certificates.map((c) => [c.course.toString(), c]));

    const items = enrollments
      .filter((en) => en.course)
      .map((en) => {
        const cId = en.course._id.toString();
        return {
          course: en.course,
          enrollmentStatus: en.status,
          progressPercentage: progressMap.get(cId) || 0,
          certificate: certMap.get(cId) || null,
        };
      });

    res.json({ success: true, items });
  } catch (error) {
    next(error);
  }
};

// @desc Manually Issue Certificate to Student (Admin)
// @route POST /api/admin/certificates/issue
export const issueCertificateByAdmin = async (req, res, next) => {
  try {
    const { userId, courseId } = req.body;
    if (!userId || !courseId) {
      return res.status(400).json({ success: false, message: 'userId and courseId are required' });
    }

    const enrollment = await Enrollment.findOne({ user: userId, course: courseId });
    if (!enrollment) {
      return res.status(400).json({ success: false, message: 'Student is not enrolled in this course' });
    }

    enrollment.status = 'completed';
    enrollment.completedAt = enrollment.completedAt || new Date();
    await enrollment.save();

    const certificate = await issueCertificateRecord({
      userId,
      courseId,
      issueType: 'admin',
      issuedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      certificate,
      message: 'Certificate issued successfully!',
    });
  } catch (error) {
    next(error);
  }
};

// @desc Revoke Certificate (Admin)
// @route DELETE /api/admin/certificates/:id
export const revokeCertificateByAdmin = async (req, res, next) => {
  try {
    const deleted = await Certificate.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }
    res.json({ success: true, message: 'Certificate revoked' });
  } catch (error) {
    next(error);
  }
};
