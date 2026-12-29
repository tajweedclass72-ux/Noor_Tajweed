import { useEffect, useState } from 'react';
import {
  Video,
  PencilLine,
  Trash2,
  Plus,
  Download,
  Sparkles,
  Loader2,
  Settings,
  ExternalLink,
  Copy,
  CheckCircle2,
  UserPlus,
  KeyRound,
  ShieldCheck,
  Check,
  X
} from 'lucide-react';
import {
  formatDateDisplay,
  getGradeInfo,
  getNowTimeLabel,
  normalizeClasses,
  sanitizeUrl,
  sortNotesNewestFirst,
  sortResultsNewestFirst,
  uid
} from '../utils/helpers.js';
import {
  createGoogleMeetEvent,
  getGoogleClientId,
  hasActiveGoogleToken,
  isEnvClientIdSet,
  saveGoogleClientId
} from '../utils/googleMeet.js';

export function TeacherDashboard({
  db,
  currentTeacher,
  dashTab,
  onChangeTab,
  dashTargetTeacherId,
  onChangeTargetTeacher,
  editingClassId,
  onSetEditingClassId,
  editingResultId,
  onSetEditingResultId,
  editingNoteId,
  onSetEditingNoteId,
  onUpdateDB,
  onImportDB,
  onResetDemo,
  onNavigate,
  onLogout,
  onTeacherRemoved,
  onToast,
  lang,
  t
}) {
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

  const targetTeacher =
    currentTeacher.role === 'admin' && dashTargetTeacherId
      ? db.teachers.find((tc) => tc.id === dashTargetTeacherId) || currentTeacher
      : currentTeacher;

  // ---- Meet Tab Form State (supports multiple scheduled meetings per teacher!) ----
  const myClasses = normalizeClasses(db.classes)
    .filter((c) => c.teacherId === targetTeacher.id)
    .sort((a, b) => {
      const da = a.date || '';
      const dbStr = b.date || '';
      if (da !== dbStr) return da.localeCompare(dbStr);
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
  const editingClass = editingClassId
    ? myClasses.find((c) => c.id === editingClassId) || null
    : null;
  const todayIso = new Date().toISOString().slice(0, 10);
  const [meetUrl, setMeetUrl] = useState('');
  const [meetTopic, setMeetTopic] = useState('');
  const [meetDate, setMeetDate] = useState(todayIso);
  const [meetStart, setMeetStart] = useState('07:00');
  const [meetEnd, setMeetEnd] = useState('07:45');
  const [meetStatus, setMeetStatus] = useState('upcoming');
  const [meetDays, setMeetDays] = useState(targetTeacher.days || 'Mon – Sat');
  const [meetNote, setMeetNote] = useState('');
  const [noticeText, setNoticeText] = useState(db.announcement?.text || '');
  const [nextTestDate, setNextTestDate] = useState(db.announcement?.nextTestDate || '');

  // ---- Google Calendar API Auto-Meet State ----
  const [gClientId, setGClientId] = useState(() => getGoogleClientId());
  const [gClientDraft, setGClientDraft] = useState(() => getGoogleClientId());
  const [showGSetup, setShowGSetup] = useState(() => !getGoogleClientId());
  const [isGeneratingMeet, setIsGeneratingMeet] = useState(false);
  const [gMeetFeedback, setGMeetFeedback] = useState(null); // { type, message, eventUrl }

  // ---- Results Tab Form State ----
  const editingResult = editingResultId
    ? db.results.find((r) => r.id === editingResultId && r.teacherId === targetTeacher.id)
    : null;
  const [resTitle, setResTitle] = useState('');
  const [resCycle, setResCycle] = useState('');
  const [resDate, setResDate] = useState(todayIso);
  const [resTotal, setResTotal] = useState(50);
  const [scoreRows, setScoreRows] = useState([]);

  // ---- Notes Tab Form State ----
  const editingNote = editingNoteId
    ? db.notes.find((n) => n.id === editingNoteId && n.teacherId === targetTeacher.id)
    : null;
  const myNotes = sortNotesNewestFirst(db.notes).filter((n) => n.teacherId === targetTeacher.id);
  const myTests = sortResultsNewestFirst(db.results).filter((r) => r.teacherId === targetTeacher.id);
  const [noteCh, setNoteCh] = useState(1);
  const [noteDate, setNoteDate] = useState(todayIso);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCycle, setNoteCycle] = useState('');
  const [noteResource, setNoteResource] = useState('');
  const [noteSummary, setNoteSummary] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteUrdu, setNoteUrdu] = useState('');

  // ---- Students Tab State ----
  const [newStudentName, setNewStudentName] = useState('');
  const [editingStudentIdx, setEditingStudentIdx] = useState(null);
  const [editingStudentDraft, setEditingStudentDraft] = useState('');

  // ---- Manage Teachers Tab State (Head Teacher Only) ----
  const [newTeacherName, setNewTeacherName] = useState('');
  const [newTeacherBatch, setNewTeacherBatch] = useState('');
  const [newTeacherSpecialty, setNewTeacherSpecialty] = useState('');
  const [newTeacherDays, setNewTeacherDays] = useState('Mon – Sat');
  const [newTeacherStart, setNewTeacherStart] = useState('09:00');
  const [newTeacherEnd, setNewTeacherEnd] = useState('09:45');
  const [newTeacherPin, setNewTeacherPin] = useState('');
  const [newTeacherColor, setNewTeacherColor] = useState('#0E5A47');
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

  const handleAddTeacher = (e) => {
    e.preventDefault();
    const name = newTeacherName.trim();
    const pin = newTeacherPin.trim();
    if (!name || pin.length < 4) {
      onToast(
        lang === 'hi'
          ? 'कृपया टीचर का नाम और कम से कम 4 अंकों का PIN डालें।'
          : 'Please enter a teacher name and a PIN of at least 4 digits.',
        'error'
      );
      return;
    }

    const newId = uid('t');
    const teacherObj = {
      id: newId,
      name,
      role: 'teacher',
      batch: newTeacherBatch.trim() || `Batch ${db.teachers.length + 1}`,
      specialty: newTeacherSpecialty.trim() || 'Urdu & Quran Tajweed',
      color: newTeacherColor || TEACHER_COLORS[db.teachers.length % TEACHER_COLORS.length],
      initials: computeInitials(name),
      pin,
      days: newTeacherDays.trim() || 'Mon – Sat',
      students: []
    };

    const classObj = {
      id: uid('c'),
      teacherId: newId,
      topic: 'Welcome class — Schedule coming soon',
      meetUrl: 'https://meet.google.com/new',
      date: todayIso,
      startTime: newTeacherStart || '09:00',
      endTime: newTeacherEnd || '09:45',
      statusOverride: 'upcoming',
      note: 'Updated by Head Teacher',
      updatedAt: getNowTimeLabel()
    };

    onUpdateDB((prev) => ({
      ...prev,
      teachers: [...prev.teachers, teacherObj],
      classes: [...normalizeClasses(prev.classes), classObj]
    }));

    setNewTeacherName('');
    setNewTeacherBatch('');
    setNewTeacherSpecialty('');
    setNewTeacherPin('');
    setNewTeacherDays('Mon – Sat');
    setNewTeacherColor(TEACHER_COLORS[(db.teachers.length + 1) % TEACHER_COLORS.length]);
    onToast(
      lang === 'hi' ? `${name} जुड़ गईं!` : `${name} added to academy!`,
      'success'
    );
  };

  const handleUpdateTeacherPin = (tc) => {
    const nextPin = String(pinDrafts[tc.id] ?? '').trim();
    if (nextPin.length < 4) {
      onToast(
        lang === 'hi' ? 'PIN कम से कम 4 अंकों का होना चाहिए।' : 'PIN must be at least 4 digits.',
        'error'
      );
      return;
    }
    onUpdateDB((prev) => ({
      ...prev,
      teachers: prev.teachers.map((item) =>
        item.id === tc.id ? { ...item, pin: nextPin } : item
      )
    }));
    setPinDrafts((prev) => ({ ...prev, [tc.id]: '' }));
    onToast(
      lang === 'hi' ? `${tc.name} का PIN अपडेट हुआ!` : `PIN updated for ${tc.name}!`,
      'success'
    );
  };

  const handleRemoveTeacher = (tc) => {
    if (tc.role === 'admin' || tc.id === currentTeacher.id) {
      onToast(
        lang === 'hi'
          ? 'हेड टीचर को नहीं हटाया जा सकता।'
          : 'Head Teacher account cannot be removed.',
        'error'
      );
      return;
    }
    const testCount = db.results.filter((r) => r.teacherId === tc.id).length;
    const noteCount = db.notes.filter((n) => n.teacherId === tc.id).length;
    const ok = window.confirm(
      lang === 'hi'
        ? `क्या ${tc.name} को हटाना है? इससे उनकी क्लास कार्ड, ${testCount} टेस्ट और ${noteCount} नोट्स भी हट जाएँगे।`
        : `Remove ${tc.name}?\nThis will also remove their class card, ${tc.students.length} student roster entries, ${testCount} test results, and ${noteCount} notes.`
    );
    if (!ok) return;

    onUpdateDB((prev) => ({
      ...prev,
      teachers: prev.teachers.filter((item) => item.id !== tc.id),
      classes: normalizeClasses(prev.classes).filter(
        (c) => c.teacherId !== tc.id
      ),
      results: prev.results.filter((r) => r.teacherId !== tc.id),
      notes: prev.notes.filter((n) => n.teacherId !== tc.id)
    }));

    if (onTeacherRemoved) onTeacherRemoved(tc.id);
    onToast(lang === 'hi' ? `${tc.name} को हटा दिया गया` : `${tc.name} removed`);
  };

  useEffect(() => {
    if (editingClass) {
      setMeetUrl(editingClass.meetUrl || '');
      setMeetTopic(editingClass.topic || '');
      setMeetDate(editingClass.date || todayIso);
      setMeetStart(editingClass.startTime || '07:00');
      setMeetEnd(editingClass.endTime || '07:45');
      setMeetStatus(editingClass.statusOverride || 'upcoming');
      setMeetDays(targetTeacher.days || 'Mon – Sat');
      setMeetNote(editingClass.note || '');
    } else {
      setMeetUrl('');
      setMeetTopic('');
      setMeetDate(todayIso);
      setMeetStart('07:00');
      setMeetEnd('07:45');
      setMeetStatus('upcoming');
      setMeetDays(targetTeacher.days || 'Mon – Sat');
      setMeetNote('');
    }
    setGMeetFeedback(null);
    // Reset cleanly when switching teacher or selecting a meeting to edit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetTeacher.id, editingClassId]);

  useEffect(() => {
    setNoticeText(db.announcement?.text || '');
    setNextTestDate(db.announcement?.nextTestDate || '');
  }, [db.announcement]);

  useEffect(() => {
    if (editingResult) {
      setResTitle(editingResult.title || '');
      setResCycle(editingResult.cycleLabel || '');
      setResDate(editingResult.testDate || todayIso);
      setResTotal(editingResult.totalMarks || 50);
      setScoreRows(editingResult.entries.map((e) => ({ ...e })));
    } else {
      setResTitle('');
      setResCycle('');
      setResDate(todayIso);
      setResTotal(50);
      setScoreRows(
        targetTeacher.students.map((name) => ({ studentName: name, score: '', remark: '' }))
      );
    }
  }, [editingResult, targetTeacher.id, targetTeacher.students, todayIso]);

  useEffect(() => {
    if (editingNote) {
      setNoteCh(editingNote.chapterNumber || 1);
      setNoteDate(editingNote.date || todayIso);
      setNoteTitle(editingNote.title || '');
      setNoteCycle(editingNote.cycleLabel || '');
      setNoteResource(editingNote.resourceUrl || '');
      setNoteSummary(editingNote.summary || '');
      setNoteContent(editingNote.content || '');
      setNoteUrdu(editingNote.urduExample || '');
    } else {
      const nextCh = myNotes.length
        ? Math.max(...myNotes.map((n) => Number(n.chapterNumber) || 0)) + 1
        : 1;
      setNoteCh(nextCh);
      setNoteDate(todayIso);
      setNoteTitle('');
      setNoteCycle('');
      setNoteResource('');
      setNoteSummary('');
      setNoteContent('');
      setNoteUrdu('');
    }
  }, [editingNote, targetTeacher.id, myNotes.length, todayIso]);

  // Handlers
  const handleSaveGoogleClientId = () => {
    const clean = saveGoogleClientId(gClientDraft);
    setGClientId(clean);
    setGClientDraft(clean);
    if (clean) {
      setShowGSetup(false);
      setGMeetFeedback({
        type: 'success',
        message:
          lang === 'hi'
            ? 'Google Client ID सेव हो गया! अब "Auto-Generate Meet Link" दबाकर लिंक बनाएँ।'
            : 'Google Client ID saved! Click "Auto-Generate Meet Link" to create your first Meet.'
      });
      onToast(lang === 'hi' ? 'Client ID सेव हुआ!' : 'Google Client ID saved!', 'success');
    } else {
      setGMeetFeedback(null);
      onToast('Google Client ID cleared');
    }
  };

  const handleAutoGenerateMeet = async () => {
    if (!gClientId) {
      setShowGSetup(true);
      setGMeetFeedback({
        type: 'error',
        message:
          lang === 'hi'
            ? 'पहले नीचे अपना फ्री Google OAuth Client ID पेस्ट करके सेव करें।'
            : 'Please paste and save your free Google OAuth Client ID in Quick Setup below first.'
      });
      return;
    }

    setIsGeneratingMeet(true);
    setGMeetFeedback(null);
    try {
      const result = await createGoogleMeetEvent({
        clientId: gClientId,
        teacherName: targetTeacher.name,
        topic: meetTopic.trim() || 'Urdu Tajweed Class',
        date: meetDate || todayIso,
        startTime: meetStart,
        endTime: meetEnd,
        note: meetNote.trim()
      });

      setMeetUrl(result.meetUrl);

      setGMeetFeedback({
        type: 'success',
        message:
          lang === 'hi'
            ? `Google Meet लिंक ऊपर बॉक्स में भर गया है! अब नीचे "Publish Today's Class" दबाकर क्लासेस पेज पर पब्लिश करें।`
            : `Google Meet link generated and filled above! Now click "Publish Today's Class" below to publish.`,
        eventUrl: result.eventUrl
      });
      onToast(
        lang === 'hi'
          ? 'Meet लिंक बन गया — अब Publish दबाएँ!'
          : 'Meet link generated — click Publish!',
        'success'
      );
    } catch (err) {
      setGMeetFeedback({
        type: 'error',
        message: err?.message || 'Could not generate Google Meet link.'
      });
      onToast(lang === 'hi' ? 'Meet बनाने में दिक्कत आई' : 'Meet generation failed', 'error');
    } finally {
      setIsGeneratingMeet(false);
    }
  };

  const handleCopyOrigin = () => {
    const origin = window.location.origin;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(origin).then(
        () => onToast(`Copied: ${origin}`, 'success'),
        () => onToast(origin)
      );
    } else {
      onToast(origin);
    }
  };

  const handleMeetSubmit = (e) => {
    e.preventDefault();
    const safeUrl = sanitizeUrl(meetUrl);
    if (!safeUrl) {
      onToast('Please enter a valid Google Meet link.', 'error');
      return;
    }

    const payload = {
      id: editingClass ? editingClass.id : uid('c'),
      teacherId: targetTeacher.id,
      topic: meetTopic.trim(),
      meetUrl: safeUrl,
      date: meetDate || todayIso,
      startTime: meetStart,
      endTime: meetEnd,
      statusOverride: meetStatus,
      note: meetNote.trim(),
      updatedAt: getNowTimeLabel()
    };

    onUpdateDB((prev) => {
      const list = normalizeClasses(prev.classes);
      const nextClasses = editingClass
        ? list.map((c) => (c.id === editingClass.id ? payload : c))
        : [...list, payload];
      return {
        ...prev,
        teachers: prev.teachers.map((tc) =>
          tc.id === targetTeacher.id ? { ...tc, days: meetDays.trim() || tc.days } : tc
        ),
        classes: nextClasses
      };
    });

    if (onSetEditingClassId) onSetEditingClassId(null);
    onToast(
      editingClass
        ? lang === 'hi'
          ? 'क्लास अपडेट हो गई!'
          : 'Class updated!'
        : lang === 'hi'
          ? 'नई क्लास जोड़कर लाइव कर दी गई!'
          : 'New class scheduled & added!',
      'success'
    );
    onNavigate('classes', targetTeacher.id);
  };

  const handleDeleteMeeting = (cls) => {
    const ok = window.confirm(
      lang === 'hi'
        ? `क्या "${cls.topic}" (${cls.startTime}–${cls.endTime}) क्लास को हटाना है?`
        : `Delete "${cls.topic}" (${cls.startTime}–${cls.endTime})?`
    );
    if (!ok) return;
    onUpdateDB((prev) => ({
      ...prev,
      classes: normalizeClasses(prev.classes).filter((c) => c.id !== cls.id)
    }));
    if (editingClassId === cls.id && onSetEditingClassId) onSetEditingClassId(null);
    onToast(lang === 'hi' ? 'क्लास हटा दी गई' : 'Class deleted');
  };

  const handleNoticeSubmit = (e) => {
    e.preventDefault();
    onUpdateDB((prev) => ({
      ...prev,
      announcement: { text: noticeText.trim(), nextTestDate: nextTestDate.trim() }
    }));
    onToast(lang === 'hi' ? 'सूचना अपडेट हो गई!' : 'Notice updated!', 'success');
  };

  const handleResultSubmit = (e) => {
    e.preventDefault();
    const totalMarks = Number(resTotal) || 50;
    const entries = scoreRows
      .filter((r) => r.studentName.trim())
      .map((r) => ({
        studentName: r.studentName.trim(),
        score: Math.min(totalMarks, Math.max(0, Number(r.score) || 0)),
        remark: (r.remark || '').trim()
      }));

    const payload = {
      id: editingResult ? editingResult.id : uid('r'),
      teacherId: targetTeacher.id,
      title: resTitle.trim(),
      cycleLabel: resCycle.trim(),
      testDate: resDate,
      totalMarks,
      entries
    };

    onUpdateDB((prev) => ({
      ...prev,
      results: editingResult
        ? prev.results.map((r) => (r.id === editingResult.id ? payload : r))
        : [payload, ...prev.results]
    }));

    onSetEditingResultId(null);
    onToast(
      editingResult
        ? lang === 'hi'
          ? 'टेस्ट रिज़ल्ट अपडेट हुआ!'
          : 'Test result updated!'
        : lang === 'hi'
          ? 'नया रिज़ल्ट सबसे ऊपर पब्लिश हुआ!'
          : 'Published to top of Results!',
      'success'
    );
  };

  const handleNoteSubmit = (e) => {
    e.preventDefault();
    const payload = {
      id: editingNote ? editingNote.id : uid('n'),
      teacherId: targetTeacher.id,
      chapterNumber: Number(noteCh) || 1,
      date: noteDate,
      title: noteTitle.trim(),
      cycleLabel: noteCycle.trim(),
      resourceUrl: sanitizeUrl(noteResource),
      summary: noteSummary.trim(),
      content: noteContent.trim(),
      urduExample: noteUrdu.trim()
    };

    onUpdateDB((prev) => ({
      ...prev,
      notes: editingNote
        ? prev.notes.map((n) => (n.id === editingNote.id ? payload : n))
        : [payload, ...prev.notes]
    }));
    onSetEditingNoteId(null);
    onToast(
      editingNote
        ? lang === 'hi'
          ? 'नोट अपडेट हो गया!'
          : 'Note updated!'
        : lang === 'hi'
          ? 'नोट पब्लिश हो गया!'
          : 'Note published!',
      'success'
    );
  };

  const handleAddStudent = (e) => {
    e.preventDefault();
    const name = newStudentName.trim();
    if (!name) return;
    onUpdateDB((prev) => ({
      ...prev,
      teachers: prev.teachers.map((tc) =>
        tc.id === targetTeacher.id ? { ...tc, students: [...tc.students, name] } : tc
      )
    }));
    setNewStudentName('');
    onToast(`${name} added`, 'success');
  };

  const handleRemoveStudent = (idx) => {
    const removed = targetTeacher.students[idx];
    if (!window.confirm(`Remove ${removed} from ${targetTeacher.name}'s roster?`)) return;
    onUpdateDB((prev) => ({
      ...prev,
      teachers: prev.teachers.map((tc) =>
        tc.id === targetTeacher.id
          ? { ...tc, students: tc.students.filter((_, i) => i !== idx) }
          : tc
      )
    }));
    if (editingStudentIdx === idx) setEditingStudentIdx(null);
    onToast(`${removed} removed`);
  };

  const handleRenameStudent = (idx) => {
    const oldName = targetTeacher.students[idx];
    const clean = editingStudentDraft.trim();
    if (!clean || clean === oldName) {
      setEditingStudentIdx(null);
      return;
    }
    onUpdateDB((prev) => ({
      ...prev,
      teachers: prev.teachers.map((tc) =>
        tc.id === targetTeacher.id
          ? {
              ...tc,
              students: tc.students.map((st, i) => (i === idx ? clean : st))
            }
          : tc
      ),
      results: (prev.results || []).map((r) =>
        r.teacherId !== targetTeacher.id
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
    setEditingStudentIdx(null);
    setEditingStudentDraft('');
    onToast(lang === 'hi' ? `नाम अपडेट हुआ: ${clean}` : `Renamed to ${clean}`, 'success');
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `noor-tajweed-backup-${todayIso}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Backup JSON downloaded!', 'success');
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && Array.isArray(parsed.teachers) && parsed.classes) {
          onImportDB(parsed);
        } else {
          onToast('Invalid backup file format.', 'error');
        }
      } catch {
        onToast('Could not parse JSON file.', 'error');
      }
    };
    reader.readAsText(file);
  };

  return (
    <>
      <div className="dashboard-banner">
        <div>
          <h2>
            {lang === 'hi' ? 'टीचर डैशबोर्ड' : 'Teacher Dashboard'} — {targetTeacher.name}
          </h2>
          <p>
            {targetTeacher.batch} · {targetTeacher.students.length} {t('students_count')} ·{' '}
            {lang === 'hi' ? 'सिर्फ टीचर्स ही एडिट कर सकती हैं' : 'Only teachers can publish changes'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {currentTeacher.role === 'admin' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label htmlFor="adminTeacherSwitch" style={{ fontSize: '0.8rem', opacity: 0.9 }}>
                Managing:
              </label>
              <select
                id="adminTeacherSwitch"
                className="select-control"
                style={{
                  height: 36,
                  background: 'rgba(255,255,255,0.95)',
                  color: 'var(--text)',
                  border: 'none'
                }}
                value={targetTeacher.id}
                onChange={(e) => {
                  onChangeTargetTeacher(e.target.value);
                  onSetEditingResultId(null);
                  onSetEditingNoteId(null);
                }}
              >
                {db.teachers.map((tc) => (
                  <option key={tc.id} value={tc.id}>
                    {tc.name}
                    {tc.role === 'admin' ? ' (Head)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
          <button
            className="btn btn-outline btn-sm"
            onClick={onLogout}
            style={{
              background: 'rgba(255,255,255,0.14)',
              borderColor: 'rgba(255,255,255,0.35)',
              color: '#fff'
            }}
          >
            {t('logout')}
          </button>
        </div>
      </div>

      <div className="dash-tabs">
        {[
          ['meet', `1. ${lang === 'hi' ? 'Google Meet लिंक' : 'Daily Google Meet'}`],
          ['results', `2. ${lang === 'hi' ? '15-दिन टेस्ट रिज़ल्ट' : '15-Day Test Results'}`],
          ['notes', `3. ${lang === 'hi' ? 'चैप्टर नोट्स' : 'Chapter Notes'}`],
          ['students', `4. ${lang === 'hi' ? 'मेरे स्टूडेंट्स व बैकअप' : 'Students & Backup'}`],
          ...(currentTeacher.role === 'admin'
            ? [
                [
                  'teachers',
                  `5. ${lang === 'hi' ? `टीचर्स मैनेज (${db.teachers.length})` : `Manage Teachers (${db.teachers.length})`}`
                ]
              ]
            : [])
        ].map(([tabKey, label]) => (
          <button
            key={tabKey}
            className={`dash-tab ${dashTab === tabKey ? 'active' : ''}`}
            onClick={() => {
              onChangeTab(tabKey);
              onSetEditingResultId(null);
              onSetEditingNoteId(null);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {dashTab === 'meet' && (
        <>
          <div className="panel-card">
            <h3 className="panel-title">
              {lang === 'hi' ? 'रोज़ की Google Meet क्लास अपडेट करें' : "Publish Today's Google Meet Class"}
            </h3>
            <p className="panel-sub">
              {lang === 'hi'
                ? 'टॉपिक, तारीख व समय भरें → Google Meet Link पेस्ट करें या नीचे Auto-Generate दबाएँ → फिर Publish Today\'s Class दबाकर Classes पेज पर लाइव करें।'
                : 'Fill topic, date & time → paste a Meet link or click Auto-Generate below → click Publish Today\'s Class to open it live on the Classes page.'}
            </p>

            <form onSubmit={handleMeetSubmit}>
              <div className="form-grid">
                <div className="form-group full">
                  <label htmlFor="meetTopicInput">
                    {lang === 'hi' ? 'आज का टॉपिक / सबक *' : "Today's Lesson Topic *"}
                  </label>
                  <input
                    id="meetTopicInput"
                    type="text"
                    required
                    value={meetTopic}
                    onChange={(e) => setMeetTopic(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="meetDateInput">{lang === 'hi' ? 'क्लास तारीख *' : 'Class Date *'}</label>
                  <input
                    id="meetDateInput"
                    type="date"
                    required
                    value={meetDate}
                    onChange={(e) => setMeetDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="meetDaysInput">{lang === 'hi' ? 'क्लास के दिन' : 'Class Days'}</label>
                  <input
                    id="meetDaysInput"
                    type="text"
                    value={meetDays}
                    onChange={(e) => setMeetDays(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="meetStartInput">{lang === 'hi' ? 'शुरू समय *' : 'Start Time *'}</label>
                  <input
                    id="meetStartInput"
                    type="time"
                    required
                    value={meetStart}
                    onChange={(e) => setMeetStart(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="meetEndInput">{lang === 'hi' ? 'खत्म समय *' : 'End Time *'}</label>
                  <input
                    id="meetEndInput"
                    type="time"
                    required
                    value={meetEnd}
                    onChange={(e) => setMeetEnd(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="meetStatusInput">{lang === 'hi' ? 'क्लास स्टेटस' : 'Class Status'}</label>
                  <select
                    id="meetStatusInput"
                    value={meetStatus}
                    onChange={(e) => setMeetStatus(e.target.value)}
                  >
                    <option value="live">Live Now (Show red live badge)</option>
                    <option value="upcoming">Upcoming (Scheduled)</option>
                    <option value="completed">Ended (Class finished)</option>
                    <option value="auto">Auto (Based on clock time)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="meetNoteInput">
                    {lang === 'hi' ? 'स्टूडेंट्स के लिए छोटा संदेश' : 'Short Reminder (Optional)'}
                  </label>
                  <input
                    id="meetNoteInput"
                    type="text"
                    value={meetNote}
                    onChange={(e) => setMeetNote(e.target.value)}
                  />
                </div>
                <div className="form-group full">
                  <label htmlFor="meetUrlInput">
                    {lang === 'hi' ? 'Google Meet लिंक *' : 'Google Meet Link *'}
                  </label>
                  <input
                    id="meetUrlInput"
                    type="url"
                    required
                    placeholder="https://meet.google.com/abc-defg-hij"
                    value={meetUrl}
                    onChange={(e) => setMeetUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="gcal-auto-card" style={{ marginTop: 18 }}>
                <div className="gcal-auto-head">
                  <div>
                    <div className="gcal-title-row">
                      <Sparkles size={17} style={{ color: 'var(--emerald)' }} />
                      <strong>
                        {lang === 'hi'
                          ? 'ऑटो Google Meet जनरेटर (Google Calendar API — फ्री)'
                          : 'Auto-Generate Google Meet (Free via Google Calendar API)'}
                      </strong>
                      <span className={`gcal-status-pill ${gClientId ? 'ready' : 'setup'}`}>
                        {gClientId
                          ? hasActiveGoogleToken()
                            ? lang === 'hi'
                              ? 'कनेक्टेड'
                              : 'Connected'
                            : lang === 'hi'
                              ? 'तैयार (Ready)'
                              : 'Ready'
                          : lang === 'hi'
                            ? '1-बार सेटअप बाकी'
                            : '1-Time Setup Needed'}
                      </span>
                    </div>
                    <p className="gcal-desc">
                      {lang === 'hi'
                        ? 'यह सिर्फ नया असली Google Meet लिंक बनाकर ऊपर बॉक्स में भरता है — पेज रीडायरेक्ट या पब्लिश तभी होगा जब आप "Publish Today\'s Class" दबाएँगी।'
                        : 'Only generates a real Meet link and fills the Google Meet Link box above — it will stay on this page until you click "Publish Today\'s Class".'}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setShowGSetup((prev) => !prev)}
                  >
                    <Settings size={14} />{' '}
                    {lang === 'hi' ? 'Google सेटअप' : 'Google Setup'}
                  </button>
                </div>

                <div className="gcal-actions-row">
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ borderColor: 'var(--emerald)', color: 'var(--emerald-dark)' }}
                    disabled={isGeneratingMeet}
                    onClick={handleAutoGenerateMeet}
                  >
                    {isGeneratingMeet ? (
                      <>
                        <Loader2 size={16} className="spin-icon" />
                        <span>
                          {lang === 'hi' ? 'Google Meet बन रहा है...' : 'Creating Google Meet...'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={16} />
                        <span>
                          {lang === 'hi'
                            ? 'ऑटो Google Meet लिंक बनाएँ'
                            : 'Auto-Generate Meet Link'}
                        </span>
                      </>
                    )}
                  </button>

                  <a
                    className="btn btn-ghost btn-sm"
                    href="https://meet.google.com/new"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Video size={14} />{' '}
                    {lang === 'hi' ? 'मैनुअल meet.google.com/new' : 'Manual Fallback'}
                  </a>
                </div>

                {gMeetFeedback && (
                  <div className={`gcal-feedback ${gMeetFeedback.type}`}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {gMeetFeedback.type === 'success' && <CheckCircle2 size={15} />}
                      {gMeetFeedback.message}
                    </span>
                    {gMeetFeedback.eventUrl && (
                      <a
                        href={gMeetFeedback.eventUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        <ExternalLink size={13} /> Calendar Event
                      </a>
                    )}
                  </div>
                )}

                {showGSetup && (
                  <div className="gcal-setup-box">
                    <strong>
                      {lang === 'hi'
                        ? '1-बार का फ्री Google Cloud सेटअप (सिर्फ 2 मिनट, कोई कार्ड नहीं):'
                        : '1-Time Free Google Cloud Setup (2 min, no card required):'}
                    </strong>
                    <ol className="gcal-setup-steps">
                      <li>
                        Open{' '}
                        <a
                          href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: 'var(--emerald)', fontWeight: 700, textDecoration: 'underline' }}
                        >
                          Google Cloud Console
                        </a>{' '}
                        → create a project → click <strong>Enable</strong> on <strong>Google Calendar API</strong>.
                      </li>
                      <li>
                        Go to <strong>OAuth consent screen</strong> → pick <strong>External</strong> → add teachers&apos; Gmail addresses under <strong>Test users</strong> (free, up to 100 teachers!).
                      </li>
                      <li>
                        Go to <strong>Credentials → Create Credentials → OAuth client ID → Web application</strong>.
                      </li>
                      <li>
                        Add this exact origin under <strong>Authorized JavaScript origins</strong>, then paste the Client ID below:
                      </li>
                    </ol>

                    <div className="gcal-origin-row">
                      <span>Current Origin:</span>
                      <code>{window.location.origin}</code>
                      <button type="button" className="btn btn-outline btn-sm" onClick={handleCopyOrigin}>
                        <Copy size={13} /> Copy
                      </button>
                    </div>

                    {isEnvClientIdSet() ? (
                      <p style={{ margin: '6px 0 0', color: 'var(--emerald-dark)', fontWeight: 600 }}>
                        Loaded from <code>.env</code> (<code>VITE_GOOGLE_CLIENT_ID</code>).
                      </p>
                    ) : (
                      <div className="gcal-client-row">
                        <input
                          type="text"
                          placeholder="1234567890-xxxxx.apps.googleusercontent.com"
                          value={gClientDraft}
                          onChange={(e) => setGClientDraft(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleSaveGoogleClientId}
                        >
                          {lang === 'hi' ? 'Client ID सेव करें' : 'Save Client ID'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" type="submit">
                  {editingClass
                    ? lang === 'hi'
                      ? 'अपडेट सेव करें'
                      : 'Save Class Changes'
                    : lang === 'hi'
                      ? 'क्लास लिंक पब्लिश करें'
                      : "Publish Today's Class"}
                </button>
                {editingClass && (
                  <button
                    className="btn btn-outline"
                    type="button"
                    onClick={() => onSetEditingClassId && onSetEditingClassId(null)}
                  >
                    {lang === 'hi' ? 'कैंसल एडिट (नई बनाएँ)' : 'Cancel Edit'}
                  </button>
                )}
                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={() => onNavigate('classes', targetTeacher.id)}
                >
                  {lang === 'hi' ? 'स्टूडेंट व्यू देखें' : 'Preview on Classes Page'}
                </button>
              </div>
            </form>
          </div>

          <div className="panel-card">
            <h3 className="panel-title">
              {lang === 'hi'
                ? `आपकी शेड्यूल मीटिंग्स (${myClasses.length})`
                : `Your Scheduled Classes (${myClasses.length})`}
            </h3>
            <p className="panel-sub">
              {lang === 'hi'
                ? 'नई मीटिंग जोड़ने पर पुरानी मीटिंग्स डिलीट नहीं होतीं — सभी यहाँ और Classes पेज पर दिखती हैं।'
                : 'Scheduling a new meeting adds it alongside your existing ones without overwriting them.'}
            </p>
            <div style={{ marginTop: 12 }}>
              {myClasses.length ? (
                myClasses.map((cls) => (
                  <div key={cls.id} className="inline-item-card">
                    <div>
                      <strong>{cls.topic}</strong>
                      <small>
                        {formatDateDisplay(cls.date, lang)} · {cls.startTime} – {cls.endTime} ·{' '}
                        {cls.statusOverride === 'live'
                          ? 'Live Now'
                          : cls.statusOverride === 'completed'
                            ? 'Ended'
                            : 'Upcoming'}
                      </small>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          if (onSetEditingClassId) onSetEditingClassId(cls.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                      >
                        <PencilLine size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteMeeting(cls)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  {lang === 'hi'
                    ? 'अभी कोई मीटिंग शेड्यूल नहीं है। ऊपर से नई क्लास जोड़ें!'
                    : 'No classes scheduled yet. Use the form above to add one!'}
                </p>
              )}
            </div>
          </div>

          <div className="panel-card">
            <h3 className="panel-title">
              {lang === 'hi' ? 'महत्वपूर्ण सूचना बैनर' : 'Academy Notice Banner'}
            </h3>
            <p className="panel-sub">
              {lang === 'hi'
                ? 'अगले 15-दिन के टेस्ट की तारीख या छुट्टी की सूचना यहाँ से अपडेट करें।'
                : 'Share next test dates or holiday notices cleanly at the top.'}
            </p>
            <form onSubmit={handleNoticeSubmit}>
              <div className="form-grid">
                <div className="form-group full">
                  <label htmlFor="noticeTextInput">Notice Message</label>
                  <input
                    id="noticeTextInput"
                    type="text"
                    value={noticeText}
                    onChange={(e) => setNoticeText(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="nextTestInput">Next 15-Day Test Date</label>
                  <input
                    id="nextTestInput"
                    type="text"
                    value={nextTestDate}
                    onChange={(e) => setNextTestDate(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ marginTop: 14 }}>
                <button className="btn btn-gold" type="submit">
                  {lang === 'hi' ? 'सूचना सेव करें' : 'Update Notice'}
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      {dashTab === 'results' && (
        <>
          <div className="panel-card">
            <h3 className="panel-title">
              {editingResult
                ? lang === 'hi'
                  ? 'टेस्ट रिज़ल्ट एडिट करें'
                  : 'Edit Test Result'
                : lang === 'hi'
                  ? 'नया 15-दिन टेस्ट रिज़ल्ट डालें'
                  : 'Post New 15-Day Test Result'}
            </h3>
            <p className="panel-sub">
              {lang === 'hi'
                ? 'नया रिज़ल्ट अपने-आप सबसे ऊपर दिखेगा और पुराने रिज़ल्ट नीचे चले जाएँगे।'
                : 'Newest tests automatically appear at the top; previous tests shift below.'}
            </p>

            <form onSubmit={handleResultSubmit}>
              <div className="form-grid">
                <div className="form-group full">
                  <label htmlFor="resTitleInput">Test Title *</label>
                  <input
                    id="resTitleInput"
                    type="text"
                    required
                    placeholder="e.g., 15-Day Test #4 — Rules of Waqf"
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="resCycleInput">15-Day Period Covered *</label>
                  <input
                    id="resCycleInput"
                    type="text"
                    required
                    placeholder="e.g., 29 Dec – 12 Jan 2027"
                    value={resCycle}
                    onChange={(e) => setResCycle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="resDateInput">Test Date *</label>
                  <input
                    id="resDateInput"
                    type="date"
                    required
                    value={resDate}
                    onChange={(e) => setResDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="resTotalInput">Total Marks *</label>
                  <input
                    id="resTotalInput"
                    type="number"
                    min="1"
                    max="500"
                    required
                    value={resTotal}
                    onChange={(e) => setResTotal(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ marginTop: 18 }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 700, display: 'block', marginBottom: 4 }}>
                  Student Scores & Remarks
                </label>
                <div className="student-score-rows">
                  {scoreRows.map((row, i) => {
                    const hasVal = row.score !== '';
                    const g = hasVal ? getGradeInfo(row.score, Number(resTotal) || 50, t) : null;
                    return (
                      <div key={i} className="student-score-row">
                        <input
                          type="text"
                          required
                          value={row.studentName}
                          onChange={(e) =>
                            setScoreRows((prev) =>
                              prev.map((r, idx) =>
                                idx === i ? { ...r, studentName: e.target.value } : r
                              )
                            )
                          }
                        />
                        <input
                          type="number"
                          min="0"
                          max="500"
                          required
                          placeholder="Score"
                          value={row.score}
                          onChange={(e) =>
                            setScoreRows((prev) =>
                              prev.map((r, idx) => (idx === i ? { ...r, score: e.target.value } : r))
                            )
                          }
                        />
                        <span
                          className={`grade-badge ${g ? g.cls : ''}`}
                          style={{ justifyContent: 'center' }}
                        >
                          {g ? `${g.pct}%` : '—'}
                        </span>
                        <input
                          type="text"
                          className="score-remark-input"
                          placeholder="Short remark (optional)"
                          value={row.remark || ''}
                          onChange={(e) =>
                            setScoreRows((prev) =>
                              prev.map((r, idx) =>
                                idx === i ? { ...r, remark: e.target.value } : r
                              )
                            )
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" type="submit">
                  {editingResult ? 'Save Changes' : 'Publish Result to Top'}
                </button>
                {editingResult && (
                  <button
                    className="btn btn-outline"
                    type="button"
                    onClick={() => onSetEditingResultId(null)}
                  >
                    Cancel
                  </button>
                )}
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => onNavigate('results', targetTeacher.id)}
                >
                  View Results Page
                </button>
              </div>
            </form>
          </div>

          <div className="panel-card">
            <h3 className="panel-title">Your Published Tests ({myTests.length})</h3>
            <div style={{ marginTop: 12 }}>
              {myTests.map((r, idx) => (
                <div key={r.id} className="inline-item-card">
                  <div>
                    <strong>
                      {idx === 0 ? '★ ' : ''}
                      {r.title}
                    </strong>
                    <small>
                      {r.cycleLabel} · {formatDateDisplay(r.testDate, lang)} · {r.entries.length}{' '}
                      students
                    </small>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        onSetEditingResultId(r.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <PencilLine size={14} /> Edit
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        if (window.confirm('Delete this test result?')) {
                          onUpdateDB((prev) => ({
                            ...prev,
                            results: prev.results.filter((x) => x.id !== r.id)
                          }));
                          onToast('Deleted');
                        }
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {dashTab === 'notes' && (
        <>
          <div className="panel-card">
            <h3 className="panel-title">
              {editingNote ? 'Edit Chapter Note' : 'Add New Chapter Note'}
            </h3>
            <p className="panel-sub">
              Share structured lesson notes, Urdu/Arabic examples, and optional PDF/Drive links.
            </p>
            <form onSubmit={handleNoteSubmit}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="noteChInput">Chapter Number *</label>
                  <input
                    id="noteChInput"
                    type="number"
                    min="1"
                    required
                    value={noteCh}
                    onChange={(e) => setNoteCh(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="noteDateInput">Date *</label>
                  <input
                    id="noteDateInput"
                    type="date"
                    required
                    value={noteDate}
                    onChange={(e) => setNoteDate(e.target.value)}
                  />
                </div>
                <div className="form-group full">
                  <label htmlFor="noteTitleInput">Note Title *</label>
                  <input
                    id="noteTitleInput"
                    type="text"
                    required
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="noteCycleInput">15-Day Cycle Label</label>
                  <input
                    id="noteCycleInput"
                    type="text"
                    value={noteCycle}
                    onChange={(e) => setNoteCycle(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="noteResourceInput">Optional PDF / Drive Link</label>
                  <input
                    id="noteResourceInput"
                    type="url"
                    value={noteResource}
                    onChange={(e) => setNoteResource(e.target.value)}
                  />
                </div>
                <div className="form-group full">
                  <label htmlFor="noteSummaryInput">Short Summary</label>
                  <input
                    id="noteSummaryInput"
                    type="text"
                    value={noteSummary}
                    onChange={(e) => setNoteSummary(e.target.value)}
                  />
                </div>
                <div className="form-group full">
                  <label htmlFor="noteContentInput">Full Lesson Notes *</label>
                  <textarea
                    id="noteContentInput"
                    required
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                  />
                </div>
                <div className="form-group full">
                  <label htmlFor="noteUrduInput">Urdu / Arabic Tajweed Example (RTL)</label>
                  <input
                    id="noteUrduInput"
                    className="urdu-text"
                    dir="rtl"
                    type="text"
                    placeholder="مثالیں یہاں لکھیں..."
                    value={noteUrdu}
                    onChange={(e) => setNoteUrdu(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" type="submit">
                  {editingNote ? 'Save Changes' : 'Publish Note'}
                </button>
                {editingNote && (
                  <button
                    className="btn btn-outline"
                    type="button"
                    onClick={() => onSetEditingNoteId(null)}
                  >
                    Cancel
                  </button>
                )}
                <button
                  className="btn btn-ghost"
                  type="button"
                  onClick={() => onNavigate('notes', targetTeacher.id)}
                >
                  View Notes Page
                </button>
              </div>
            </form>
          </div>

          <div className="panel-card">
            <h3 className="panel-title">Your Chapter Notes ({myNotes.length})</h3>
            <div style={{ marginTop: 12 }}>
              {myNotes.map((n) => (
                <div key={n.id} className="inline-item-card">
                  <div>
                    <strong>
                      Ch. {n.chapterNumber}: {n.title}
                    </strong>
                    <small>
                      {n.cycleLabel || ''} · {formatDateDisplay(n.date, lang)}
                    </small>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        onSetEditingNoteId(n.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      <PencilLine size={14} /> Edit
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        if (window.confirm('Delete this chapter note?')) {
                          onUpdateDB((prev) => ({
                            ...prev,
                            notes: prev.notes.filter((x) => x.id !== n.id)
                          }));
                          onToast('Note deleted');
                        }
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {dashTab === 'students' && (
        <>
          <div className="panel-card">
            <h3 className="panel-title">Manage Student Roster ({targetTeacher.students.length})</h3>
            <p className="panel-sub">
              These students auto-populate whenever you post a new 15-day test result.
            </p>
            <form
              onSubmit={handleAddStudent}
              style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}
            >
              <input
                type="text"
                required
                placeholder="New student full name"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: 200,
                  padding: '10px 12px',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg)'
                }}
              />
              <button className="btn btn-primary" type="submit">
                <Plus size={15} /> Add Student
              </button>
            </form>

            <div className="student-chip-list">
              {targetTeacher.students.map((st, idx) => {
                const isEditingSt = editingStudentIdx === idx;
                return (
                  <div key={`${st}-${idx}`} className="student-manage-row" style={{ flexWrap: 'wrap' }}>
                    {isEditingSt ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingStudentDraft}
                        onChange={(e) => setEditingStudentDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleRenameStudent(idx);
                          } else if (e.key === 'Escape') {
                            setEditingStudentIdx(null);
                          }
                        }}
                        style={{
                          flex: '1 1 180px',
                          padding: '7px 10px',
                          border: '1px solid var(--emerald)',
                          borderRadius: 7,
                          background: 'var(--surface)'
                        }}
                      />
                    ) : (
                      <strong>
                        {idx + 1}. {st}
                      </strong>
                    )}
                    <div style={{ display: 'flex', gap: 6 }}>
                      {isEditingSt ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleRenameStudent(idx)}
                          >
                            <Check size={14} /> {lang === 'hi' ? 'सेव' : 'Save'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setEditingStudentIdx(null)}
                          >
                            <X size={14} />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setEditingStudentIdx(idx);
                              setEditingStudentDraft(st);
                            }}
                          >
                            <PencilLine size={14} /> {lang === 'hi' ? 'नाम बदलें' : 'Edit'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleRemoveStudent(idx)}
                          >
                            <Trash2 size={14} /> {lang === 'hi' ? 'हटाएँ' : 'Remove'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel-card">
            <h3 className="panel-title">Data Backup & Restore</h3>
            <p className="panel-sub">
              Updates save locally in your browser. Export a JSON backup anytime.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn btn-outline" onClick={handleExportJSON}>
                <Download size={14} /> Export Backup JSON
              </button>
              <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
                Import Backup JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={handleImportFile}
                />
              </label>
              <button className="btn btn-danger" onClick={onResetDemo}>
                Reset Demo Data
              </button>
            </div>
          </div>
        </>
      )}

      {dashTab === 'teachers' && currentTeacher.role === 'admin' && (
        <>
          <div className="panel-card">
            <h3 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <UserPlus size={19} style={{ color: 'var(--emerald)' }} />
              <span>{lang === 'hi' ? 'नई टीचर जोड़ें' : 'Add New Teacher'}</span>
            </h3>
            <p className="panel-sub">
              {lang === 'hi'
                ? 'सिर्फ हेड टीचर ही नई टीचर्स जोड़ या हटा सकती हैं। जुड़ते ही वे अपने PIN से लॉगिन कर सकती हैं।'
                : 'Only the Head Teacher can add or remove staff. New teachers can immediately log in with their PIN.'}
            </p>

            <form onSubmit={handleAddTeacher}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="newTeacherNameInput">
                    {lang === 'hi' ? 'टीचर का पूरा नाम *' : 'Teacher Full Name *'}
                  </label>
                  <input
                    id="newTeacherNameInput"
                    type="text"
                    required
                    placeholder="e.g., Ustaza Sana Mirza"
                    value={newTeacherName}
                    onChange={(e) => setNewTeacherName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="newTeacherPinInput">
                    {lang === 'hi' ? 'लॉगिन PIN (4+ अंक) *' : 'Login PIN (4+ digits) *'}
                  </label>
                  <input
                    id="newTeacherPinInput"
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="e.g., 4321"
                    value={newTeacherPin}
                    onChange={(e) => setNewTeacherPin(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="newTeacherBatchInput">
                    {lang === 'hi' ? 'बैच नाम' : 'Batch Label'}
                  </label>
                  <input
                    id="newTeacherBatchInput"
                    type="text"
                    placeholder="e.g., Evening Batch K"
                    value={newTeacherBatch}
                    onChange={(e) => setNewTeacherBatch(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="newTeacherSpecialtyInput">
                    {lang === 'hi' ? 'विषय / विशेषज्ञता' : 'Specialty'}
                  </label>
                  <input
                    id="newTeacherSpecialtyInput"
                    type="text"
                    placeholder="e.g., Noorani Qaida & Makharij"
                    value={newTeacherSpecialty}
                    onChange={(e) => setNewTeacherSpecialty(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="newTeacherStartInput">
                    {lang === 'hi' ? 'शुरू समय' : 'Default Start Time'}
                  </label>
                  <input
                    id="newTeacherStartInput"
                    type="time"
                    value={newTeacherStart}
                    onChange={(e) => setNewTeacherStart(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="newTeacherEndInput">
                    {lang === 'hi' ? 'खत्म समय' : 'Default End Time'}
                  </label>
                  <input
                    id="newTeacherEndInput"
                    type="time"
                    value={newTeacherEnd}
                    onChange={(e) => setNewTeacherEnd(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="newTeacherDaysInput">
                    {lang === 'hi' ? 'क्लास के दिन' : 'Class Days'}
                  </label>
                  <input
                    id="newTeacherDaysInput"
                    type="text"
                    value={newTeacherDays}
                    onChange={(e) => setNewTeacherDays(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>{lang === 'hi' ? 'अवतार रंग' : 'Avatar Color'}</label>
                  <div className="swatch-row">
                    {TEACHER_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`color-swatch ${newTeacherColor === hex ? 'selected' : ''}`}
                        style={{ background: hex }}
                        onClick={() => setNewTeacherColor(hex)}
                        aria-label={`Select color ${hex}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 18 }}>
                <button className="btn btn-primary" type="submit">
                  <UserPlus size={15} /> {lang === 'hi' ? 'टीचर जोड़ें' : 'Add Teacher'}
                </button>
              </div>
            </form>
          </div>

          <div className="panel-card">
            <h3 className="panel-title">
              {lang === 'hi'
                ? `सभी टीचर्स (${db.teachers.length})`
                : `Academy Teachers (${db.teachers.length})`}
            </h3>
            <p className="panel-sub">
              {lang === 'hi'
                ? 'यहाँ से किसी भी टीचर का PIN बदलें या टीचर को हटाएँ। हेड टीचर का अकाउंट सुरक्षित रहता है।'
                : 'Reset any teacher PIN or remove a teacher. The Head Teacher account is protected.'}
            </p>

            <div className="teacher-manage-list">
              {db.teachers.map((tc) => {
                const isProtected = tc.role === 'admin' || tc.id === currentTeacher.id;
                const testCount = db.results.filter((r) => r.teacherId === tc.id).length;
                const noteCount = db.notes.filter((n) => n.teacherId === tc.id).length;

                return (
                  <div key={tc.id} className="teacher-manage-card">
                    <div className="teacher-identity" style={{ flex: '1 1 230px' }}>
                      <div className="avatar" style={{ background: tc.color }}>
                        {tc.initials}
                      </div>
                      <div className="teacher-identity-text">
                        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {tc.name}
                          {tc.role === 'admin' && (
                            <span className="latest-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <ShieldCheck size={11} /> Head
                            </span>
                          )}
                        </strong>
                        <span className="teacher-batch">
                          {tc.batch} · {tc.students.length} students · {testCount} tests · {noteCount} notes
                        </span>
                        <span className="teacher-pin-chip">
                          <KeyRound size={11} /> PIN: <code>{tc.pin}</code>
                        </span>
                      </div>
                    </div>

                    <div className="teacher-manage-controls">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder={lang === 'hi' ? 'नया PIN' : 'New PIN'}
                        className="pin-inline-input"
                        value={pinDrafts[tc.id] || ''}
                        onChange={(e) =>
                          setPinDrafts((prev) => ({ ...prev, [tc.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleUpdateTeacherPin(tc)}
                      >
                        {lang === 'hi' ? 'PIN बदलें' : 'Update PIN'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={isProtected}
                        title={
                          isProtected
                            ? 'Head Teacher cannot be removed'
                            : `Remove ${tc.name}`
                        }
                        onClick={() => handleRemoveTeacher(tc)}
                      >
                        <Trash2 size={14} /> {lang === 'hi' ? 'हटाएँ' : 'Remove'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
}
