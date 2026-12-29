import { Menu, LogIn, LayoutDashboard } from 'lucide-react';

export function Header({
  view,
  onNavigate,
  onOpenDrawer,
  lang,
  onToggleLang,
  currentTeacher,
  onAuthClick,
  t
}) {
  const shortName = currentTeacher
    ? currentTeacher.name.replace(/^Ustaza\s+/i, '').split(' ')[0]
    : '';

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="header-left">
          <button
            className="icon-btn hamburger-btn"
            aria-label="Open menu"
            onClick={onOpenDrawer}
          >
            <Menu size={22} />
          </button>

          <a
            href="#classes"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('classes');
            }}
          >
            <span className="brand-emblem" aria-hidden="true">
              <svg viewBox="0 0 40 40" width="32" height="32" fill="none">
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
              <span className="brand-sub urdu-inline" dir="rtl">نُور تجوید اکیڈمی</span>
            </span>
          </a>
        </div>

        <nav className="desktop-nav" aria-label="Main Navigation">
          {[
            ['classes', t('nav_classes')],
            ['results', t('nav_results')],
            ['notes', t('nav_notes')],
            ['teachers', t('nav_teachers')],
            ['students', t('nav_students')]
          ].map(([key, label]) => (
            <button
              key={key}
              className={`nav-pill ${view === key ? 'active' : ''}`}
              onClick={() => onNavigate(key)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="header-right">
          <button
            className="lang-toggle"
            onClick={onToggleLang}
            title="Switch language / تغيير اللغة"
          >
            {lang === 'en' ? 'العربية' : 'EN'}
          </button>

          <button
            className={`teacher-cta-btn ${currentTeacher ? 'logged-in' : ''}`}
            onClick={onAuthClick}
          >
            {currentTeacher ? <LayoutDashboard size={16} /> : <LogIn size={16} />}
            <span>
              {currentTeacher
                ? `${shortName} · ${lang === 'ar' ? 'لوحة التحكم' : 'Dashboard'}`
                : t('teacher_login')}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
