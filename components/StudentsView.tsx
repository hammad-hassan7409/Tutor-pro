'use client';

import React, {useMemo, useState} from 'react';
import {
  Award,
  Edit3,
  Eye,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {Student, TutorStoreData} from '@/types/tutor';
import {
  formatCurrency,
  getCurrentMonthKey,
  getFeeStatusClasses,
  getFeeStatusLabel,
  sanitizePhoneForWhatsApp,
} from '@/lib/tutor-utils';

interface StudentsViewProps {
  data: TutorStoreData;
  onAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
  onViewStudentDetail: (student: Student) => void;
  onOpenResultCard: (student: Student, examId: string) => void;
}

export function StudentsView({
  data,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onViewStudentDetail,
  onOpenResultCard,
}: StudentsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currentMonth = getCurrentMonthKey();
  const latestExam = data.exams[data.exams.length - 1];

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of data.students) {
      if (s.studentClass) set.add(s.studentClass);
    }
    return Array.from(set).sort();
  }, [data.students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.students.filter((s) => {
      if (classFilter !== 'all' && s.studentClass !== classFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.parentPhone.toLowerCase().includes(q) ||
        s.subjects.some((sub) => sub.name.toLowerCase().includes(q))
      );
    });
  }, [data.students, searchQuery, classFilter]);

  const getCurrentFeeStatus = (student: Student) => {
    const rec = data.feeRecords.find(
      (f) => f.studentId === student.id && f.month === currentMonth
    );
    return rec ? rec.status : 'pending';
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, father, roll no, phone, subject..."
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
            />
          </div>

          {classOptions.length > 0 && (
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Filter by class"
              className="px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-200"
            >
              <option value="all">All Classes ({data.students.length})</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          type="button"
          onClick={onAddStudent}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl lux-btn-primary text-[#120F08] text-sm font-semibold whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Enroll Student</span>
        </button>
      </div>

      {/* Empty State */}
      {data.students.length === 0 ? (
        <div className="lux-card rounded-2xl p-10 text-center">
          <Users className="w-8 h-8 text-[#DFC070] mx-auto mb-3" />
          <h2 className="text-base font-semibold text-stone-100">No students enrolled yet</h2>
          <p className="text-sm text-stone-400 mt-1 max-w-md mx-auto">
            Add your first student with their parent&apos;s phone number, subjects, and monthly fee.
          </p>
          <button
            type="button"
            onClick={onAddStudent}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl lux-btn-primary text-sm font-semibold text-[#120F08]"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Student</span>
          </button>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="lux-card rounded-2xl p-8 text-center">
          <p className="text-sm text-stone-300">No students match your search filter.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block lux-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C8A24A]/15 text-xs font-medium text-stone-400 bg-[#0B0B0E]">
                    <th className="py-3.5 px-4">Roll No</th>
                    <th className="py-3.5 px-4">Student &amp; Father</th>
                    <th className="py-3.5 px-4">Class &amp; Batch</th>
                    <th className="py-3.5 px-4">Parent Phone</th>
                    <th className="py-3.5 px-4">Subjects</th>
                    <th className="py-3.5 px-4 text-right">Monthly Fee</th>
                    <th className="py-3.5 px-4">This Month</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C8A24A]/10 text-sm">
                  {filteredStudents.map((student) => {
                    const feeStatus = getCurrentFeeStatus(student);
                    const waPhone = sanitizePhoneForWhatsApp(student.parentPhone);
                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-[#19191F] transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs text-stone-300 whitespace-nowrap">
                          {student.rollNo}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => onViewStudentDetail(student)}
                            className="font-medium text-stone-100 hover:text-[#DFC070] text-left transition-colors"
                          >
                            {student.name}
                          </button>
                          <p className="text-xs text-stone-400">
                            S/O, D/O {student.fatherName}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-stone-200">{student.studentClass}</p>
                          <p className="text-xs text-stone-400">
                            {student.batchTiming || 'Regular'}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-stone-300 whitespace-nowrap">
                          {student.parentPhone}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-stone-300 max-w-[220px]">
                          <p className="truncate">
                            {student.subjects.map((s) => s.name).join(' · ')}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-stone-100 whitespace-nowrap">
                          {formatCurrency(
                            student.monthlyFee,
                            data.settings.currencySymbol
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${getFeeStatusClasses(
                              feeStatus
                            )}`}
                          >
                            {getFeeStatusLabel(feeStatus)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {confirmDeleteId === student.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteStudent(student.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-xs font-medium text-white"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded bg-stone-800 text-xs text-stone-300"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onViewStudentDetail(student)}
                                className="p-2 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-[#1C1C23] transition-colors"
                                title="View Progress & History"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {latestExam && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenResultCard(student, latestExam.id)
                                  }
                                  className="p-2 rounded-lg text-stone-400 hover:text-[#DFC070] hover:bg-[#1C1C23] transition-colors"
                                  title="Open Result Card"
                                >
                                  <Award className="w-4 h-4" />
                                </button>
                              )}
                              {waPhone && (
                                <a
                                  href={`https://wa.me/${waPhone}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="p-2 rounded-lg text-stone-400 hover:text-emerald-400 hover:bg-[#1C1C23] transition-colors"
                                  title="Message Parent on WhatsApp"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onEditStudent(student)}
                                className="p-2 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-[#1C1C23] transition-colors"
                                title="Edit Student"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(student.id)}
                                className="p-2 rounded-lg text-stone-400 hover:text-rose-400 hover:bg-[#1C1C23] transition-colors"
                                title="Remove Student"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="lg:hidden space-y-3">
            {filteredStudents.map((student) => {
              const feeStatus = getCurrentFeeStatus(student);
              return (
                <div
                  key={student.id}
                  className="p-4 rounded-2xl lux-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-stone-100 truncate">
                          {student.name}
                        </h3>
                        <span className="text-xs font-mono text-[#DFC070]/85">
                          {student.rollNo}
                        </span>
                      </div>
                      <p className="text-xs text-stone-400 mt-0.5">
                        Father: {student.fatherName} · {student.studentClass}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${getFeeStatusClasses(
                        feeStatus
                      )}`}
                    >
                      {getFeeStatusLabel(feeStatus)}
                    </span>
                  </div>

                  <div className="text-xs text-stone-300 space-y-1">
                    <p>
                      <span className="text-stone-400">Parent Phone: </span>
                      <span className="font-mono">{student.parentPhone}</span>
                    </p>
                    <p>
                      <span className="text-stone-400">Monthly Fee: </span>
                      <span className="font-mono font-medium text-stone-100">
                        {formatCurrency(
                          student.monthlyFee,
                          data.settings.currencySymbol
                        )}
                      </span>
                      {student.batchTiming && (
                        <>
                          <span className="text-stone-500"> · </span>
                          <span>{student.batchTiming}</span>
                        </>
                      )}
                    </p>
                    <p className="text-stone-400 truncate">
                      Subjects: {student.subjects.map((s) => s.name).join(', ')}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#C8A24A]/15 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewStudentDetail(student)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-200 inline-flex items-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Progress</span>
                    </button>
                    {latestExam && (
                      <button
                        type="button"
                        onClick={() => onOpenResultCard(student, latestExam.id)}
                        className="min-h-[38px] px-3 rounded-lg lux-btn-primary text-xs font-semibold text-[#120F08] inline-flex items-center gap-1.5"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Result Card</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onEditStudent(student)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-200 inline-flex items-center gap-1.5"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    {confirmDeleteId === student.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteStudent(student.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[38px] px-3 rounded-lg bg-rose-600 text-xs font-medium text-white ml-auto"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(student.id)}
                        className="min-h-[38px] px-2.5 rounded-lg text-stone-400 hover:text-rose-400 ml-auto"
                        aria-label="Delete student"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
