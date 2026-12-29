import { Calendar, Clock, Users, Video, Copy, PencilLine, Trash2, Search, Plus } from 'lucide-react';
import { TeacherChips } from './TeacherChips.jsx';
import {
  computeClassStatus,
  formatDateDisplay,
  formatTime12h,
  getTodayHeaderDate,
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
  onQuickEditClass,
  onDeleteClass,
  onCopyUrl,
  lang,
  t
}) {
  const liveCount = db.teachers.filter(
    (tc) => db.classes[tc.id] && computeClassStatus(db.classes[tc.id]) === 'live'
  ).length;
  const totalStudents = db.teachers.reduce((sum, tc) => sum + tc.students.length, 0);
  const selectedTeacher =
    selectedTeacherId !== 'all' ? db.teachers.find((tc) => tc.id === selectedTeacherId) : null;
  const q = searchQuery.trim().toLowerCase();

  const filteredTeachers = db.teachers
    .filter((tc) => {
      const cls = db.classes[tc.id];
      if (!cls) return false;
      if (selectedTeacherId !== 'all' && tc.id !== selectedTeacherId) return false;
      if (!q) return true;
      return (
        tc.name.toLowerCase().includes(q) ||
        tc.batch.toLowerCase().includes(q) ||
        tc.specialty.toLowerCase().includes(q) ||
        (cls.topic || '').toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const order = { live: 0, upcoming: 1, completed: 2 };
      const sa = order[computeClassStatus(db.classes[a.id])] ?? 1;
      const sb = order[computeClassStatus(db.classes[b.id])] ?? 1;
      if (sa !== sb) return sa - sb;
      return (db.classes[a.id]?.startTime || '').localeCompare(db.classes[b.id]?.startTime || '');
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
              onClick={() => onQuickEditClass(currentTeacher.id)}
            >
              <Plus size={16} />
              <span>{lang === 'hi' ? 'आज का लिंक अपडेट करें' : "Post Today's Meet"}</span>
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

      {filteredTeachers.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: '2rem', color: 'var(--gold)' }}>✦</div>
          <h3>
            {selectedTeacher && !db.classes[selectedTeacher.id]
              ? lang === 'hi'
                ? 'अभी कोई लाइव क्लास शेड्यूल नहीं है'
                : 'No live class scheduled yet'
              : t('empty_title')}
          </h3>
          <p>
            {selectedTeacher && !db.classes[selectedTeacher.id]
              ? lang === 'hi'
                ? `${selectedTeacher.name} की क्लास अभी डिलीट या शेड्यूल नहीं हुई है।`
                : `${selectedTeacher.name} does not have an active class posted right now.`
              : t('empty_desc')}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {selectedTeacher && canEdit(selectedTeacher.id) && (
              <button
                className="btn btn-primary"
                onClick={() => onQuickEditClass(selectedTeacher.id)}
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
          {filteredTeachers.map((tc) => {
            const cls = db.classes[tc.id];
            const status = computeClassStatus(cls);
            const meetUrl = sanitizeUrl(cls.meetUrl) || 'https://meet.google.com/new';

            return (
              <article key={tc.id} className={`class-card ${status === 'live' ? 'is-live' : ''}`}>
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
                        onClick={() => onQuickEditClass(tc.id)}
                      >
                        <PencilLine size={14} /> {t('edit_class')}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeleteClass(tc)}
                        title={lang === 'hi' ? 'क्लास हटाएँ' : 'Delete live class'}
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
