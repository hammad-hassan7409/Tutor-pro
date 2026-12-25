'use client';

import React from 'react';
import {Award, BarChart3, MessageCircle, Phone, X} from 'lucide-react';
import {Student, TutorStoreData} from '@/types/tutor';
import {
  computeStudentExamSummary,
  formatCurrency,
  formatDateReadable,
  formatMonthLabel,
  getFeeStatusClasses,
  getFeeStatusLabel,
  sanitizePhoneForWhatsApp,
} from '@/lib/tutor-utils';

interface StudentDetailModalProps {
  student: Student | null;
  data: TutorStoreData;
  onClose: () => void;
  onOpenResultCard: (student: Student, examId: string) => void;
  onOpenFullAnalytics: (studentId: string) => void;
}

export function StudentDetailModal({
  student,
  data,
  onClose,
  onOpenResultCard,
  onOpenFullAnalytics,
}: StudentDetailModalProps) {
  if (!student) return null;

  const waPhone = sanitizePhoneForWhatsApp(student.parentPhone);
  const studentFees = data.feeRecords
    .filter((f) => f.studentId === student.id)
    .sort((a, b) => b.month.localeCompare(a.month));

  const studentAttendance = data.attendance.filter(
    (a) => a.studentId === student.id
  );
  const presentCount = studentAttendance.filter(
    (a) => a.status === 'present' || a.status === 'late'
  ).length;
  const attendancePct =
    studentAttendance.length > 0
      ? Math.round((presentCount / studentAttendance.length) * 100)
      : null;

  const examResults = data.exams
    .map((exam) => {
      const hasMarks = data.marks.some(
        (m) => m.examId === exam.id && m.studentId === student.id
      );
      if (!hasMarks) return null;
      const summary = computeStudentExamSummary(
        student,
        exam.id,
        data.marks,
        data.settings.passingPercentage
      );
      return {exam, summary};
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl lux-card rounded-t-2xl sm:rounded-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#C8A24A]/15 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-stone-100 truncate">
              {student.name}
            </h2>
            <p className="text-xs text-stone-400">
              Father: {student.fatherName} · Roll No {student.rollNo} ·{' '}
              {student.studentClass}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-100 hover:bg-[#1C1C23] transition-colors"
            aria-label="Close student details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-6">
          {/* Quick Contact & Fee Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-[#141419] border border-[#C8A24A]/20">
              <p className="text-xs text-stone-400">Parent Phone</p>
              <p className="text-sm font-mono text-stone-100 mt-1">
                {student.parentPhone}
              </p>
              <div className="flex items-center gap-3 mt-2">
                {waPhone && (
                  <a
                    href={`https://wa.me/${waPhone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
                <a
                  href={`tel:${student.parentPhone}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#DFC070] hover:text-[#ECD48E]"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#141419] border border-[#C8A24A]/20">
              <p className="text-xs text-stone-400">Monthly Fee</p>
              <p className="text-lg font-semibold font-mono tabular-nums text-stone-100 mt-1">
                {formatCurrency(student.monthlyFee, data.settings.currencySymbol)}
              </p>
              <p className="text-xs text-stone-400 mt-1">
                {student.batchTiming || 'Standard Batch'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#141419] border border-[#C8A24A]/20">
              <p className="text-xs text-stone-400">Attendance Rate</p>
              <p className="text-lg font-semibold font-mono tabular-nums text-stone-100 mt-1">
                {attendancePct !== null ? `${attendancePct}%` : '—'}
              </p>
              <p className="text-xs text-stone-400 mt-1">
                {studentAttendance.length} recorded days
              </p>
            </div>
          </div>

          {/* Academic Progress Across Exams */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-stone-100">
                Academic Progress &amp; Exams
              </h3>
              <button
                type="button"
                onClick={() => onOpenFullAnalytics(student.id)}
                className="text-xs font-medium text-[#DFC070] hover:text-[#ECD48E] inline-flex items-center gap-1"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Full Analytics &amp; Graph</span>
              </button>
            </div>
            {examResults.length === 0 ? (
              <p className="text-xs text-stone-400 p-4 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20">
                No exam marks recorded for this student yet. Go to Marks Book to enter marks.
              </p>
            ) : (
              <div className="space-y-2.5">
                {examResults.map(({exam, summary}) => (
                  <div
                    key={exam.id}
                    className="p-3.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-stone-100 truncate">
                          {exam.title}
                        </p>
                        <p className="text-xs text-stone-400">
                          {formatDateReadable(exam.date)} · {summary.totalObtained}/
                          {summary.totalMax} marks
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <p className="text-sm font-semibold font-mono tabular-nums text-stone-100">
                            {summary.overallPercentage.toFixed(1)}%
                          </p>
                          <p className="text-xs text-[#DFC070] font-medium">
                            Grade {summary.overallGrade}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenResultCard(student, exam.id)}
                          className="px-3 py-1.5 rounded-xl lux-btn-primary text-xs font-semibold text-[#120F08] inline-flex items-center gap-1.5"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>Card</span>
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-[#141419] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          summary.passed
                            ? 'bg-gradient-to-r from-[#B89038] to-[#E2C374]'
                            : 'bg-gradient-to-r from-rose-600 to-rose-400'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(0, summary.overallPercentage))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Fee History */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-stone-100">Fee Ledger History</h3>
            {studentFees.length === 0 ? (
              <p className="text-xs text-stone-400 p-4 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20">
                No monthly fee entries modified yet.
              </p>
            ) : (
              <div className="divide-y divide-[#C8A24A]/10 rounded-xl border border-[#C8A24A]/20 bg-[#0C0C0F]">
                {studentFees.map((fee) => (
                  <div
                    key={fee.id}
                    className="px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm"
                  >
                    <div>
                      <p className="text-stone-200 font-medium">
                        {formatMonthLabel(fee.month)}
                      </p>
                      {fee.paidDate && (
                        <p className="text-xs text-stone-400">
                          Paid on {formatDateReadable(fee.paidDate)}
                          {fee.method ? ` · ${fee.method}` : ''}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-mono tabular-nums text-stone-100">
                        {formatCurrency(fee.amountPaid, data.settings.currencySymbol)} /{' '}
                        {formatCurrency(fee.amountDue, data.settings.currencySymbol)}
                      </p>
                      <p className={`text-xs font-medium ${getFeeStatusClasses(fee.status)}`}>
                        {getFeeStatusLabel(fee.status)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
