export function TeacherChips({ teachers, selectedTeacherId, onSelectTeacher, t }) {
  return (
    <div className="teacher-chip-strip" role="tablist" aria-label="Filter by teacher">
      <button
        className={`teacher-chip ${selectedTeacherId === 'all' ? 'active' : ''}`}
        onClick={() => onSelectTeacher('all')}
      >
        {t('all_teachers')}
      </button>
      {teachers.map((tc) => {
        const short = tc.name.replace(/^Ustaza\s+/i, '');
        const isSelected = selectedTeacherId === tc.id;
        return (
          <button
            key={tc.id}
            className={`teacher-chip ${isSelected ? 'active' : ''}`}
            onClick={() => onSelectTeacher(tc.id)}
          >
            {isSelected && <span className="chip-pin-dot" />}
            {short}
          </button>
        );
      })}
    </div>
  );
}
