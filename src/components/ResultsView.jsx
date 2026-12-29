import { Search, Printer, Plus, ChevronDown, PencilLine, Trash2 } from 'lucide-react';
import { TeacherChips } from './TeacherChips.jsx';
import { formatDateDisplay, getGradeInfo, sortResultsNewestFirst } from '../utils/helpers.js';

export function ResultsView({
  db,
  selectedTeacherId,
  onSelectTeacher,
  searchQuery,
  onSearchChange,
  onResetFilters,
  expandedTests,
  onToggleTest,
  currentTeacher,
  onAddNewResult,
  onEditResult,
  onDeleteResult,
  lang,
  t
}) {
  const allSorted = sortResultsNewestFirst(db.results);
  const q = searchQuery.trim().toLowerCase();

  const filtered = allSorted.filter((res) => {
    if (selectedTeacherId !== 'all' && res.teacherId !== selectedTeacherId) return false;
    if (!q) return true;
    const tc = db.teachers.find((x) => x.id === res.teacherId);
    const matchTitle =
      (res.title || '').toLowerCase().includes(q) ||
      (res.cycleLabel || '').toLowerCase().includes(q);
    const matchTeacher = tc && tc.name.toLowerCase().includes(q);
    const matchStudent = (res.entries || []).some((e) =>
      (e.studentName || '').toLowerCase().includes(q)
    );
    return matchTitle || matchTeacher || matchStudent;
  });

  let latestAvgPct = 0;
  let topScorerLabel = '—';
  if (filtered[0]?.entries?.length) {
    const latest = filtered[0];
    const total = Number(latest.totalMarks) || 50;
    const sum = latest.entries.reduce((s, e) => s + Number(e.score || 0), 0);
    latestAvgPct = Math.round((sum / (latest.entries.length * total)) * 100);
    const top = [...latest.entries].sort((a, b) => Number(b.score) - Number(a.score))[0];
    topScorerLabel = `${top.studentName} (${top.score}/${total})`;
  }

  const canEdit = (teacherId) =>
    Boolean(currentTeacher && (currentTeacher.role === 'admin' || currentTeacher.id === teacherId));

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('results_title')}</h1>
          <p className="page-desc">{t('results_desc')}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-outline" onClick={() => window.print()}>
            <Printer size={15} /> {t('print_btn')}
          </button>
          {currentTeacher && (
            <button className="btn btn-primary" onClick={onAddNewResult}>
              <Plus size={15} /> {lang === 'ar' ? 'إضافة اختبار جديد' : 'Post New Test'}
            </button>
          )}
        </div>
      </div>

      <div className="results-summary-grid">
        <div className="summary-tile">
          <div className="summary-tile-label">{t('total_tests')}</div>
          <div className="summary-tile-value">{filtered.length}</div>
          <div className="summary-tile-sub">{lang === 'ar' ? 'الأحدث أولاً' : 'Newest listed first'}</div>
        </div>
        <div className="summary-tile">
          <div className="summary-tile-label">{t('avg_score')}</div>
          <div className="summary-tile-value">{filtered.length ? `${latestAvgPct}%` : '—'}</div>
          <div className="summary-tile-sub">{filtered[0]?.cycleLabel || '—'}</div>
        </div>
        <div className="summary-tile">
          <div className="summary-tile-label">{t('top_scorer')}</div>
          <div className="summary-tile-value" style={{ fontSize: '1.05rem' }}>
            {topScorerLabel}
          </div>
          <div className="summary-tile-sub">{t('latest_test')}</div>
        </div>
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
            placeholder={t('search_results_placeholder')}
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
        <div className="results-timeline">
          {filtered.map((res, idx) => {
            const tc = db.teachers.find((x) => x.id === res.teacherId);
            const total = Number(res.totalMarks) || 50;
            const fullEntries = res.entries || [];
            const entries = [...fullEntries]
              .filter(
                (e) =>
                  !q ||
                  e.studentName.toLowerCase().includes(q) ||
                  (res.title || '').toLowerCase().includes(q) ||
                  (tc && tc.name.toLowerCase().includes(q))
              )
              .sort((a, b) => Number(b.score) - Number(a.score));

            const avgPct = fullEntries.length
              ? Math.round(
                  (fullEntries.reduce((s, e) => s + Number(e.score || 0), 0) /
                    (fullEntries.length * total)) *
                    100
                )
              : 0;
            const isLatest = idx === 0;
            const isExpanded = expandedTests.includes(res.id) || q.length > 0;

            return (
              <article
                key={res.id}
                className={`test-card ${isLatest ? 'is-latest' : ''} ${isExpanded ? 'expanded' : ''}`}
              >
                <button
                  className="test-card-header"
                  type="button"
                  onClick={() => onToggleTest(res.id)}
                  aria-expanded={isExpanded}
                >
                  <div className="test-header-left">
                    <div className="test-badges">
                      {isLatest && <span className="latest-badge">{t('latest_test')}</span>}
                      <span className="cycle-badge">{res.cycleLabel || ''}</span>
                      <span className="tiny-pill">{tc ? tc.name : 'Teacher'}</span>
                    </div>
                    <h3 className="test-title">{res.title}</h3>
                    <span className="test-meta">
                      {formatDateDisplay(res.testDate, lang)} · {fullEntries.length}{' '}
                      {t('students_count')} · {lang === 'ar' ? 'الدرجة الكاملة' : 'Total'}: {total}
                    </span>
                  </div>
                  <div className="test-header-right">
                    <div className="test-avg-pill">
                      <strong>{avgPct}%</strong>
                      <span>{lang === 'ar' ? 'المتوسط' : 'Avg'}</span>
                    </div>
                    <ChevronDown className="chevron-icon" size={20} />
                  </div>
                </button>

                {isExpanded && (
                  <div className="test-card-body">
                    {canEdit(res.teacherId) && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 12 }}>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => onEditResult(res)}
                        >
                          <PencilLine size={14} /> {lang === 'ar' ? 'تعديل' : 'Edit'}
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => onDeleteResult(res.id)}
                        >
                          <Trash2 size={14} /> {lang === 'ar' ? 'حذف' : 'Delete'}
                        </button>
                      </div>
                    )}

                    <div className="results-table-wrap">
                      <table className="results-table">
                        <thead>
                          <tr>
                            <th style={{ width: 48 }}>{t('col_rank')}</th>
                            <th>{t('col_student')}</th>
                            <th>{t('col_score')}</th>
                            <th>{t('col_grade')}</th>
                            <th>{t('col_remark')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {entries.map((e, rIdx) => {
                            const g = getGradeInfo(e.score, total, t);
                            return (
                              <tr key={`${e.studentName}-${rIdx}`}>
                                <td>
                                  <span className={`rank-num ${rIdx === 0 ? 'rank-1' : ''}`}>
                                    {rIdx + 1}
                                  </span>
                                </td>
                                <td>
                                  <strong>{e.studentName}</strong>
                                </td>
                                <td>
                                  <div className="score-bar-wrap">
                                    <strong>
                                      {e.score}/{total}
                                    </strong>
                                    <div className="score-bar">
                                      <div
                                        className="score-bar-fill"
                                        style={{ width: `${Math.min(100, Math.max(0, g.pct))}%` }}
                                      />
                                    </div>
                                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                      {g.pct}%
                                    </span>
                                  </div>
                                </td>
                                <td>
                                  <span className={`grade-badge ${g.cls}`}>{g.label}</span>
                                </td>
                                <td style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>
                                  {e.remark || '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
