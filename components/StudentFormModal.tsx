'use client';

import React, {useState} from 'react';
import {Phone, Plus, Trash2, X} from 'lucide-react';
import {Student, SubjectConfig} from '@/types/tutor';
import {
  createId,
  getTodayDateKey,
  PRESET_SUBJECTS,
  validatePhoneNumber,
} from '@/lib/tutor-utils';

interface StudentFormModalProps {
  open: boolean;
  initialStudent: Student | null;
  nextRollNo: string;
  currencySymbol: string;
  onClose: () => void;
  onSave: (studentData: Omit<Student, 'id'>, existingId?: string) => void;
}

export function StudentFormModal(props: StudentFormModalProps) {
  if (!props.open) return null;
  return (
    <StudentFormInner
      key={props.initialStudent?.id || 'new_student'}
      initialStudent={props.initialStudent}
      nextRollNo={props.nextRollNo}
      currencySymbol={props.currencySymbol}
      onClose={props.onClose}
      onSave={props.onSave}
    />
  );
}

function StudentFormInner({
  initialStudent,
  nextRollNo,
  currencySymbol,
  onClose,
  onSave,
}: Omit<StudentFormModalProps, 'open'>) {
  const [parentPhone, setParentPhone] = useState(
    initialStudent?.parentPhone || ''
  );
  const [name, setName] = useState(initialStudent?.name || '');
  const [fatherName, setFatherName] = useState(
    initialStudent?.fatherName || ''
  );
  const [rollNo, setRollNo] = useState(initialStudent?.rollNo || nextRollNo);
  const [studentClass, setStudentClass] = useState(
    initialStudent?.studentClass || ''
  );
  const [batchTiming, setBatchTiming] = useState(
    initialStudent?.batchTiming ?? '4:00 PM – 6:00 PM'
  );
  const [monthlyFee, setMonthlyFee] = useState(
    initialStudent ? String(initialStudent.monthlyFee) : '5000'
  );
  const [admissionDate, setAdmissionDate] = useState(
    initialStudent?.admissionDate || getTodayDateKey()
  );
  const [notes, setNotes] = useState(initialStudent?.notes || '');
  const [subjects, setSubjects] = useState<SubjectConfig[]>(() =>
    initialStudent
      ? initialStudent.subjects
      : [
          {id: createId('sub'), name: 'Mathematics', maxMarks: 100},
          {id: createId('sub'), name: 'English', maxMarks: 100},
        ]
  );
  const [customSubjectName, setCustomSubjectName] = useState('');
  const [customSubjectMax, setCustomSubjectMax] = useState('100');
  const [error, setError] = useState('');

  const togglePresetSubject = (subjectName: string) => {
    const exists = subjects.find(
      (s) => s.name.toLowerCase() === subjectName.toLowerCase()
    );
    if (exists) {
      setSubjects((prev) => prev.filter((s) => s.id !== exists.id));
    } else {
      setSubjects((prev) => [
        ...prev,
        {id: createId('sub'), name: subjectName, maxMarks: 100},
      ]);
    }
  };

  const handleAddCustomSubject = () => {
    const clean = customSubjectName.trim();
    if (!clean) return;
    if (subjects.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setError(`"${clean}" is already added for this student.`);
      return;
    }
    const maxVal = Math.max(1, Number(customSubjectMax) || 100);
    setSubjects((prev) => [
      ...prev,
      {id: createId('sub'), name: clean, maxMarks: maxVal},
    ]);
    setCustomSubjectName('');
    setCustomSubjectMax('100');
    setError('');
  };

  const updateSubjectMax = (id: string, maxMarks: number) => {
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === id ? {...s, maxMarks: Math.max(1, maxMarks || 100)} : s
      )
    );
  };

  const removeSubject = (id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePhoneNumber(parentPhone)) {
      setError(
        'A valid Parent Phone Number (with country code, e.g. +92 300 1234567) is required before adding a student.'
      );
      return;
    }
    if (!name.trim()) {
      setError('Please enter the student full name.');
      return;
    }
    if (!fatherName.trim()) {
      setError("Please enter the father's name (shown on classical result cards).");
      return;
    }
    if (!studentClass.trim()) {
      setError('Please enter the class or grade (e.g., Grade 10).');
      return;
    }
    if (subjects.length === 0) {
      setError('Please add at least one subject for this student.');
      return;
    }

    const parsedFee = Math.max(0, Number(monthlyFee) || 0);

    onSave(
      {
        parentPhone: parentPhone.trim(),
        name: name.trim(),
        fatherName: fatherName.trim(),
        rollNo: rollNo.trim() || nextRollNo,
        studentClass: studentClass.trim(),
        batchTiming: batchTiming.trim(),
        monthlyFee: parsedFee,
        subjects,
        admissionDate,
        notes: notes.trim() || undefined,
        active: initialStudent ? initialStudent.active : true,
      },
      initialStudent?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl lux-card rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#C8A24A]/15 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-stone-100">
              {initialStudent ? 'Edit Student Profile' : 'Enroll New Student'}
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Parent phone number is required so marks &amp; fee updates reach them directly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-100 hover:bg-[#1C1C23] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs sm:text-sm text-rose-300">
              {error}
            </div>
          )}

          {/* Step 1: Parent Phone Number (Required First) */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-[#C8A24A]/14 to-[#12110E] border border-[#C8A24A]/35 space-y-2">
            <label
              htmlFor="student-parent-phone"
              className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#E8CF88]"
            >
              <Phone className="w-4 h-4 text-[#DFC070]" />
              <span>Parent Phone Number (WhatsApp / SMS) *</span>
            </label>
            <input
              id="student-parent-phone"
              type="tel"
              required
              value={parentPhone}
              onChange={(e) => setParentPhone(e.target.value)}
              placeholder="e.g. +92 300 1234567"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/25 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono placeholder:text-stone-500"
            />
            <p className="text-xs text-stone-400">
              Results and fee alerts will be sent directly to this number. Include country code for WhatsApp.
            </p>
          </div>

          {/* Student & Father Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-name"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Student Full Name *
              </label>
              <input
                id="student-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Zainab Fatima"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>

            <div>
              <label
                htmlFor="father-name"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Father&apos;s Name *
              </label>
              <input
                id="father-name"
                type="text"
                required
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder="e.g. Muhammad Imran"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-class"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Class / Grade *
              </label>
              <input
                id="student-class"
                type="text"
                required
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                placeholder="e.g. Grade 10 (Science)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>

            <div>
              <label
                htmlFor="student-roll"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Roll Number
              </label>
              <input
                id="student-roll"
                type="text"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="TD-101"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono placeholder:text-stone-500"
              />
            </div>

            <div>
              <label
                htmlFor="monthly-fee"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Total Monthly Fee ({currencySymbol}) *
              </label>
              <input
                id="monthly-fee"
                type="number"
                min={0}
                required
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="batch-timing"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Batch / Tuition Timing
              </label>
              <input
                id="batch-timing"
                type="text"
                value={batchTiming}
                onChange={(e) => setBatchTiming(e.target.value)}
                placeholder="e.g. 4:00 PM – 6:00 PM"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>
          </div>

          {/* Subjects Enrolled */}
          <div className="space-y-3 pt-2 border-t border-[#C8A24A]/15">
            <div className="flex items-center justify-between">
              <label className="text-xs sm:text-sm font-medium text-stone-200">
                Subjects Enrolled ({subjects.length})
              </label>
              <span className="text-xs text-stone-400">
                Tap to toggle or add custom
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PRESET_SUBJECTS.map((subName) => {
                const selected = subjects.some(
                  (s) => s.name.toLowerCase() === subName.toLowerCase()
                );
                return (
                  <button
                    key={subName}
                    type="button"
                    onClick={() => togglePresetSubject(subName)}
                    className={`px-3 py-1.5 rounded-xl text-xs transition-all ${
                      selected
                        ? 'lux-btn-primary text-[#120F08] font-semibold'
                        : 'font-medium bg-[#141419] text-stone-300 hover:bg-[#1C1C23] border border-[#C8A24A]/20'
                    }`}
                  >
                    {subName}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={customSubjectName}
                onChange={(e) => setCustomSubjectName(e.target.value)}
                placeholder="Add custom subject name..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-xs sm:text-sm text-stone-100 placeholder:text-stone-500"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={customSubjectMax}
                  onChange={(e) => setCustomSubjectMax(e.target.value)}
                  placeholder="Max"
                  className="w-24 px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-xs sm:text-sm text-stone-100 font-mono"
                  title="Maximum marks"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSubject}
                  className="px-3.5 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-100 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Subject</span>
                </button>
              </div>
            </div>

            {subjects.length > 0 && (
              <div className="divide-y divide-[#C8A24A]/10 rounded-xl border border-[#C8A24A]/20 bg-[#0C0C0F]">
                {subjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="px-3.5 py-2 flex items-center justify-between gap-3"
                  >
                    <span className="text-xs sm:text-sm text-stone-200 truncate">
                      {sub.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="text-xs text-stone-400">Max:</label>
                      <input
                        type="number"
                        min={1}
                        value={sub.maxMarks}
                        onChange={(e) =>
                          updateSubjectMax(sub.id, Number(e.target.value))
                        }
                        className="w-16 px-2 py-1 rounded-lg bg-[#141419] border border-[#C8A24A]/20 text-xs text-stone-100 font-mono text-right"
                      />
                      <button
                        type="button"
                        onClick={() => removeSubject(sub.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-400 transition-colors"
                        aria-label={`Remove ${sub.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="admission-date"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Admission Date
              </label>
              <input
                id="admission-date"
                type="date"
                value={admissionDate}
                onChange={(e) => setAdmissionDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="student-notes"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Notes (Optional)
              </label>
              <input
                id="student-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Needs extra focus on algebra"
                className="w-full px-3.5 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#C8A24A]/15 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs sm:text-sm font-medium text-stone-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl lux-btn-primary text-xs sm:text-sm font-semibold text-[#120F08]"
            >
              {initialStudent ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
