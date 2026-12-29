import { X, Video, BarChart3, BookOpen, Users, GraduationCap, PencilLine, LogOut } from 'lucide-react';

export function NavDrawer({
  isOpen,
  onClose,
  view,
  onNavigate,
  teacherCount,
  studentCount,
  currentTeacher,
  onOpenTeacherArea,
  onLogout,
  lang,
  t
}) {
  return (
    <>
      {isOpen && <div className="drawer-backdrop" onClick={onClose} />}
      <aside className={`nav-drawer ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
        <div className="drawer-header">
          <div className="brand">
            <span className="brand-emblem" aria-hidden="true">
              <svg viewBox="0 0 40 40" width="28" height="28" fill="none">
                <rect x="6" y="6" width="28" height="28" rx="4" fill="#0E5A47" />
                <rect
                  x="6"
                  y="6"
                  width="28"
                  height="28"
                  rx="4"
                  transform="rotate(45 20 20)"
                  fill="#0E5A47"
                  stroke="#C49B45"
                  strokeWidth="1.5"
                />
                <path
                  d="M20 12L22.2 17.8L28 20L22.2 22.2L20 28L17.8 22.2L12 20L17.8 17.8L20 12Z"
                  fill="#FAF7F2"
                />
              </svg>
            </span>
            <span className="brand-text">
              <span className="brand-name">{t('brand_name')}</span>
              <span className="brand-sub">{t('drawer_subtitle')}</span>
            </span>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <div className="drawer-section-label">{t('drawer_student_area')}</div>
        <nav className="drawer-nav">
          <button
            className={`drawer-item ${view === 'classes' ? 'active' : ''}`}
            onClick={() => onNavigate('classes')}
          >
            <span className="drawer-item-icon"><Video size={19} /></span>
            <span className="drawer-item-body">
              <strong>{t('nav_classes_full')}</strong>
              <small>{t('nav_classes_desc')}</small>
            </span>
          </button>

          <button
            className={`drawer-item ${view === 'results' ? 'active' : ''}`}
            onClick={() => onNavigate('results')}
          >
            <span className="drawer-item-icon"><BarChart3 size={19} /></span>
            <span className="drawer-item-body">
              <strong>{t('nav_results_full')}</strong>
              <small>{t('nav_results_desc')}</small>
            </span>
          </button>

          <button
            className={`drawer-item ${view === 'notes' ? 'active' : ''}`}
            onClick={() => onNavigate('notes')}
          >
            <span className="drawer-item-icon"><BookOpen size={19} /></span>
            <span className="drawer-item-body">
              <strong>{t('nav_notes_full')}</strong>
              <small>{t('nav_notes_desc')}</small>
            </span>
          </button>

          <button
            className={`drawer-item ${view === 'teachers' ? 'active' : ''}`}
            onClick={() => onNavigate('teachers')}
          >
            <span className="drawer-item-icon"><Users size={19} /></span>
            <span className="drawer-item-body">
              <strong>{lang === 'ar' ? `جميع المعلمات (${teacherCount})` : `All Teachers (${teacherCount})`}</strong>
              <small>{t('nav_teachers_desc')}</small>
            </span>
          </button>

          <button
            className={`drawer-item ${view === 'students' ? 'active' : ''}`}
            onClick={() => onNavigate('students')}
          >
            <span className="drawer-item-icon"><GraduationCap size={19} /></span>
            <span className="drawer-item-body">
              <strong>{lang === 'ar' ? `جميع الطالبات (${studentCount})` : `All Students (${studentCount})`}</strong>
              <small>{t('nav_students_desc')}</small>
            </span>
          </button>
        </nav>

        <div className="drawer-divider" />
        <div className="drawer-section-label">{t('drawer_teacher_area')}</div>
        <nav className="drawer-nav">
          <button className="drawer-item drawer-item-teacher" onClick={onOpenTeacherArea}>
            <span className="drawer-item-icon"><PencilLine size={19} /></span>
            <span className="drawer-item-body">
              <strong>{currentTeacher ? currentTeacher.name : t('teacher_dashboard')}</strong>
              <small>
                {currentTeacher
                  ? currentTeacher.role === 'admin'
                    ? lang === 'ar'
                      ? 'المعلمة الرئيسية (كل الصلاحيات)'
                      : 'Head Teacher · All Access'
                    : t('teacher_dashboard_desc')
                  : t('teacher_dashboard_desc')}
              </small>
            </span>
          </button>

          {currentTeacher && (
            <button className="drawer-item" onClick={onLogout}>
              <span className="drawer-item-icon"><LogOut size={19} /></span>
              <span className="drawer-item-body">
                <strong>{t('logout')}</strong>
                <small>{t('logout_desc')}</small>
              </span>
            </button>
          )}
        </nav>

        <div className="drawer-footer">
          <p className="drawer-footer-note">{t('drawer_footer_note')}</p>
        </div>
      </aside>
    </>
  );
}
