import { Calendar, Clock, Users, Video, Copy, PencilLine, Trash2, Search, Plus } from 'lucide-react';
import { TeacherChips } from './TeacherChips.jsx';
import {
  computeClassStatus,
  formatDateDisplay,
  formatTime12h,
  getTodayHeaderDate,
  normalizeClasses,
  sanitizeUrl
} from '../utils/helpers.js';

export function ClassesView({
  db,
  selectedTeacherId,
  onSelectTeacher,
  searchQuery,
  onSearchChange,
  onResetFilters,
  currentTeacher,
  onQuickAddClass,
  onEditClass,
  onDeleteClass,
  onCopyUrl,
  lang,
  t
}) {
  const allClasses = normalizeClasses(db.classes);
  const liveCount = allClasses.filter((cls) => computeClassStatus(cls) === 'live').length;
  const totalStudents = db.teachers.reduce((sum, tc) => sum + tc.students.length, 0);
  const selectedTeacher =
    selectedTeacherId !== 'all' ? db.teachers.find((tc) => tc.id === selectedTeacherId) : null;
  const q = searchQuery.trim().toLowerCase();

  const filteredMeetings = allClasses
    .map((cls) => ({
      cls,
      tc: db.teachers.find((item) => item.id === cls.teacherId)
    }))
    .filter(({ cls, tc }) => {
      if (!tc) return false;
      if (selectedTeacherId !== 'all' && tc.id !== selectedTeacherId) return false;
      if (!q) return true;
      return (
        tc.name.toLowerCase().includes(q) ||
        tc.batch.toLowerCase().includes(q) ||
        tc.specialty.toLowerCase().includes(q) ||
        (cls.topic || '').toLowerCase().includes(q) ||
        (cls.date || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const order = { live: 0, upcoming: 1, completed: 2 };
      const sa = order[computeClassStatus(a.cls)] ?? 1;
      const sb = order[computeClassStatus(b.cls)] ?? 1;
      if (sa !== sb) return sa - sb;
      const da = a.cls.date || '';
      const dbStr = b.cls.date || '';
      if (da !== dbStr) return da.localeCompare(dbStr);
      return (a.cls.startTime || '').localeCompare(b.cls.startTime || '');
    });

  const canEdit = (teacherId) =>
    Boolean(currentTeacher && (currentTeacher.role === 'admin' || currentTeacher.id === teacherId));

  return (
    <>
      <div className="hero-card">
        <div className="hero-top">
          <div>
            <span className="hero-eyebrow">
              <Calendar size={14} /> {getTodayHeaderDate(lang)}
            </span>
            <h1 className="hero-title">{t('hero_title')}</h1>
            <p className="hero-subtitle">{t('hero_subtitle')}</p>
          </div>
          {currentTeacher && (
            <button
              className="btn btn-gold"
              onClick={() => onQuickAddClass(currentTeacher.id)}
            >
              <Plus size={16} />
              <span>{lang === 'hi' ? 'नई क्लास शेड्यूल करें' : 'Schedule New Class'}</span>
            </button>
          )}
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-stat-value">{liveCount}</div>
            <div className="hero-stat-label">{t('stat_live')}</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">{db.teachers.length}</div>
            <div className="hero-stat-label">{t('stat_teachers')}</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">{totalStudents}</div>
            <div className="hero-stat-label">{t('stat_students')}</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">{db.announcement?.nextTestDate || '—'}</div>
            <div className="hero-stat-label">{t('stat_next_test')}</div>
          </div>
        </div>
      </div>

      {selectedTeacher && (
        <div className="my-teacher-banner">
          <span>
            {t('filter_my_teacher')} <strong>{selectedTeacher.name}</strong> (
            {lang === 'hi' ? 'यह पसंद याद रखी गई है' : 'saved as your teacher'})
          </span>
          <button className="btn btn-outline btn-sm" onClick={() => onSelectTeacher('all')}>
            {t('show_all')}
          </button>
        </div>
      )}

      <TeacherChips
        teachers={db.teachers}
        selectedTeacherId={selectedTeacherId}
        onSelectTeacher={onSelectTeacher}
        t={t}
      />

      <div className="filter-bar">
        <div className="search-box">
          <Search size={17} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('search_classes_placeholder')}
          />
        </div>
      </div>

      {filteredMeetings.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: '2rem', color: 'var(--gold)' }}>✦</div>
          <h3>
            {selectedTeacher
              ? lang === 'hi'
                ? 'अभी कोई लाइव क्लास शेड्यूल नहीं है'
                : 'No live class scheduled yet'
              : t('empty_title')}
          </h3>
          <p>
            {selectedTeacher
              ? lang === 'hi'
                ? `${selectedTeacher.name} की कोई सक्रिय क्लास अभी शेड्यूल नहीं है।`
                : `${selectedTeacher.name} does not have an active class posted right now.`
              : t('empty_desc')}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {selectedTeacher && canEdit(selectedTeacher.id) && (
              <button
                className="btn btn-primary"
                onClick={() => onQuickAddClass(selectedTeacher.id)}
              >
                <Plus size={15} /> {lang === 'hi' ? 'नई क्लास बनाएँ' : 'Schedule New Class'}
              </button>
            )}
            <button className="btn btn-outline" onClick={onResetFilters}>
              {t('reset_filters')}
            </button>
          </div>
        </div>
      ) : (
        <div className="classes-grid">
          {filteredMeetings.map(({ cls, tc }, idx) => {
            const status = computeClassStatus(cls);
            const meetUrl = sanitizeUrl(cls.meetUrl) || 'https://meet.google.com/new';

            return (
              <article key={`${cls.id}-${idx}`} className={`class-card ${status === 'live' ? 'is-live' : ''}`}>
                <div className="class-card-top">
                  <div className="teacher-identity">
                    <div className="avatar" style={{ background: tc.color }}>
                      {tc.initials}
                    </div>
                    <div className="teacher-identity-text">
                      <h3 className="teacher-name">{tc.name}</h3>
                      <span className="teacher-batch">{tc.batch}</span>
                    </div>
                  </div>
                  {status === 'live' ? (
                    <span className="status-badge status-live">
                      <span className="pulse-dot" />
                      {t('status_live')}
                    </span>
                  ) : status === 'completed' ? (
                    <span className="status-badge status-completed">{t('status_completed')}</span>
                  ) : (
                    <span className="status-badge status-upcoming">{t('status_upcoming')}</span>
                  )}
                </div>

                <div className="class-topic-box">
                  <div className="class-topic-label">{t('todays_lesson')}</div>
                  <p className="class-topic">{cls.topic}</p>
                </div>

                <div className="class-meta-row">
                  {cls.date && (
                    <span className="meta-item">
                      <Calendar size={14} /> {formatDateDisplay(cls.date, lang)}
                    </span>
                  )}
                  <span className="meta-item">
                    <Clock size={14} /> {formatTime12h(cls.startTime)} – {formatTime12h(cls.endTime)}
                  </span>
                  <span className="meta-item">
                    <Calendar size={14} /> {tc.days}
                  </span>
                  <span className="meta-item">
                    <Users size={14} /> {tc.students.length} {t('students_count')}
                  </span>
                </div>

                {cls.note && <p className="class-note-snippet">"{cls.note}"</p>}

                <div className="class-card-actions">
                  <a
                    className="btn btn-primary"
                    href={meetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Video size={16} />
                    <span>{t('join_meet')}</span>
                  </a>
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => onCopyUrl(meetUrl)}
                    title={t('copy_link')}
                  >
                    <Copy size={15} />
                  </button>
                </div>

                <div className="class-card-footer">
                  <span>
                    {t('updated_label')}: {cls.updatedAt || '—'}
                  </span>
                  {canEdit(tc.id) ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => onEditClass(cls)}
                      >
                        <PencilLine size={14} /> {lang === 'hi' ? 'एडिट' : 'Edit'}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeleteClass(cls, tc)}
                        title={lang === 'hi' ? 'क्लास हटाएँ' : 'Delete class'}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ) : (
                    <span>{tc.specialty.split('&')[0].trim()}</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
