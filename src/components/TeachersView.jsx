import { Clock, Calendar } from 'lucide-react';
import { formatTime12h, normalizeClasses } from '../utils/helpers.js';

export function TeachersView({ db, onJumpToTeacher, t }) {
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('teachers_title')}</h1>
          <p className="page-desc">
            {db.teachers.length} dedicated teachers guiding 5–7 students each with personal attention and fortnightly revision.
          </p>
        </div>
      </div>

      <div className="teachers-grid">
        {db.teachers.map((tc) => {
          const teacherClasses = normalizeClasses(db.classes).filter((c) => c.teacherId === tc.id);
          const cls = teacherClasses[0] || {};
          const testCount = db.results.filter((r) => r.teacherId === tc.id).length;
          const noteCount = db.notes.filter((n) => n.teacherId === tc.id).length;

          return (
            <article key={tc.id} className="teacher-dir-card">
              <div className="teacher-identity">
                <div
                  className="avatar"
                  style={{ background: tc.color, width: 50, height: 50, fontSize: '1.05rem' }}
                >
                  {tc.initials}
                </div>
                <div className="teacher-identity-text">
                  <h3 className="teacher-name">{tc.name}</h3>
                  <span className="teacher-batch">{tc.batch}</span>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                {tc.specialty}
              </p>
              <div className="class-meta-row" style={{ fontSize: '0.8rem' }}>
                <span className="meta-item">
                  <Clock size={14} /> {formatTime12h(cls.startTime)} – {formatTime12h(cls.endTime)}
                </span>
                <span className="meta-item">
                  <Calendar size={14} /> {tc.days}
                </span>
              </div>
              <div className="teacher-dir-stats">
                <span className="tiny-pill">
                  {tc.students.length} {t('students_count')}
                </span>
                <span className="tiny-pill">{testCount} Tests</span>
                <span className="tiny-pill">{noteCount} Notes</span>
              </div>
              <div className="teacher-dir-actions">
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => onJumpToTeacher('classes', tc.id)}
                >
                  {t('view_class')}
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => onJumpToTeacher('results', tc.id)}
                >
                  {t('view_results')}
                </button>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => onJumpToTeacher('notes', tc.id)}
                >
                  {t('view_notes')}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
