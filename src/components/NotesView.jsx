import { Search, Plus, BookOpen, ExternalLink, PencilLine } from 'lucide-react';
import { TeacherChips } from './TeacherChips.jsx';
import { formatDateDisplay, sanitizeUrl, sortNotesNewestFirst } from '../utils/helpers.js';

export function NotesView({
  db,
  selectedTeacherId,
  onSelectTeacher,
  searchQuery,
  onSearchChange,
  onResetFilters,
  currentTeacher,
  onReadNote,
  onAddNewNote,
  onEditNote,
  lang,
  t
}) {
  const q = searchQuery.trim().toLowerCase();
  const filtered = sortNotesNewestFirst(db.notes).filter((n) => {
    if (selectedTeacherId !== 'all' && n.teacherId !== selectedTeacherId) return false;
    if (!q) return true;
    const tc = db.teachers.find((x) => x.id === n.teacherId);
    return (
      (n.title || '').toLowerCase().includes(q) ||
      (n.summary || '').toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q) ||
      (n.cycleLabel || '').toLowerCase().includes(q) ||
      `chapter ${n.chapterNumber}`.includes(q) ||
      (tc && tc.name.toLowerCase().includes(q))
    );
  });

  const canEdit = (teacherId) =>
    Boolean(currentTeacher && (currentTeacher.role === 'admin' || currentTeacher.id === teacherId));

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('notes_title')}</h1>
          <p className="page-desc">{t('notes_desc')}</p>
        </div>
        {currentTeacher && (
          <button className="btn btn-primary" onClick={onAddNewNote}>
            <Plus size={15} /> {lang === 'ar' ? 'إضافة مذكرة فصل' : 'Add Chapter Note'}
          </button>
        )}
      </div>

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
            placeholder={t('search_notes_placeholder')}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: '2rem', color: 'var(--gold)' }}>✦</div>
          <h3>{t('empty_title')}</h3>
          <p>{t('empty_desc')}</p>
          <button className="btn btn-outline" onClick={onResetFilters}>
            {t('reset_filters')}
          </button>
        </div>
      ) : (
        <div className="notes-grid">
          {filtered.map((n) => {
            const tc = db.teachers.find((x) => x.id === n.teacherId);
            const safeRes = sanitizeUrl(n.resourceUrl);

            return (
              <article key={n.id} className="note-card">
                <div className="note-card-head">
                  <span className="chapter-pill">
                    {lang === 'ar' ? 'الفصل' : 'Chapter'} {n.chapterNumber} · {n.cycleLabel || ''}
                  </span>
                  <span className="note-date">{formatDateDisplay(n.date, lang)}</span>
                </div>
                <h3 className="note-title">{n.title}</h3>
                <p className="note-preview">{n.summary || n.content}</p>
                {n.urduExample && (
                  <div className="note-example-box urdu-text" dir="rtl">
                    {n.urduExample}
                  </div>
                )}
                <div className="note-card-footer">
                  <span className="note-author">{tc ? tc.name : 'Teacher'}</span>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    {safeRes && (
                      <a
                        className="btn btn-outline btn-sm"
                        href={safeRes}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={t('open_resource')}
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                    {canEdit(n.teacherId) && (
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => onEditNote(n)}
                        title="Edit"
                      >
                        <PencilLine size={14} />
                      </button>
                    )}
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => onReadNote(n)}
                    >
                      <BookOpen size={14} /> {t('read_note')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
