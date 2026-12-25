'use client';

import React, {useMemo, useState} from 'react';
import {
  Award,
  BookOpenCheck,
  Check,
  Edit3,
  ListChecks,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {Student, SubjectConfig, TutorStoreData} from '@/types/tutor';
import {
  calculateGrade,
  computeStudentExamSummary,
  formatDateReadable,
  getDefaultRemark,
  getTodayDateKey,
  PRESET_SUBJECTS,
} from '@/lib/tutor-utils';

interface MarksViewProps {
  data: TutorStoreData;
  onCreateExam: (input: {title: string; date: string; term: string}) => string;
  onDeleteExam: (examId: string) => void;
  onSaveStudentMarks: (
    examId: string,
    studentId: string,
    entries: Array<{
      subjectId: string;
      subjectName: string;
      obtainedMarks: number;
      maxMarks: number;
    }>,
    remark?: string
  ) => void;
  onSaveBulkSubjectMarks: (
    examId: string,
    subjectName: string,
    entries: Array<{
      studentId: string;
      obtainedMarks: number;
      maxMarks: number;
    }>
  ) => void;
  onAddSubjectToStudent: (
    studentId: string,
    name: string,
    maxMarks: number
  ) => SubjectConfig | null;
  onOpenResultCard: (student: Student, examId: string) => void;
}

export function MarksView({
  data,
  onCreateExam,
  onDeleteExam,
  onSaveStudentMarks,
  onSaveBulkSubjectMarks,
  onAddSubjectToStudent,
  onOpenResultCard,
}: MarksViewProps) {
  const [mode, setMode] = useState<'bulk' | 'cards'>('bulk');
  const [selectedExamId, setSelectedExamId] = useState(
    data.exams[data.exams.length - 1]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [customSubjectInput, setCustomSubjectInput] = useState('');
  const [defaultMaxMarks, setDefaultMaxMarks] = useState('100');
  const [onlyEnrolledInSubject, setOnlyEnrolledInSubject] = useState(false);

  // Draft map keyed by `${examId}::${subjectLower}::${studentId}`
  const [draftBulkInputs, setDraftBulkInputs] = useState<
    Record<string, {obtained: string; max: string}>
  >({});
  const [bulkSavedMsg, setBulkSavedMsg] = useState('');

  // Individual student editor fallback (in Result Cards view)
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [showNewExamForm, setShowNewExamForm] = useState(false);
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamDate, setNewExamDate] = useState(getTodayDateKey());
  const [newExamTerm, setNewExamTerm] = useState('Term I');

  const [draftEntries, setDraftEntries] = useState<
    Array<{
      subjectId: string;
      subjectName: string;
      obtainedMarks: string;
      maxMarks: string;
    }>
  >([]);
  const [draftRemark, setDraftRemark] = useState('');
  const [quickSubjectName, setQuickSubjectName] = useState('');
  const [quickSubjectMax, setQuickSubjectMax] = useState('100');
  const [savedBannerId, setSavedBannerId] = useState<string | null>(null);

  const activeExam =
    data.exams.find((e) => e.id === selectedExamId) ||
    data.exams[data.exams.length - 1];

  const allActiveStudents = useMemo(
    () => data.students.filter((s) => s.active),
    [data.students]
  );

  // Unique classes across active students
  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of allActiveStudents) {
      if (s.studentClass) set.add(s.studentClass);
    }
    return Array.from(set).sort();
  }, [allActiveStudents]);

  // Unique subjects across students (filtered by selected class if chosen)
  const availableSubjects = useMemo(() => {
    const relevantStudents =
      classFilter === 'all'
        ? allActiveStudents
        : allActiveStudents.filter((s) => s.studentClass === classFilter);
    const seen = new Map<string, string>();
    for (const s of relevantStudents) {
      for (const sub of s.subjects) {
        const key = sub.name.trim().toLowerCase();
        if (key && !seen.has(key)) {
          seen.set(key, sub.name.trim());
        }
      }
    }
    if (seen.size === 0) {
      for (const preset of PRESET_SUBJECTS.slice(0, 6)) {
        seen.set(preset.toLowerCase(), preset);
      }
    }
    return Array.from(seen.values());
  }, [allActiveStudents, classFilter]);

  const activeSubjectName = useMemo(() => {
    if (
      selectedSubject &&
      availableSubjects.some(
        (s) => s.toLowerCase() === selectedSubject.toLowerCase()
      )
    ) {
      return selectedSubject;
    }
    if (selectedSubject) return selectedSubject;
    return availableSubjects[0] || 'Mathematics';
  }, [selectedSubject, availableSubjects]);

  // Filtered students for both Bulk List and Result Cards views
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allActiveStudents.filter((s) => {
      if (classFilter !== 'all' && s.studentClass !== classFilter) return false;
      if (
        mode === 'bulk' &&
        onlyEnrolledInSubject &&
        !s.subjects.some(
          (sub) =>
            sub.name.toLowerCase() === activeSubjectName.toLowerCase()
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.studentClass.toLowerCase().includes(q)
      );
    });
  }, [
    allActiveStudents,
    classFilter,
    mode,
    onlyEnrolledInSubject,
    activeSubjectName,
    searchQuery,
  ]);

  const makeDraftKey = (studentId: string) =>
    `${activeExam?.id || ''}::${activeSubjectName.toLowerCase()}::${studentId}`;

  const getRowValues = (student: Student) => {
    const key = makeDraftKey(student.id);
    const draft = draftBulkInputs[key];

    const enrolledSub = student.subjects.find(
      (sub) => sub.name.toLowerCase() === activeSubjectName.toLowerCase()
    );
    const existingMark = activeExam
      ? data.marks.find(
          (m) =>
            m.examId === activeExam.id &&
            m.studentId === student.id &&
            (m.subjectName.toLowerCase() === activeSubjectName.toLowerCase() ||
              (enrolledSub && m.subjectId === enrolledSub.id))
        )
      : undefined;

    const obtained =
      draft?.obtained !== undefined
        ? draft.obtained
        : existingMark !== undefined
          ? String(existingMark.obtainedMarks)
          : '';
    const max =
      draft?.max !== undefined
        ? draft.max
        : existingMark !== undefined
          ? String(existingMark.maxMarks)
          : enrolledSub
            ? String(enrolledSub.maxMarks)
            : defaultMaxMarks || '100';

    return {
      obtained,
      max,
      isEnrolled: Boolean(enrolledSub),
      hasSavedMark: existingMark !== undefined,
      isDirty: draft !== undefined,
    };
  };

  const handleBulkInputChange = (
    student: Student,
    field: 'obtained' | 'max',
    value: string
  ) => {
    const key = makeDraftKey(student.id);
    const current = getRowValues(student);
    setDraftBulkInputs((prev) => ({
      ...prev,
      [key]: {
        obtained: field === 'obtained' ? value : current.obtained,
        max: field === 'max' ? value : current.max,
      },
    }));
    setBulkSavedMsg('');
  };

  const handleApplyMaxToClassList = () => {
    const parsedMax = Math.max(1, Number(defaultMaxMarks) || 100);
    setDraftBulkInputs((prev) => {
      const next = {...prev};
      for (const student of filteredStudents) {
        const key = makeDraftKey(student.id);
        const current = getRowValues(student);
        next[key] = {
          obtained: current.obtained,
          max: String(parsedMax),
        };
      }
      return next;
    });
  };

  const handleSaveAllBulkMarks = () => {
    if (!activeExam || !activeSubjectName.trim()) return;

    const toSave: Array<{
      studentId: string;
      obtainedMarks: number;
      maxMarks: number;
    }> = [];

    const keysToClear: string[] = [];

    for (const student of filteredStudents) {
      const val = getRowValues(student);
      if (val.obtained.trim() === '') continue;
      const maxNum = Math.max(1, Number(val.max) || 100);
      const obtNum = Math.max(0, Math.min(maxNum, Number(val.obtained) || 0));
      toSave.push({
        studentId: student.id,
        obtainedMarks: obtNum,
        maxMarks: maxNum,
      });
      keysToClear.push(makeDraftKey(student.id));
    }

    if (toSave.length === 0) {
      setBulkSavedMsg('Enter marks for at least one student before saving.');
      return;
    }

    onSaveBulkSubjectMarks(activeExam.id, activeSubjectName, toSave);

    setDraftBulkInputs((prev) => {
      const next = {...prev};
      for (const k of keysToClear) delete next[k];
      return next;
    });

    setBulkSavedMsg(
      `Saved ${activeSubjectName} marks for ${toSave.length} student${
        toSave.length === 1 ? '' : 's'
      } — Result cards updated automatically.`
    );
  };

  const handleAddCustomSubjectChip = () => {
    const clean = customSubjectInput.trim();
    if (!clean) return;
    setSelectedSubject(clean);
    setCustomSubjectInput('');
    setBulkSavedMsg('');
  };

  const startEditingStudent = (student: Student) => {
    if (!activeExam) return;
    const summary = computeStudentExamSummary(
      student,
      activeExam.id,
      data.marks,
      data.settings.passingPercentage
    );
    const existingRemark =
      data.remarks.find(
        (r) => r.examId === activeExam.id && r.studentId === student.id
      )?.remark || '';

    setDraftEntries(
      summary.rows.map((r) => ({
        subjectId: r.subjectId,
        subjectName: r.subjectName,
        obtainedMarks: String(r.obtainedMarks),
        maxMarks: String(r.maxMarks),
      }))
    );
    setDraftRemark(existingRemark);
    setQuickSubjectName('');
    setQuickSubjectMax('100');
    setEditingStudentId(student.id);
  };

  const handleAddQuickSubject = (studentId: string) => {
    const clean = quickSubjectName.trim();
    if (!clean) return;
    const maxVal = Math.max(1, Number(quickSubjectMax) || 100);
    const added = onAddSubjectToStudent(studentId, clean, maxVal);
    if (added) {
      setDraftEntries((prev) => [
        ...prev,
        {
          subjectId: added.id,
          subjectName: added.name,
          obtainedMarks: '0',
          maxMarks: String(added.maxMarks),
        },
      ]);
      setQuickSubjectName('');
      setQuickSubjectMax('100');
    }
  };

  const handleSaveMarks = (studentId: string) => {
    if (!activeExam) return;
    const parsed = draftEntries.map((d) => {
      const max = Math.max(1, Number(d.maxMarks) || 100);
      const obt = Math.max(0, Math.min(max, Number(d.obtainedMarks) || 0));
      return {
        subjectId: d.subjectId,
        subjectName: d.subjectName,
        obtainedMarks: obt,
        maxMarks: max,
      };
    });

    const totalObt = parsed.reduce((a, b) => a + b.obtainedMarks, 0);
    const totalMax = parsed.reduce((a, b) => a + b.maxMarks, 0);
    const pct = totalMax > 0 ? (totalObt / totalMax) * 100 : 0;
    const finalRemark =
      draftRemark.trim() ||
      getDefaultRemark(pct, data.settings.passingPercentage);

    onSaveStudentMarks(activeExam.id, studentId, parsed, finalRemark);
    setEditingStudentId(null);
    setSavedBannerId(studentId);
    setTimeout(() => setSavedBannerId(null), 2000);
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamTitle.trim()) return;
    const id = onCreateExam({
      title: newExamTitle.trim(),
      date: newExamDate,
      term: newExamTerm.trim() || 'Term I',
    });
    setSelectedExamId(id);
    setNewExamTitle('');
    setShowNewExamForm(false);
  };

  const draftTotals = useMemo(() => {
    const obtained = draftEntries.reduce(
      (sum, d) => sum + Math.max(0, Number(d.obtainedMarks) || 0),
      0
    );
    const max = draftEntries.reduce(
      (sum, d) => sum + Math.max(1, Number(d.maxMarks) || 100),
      0
    );
    const pct = max > 0 ? (obtained / max) * 100 : 0;
    const grade = calculateGrade(pct, data.settings.passingPercentage);
    return {obtained, max, pct, grade};
  }, [draftEntries, data.settings.passingPercentage]);

  return (
    <div className="space-y-5">
      {/* Top Action Bar: Exam Selector + Add Marks Button + Mode Switch */}
      <div className="lux-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 flex-1">
            <div className="flex-1 max-w-md">
              <label
                htmlFor="exam-selector"
                className="block text-xs text-stone-400 mb-1"
              >
                Active Exam / Test
              </label>
              <select
                id="exam-selector"
                value={activeExam?.id || ''}
                onChange={(e) => {
                  setSelectedExamId(e.target.value);
                  setEditingStudentId(null);
                  setBulkSavedMsg('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm font-medium text-stone-100"
              >
                {data.exams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.title} ({formatDateReadable(exam.date)})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode('bulk');
                  setBulkSavedMsg('');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl lux-btn-primary text-xs sm:text-sm font-semibold text-[#120F08] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ListChecks className="w-4 h-4" />
                <span>Add Marks</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNewExamForm((v) => !v)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs sm:text-sm font-medium text-stone-200 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>New Exam</span>
              </button>

              {data.exams.length > 1 && activeExam && (
                <button
                  type="button"
                  onClick={() => onDeleteExam(activeExam.id)}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-[#141419] hover:bg-rose-950/60 border border-[#C8A24A]/20 hover:border-rose-500/40 text-stone-400 hover:text-rose-400 transition-colors"
                  title="Delete selected exam"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 p-1 bg-[#0C0C0F] border border-[#C8A24A]/20 rounded-xl self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setMode('bulk')}
              className={`px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                mode === 'bulk'
                  ? 'lux-btn-primary text-[#120F08] font-semibold'
                  : 'font-medium text-stone-400 hover:text-stone-100'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>Add Marks (One List)</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('cards')}
              className={`px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                mode === 'cards'
                  ? 'lux-btn-primary text-[#120F08] font-semibold'
                  : 'font-medium text-stone-400 hover:text-stone-100'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Result Cards</span>
            </button>
          </div>
        </div>
      </div>

      {/* Create New Exam Inline Panel */}
      {showNewExamForm && (
        <form
          onSubmit={handleCreateExam}
          className="lux-card border-[#C8A24A]/40 rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-300 mb-1">
              Exam / Test Title *
            </label>
            <input
              type="text"
              required
              value={newExamTitle}
              onChange={(e) => setNewExamTitle(e.target.value)}
              placeholder="e.g. Monthly Test — December 2026"
              className="w-full px-3.5 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1">
              Exam Date
            </label>
            <input
              type="date"
              value={newExamDate}
              onChange={(e) => setNewExamDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-4 rounded-xl lux-btn-primary text-sm font-semibold text-[#120F08]"
            >
              Create Exam
            </button>
            <button
              type="button"
              onClick={() => setShowNewExamForm(false)}
              className="p-2 rounded-xl bg-[#141419] border border-[#C8A24A]/20 text-stone-300"
              aria-label="Cancel new exam"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* Empty Students State */}
      {allActiveStudents.length === 0 ? (
        <div className="lux-card rounded-2xl p-10 text-center">
          <BookOpenCheck className="w-8 h-8 text-[#DFC070] mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-100">No students enrolled</p>
          <p className="text-xs text-stone-400 mt-1">
            Enroll students with subjects first to enter their marks and generate Classical Result Cards.
          </p>
        </div>
      ) : mode === 'bulk' ? (
        /* BULK SUBJECT + CLASS MARKS ENTRY LIST */
        <div className="lux-card rounded-2xl overflow-hidden">
          {/* Top of List: Subjects + Class Filter */}
          <div className="p-4 sm:p-5 border-b border-[#C8A24A]/15 space-y-4 bg-[#0B0B0E]/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-stone-100">
                  1. Choose Subject &amp; Class
                </h2>
                <p className="text-xs text-stone-400">
                  Enter marks for every student in one list — saved marks update all Classical Result Cards automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSaveAllBulkMarks}
                className="min-h-[42px] px-4 py-2 rounded-xl lux-btn-primary text-xs sm:text-sm font-semibold text-[#120F08] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Save className="w-4 h-4" />
                <span>Save All Marks</span>
              </button>
            </div>

            {/* Subject Selector Buttons */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {availableSubjects.map((subName) => {
                  const active =
                    subName.toLowerCase() === activeSubjectName.toLowerCase();
                  return (
                    <button
                      key={subName}
                      type="button"
                      onClick={() => {
                        setSelectedSubject(subName);
                        setBulkSavedMsg('');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-all whitespace-nowrap ${
                        active
                          ? 'lux-btn-primary text-[#120F08] font-semibold'
                          : 'font-medium bg-[#141419] text-stone-300 hover:bg-[#1C1C23] border border-[#C8A24A]/20'
                      }`}
                    >
                      {subName}
                    </button>
                  );
                })}
                {!availableSubjects.some(
                  (s) => s.toLowerCase() === activeSubjectName.toLowerCase()
                ) && (
                  <span className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold lux-btn-primary text-[#120F08]">
                    {activeSubjectName}
                  </span>
                )}
              </div>

              {/* Filter Class + Max Marks + Search + Custom Subject */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Filter Class
                  </label>
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-xs sm:text-sm text-stone-100"
                  >
                    <option value="all">
                      All Classes ({allActiveStudents.length})
                    </option>
                    {classOptions.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Search Student
                  </label>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Name or Roll No..."
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-xs sm:text-sm text-stone-100 placeholder:text-stone-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Max Marks ({activeSubjectName})
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      value={defaultMaxMarks}
                      onChange={(e) => setDefaultMaxMarks(e.target.value)}
                      className="w-20 px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-xs sm:text-sm text-stone-100 font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleApplyMaxToClassList}
                      className="flex-1 px-2.5 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-200 whitespace-nowrap transition-colors"
                    >
                      Apply to All
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Or Another Subject
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={customSubjectInput}
                      onChange={(e) => setCustomSubjectInput(e.target.value)}
                      placeholder="Subject name..."
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-xs sm:text-sm text-stone-100 placeholder:text-stone-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomSubjectChip}
                      className="px-3 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-100 whitespace-nowrap transition-colors"
                    >
                      Use
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-stone-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyEnrolledInSubject}
                    onChange={(e) => setOnlyEnrolledInSubject(e.target.checked)}
                    className="rounded border-[#C8A24A]/40 bg-[#0C0C0F] accent-[#D6B45E]"
                  />
                  <span>
                    Show only students already enrolled in {activeSubjectName}
                  </span>
                </label>
                <span className="text-xs text-stone-400 font-mono tabular-nums">
                  Showing {filteredStudents.length} student
                  {filteredStudents.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            {bulkSavedMsg && (
              <div className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-xs sm:text-sm text-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{bulkSavedMsg}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMode('cards')}
                  className="text-xs font-semibold text-stone-100 underline self-start sm:self-auto"
                >
                  View Updated Result Cards
                </button>
              </div>
            )}
          </div>

          {/* Student List Under Subject & Class */}
          {filteredStudents.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-stone-300">
                No students found for this class/filter.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#C8A24A]/15 text-xs font-medium text-stone-400 bg-[#0B0B0E]">
                      <th className="py-3 px-4">Roll No</th>
                      <th className="py-3 px-4">Student &amp; Class</th>
                      <th className="py-3 px-4">
                        Obtained ({activeSubjectName})
                      </th>
                      <th className="py-3 px-4">Max Marks</th>
                      <th className="py-3 px-4 text-right">% / Grade</th>
                      <th className="py-3 px-4 text-right">Result Card</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C8A24A]/10">
                    {filteredStudents.map((student) => {
                      const rowVal = getRowValues(student);
                      const maxNum = Math.max(1, Number(rowVal.max) || 100);
                      const hasNum = rowVal.obtained.trim() !== '';
                      const obtNum = hasNum
                        ? Math.max(0, Math.min(maxNum, Number(rowVal.obtained) || 0))
                        : 0;
                      const pct = hasNum ? (obtNum / maxNum) * 100 : 0;
                      const grade = hasNum
                        ? calculateGrade(pct, data.settings.passingPercentage)
                        : '—';
                      const passed =
                        hasNum && pct >= data.settings.passingPercentage;

                      return (
                        <tr
                          key={student.id}
                          className="hover:bg-[#19191F] transition-colors"
                        >
                          <td className="py-3 px-4 font-mono text-xs text-stone-400 whitespace-nowrap">
                            {student.rollNo}
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-sm font-medium text-stone-100">
                              {student.name}
                            </p>
                            <p className="text-xs text-stone-400">
                              {student.studentClass} · Father: {student.fatherName}
                              {!rowVal.isEnrolled && (
                                <span className="text-[#DFC070]">
                                  {' '}
                                  · Auto-adds {activeSubjectName}
                                </span>
                              )}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="number"
                              min={0}
                              max={maxNum}
                              value={rowVal.obtained}
                              onChange={(e) =>
                                handleBulkInputChange(
                                  student,
                                  'obtained',
                                  e.target.value
                                )
                              }
                              placeholder="Enter marks"
                              aria-label={`Obtained ${activeSubjectName} marks for ${student.name}`}
                              className={`w-28 sm:w-32 px-3 py-2 rounded-xl bg-[#0C0C0F] border focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono tabular-nums placeholder:text-stone-600 ${
                                rowVal.isDirty
                                  ? 'border-[#DFC070]'
                                  : 'border-[#C8A24A]/20'
                              }`}
                            />
                          </td>
                          <td className="py-3 px-4">
                            <input
                              type="number"
                              min={1}
                              value={rowVal.max}
                              onChange={(e) =>
                                handleBulkInputChange(
                                  student,
                                  'max',
                                  e.target.value
                                )
                              }
                              aria-label={`Max ${activeSubjectName} marks for ${student.name}`}
                              className="w-20 sm:w-24 px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                            {hasNum ? (
                              <span
                                className={
                                  passed ? 'text-emerald-400' : 'text-rose-400'
                                }
                              >
                                {pct.toFixed(1)}% · Grade {grade}
                              </span>
                            ) : (
                              <span className="text-stone-500">Not entered</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            {activeExam && (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenResultCard(student, activeExam.id)
                                }
                                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#141419] hover:bg-[#C8A24A] border border-[#C8A24A]/25 hover:border-[#E2C374] text-xs font-medium text-stone-200 hover:text-[#120F08] inline-flex items-center gap-1.5 transition-colors"
                              >
                                <Award className="w-3.5 h-3.5" />
                                <span>Card</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-4 sm:p-5 border-t border-[#C8A24A]/15 bg-[#0B0B0E]/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-stone-400">
                  Tip: Use <span className="font-mono text-stone-300">Tab</span>{' '}
                  to jump rapidly from student to student, then save once.
                </p>
                <button
                  type="button"
                  onClick={handleSaveAllBulkMarks}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl lux-btn-primary text-sm font-semibold text-[#120F08] inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>Save All Marks to Result Cards</span>
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        /* RESULT CARDS & SUMMARY VIEW */
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Filter by class"
              className="px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-200"
            >
              <option value="all">
                All Classes ({allActiveStudents.length})
              </option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="lux-card rounded-2xl p-8 text-center">
              <p className="text-sm text-stone-300">
                No students match your current filter.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStudents.map((student) => {
                if (!activeExam) return null;
                const isEditing = editingStudentId === student.id;
                const hasEnteredMarks = data.marks.some(
                  (m) => m.examId === activeExam.id && m.studentId === student.id
                );
                const summary = computeStudentExamSummary(
                  student,
                  activeExam.id,
                  data.marks,
                  data.settings.passingPercentage
                );

                return (
                  <div
                    key={student.id}
                    className="lux-card rounded-2xl overflow-hidden"
                  >
                    <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-base font-semibold text-stone-100">
                            {student.name}
                          </h3>
                          <span className="text-xs font-mono text-stone-400">
                            {student.rollNo}
                          </span>
                          {savedBannerId === student.id && (
                            <span className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" />
                              Saved
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-400 mt-0.5">
                          Father: {student.fatherName} · {student.studentClass} · Parent:{' '}
                          <span className="font-mono">{student.parentPhone}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        {hasEnteredMarks ? (
                          <div className="text-left md:text-right mr-2">
                            <p className="text-sm font-semibold font-mono tabular-nums text-stone-100">
                              {summary.totalObtained} / {summary.totalMax}{' '}
                              <span className="text-[#DFC070]">
                                ({summary.overallPercentage.toFixed(1)}%)
                              </span>
                            </p>
                            <p
                              className={`text-xs font-medium ${
                                summary.passed ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              Grade {summary.overallGrade} ·{' '}
                              {summary.passed ? 'Pass' : 'Needs Improvement'}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-amber-300 font-medium mr-2">
                            Marks not entered
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            isEditing
                              ? setEditingStudentId(null)
                              : startEditingStudent(student)
                          }
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-100 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>
                            {isEditing ? 'Close' : 'Edit Student Marks'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenResultCard(student, activeExam.id)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl lux-btn-primary text-xs font-semibold text-[#120F08] inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>Result Card</span>
                        </button>
                      </div>
                    </div>

                    {!isEditing && hasEnteredMarks && (
                      <div className="px-4 sm:px-5 pb-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-300">
                        {summary.rows.map((r) => (
                          <span key={r.subjectId} className="font-mono tabular-nums">
                            <span className="font-sans text-stone-400">
                              {r.subjectName}:{' '}
                            </span>
                            {r.obtainedMarks}/{r.maxMarks} ({r.grade})
                          </span>
                        ))}
                      </div>
                    )}

                    {isEditing && (
                      <div className="p-4 sm:p-5 bg-[#0B0B0E]/90 border-t border-[#C8A24A]/15 space-y-4">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-[#C8A24A]/15 text-xs text-stone-400">
                                <th className="py-2 pr-4">Subject</th>
                                <th className="py-2 px-3 w-28">Obtained</th>
                                <th className="py-2 px-3 w-28">Max Marks</th>
                                <th className="py-2 pl-3 text-right w-28">
                                  % / Grade
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#C8A24A]/10">
                              {draftEntries.map((entry, idx) => {
                                const max = Math.max(1, Number(entry.maxMarks) || 100);
                                const obt = Math.max(
                                  0,
                                  Math.min(max, Number(entry.obtainedMarks) || 0)
                                );
                                const pct = (obt / max) * 100;
                                const grade = calculateGrade(
                                  pct,
                                  data.settings.passingPercentage
                                );
                                return (
                                  <tr key={entry.subjectId}>
                                    <td className="py-2.5 pr-4 text-sm font-medium text-stone-200">
                                      {entry.subjectName}
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <input
                                        type="number"
                                        min={0}
                                        max={max}
                                        value={entry.obtainedMarks}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setDraftEntries((prev) =>
                                            prev.map((item, i) =>
                                              i === idx
                                                ? {...item, obtainedMarks: val}
                                                : item
                                            )
                                          );
                                        }}
                                        className="w-24 px-2.5 py-1.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono tabular-nums"
                                      />
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <input
                                        type="number"
                                        min={1}
                                        value={entry.maxMarks}
                                        onChange={(e) => {
                                          const val = e.target.value;
                                          setDraftEntries((prev) =>
                                            prev.map((item, i) =>
                                              i === idx
                                                ? {...item, maxMarks: val}
                                                : item
                                            )
                                          );
                                        }}
                                        className="w-24 px-2.5 py-1.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono tabular-nums"
                                      />
                                    </td>
                                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-xs text-stone-300">
                                      {pct.toFixed(0)}% ·{' '}
                                      <span className="text-[#DFC070] font-semibold">
                                        {grade}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 pt-2">
                          <input
                            type="text"
                            value={quickSubjectName}
                            onChange={(e) => setQuickSubjectName(e.target.value)}
                            placeholder="Add another subject for this student..."
                            className="flex-1 px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-xs sm:text-sm text-stone-100 placeholder:text-stone-500"
                          />
                          <div className="flex gap-2">
                            <input
                              type="number"
                              min={1}
                              value={quickSubjectMax}
                              onChange={(e) => setQuickSubjectMax(e.target.value)}
                              className="w-20 px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-xs sm:text-sm text-stone-100 font-mono"
                              title="Max Marks"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddQuickSubject(student.id)}
                              className="px-3.5 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-200 whitespace-nowrap"
                            >
                              + Add Subject
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end pt-2 border-t border-[#C8A24A]/15">
                          <div>
                            <label className="block text-xs text-stone-400 mb-1">
                              Tutor Remarks (shown on Result Card)
                            </label>
                            <input
                              type="text"
                              value={draftRemark}
                              onChange={(e) => setDraftRemark(e.target.value)}
                              placeholder={getDefaultRemark(
                                draftTotals.pct,
                                data.settings.passingPercentage
                              )}
                              className="w-full px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between md:justify-end gap-4">
                            <div className="text-left md:text-right">
                              <p className="text-xs text-stone-400">Live Total</p>
                              <p className="text-sm font-semibold font-mono tabular-nums text-stone-100">
                                {draftTotals.obtained} / {draftTotals.max} (
                                {draftTotals.pct.toFixed(1)}% · Grade{' '}
                                {draftTotals.grade})
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingStudentId(null)}
                                className="px-3.5 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-300"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveMarks(student.id)}
                                className="px-4 py-2 rounded-xl lux-btn-primary text-xs font-semibold text-[#120F08]"
                              >
                                Save Marks
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
