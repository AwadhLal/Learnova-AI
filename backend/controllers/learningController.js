import Progress from '../models/Progress.js';
import Lesson from '../models/Lesson.js';
import Note from '../models/Note.js';
import Bookmark from '../models/Bookmark.js';
import Certificate from '../models/Certificate.js';
import Achievement from '../models/Achievement.js';
import Enrollment from '../models/Enrollment.js';
import Course from '../models/Course.js';
import { updateUserStreak } from '../utils/streakHelper.js';
import crypto from 'crypto';

export const issueCertificateRecord = async ({ userId, courseId, issueType = 'auto', issuedBy = null }) => {
  let certificate = await Certificate.findOne({ user: userId, course: courseId });
  if (!certificate) {
    const certCode = 'LN-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    certificate = await Certificate.create({
      user: userId,
      course: courseId,
      certificateCode: certCode,
      issueType,
      issuedBy,
    });

    await Achievement.create({
      user: userId,
      title: 'Course Master',
      description: 'Earned a course completion certificate on Learnova!',
      icon: 'Award',
    });
  }
  return certificate;
};

// @desc Get Course Progress for Student Player
// @route GET /api/learning/progress/:courseId
export const getCourseProgress = async (req, res, next) => {
  try {
    const { courseId } = req.params;
    const userId = req.user._id;

    let [progress, totalLessons, course, certificate] = await Promise.all([
      Progress.findOne({ user: userId, course: courseId }),
      Lesson.countDocuments({ course: courseId }),
      Course.findById(courseId).select('allModulesUploaded title').lean(),
      Certificate.findOne({ user: userId, course: courseId }).lean(),
    ]);

    if (!progress) {
      progress = await Progress.create({
        user: userId,
        course: courseId,
        completedLessons: [],
        percentage: 0,
      });
    } else {
      const recalculated = totalLessons > 0
        ? Math.min(100, Math.round((progress.completedLessons.length / totalLessons) * 100))
        : 0;
      if (progress.percentage !== recalculated) {
        progress.percentage = recalculated;
        await progress.save();
      }
    }

    const [notes, bookmarks] = await Promise.all([
      Note.find({ user: userId, course: courseId }).sort({ createdAt: -1 }),
      Bookmark.find({ user: userId, course: courseId }),
    ]);

    res.json({
      success: true,
      progress,
      notes,
      bookmarks,
      certificate,
      allModulesUploaded: Boolean(course?.allModulesUploaded),
    });
  } catch (error) {
    next(error);
  }
};

// @desc Mark Lesson Complete
// @route POST /api/learning/complete-lesson
export const markLessonComplete = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.body;
    const userId = req.user._id;

    let [progress, course, totalLessons] = await Promise.all([
      Progress.findOne({ user: userId, course: courseId }),
      Course.findById(courseId).select('allModulesUploaded').lean(),
      Lesson.countDocuments({ course: courseId }),
    ]);

    if (!progress) {
      progress = new Progress({ user: userId, course: courseId, completedLessons: [] });
    }

    if (!progress.completedLessons.some((id) => id.toString() === lessonId.toString())) {
      progress.completedLessons.push(lessonId);
    }
    progress.lastAccessedLesson = lessonId;

    progress.percentage = totalLessons > 0
      ? Math.min(100, Math.round((progress.completedLessons.length / totalLessons) * 100))
      : 0;

    await progress.save();

    // Only issue certificate automatically when admin marked all modules uploaded AND student reached 100%
    let certificate = await Certificate.findOne({ user: userId, course: courseId });
    if (progress.percentage >= 100 && course?.allModulesUploaded) {
      await Enrollment.findOneAndUpdate(
        { user: userId, course: courseId },
        { status: 'completed', completedAt: new Date() }
      );
      if (!certificate) {
        certificate = await issueCertificateRecord({ userId, courseId, issueType: 'auto' });
      }
    }

    const updatedStreak = await updateUserStreak(req.user);

    res.json({
      success: true,
      progress,
      certificate,
      allModulesUploaded: Boolean(course?.allModulesUploaded),
      streak: updatedStreak,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Get Student's Earned Certificates
// @route GET /api/learning/certificates/my
export const getMyCertificates = async (req, res, next) => {
  try {
    const certificates = await Certificate.find({ user: req.user._id })
      .populate('course', 'title slug level thumbnail')
      .populate('user', 'name email')
      .sort({ issuedAt: -1 })
      .lean();

    res.json({
      success: true,
      certificates,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Verify Certificate by Code (Public)
// @route GET /api/learning/certificates/verify/:code
export const verifyCertificate = async (req, res, next) => {
  try {
    const certificate = await Certificate.findOne({ certificateCode: req.params.code.trim().toUpperCase() })
      .populate('course', 'title level')
      .populate('user', 'name')
      .lean();

    if (!certificate) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    res.json({
      success: true,
      certificate,
    });
  } catch (error) {
    next(error);
  }
};

// @desc Save Note
// @route POST /api/learning/notes
export const saveNote = async (req, res, next) => {
  try {
    const { courseId, lessonId, content } = req.body;
    const userId = req.user._id;

    const note = await Note.findOneAndUpdate(
      { user: userId, course: courseId, lesson: lessonId },
      { content },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({ success: true, note });
  } catch (error) {
    next(error);
  }
};

// @desc Get Notes for Course
// @route GET /api/learning/notes/:courseId
export const getNotes = async (req, res, next) => {
  try {
    const notes = await Note.find({ user: req.user._id, course: req.params.courseId })
      .populate('lesson', 'title')
      .sort({ createdAt: -1 });

    res.json({ success: true, notes });
  } catch (error) {
    next(error);
  }
};

// @desc Toggle Bookmark
// @route POST /api/learning/bookmarks/toggle
export const toggleBookmark = async (req, res, next) => {
  try {
    const { courseId, lessonId } = req.body;
    const userId = req.user._id;

    const existing = await Bookmark.findOne({ user: userId, lesson: lessonId });
    if (existing) {
      await Bookmark.findByIdAndDelete(existing._id);
      return res.json({ success: true, isBookmarked: false, message: 'Bookmark removed' });
    } else {
      const bookmark = await Bookmark.create({ user: userId, course: courseId, lesson: lessonId });
      return res.json({ success: true, isBookmarked: true, bookmark, message: 'Lesson bookmarked' });
    }
  } catch (error) {
    next(error);
  }
};
