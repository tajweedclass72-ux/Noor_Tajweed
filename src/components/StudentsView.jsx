import { useState } from 'react';
import { Search, Plus, PencilLine, Trash2, Check, X } from 'lucide-react';
import { TeacherChips } from './TeacherChips.jsx';
import { getGradeInfo, sortResultsNewestFirst } from '../utils/helpers.js';

export function StudentsView({
  db,
  selectedTeacherId,
  onSelectTeacher,
  searchQuery,
  onSearchChange,
  onResetFilters,
  currentTeacher,
  onAddStudent,
  onRenameStudent,
  onRemoveStudent,
  onJumpToTeacher,
  lang,
  t
}) {
  const [newName, setNewName] = useState('');
  const [addTeacherId, setAddTeacherId] = useState(() =>
    currentTeacher ? currentTeacher.id : db.teachers[0]?.id || 't1'
  );
  const [editingKey, setEditingKey] = useState(null); // `${teacherId}:${idx}`
  const [editDraft, setEditDraft] = useState('');

  const isAdmin = Boolean(currentTeacher && currentTeacher.role === 'admin');
  const canEditTeacher = (teacherId) =>
    Boolean(currentTeacher && (currentTeacher.role === 'admin' || currentTeacher.id === teacherId));

  // Build flat list of all students with teacher metadata & latest test score
  const sortedResults = sortResultsNewestFirst(db.results || []);
  const allStudents = [];
  db.teachers.forEach((tc) => {
    (tc.students || []).forEach((studentName, idx) => {
      let latestScore = null;
      for (const r of sortedResults) {
        if (r.teacherId !== tc.id) continue;
        const entry = (r.entries || []).find(
          (e) => (e.studentName || '').toLowerCase() === studentName.toLowerCase()
        );
        if (entry) {
          latestScore = { score: entry.score, total: Number(r.totalMarks) || 50 };
          break;
        }
      }
      allStudents.push({
        key: `${tc.id}:${idx}`,
        teacher: tc,
        studentIndex: idx,
        name: studentName,
        latestScore
      });
    });
  });

  const q = searchQuery.trim().toLowerCase();
  const filtered = allStudents.filter((item) => {
    if (selectedTeacherId !== 'all' && item.teacher.id !== selectedTeacherId) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.teacher.name.toLowerCase().includes(q) ||
      item.teacher.batch.toLowerCase().includes(q)
    );
  });

  const avgBatch = db.teachers.length
    ? (allStudents.length / db.teachers.length).toFixed(1)
    : '0';

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    const targetId = isAdmin ? addTeacherId : currentTeacher.id;
    onAddStudent(targetId, clean);
    setNewName('');
  };

  const startEdit = (item) => {
    setEditingKey(item.key);
    setEditDraft(item.name);
  };

  const commitEdit = (item) => {
    const clean = editDraft.trim();
    if (!clean) return;
    onRenameStudent(item.teacher.id, item.studentIndex, item.name, clean);
    setEditingKey(null);
    setEditDraft('');
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('students_title')}</h1>
          <p className="page-desc">{t('students_desc')}</p>
        </div>
      </div>

      <div className="results-summary-grid">
        <div className="summary-tile">
          <div className="summary-tile-label">{t('stat_students')}</div>
          <div className="summary-tile-value">{allStudents.length}</div>
          <div className="summary-tile-sub">
            {lang === 'hi' ? 'कुल एनरोल्ड' : 'Total enrolled'}
          </div>
        </div>
        <div className="summary-tile">
          <div className="summary-tile-label">{t('stat_teachers')}</div>
          <div className="summary-tile-value">{db.teachers.length}</div>
          <div className="summary-tile-sub">
            {lang === 'hi' ? 'सक्रिय बैच' : 'Active batches'}
          </div>
        </div>
        <div className="summary-tile">
          <div className="summary-tile-label">
            {lang === 'hi' ? 'औसत बैच साइज़' : 'Avg Batch Size'}
          </div>
          <div className="summary-tile-value">{avgBatch}</div>
          <div className="summary-tile-sub">
            {lang === 'hi' ? 'स्टूडेंट्स प्रति टीचर' : 'Students per teacher'}
          </div>
        </div>
      </div>

      {currentTeacher && (
        <div className="panel-card" style={{ marginBottom: 18 }}>
          <h3 className="panel-title">
            {lang === 'hi' ? 'नया स्टूडेंट जोड़ें' : 'Add New Student'}
          </h3>
          <p className="panel-sub" style={{ marginBottom: 12 }}>
            {isAdmin
              ? lang === 'hi'
                ? 'हेड टीचर किसी भी टीचर के बैच में स्टूडेंट जोड़, नाम बदल या हटा सकती हैं।'
                : 'As Head Teacher, you can add, rename, or remove students in any batch.'
              : lang === 'hi'
                ? `आप (${currentTeacher.name}) अपने बैच में स्टूडेंट जोड़, नाम बदल या हटा सकती हैं।`
                : `Manage students in your own batch (${currentTeacher.name}).`}
          </p>
          <form
            onSubmit={handleAddSubmit}
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
          >
            {isAdmin && (
              <select
                className="select-control"
                value={addTeacherId}
                onChange={(e) => setAddTeacherId(e.target.value)}
              >
                {db.teachers.map((tc) => (
                  <option key={tc.id} value={tc.id}>
                    {tc.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              required
              placeholder={lang === 'hi' ? 'नए स्टूडेंट का पूरा नाम' : 'New student full name'}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              style={{
                flex: '1 1 220px',
                height: 40,
                padding: '0 12px',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg)'
              }}
            />
            <button className="btn btn-primary" type="submit">
              <Plus size={15} /> {lang === 'hi' ? 'जोड़ें' : 'Add Student'}
            </button>
          </form>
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
            placeholder={t('search_students_placeholder')}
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
        <div className="panel-card" style={{ padding: '6px 18px' }}>
          <div className="results-table-wrap" style={{ marginTop: 0 }}>
            <table className="results-table">
              <thead>
                <tr>
                  <th style={{ width: 46 }}>#</th>
                  <th>{t('col_student')}</th>
                  <th>{lang === 'hi' ? 'टीचर / बैच' : 'Teacher / Batch'}</th>
                  <th>{lang === 'hi' ? 'ताज़ा स्कोर' : 'Latest Score'}</th>
                  <th style={{ textAlign: 'right' }}>
                    {lang === 'hi' ? 'एक्शन' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item, rowIdx) => {
                  const isEditing = editingKey === item.key;
                  const editable = canEditTeacher(item.teacher.id);
                  const grade = item.latestScore
                    ? getGradeInfo(item.latestScore.score, item.latestScore.total, t)
                    : null;

                  return (
                    <tr key={item.key}>
                      <td>
                        <span className="rank-num">{rowIdx + 1}</span>
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            type="text"
                            autoFocus
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitEdit(item);
                              } else if (e.key === 'Escape') {
                                setEditingKey(null);
                              }
                            }}
                            style={{
                              width: '100%',
                              minWidth: 150,
                              padding: '6px 9px',
                              border: '1px solid var(--emerald)',
                              borderRadius: 7,
                              background: 'var(--surface)'
                            }}
                          />
                        ) : (
                          <strong>{item.name}</strong>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            className="avatar"
                            style={{
                              background: item.teacher.color,
                              width: 30,
                              height: 30,
                              borderRadius: 9,
                              fontSize: '0.72rem'
                            }}
                          >
                            {item.teacher.initials}
                          </span>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>
                              {item.teacher.name}
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              {item.teacher.batch}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {item.latestScore ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                            <strong>
                              {item.latestScore.score}/{item.latestScore.total}
                            </strong>
                            <span className={`grade-badge ${grade.cls}`}>{grade.pct}%</span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            gap: 6,
                            alignItems: 'center',
                            justifyContent: 'flex-end'
                          }}
                        >
                          {isEditing ? (
                            <>
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => commitEdit(item)}
                                title="Save name"
                              >
                                <Check size={14} /> {lang === 'hi' ? 'सेव' : 'Save'}
                              </button>
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => setEditingKey(null)}
                                title="Cancel"
                              >
                                <X size={14} />
                              </button>
                            </>
                          ) : editable ? (
                            <>
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => startEdit(item)}
                                title={lang === 'hi' ? 'नाम बदलें' : 'Rename student'}
                              >
                                <PencilLine size={14} /> {lang === 'hi' ? 'नाम बदलें' : 'Edit'}
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() =>
                                  onRemoveStudent(item.teacher.id, item.studentIndex, item.name)
                                }
                                title={lang === 'hi' ? 'स्टूडेंट हटाएँ' : 'Remove student'}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => onJumpToTeacher('classes', item.teacher.id)}
                              >
                                {t('view_class')}
                              </button>
                              <button
                                className="btn btn-outline btn-sm"
                                onClick={() => onJumpToTeacher('results', item.teacher.id)}
                              >
                                {t('view_results')}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
