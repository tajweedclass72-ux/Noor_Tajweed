import { useCallback, useEffect, useState } from 'react';
import { createInitialData, I18N, STORAGE_KEY } from './data/seedData.js';
import { normalizeClasses, sortResultsNewestFirst } from './utils/helpers.js';
import { saveAcademyToCloud, subscribeToAcademy } from './firebase.js';
import { Header } from './components/Header.jsx';
import { NavDrawer } from './components/NavDrawer.jsx';
import { ClassesView } from './components/ClassesView.jsx';
import { ResultsView } from './components/ResultsView.jsx';
import { NotesView } from './components/NotesView.jsx';
import { TeachersView } from './components/TeachersView.jsx';
import { StudentsView } from './components/StudentsView.jsx';
import { TeacherDashboard } from './components/TeacherDashboard.jsx';
import { LoginModal, NoteReaderModal, NoticeModal } from './components/Modals.jsx';

function loadInitialDB() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.teachers) && parsed.teachers.length) {
        // Migrate legacy default Head Teacher PIN (1234 -> 1839) if unchanged
        parsed.teachers = parsed.teachers.map((tc) =>
          tc.id === 't1' && tc.pin === '1234' ? { ...tc, pin: '1839' } : tc
        );
        // Migrate legacy single-class map { t1: {...} } -> array of meetings [...]
        parsed.classes = normalizeClasses(parsed.classes);
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  const fresh = createInitialData();
  fresh.classes = normalizeClasses(fresh.classes);
  return fresh;
}

