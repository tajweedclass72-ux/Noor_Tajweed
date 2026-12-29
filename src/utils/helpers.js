export function sanitizeUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return 'https://' + trimmed;
  return '';
}

export function formatTime12h(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return hhmm || '';
  const [hStr, mStr] = hhmm.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${ampm}`;
}

export function formatDateDisplay(isoDate, lang = 'en') {
  if (!isoDate) return '';
  const d = new Date(isoDate + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function getTodayHeaderDate(lang = 'en') {
  return new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

export function getNowTimeLabel() {
  const now = new Date();
  const time = now.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  return `Today, ${time}`;
}

export function computeClassStatus(cls) {
  if (!cls) return 'upcoming';
  if (cls.statusOverride && cls.statusOverride !== 'auto') {
    return cls.statusOverride;
  }
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = (cls.startTime || '07:00').split(':').map(Number);
  const [eh, em] = (cls.endTime || '07:45').split(':').map(Number);
  const startMin = sh * 60 + sm;
  const endMin = eh * 60 + em;
  if (nowMin >= startMin && nowMin <= endMin) return 'live';
  if (nowMin > endMin) return 'completed';
  return 'upcoming';
}

export function getGradeInfo(score, total, t) {
  const pct = total > 0 ? Math.round((Number(score) / Number(total)) * 100) : 0;
  if (pct >= 90) return { pct, label: t('grade_mumtaz'), cls: 'grade-mumtaz' };
  if (pct >= 80) return { pct, label: t('grade_jayyid_jiddan'), cls: 'grade-jayyid-jiddan' };
  if (pct >= 65) return { pct, label: t('grade_jayyid'), cls: 'grade-jayyid' };
  return { pct, label: t('grade_practice'), cls: 'grade-practice' };
}

export function sortResultsNewestFirst(results) {
  return [...results].sort((a, b) => {
    const da = a.testDate || '';
    const dbStr = b.testDate || '';
    if (da !== dbStr) return dbStr.localeCompare(da);
    return (b.id || '').localeCompare(a.id || '');
  });
}

export function sortNotesNewestFirst(notes) {
  return [...notes].sort((a, b) => {
    if ((b.date || '') !== (a.date || '')) return (b.date || '').localeCompare(a.date || '');
    return (b.chapterNumber || 0) - (a.chapterNumber || 0);
  });
}

export function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Safely normalizes `classes` into an array of meeting objects so older
 * single-object-per-teacher localStorage data migrates with zero loss.
 */
export function normalizeClasses(rawClasses) {
  if (Array.isArray(rawClasses)) {
    const seen = new Set();
    return rawClasses
      .filter((c) => c && c.teacherId)
      .map((c, idx) => {
        let id = c.id || `c_mig_${c.teacherId}_${idx}`;
        if (seen.has(id)) id = `${id}_${idx}`;
        seen.add(id);
        return { ...c, id };
      });
  }
  if (rawClasses && typeof rawClasses === 'object') {
    const todayIso = new Date().toISOString().slice(0, 10);
    return Object.entries(rawClasses)
      .filter(([, c]) => c && typeof c === 'object')
      .map(([teacherId, c]) => ({
        id: c.id || `c_${teacherId}`,
        teacherId,
        date: c.date || todayIso,
        ...c
      }));
  }
  return [];
}
