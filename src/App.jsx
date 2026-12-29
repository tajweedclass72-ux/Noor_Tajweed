import { useCallback, useEffect, useState } from 'react';
import { createInitialData, I18N, STORAGE_KEY } from './data/seedData.js';
import { normalizeClasses, sortResultsNewestFirst } from './utils/helpers.js';
import { Header } from './components/Header.jsx';
import { NavDrawer } from './components/NavDrawer.jsx';
import { ClassesView } from './components/ClassesView.jsx';
import { ResultsView } from './components/ResultsView.jsx';
import { NotesView } from './components/NotesView.jsx';
import { TeachersView } from './components/TeachersView.jsx';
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
  const [lang, setLang] = useState(() => localStorage.getItem('nta_lang') || 'en');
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota error
    }
  }, [db]);

  useEffect(() => {
    localStorage.setItem('nta_lang', lang);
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
        lang === 'hi' ? 'गलत PIN — फिर से कोशिश करें' : 'Incorrect PIN. Please try again.',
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
    showToast(lang === 'hi' ? 'लॉग आउट हो गया' : 'Signed out to student view');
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
      setDb(fresh);
      setEditingClassId(null);
      const first = sortResultsNewestFirst(fresh.results)[0];
      setExpandedTests(first ? [first.id] : []);
      showToast('Demo data restored');
    }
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
        onToggleLang={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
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
                lang === 'hi'
                  ? `क्या "${cls.topic}" (${tc.name}) की क्लास को हटाना है?`
                  : `Delete "${cls.topic}" (${tc.name})?`
              );
              if (!ok) return;
              setDb((prev) => ({
                ...prev,
                classes: prev.classes.filter((c) => c.id !== cls.id)
              }));
              if (editingClassId === cls.id) setEditingClassId(null);
              showToast(lang === 'hi' ? 'क्लास हटा दी गई' : 'Class deleted');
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
                  lang === 'hi'
                    ? 'क्या यह टेस्ट रिज़ल्ट हटाना है?'
                    : 'Delete this test result permanently?'
                )
              ) {
                setDb((prev) => ({ ...prev, results: prev.results.filter((r) => r.id !== id) }));
                showToast(lang === 'hi' ? 'रिज़ल्ट हटाया गया' : 'Test result deleted');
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
            onJumpToTeacher={(targetView, tid) => navigateTo(targetView, tid)}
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
            onUpdateDB={setDb}
            onImportDB={(parsed) => {
              const normalized = {
                ...parsed,
                classes: normalizeClasses(parsed.classes)
              };
              setDb(normalized);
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
          <div className="footer-meta">
            <span>{t('footer_readonly_note')}</span>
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
            setDb((prev) => ({ ...prev, announcement: nextAnn }));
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