export default function App() {
  const [db, setDb] = useState(loadInitialDB);
  const [view, setView] = useState('classes');
  const [lang, setLang] = useState(() =>
    localStorage.getItem('nta_lang') === 'ar' ? 'ar' : 'en'
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState(
    () => localStorage.getItem('nta_my_teacher') || 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [expandedTests, setExpandedTests] = useState(() => {
    const first = sortResultsNewestFirst(loadInitialDB().results)[0];
    return first ? [first.id] : [];
  });

  const [loggedInTeacherId, setLoggedInTeacherId] = useState(
    () => sessionStorage.getItem('nta_auth_teacher') || null
  );
  const [dashTab, setDashTab] = useState('meet');
  const [dashTargetTeacherId, setDashTargetTeacherId] = useState(null);
  const [editingClassId, setEditingClassId] = useState(null);
  const [editingResultId, setEditingResultId] = useState(null);
  const [editingNoteId, setEditingNoteId] = useState(null);

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [readingNote, setReadingNote] = useState(null);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [cloudStatus, setCloudStatus] = useState('connecting'); // 'connecting' | 'live' | 'error'

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota error
    }
  }, [db]);

  // Real-time Cloud Firestore sync (TajweedClass project)
  useEffect(() => {
    let didSeed = false;
    const unsubscribe = subscribeToAcademy({
      onData: (remote) => {
        setDb((prev) => ({
          ...prev,
          announcement: remote.announcement ?? prev.announcement,
          teachers: remote.teachers ?? prev.teachers,
          classes: normalizeClasses(remote.classes ?? prev.classes),
          results: remote.results ?? prev.results,
          notes: remote.notes ?? prev.notes
        }));
        setCloudStatus('live');
      },
      onEmpty: () => {
        if (didSeed) return;
        didSeed = true;
        const seed = loadInitialDB();
        saveAcademyToCloud(seed)
          .then(() => setCloudStatus('live'))
          .catch(() => setCloudStatus('error'));
      },
      onError: (err) => {
        console.warn('Firestore sync error:', err?.message || err);
        setCloudStatus('error');
      }
    });

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Update React state, local cache, AND Cloud Firestore in one call
  const updateDB = useCallback((updater) => {
    setDb((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveAcademyToCloud(next)
        .then(() => setCloudStatus('live'))
        .catch((err) => {
          console.warn('Firestore write failed:', err?.message || err);
          setCloudStatus('error');
        });
      return next;
    });
  }, []);

  useEffect(() => {
    localStorage.setItem('nta_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const t = useCallback(
    (key) => (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key,
    [lang]
  );

  const showToast = useCallback((message, type = 'default') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 2600);
  }, []);

  const currentTeacher = loggedInTeacherId
    ? db.teachers.find((tc) => tc.id === loggedInTeacherId) || null
    : null;

  const selectTeacherFilter = (id) => {
    setSelectedTeacherId(id);
    if (id !== 'all') localStorage.setItem('nta_my_teacher', id);
    else localStorage.removeItem('nta_my_teacher');
  };

  const navigateTo = (nextView, teacherFilter) => {
    if (nextView === 'dashboard' && !currentTeacher) {
      setDrawerOpen(false);
      setShowLoginModal(true);
      return;
    }
    setView(nextView);
    if (teacherFilter !== undefined) selectTeacherFilter(teacherFilter);
    setSearchQuery('');
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogin = (teacherId, pin) => {
    const tc = db.teachers.find((x) => x.id === teacherId);
    if (!tc || tc.pin !== pin) {
      showToast(
        lang === 'ar' ? 'رمز PIN غير صحيح — حاولي مجدداً' : 'Incorrect PIN. Please try again.',
        'error'
      );
      return;
    }
    setLoggedInTeacherId(tc.id);
    setDashTargetTeacherId(tc.id);
    sessionStorage.setItem('nta_auth_teacher', tc.id);
    setShowLoginModal(false);
    showToast(`Welcome, ${tc.name}!`, 'success');
    setDashTab('meet');
    setView('dashboard');
  };

  const handleLogout = () => {
    setLoggedInTeacherId(null);
    setDashTargetTeacherId(null);
    setEditingResultId(null);
    setEditingNoteId(null);
    sessionStorage.removeItem('nta_auth_teacher');
    setDrawerOpen(false);
    showToast(lang === 'ar' ? 'تم تسجيل الخروج' : 'Signed out to student view');
    setView('classes');
  };

  const handleCopyUrl = (url) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => showToast(t('copied_toast'), 'success'),
        () => showToast(t('copied_toast'), 'success')
      );
    } else {
      showToast(t('copied_toast'), 'success');
    }
  };

  const handleToggleTest = (id) => {
    setExpandedTests((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleResetDemo = () => {
    if (window.confirm('Reset all demo classes, results, and notes back to sample data?')) {
      const fresh = createInitialData();
      fresh.classes = normalizeClasses(fresh.classes);
      updateDB(fresh);
      setEditingClassId(null);
      const first = sortResultsNewestFirst(fresh.results)[0];
      setExpandedTests(first ? [first.id] : []);
      showToast('Demo data restored');
    }
  };

  const handleAddStudentGlobal = (teacherId, studentName) => {
    const clean = String(studentName || '').trim();
    if (!clean) return;
    updateDB((prev) => ({
      ...prev,
      teachers: prev.teachers.map((tc) =>
        tc.id === teacherId ? { ...tc, students: [...(tc.students || []), clean] } : tc
      )
    }));
    showToast(lang === 'ar' ? `تمت إضافة ${clean}` : `${clean} added`, 'success');
  };

  const handleRenameStudentGlobal = (teacherId, studentIndex, oldName, newName) => {
    const clean = String(newName || '').trim();
    if (!clean || clean === oldName) return;
    updateDB((prev) => ({
      ...prev,
      teachers: prev.teachers.map((tc) =>
        tc.id === teacherId
          ? {
              ...tc,
              students: (tc.students || []).map((st, idx) => (idx === studentIndex ? clean : st))
            }
          : tc
      ),
      // Keep past 15-day test results matched to the renamed student
      results: (prev.results || []).map((r) =>
        r.teacherId !== teacherId
          ? r
          : {
              ...r,
              entries: (r.entries || []).map((entry) =>
                (entry.studentName || '').toLowerCase() === (oldName || '').toLowerCase()
                  ? { ...entry, studentName: clean }
                  : entry
              )
            }
      )
    }));
    showToast(
      lang === 'ar' ? `تم تحديث الاسم: ${clean}` : `Renamed to ${clean}`,
      'success'
    );
  };

  const handleRemoveStudentGlobal = (teacherId, studentIndex, studentName) => {
    const tc = db.teachers.find((x) => x.id === teacherId);
    const ok = window.confirm(
      lang === 'ar'
        ? `هل تريد إزالة ${studentName} من حلقة ${tc ? tc.name : ''}؟`
        : `Remove ${studentName} from ${tc ? tc.name : 'this batch'}?`
    );
    if (!ok) return;
    updateDB((prev) => ({
      ...prev,
      teachers: prev.teachers.map((item) =>
        item.id === teacherId
          ? { ...item, students: (item.students || []).filter((_, idx) => idx !== studentIndex) }
          : item
      )
    }));
    showToast(lang === 'ar' ? `تمت إزالة ${studentName}` : `${studentName} removed`);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setShowLoginModal(false);
        setReadingNote(null);
        setShowNoticeModal(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <Header
        view={view}
        onNavigate={navigateTo}
        onOpenDrawer={() => setDrawerOpen(true)}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        currentTeacher={currentTeacher}
        onAuthClick={() => (currentTeacher ? navigateTo('dashboard') : setShowLoginModal(true))}
        t={t}
      />

      <NavDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        view={view}
        onNavigate={navigateTo}
        teacherCount={db.teachers.length}
        studentCount={db.teachers.reduce((sum, tc) => sum + (tc.students ? tc.students.length : 0), 0)}
        currentTeacher={currentTeacher}
        onOpenTeacherArea={() =>
          currentTeacher ? navigateTo('dashboard') : (setDrawerOpen(false), setShowLoginModal(true))
        }
        onLogout={handleLogout}
        lang={lang}
        t={t}
      />

      <main className="main-container">
        {db.announcement?.text && (
          <div className="announcement-bar">
            <span className="announcement-badge">{t('notice_badge')}</span>
            <span className="announcement-text">{db.announcement.text}</span>
            {currentTeacher && (
              <button className="announcement-edit" onClick={() => setShowNoticeModal(true)}>
                {t('edit_notice')}
              </button>
            )}
          </div>
        )}

        {view === 'classes' && (
          <ClassesView
            db={db}
            selectedTeacherId={selectedTeacherId}
            onSelectTeacher={selectTeacherFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onResetFilters={() => {
              setSearchQuery('');
              selectTeacherFilter('all');
            }}
            currentTeacher={currentTeacher}
            onQuickAddClass={(tid) => {
              setDashTargetTeacherId(tid);
              setEditingClassId(null);
              setDashTab('meet');
              setView('dashboard');
            }}
            onEditClass={(cls) => {
              setDashTargetTeacherId(cls.teacherId);
              setEditingClassId(cls.id);
              setDashTab('meet');
              setView('dashboard');
            }}
            onDeleteClass={(cls, tc) => {
              const ok = window.confirm(
                lang === 'ar'
                  ? `هل تريد حذف حصة "${cls.topic}" (${tc.name})؟`
                  : `Delete "${cls.topic}" (${tc.name})?`
              );
              if (!ok) return;
              updateDB((prev) => ({
                ...prev,
                classes: normalizeClasses(prev.classes).filter((c) => c.id !== cls.id)
              }));
              if (editingClassId === cls.id) setEditingClassId(null);
              showToast(lang === 'ar' ? 'تم حذف الحصة' : 'Class deleted');
            }}
            onCopyUrl={handleCopyUrl}
            lang={lang}
            t={t}
          />
        )}

        {view === 'results' && (
          <ResultsView
            db={db}
            selectedTeacherId={selectedTeacherId}
            onSelectTeacher={selectTeacherFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onResetFilters={() => {
              setSearchQuery('');
              selectTeacherFilter('all');
            }}
            expandedTests={expandedTests}
            onToggleTest={handleToggleTest}
            currentTeacher={currentTeacher}
            onAddNewResult={() => {
              setEditingResultId(null);
              setDashTab('results');
              setView('dashboard');
            }}
            onEditResult={(res) => {
              setDashTargetTeacherId(res.teacherId);
              setEditingResultId(res.id);
              setDashTab('results');
              setView('dashboard');
            }}
            onDeleteResult={(id) => {
              if (
                window.confirm(
                  lang === 'ar'
                    ? 'هل تريد حذف نتيجة هذا الاختبار نهائياً؟'
                    : 'Delete this test result permanently?'
                )
              ) {
                updateDB((prev) => ({ ...prev, results: prev.results.filter((r) => r.id !== id) }));
                showToast(lang === 'ar' ? 'تم حذف النتيجة' : 'Test result deleted');
              }
            }}
            lang={lang}
            t={t}
          />
        )}

        {view === 'notes' && (
          <NotesView
            db={db}
            selectedTeacherId={selectedTeacherId}
            onSelectTeacher={selectTeacherFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onResetFilters={() => {
              setSearchQuery('');
              selectTeacherFilter('all');
            }}
            currentTeacher={currentTeacher}
            onReadNote={(note) => setReadingNote(note)}
            onAddNewNote={() => {
              setEditingNoteId(null);
              setDashTab('notes');
              setView('dashboard');
            }}
            onEditNote={(note) => {
              setDashTargetTeacherId(note.teacherId);
              setEditingNoteId(note.id);
              setDashTab('notes');
              setView('dashboard');
            }}
            lang={lang}
            t={t}
          />
        )}

        {view === 'teachers' && (
          <TeachersView
            db={db}
            currentTeacher={currentTeacher}
            onAddTeacher={(teacherObj, classObj) => {
              updateDB((prev) => ({
                ...prev,
                teachers: [...prev.teachers, teacherObj],
                classes: [...normalizeClasses(prev.classes), classObj]
              }));
              showToast(
                lang === 'ar'
                  ? `تمت إضافة ${teacherObj.name}`
                  : `${teacherObj.name} added to academy!`,
                'success'
              );
            }}
            onUpdateTeacherPin={(tc, nextPin) => {
              if (!nextPin || nextPin.length < 4) {
                showToast(
                  lang === 'ar'
                    ? 'يجب أن يكون رمز PIN 4 أرقام على الأقل.'
                    : 'PIN must be at least 4 digits.',
                  'error'
                );
                return;
              }
              updateDB((prev) => ({
                ...prev,
                teachers: prev.teachers.map((item) =>
                  item.id === tc.id ? { ...item, pin: nextPin } : item
                )
              }));
              showToast(
                lang === 'ar' ? `تم تحديث PIN لـ ${tc.name}` : `PIN updated for ${tc.name}!`,
                'success'
              );
            }}
            onRemoveTeacher={(tc) => {
              if (tc.role === 'admin' || (currentTeacher && tc.id === currentTeacher.id)) return;
              const testCount = db.results.filter((r) => r.teacherId === tc.id).length;
              const noteCount = db.notes.filter((n) => n.teacherId === tc.id).length;
              const ok = window.confirm(
                lang === 'ar'
                  ? `هل تريد إزالة ${tc.name}؟ سيتم حذف حصصها و${testCount} اختبار و${noteCount} مذكرة.`
                  : `Remove ${tc.name}?\nThis will also remove their classes, ${tc.students.length} students, ${testCount} tests, and ${noteCount} notes.`
              );
              if (!ok) return;
              updateDB((prev) => ({
                ...prev,
                teachers: prev.teachers.filter((item) => item.id !== tc.id),
                classes: normalizeClasses(prev.classes).filter((c) => c.teacherId !== tc.id),
                results: prev.results.filter((r) => r.teacherId !== tc.id),
                notes: prev.notes.filter((n) => n.teacherId !== tc.id)
              }));
              if (selectedTeacherId === tc.id) selectTeacherFilter('all');
              if (dashTargetTeacherId === tc.id && currentTeacher) {
                setDashTargetTeacherId(currentTeacher.id);
              }
              showToast(lang === 'ar' ? `تمت إزالة ${tc.name}` : `${tc.name} removed`);
            }}
            onJumpToTeacher={(targetView, tid) => navigateTo(targetView, tid)}
            lang={lang}
            t={t}
          />
        )}

        {view === 'students' && (
          <StudentsView
            db={db}
            selectedTeacherId={selectedTeacherId}
            onSelectTeacher={selectTeacherFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onResetFilters={() => {
              setSearchQuery('');
              selectTeacherFilter('all');
            }}
            currentTeacher={currentTeacher}
            onAddStudent={handleAddStudentGlobal}
            onRenameStudent={handleRenameStudentGlobal}
            onRemoveStudent={handleRemoveStudentGlobal}
            onJumpToTeacher={(targetView, tid) => navigateTo(targetView, tid)}
            lang={lang}
            t={t}
          />
        )}

        {view === 'dashboard' && currentTeacher && (
          <TeacherDashboard
            db={db}
            currentTeacher={currentTeacher}
            dashTab={dashTab}
            onChangeTab={setDashTab}
            dashTargetTeacherId={dashTargetTeacherId}
            onChangeTargetTeacher={setDashTargetTeacherId}
            editingClassId={editingClassId}
            onSetEditingClassId={setEditingClassId}
            editingResultId={editingResultId}
            onSetEditingResultId={setEditingResultId}
            editingNoteId={editingNoteId}
            onSetEditingNoteId={setEditingNoteId}
            onUpdateDB={updateDB}
            onImportDB={(parsed) => {
              const normalized = {
                ...parsed,
                classes: normalizeClasses(parsed.classes)
              };
              updateDB(normalized);
              const first = sortResultsNewestFirst(normalized.results || [])[0];
              setExpandedTests(first ? [first.id] : []);
              showToast('Backup imported successfully!', 'success');
            }}
            onResetDemo={handleResetDemo}
            onNavigate={(targetView, tid) => navigateTo(targetView, tid)}
            onLogout={handleLogout}
            onTeacherRemoved={(removedId) => {
              if (selectedTeacherId === removedId) selectTeacherFilter('all');
              if (dashTargetTeacherId === removedId) setDashTargetTeacherId(currentTeacher.id);
            }}
            onToast={showToast}
            lang={lang}
            t={t}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div>
            <strong className="footer-brand">Noor Tajweed Academy</strong>
            <span className="footer-dot">•</span>
            <span>{t('footer_tagline')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <span
              style={{
                fontSize: '0.74rem',
                fontWeight: 700,
                padding: '3px 12px',
                borderRadius: 999,
                background: '#E9F4F0',
                color: '#0E5A47',
                border: '1px solid #C5E0D7'
              }}
            >
              Created by Siraj Spidy
            </span>
          </div>
          <div className="footer-meta" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span>{t('footer_readonly_note')}</span>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 999,
                background:
                  cloudStatus === 'live'
                    ? '#DDF3EA'
                    : cloudStatus === 'error'
                      ? '#FEE4E2'
                      : '#F5ECD7',
                color:
                  cloudStatus === 'live'
                    ? '#0B533F'
                    : cloudStatus === 'error'
                      ? '#B42318'
                      : '#6B4E12'
              }}
            >
              {cloudStatus === 'live'
                ? '● Live Sync'
                : cloudStatus === 'error'
                  ? '● Offline / Local'
                  : '● Syncing...'}
            </span>
          </div>
        </div>
      </footer>

      {showLoginModal && (
        <LoginModal
          teachers={db.teachers}
          onClose={() => setShowLoginModal(false)}
          onLogin={handleLogin}
          lang={lang}
        />
      )}

      {readingNote && (
        <NoteReaderModal
          note={readingNote}
          teacher={db.teachers.find((tc) => tc.id === readingNote.teacherId)}
          onClose={() => setReadingNote(null)}
          lang={lang}
          t={t}
        />
      )}

      {showNoticeModal && (
        <NoticeModal
          announcement={db.announcement}
          onClose={() => setShowNoticeModal(false)}
          onSave={(nextAnn) => {
            updateDB((prev) => ({ ...prev, announcement: nextAnn }));
            setShowNoticeModal(false);
            showToast('Notice updated!', 'success');
          }}
          lang={lang}
        />
      )}

      <div className="toast-container" aria-live="assertive">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast ${toast.type !== 'default' ? `toast-${toast.type}` : ''}`}
          >
            {toast.message}
          </div>
        ))}
      </div>
    </>
  );
}
