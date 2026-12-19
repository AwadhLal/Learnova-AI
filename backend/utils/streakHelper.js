const formatDayKey = (date, timeZone = 'Asia/Kolkata') => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date));
};

const dayKeyToUtcMs = (dayKey) => {
  const [year, month, day] = dayKey.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

/**
 * Updates a user's consecutive-day learning streak based on calendar days.
 * Increments by 1 when active on the next calendar day, resets to 1 after a missed day,
 * and preserves the current streak when already active today.
 */
export const updateUserStreak = async (user, { touchDate = false, timeZone = 'Asia/Kolkata' } = {}) => {
  if (!user) return 0;

  const now = new Date();
  if (!user.lastLoginDate) {
    user.streak = Math.max(user.streak || 1, 1);
    user.lastLoginDate = now;
    await user.save();
    return user.streak;
  }

  const todayKey = formatDayKey(now, timeZone);
  const lastKey = formatDayKey(user.lastLoginDate, timeZone);
  const diffDays = Math.round((dayKeyToUtcMs(todayKey) - dayKeyToUtcMs(lastKey)) / 86400000);

  let changed = false;

  if (diffDays === 1) {
    user.streak = (user.streak || 0) + 1;
    user.lastLoginDate = now;
    changed = true;
  } else if (diffDays > 1) {
    user.streak = 1;
    user.lastLoginDate = now;
    changed = true;
  } else if (!user.streak || user.streak < 1) {
    user.streak = 1;
    user.lastLoginDate = now;
    changed = true;
  } else if (touchDate) {
    user.lastLoginDate = now;
    changed = true;
  }

  if (changed) {
    await user.save();
  }

  return user.streak;
};
