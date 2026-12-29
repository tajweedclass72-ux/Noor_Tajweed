import { useState } from 'react';
import { Clock, Calendar, UserPlus, Trash2, KeyRound, ShieldCheck } from 'lucide-react';
import { formatTime12h, getNowTimeLabel, normalizeClasses, uid } from '../utils/helpers.js';

const TEACHER_COLORS = [
  '#0E5A47',
  '#1D6FA5',
  '#8C6239',
  '#5B4B8A',
  '#1E6B7B',
  '#9B4A3C',
  '#3F6A3B',
  '#7A4F73',
  '#A06D22',
  '#2B4C7E'
];

export function TeachersView({
  db,
  currentTeacher,
  onAddTeacher,
  onUpdateTeacherPin,
  onRemoveTeacher,
  onJumpToTeacher,
  lang,
  t
}) {
  const isAdmin = Boolean(currentTeacher && currentTeacher.role === 'admin');
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [batch, setBatch] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [days, setDays] = useState('Mon – Sat');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:45');
  const [color, setColor] = useState('#0E5A47');
  const [pinDrafts, setPinDrafts] = useState({});

  const computeInitials = (fullName) => {
    const cleaned = String(fullName || '')
      .replace(/^(Ustaza|Ustad|Qaria|Maulana)\s+/i, '')
      .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (!parts.length) return 'TR';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleSubmitAdd = (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPin = pin.trim();
    if (!cleanName || cleanPin.length < 4) return;

    const newId = uid('t');
    const todayIso = new Date().toISOString().slice(0, 10);
    const teacherObj = {
      id: newId,
      name: cleanName,
      role: 'teacher',
      batch: batch.trim() || `Batch ${db.teachers.length + 1}`,
      specialty: specialty.trim() || 'Urdu & Quran Tajweed',
      color: color || TEACHER_COLORS[db.teachers.length % TEACHER_COLORS.length],
      initials: computeInitials(cleanName),
      pin: cleanPin,
      days: days.trim() || 'Mon – Sat',
      students: []
    };
    const classObj = {
      id: uid('c'),
      teacherId: newId,
      topic: 'Welcome class — Schedule coming soon',
      meetUrl: 'https://meet.google.com/new',
      date: todayIso,
      startTime: startTime || '09:00',
      endTime: endTime || '09:45',
      statusOverride: 'upcoming',
      note: 'Added by Head Teacher',
      updatedAt: getNowTimeLabel()
    };

    onAddTeacher(teacherObj, classObj);
    setName('');
    setPin('');
    setBatch('');
    setSpecialty('');
    setDays('Mon – Sat');
    setShowAddForm(false);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t('teachers_title')}</h1>
          <p className="page-desc">
            {lang === 'ar'
              ? `${db.teachers.length} معلمات يتابعن 5 إلى 7 طالبات لكل معلمة مع مراجعة نصف شهرية.`
              : `${db.teachers.length} dedicated teachers guiding 5–7 students each with personal attention and fortnightly revision.`}
          </p>
        </div>
        {isAdmin && (
          <button
            className="btn btn-primary"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            <UserPlus size={16} />{' '}
            {showAddForm
              ? lang === 'ar'
                ? 'إغلاق'
                : 'Close Form'
              : lang === 'ar'
                ? 'إضافة معلمة'
                : 'Add Teacher'}
          </button>
        )}
      </div>

      {isAdmin && showAddForm && (
        <div className="panel-card" style={{ marginBottom: 20 }}>
          <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserPlus size={18} style={{ color: 'var(--emerald)' }} />
            <span>{lang === 'ar' ? 'إضافة معلمة جديدة' : 'Add New Teacher'}</span>
          </h3>
          <p className="panel-sub">
            {lang === 'ar'
              ? 'يمكن للمعلمة الجديدة تسجيل الدخول فوراً باستخدام رمز PIN الخاص بها.'
              : 'New teachers can log in immediately with their PIN to post classes, results & notes.'}
          </p>
          <form onSubmit={handleSubmitAdd}>
            <div className="form-grid">
              <div className="form-group">
                <label>{lang === 'ar' ? 'الاسم الكامل للمعلمة *' : 'Teacher Full Name *'}</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Ustaza Sana Mirza"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>{lang === 'ar' ? 'رمز الدخول PIN (4+ أرقام) *' : 'Login PIN (4+ digits) *'}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  placeholder="e.g., 4321"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>{lang === 'ar' ? 'اسم الحلقة' : 'Batch Label'}</label>
                <input
                  type="text"
                  placeholder="e.g., Evening Batch K"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>{lang === 'ar' ? 'التخصص' : 'Specialty'}</label>
                <input
                  type="text"
                  placeholder="e.g., Noorani Qaida & Makharij"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>{lang === 'ar' ? 'وقت البدء' : 'Default Start Time'}</label>
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>
              <div className="form-group">
                <label>{lang === 'ar' ? 'وقت الانتهاء' : 'Default End Time'}</label>
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
              <div className="form-group">
                <label>{lang === 'ar' ? 'أيام الحصص' : 'Class Days'}</label>
                <input type="text" value={days} onChange={(e) => setDays(e.target.value)} />
              </div>
              <div className="form-group">
                <label>{lang === 'ar' ? 'لون الشارة' : 'Avatar Color'}</label>
                <div className="swatch-row">
                  {TEACHER_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`color-swatch ${color === hex ? 'selected' : ''}`}
                      style={{ background: hex }}
                      onClick={() => setColor(hex)}
                      aria-label={`Select color ${hex}`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn btn-primary" type="submit">
                <UserPlus size={15} /> {lang === 'ar' ? 'إضافة معلمة' : 'Add Teacher'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowAddForm(false)}
              >
                {lang === 'ar' ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="teachers-grid">
        {db.teachers.map((tc) => {
          const teacherClasses = normalizeClasses(db.classes).filter((c) => c.teacherId === tc.id);
          const cls = teacherClasses[0] || {};
          const testCount = db.results.filter((r) => r.teacherId === tc.id).length;
          const noteCount = db.notes.filter((n) => n.teacherId === tc.id).length;
          const isProtected = tc.role === 'admin' || (currentTeacher && tc.id === currentTeacher.id);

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
                  <h3 className="teacher-name" style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {tc.name}
                    {tc.role === 'admin' && (
                      <span className="latest-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <ShieldCheck size={11} /> Head
                      </span>
                    )}
                  </h3>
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

              {isAdmin && (
                <div
                  style={{
                    borderTop: '1px dashed var(--border)',
                    paddingTop: 10,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span className="teacher-pin-chip" style={{ marginTop: 0 }}>
                      <KeyRound size={11} /> PIN: <code>{tc.pin}</code>
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={isProtected}
                      onClick={() => onRemoveTeacher(tc)}
                      title={isProtected ? 'Head Teacher cannot be removed' : `Remove ${tc.name}`}
                    >
                      <Trash2 size={13} /> {lang === 'ar' ? 'إزالة' : 'Remove'}
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder={lang === 'ar' ? 'PIN جديد' : 'New PIN'}
                      className="pin-inline-input"
                      style={{ flex: 1 }}
                      value={pinDrafts[tc.id] || ''}
                      onChange={(e) =>
                        setPinDrafts((prev) => ({ ...prev, [tc.id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        const nextPin = String(pinDrafts[tc.id] || '').trim();
                        if (nextPin.length >= 4) {
                          onUpdateTeacherPin(tc, nextPin);
                          setPinDrafts((prev) => ({ ...prev, [tc.id]: '' }));
                        } else {
                          onUpdateTeacherPin(tc, nextPin);
                        }
                      }}
                    >
                      {lang === 'ar' ? 'تحديث PIN' : 'Update PIN'}
                    </button>
                  </div>
                </div>
              )}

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
