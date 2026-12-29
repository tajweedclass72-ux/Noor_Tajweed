import { useState } from 'react';
import { X, ExternalLink, Printer } from 'lucide-react';
import { formatDateDisplay, sanitizeUrl } from '../utils/helpers.js';

export function LoginModal({ teachers, onClose, onLogin, lang }) {
  const [teacherId, setTeacherId] = useState(teachers[0]?.id || 't1');
  const [pin, setPin] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin(teacherId, pin.trim());
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>{lang === 'ar' ? 'دخول المعلمة (للمعلمات فقط)' : 'Teacher Login'}</h3>
            <p>
              {lang === 'ar'
                ? 'الطالبات لا يحتجن لتسجيل الدخول. تسجيل الدخول للمعلمات لنشر التحديثات.'
                : 'Students do not need a login. Teachers sign in to publish updates.'}
            </p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: 13 }}>
            <label htmlFor="loginTeacherSelect">{lang === 'ar' ? 'اختر المعلمة' : 'Select Teacher'}</label>
            <select
              id="loginTeacherSelect"
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              required
            >
              {teachers.map((tc) => (
                <option key={tc.id} value={tc.id}>
                  {tc.name}
                  {tc.role === 'admin' ? ' — Head Teacher' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 16 }}>
            <label htmlFor="loginPinInput">{lang === 'ar' ? 'رمز الدخول (PIN)' : 'Teacher PIN'}</label>
            <input
              id="loginPinInput"
              type="password"
              inputMode="numeric"
              maxLength={10}
              required
              placeholder="Enter 4-digit PIN"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </div>

          <button className="btn btn-primary btn-block" type="submit">
            {lang === 'ar' ? 'تسجيل الدخول إلى لوحة التحكم' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function NoteReaderModal({ note, teacher, onClose, lang, t }) {
  const safeRes = sanitizeUrl(note.resourceUrl);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-dialog modal-wide"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', marginBottom: 8 }}>
              <span className="chapter-pill">
                {lang === 'ar' ? 'الفصل' : 'Chapter'} {note.chapterNumber}
              </span>
              {note.cycleLabel && <span className="cycle-badge">{note.cycleLabel}</span>}
            </div>
            <h3>{note.title}</h3>
            <p>
              {teacher ? teacher.name : 'Teacher'} · {formatDateDisplay(note.date, lang)}
            </p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>

        {note.urduExample && (
          <div
            className="note-example-box urdu-text"
            dir="rtl"
            style={{ marginBottom: 14, fontSize: '1.12rem' }}
          >
            {note.urduExample}
          </div>
        )}

        <div className="note-reader-content">{note.content}</div>

        <div
          style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            borderTop: '1px solid var(--border)',
            paddingTop: 14,
            marginTop: 18
          }}
        >
          {safeRes && (
            <a
              className="btn btn-gold"
              href={safeRes}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={14} /> {t('open_resource')}
            </a>
          )}
          <button className="btn btn-outline" onClick={() => window.print()}>
            <Printer size={14} /> {t('print_btn')}
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function NoticeModal({ announcement, onClose, onSave, lang }) {
  const [text, setText] = useState(announcement?.text || '');
  const [nextTestDate, setNextTestDate] = useState(announcement?.nextTestDate || '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ text: text.trim(), nextTestDate: nextTestDate.trim() });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>{lang === 'ar' ? 'تعديل شريط التنبيه' : 'Edit Notice Banner'}</h3>
            <p>
              {lang === 'ar'
                ? 'تظهر هذه الرسالة في أعلى الصفحة الرئيسية لجميع الطالبات.'
                : 'Displayed prominently at the top of the portal.'}
            </p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={19} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label htmlFor="mNoticeText">Notice Message</label>
            <textarea
              id="mNoticeText"
              style={{ minHeight: 80 }}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 16 }}>
            <label htmlFor="mNextTestDate">Next 15-Day Test Date</label>
            <input
              id="mNextTestDate"
              type="text"
              value={nextTestDate}
              onChange={(e) => setNextTestDate(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Notice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
