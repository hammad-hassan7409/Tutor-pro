'use client';

import React, {useState} from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  MessageSquare,
  Printer,
  X,
} from 'lucide-react';
import {Exam, Student, TutorStoreData} from '@/types/tutor';
import {
  buildResultWhatsAppMessage,
  computeStudentExamSummary,
  formatDateReadable,
  getDefaultRemark,
  sanitizePhoneForWhatsApp,
} from '@/lib/tutor-utils';

interface ClassicalResultCardModalProps {
  open: boolean;
  student: Student | null;
  exam: Exam | null;
  data: TutorStoreData;
  onClose: () => void;
  onSaveRemark: (examId: string, studentId: string, remark: string) => void;
}

export function ClassicalResultCardModal(props: ClassicalResultCardModalProps) {
  if (!props.open || !props.student || !props.exam) return null;
  return (
    <ClassicalResultCardInner
      key={`${props.student.id}_${props.exam.id}`}
      student={props.student}
      exam={props.exam}
      data={props.data}
      onClose={props.onClose}
      onSaveRemark={props.onSaveRemark}
    />
  );
}

function ClassicalResultCardInner({
  student,
  exam,
  data,
  onClose,
  onSaveRemark,
}: {
  student: Student;
  exam: Exam;
  data: TutorStoreData;
  onClose: () => void;
  onSaveRemark: (examId: string, studentId: string, remark: string) => void;
}) {
  const summary = computeStudentExamSummary(
    student,
    exam.id,
    data.marks,
    data.settings.passingPercentage
  );

  const savedRemark = data.remarks.find(
    (r) => r.examId === exam.id && r.studentId === student.id
  )?.remark;

  const [copied, setCopied] = useState(false);
  const [remarkInput, setRemarkInput] = useState(() =>
    savedRemark !== undefined
      ? savedRemark
      : getDefaultRemark(
          summary.overallPercentage,
          data.settings.passingPercentage
        )
  );

  const waPhone = sanitizePhoneForWhatsApp(student.parentPhone);
  const studentAttendance = data.attendance.filter(
    (a) => a.studentId === student.id
  );
  const presentDays = studentAttendance.filter(
    (a) => a.status === 'present' || a.status === 'late'
  ).length;

  const messageText = buildResultWhatsAppMessage({
    settings: data.settings,
    student,
    exam,
    summary,
    remark: remarkInput,
  });

  const waHref = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(messageText)}`
    : '#';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleShareSMS = () => {
    onSaveRemark(exam.id, student.id, remarkInput);
    window.location.href = `sms:${student.parentPhone}?body=${encodeURIComponent(
      messageText
    )}`;
  };

  const handlePrint = () => {
    onSaveRemark(exam.id, student.id, remarkInput);
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-4xl neu-modal rounded-t-2xl sm:rounded-2xl max-h-[94vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header & Share Controls */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#C8A24A]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-stone-100 truncate">
              Classical Result Card — {student.name}
            </h2>
            <p className="text-xs text-stone-400">
              Parent Phone:{' '}
              <span className="font-mono text-[#DFC070]">
                {student.parentPhone}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {waPhone && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onSaveRemark(exam.id, student.id, remarkInput)}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap shadow-[inset_8px_8px_24px_rgba(0,0,0,0.62),inset_-6px_-6px_24px_rgba(255,255,255,0.16),inset_0_8px_24px_-12px_rgba(200,162,74,0.28)] transition-transform hover:translate-y-0.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Send WhatsApp to Parent</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleShareSMS}
              className="min-h-[38px] px-3 py-1.5 rounded-xl neu-btn text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>SMS</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[38px] px-3 py-1.5 rounded-xl neu-btn text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl lux-btn-primary text-xs font-semibold text-[#120F08] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] rounded-xl neu-btn flex items-center justify-center text-stone-400 hover:text-stone-100 ml-auto sm:ml-0"
              aria-label="Close result card"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Editable Remark Bar */}
        <div className="px-4 sm:px-6 py-3 bg-[#0B0B0E] border-b border-[#C8A24A]/15 flex flex-col sm:flex-row sm:items-center gap-2.5">
          <label
            htmlFor="result-card-remark"
            className="text-xs font-medium text-stone-400 whitespace-nowrap"
          >
            Tutor Remarks:
          </label>
          <input
            id="result-card-remark"
            type="text"
            value={remarkInput}
            onChange={(e) => setRemarkInput(e.target.value)}
            onBlur={() => onSaveRemark(exam.id, student.id, remarkInput)}
            className="flex-1 px-3.5 py-2 rounded-xl neu-input border border-[#C8A24A]/20 focus:border-[#DFC070] text-xs sm:text-sm text-stone-100"
            placeholder="Enter remarks to display on the classical result card..."
          />
        </div>

        {/* Classical Printable Result Card Sheet */}
        <div className="overflow-y-auto p-4 sm:p-6 bg-[#060608]">
          <div
            id="classical-result-card-printable"
            className="bg-white text-stone-900 max-w-3xl mx-auto p-4 sm:p-8 shadow-[inset_10px_10px_24px_rgba(120,96,42,0.18),inset_-10px_-10px_24px_rgba(139,107,35,0.12)] border-2 border-[#8B6B23]"
          >
            <div className="border border-stone-300 p-4 sm:p-6 space-y-6">
              {/* Top Classical Academy Header */}
              <div className="text-center border-b-2 border-[#8B6B23] pb-4 space-y-1">
                <h3 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1917]">
                  {data.settings.academyName}
                </h3>
                {data.settings.tagline && (
                  <p className="text-xs sm:text-sm text-stone-600">
                    {data.settings.tagline}
                  </p>
                )}
                <p className="text-xs text-stone-500">
                  {[data.settings.address, data.settings.contactPhone]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <div className="pt-2">
                  <span className="inline-block px-4 py-1 bg-[#1C1917] text-[#F5ECD4] text-xs font-semibold tracking-wider uppercase">
                    Statement of Marks · {exam.title}
                  </span>
                </div>
              </div>

              {/* Left Side Student Details + Right Side Exam Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm border-b border-stone-300 pb-4">
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Student Name:
                    </span>
                    <span className="font-semibold text-stone-900">
                      {student.name}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Father&apos;s Name:
                    </span>
                    <span className="font-medium text-stone-900">
                      {student.fatherName}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Roll Number:
                    </span>
                    <span className="font-mono font-medium text-stone-900">
                      {student.rollNo}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Class / Batch:
                    </span>
                    <span className="text-stone-900">
                      {student.studentClass}
                      {student.batchTiming ? ` (${student.batchTiming})` : ''}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Parent Contact:
                    </span>
                    <span className="font-mono text-stone-900">
                      {student.parentPhone}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 sm:border-l sm:border-stone-200 sm:pl-5">
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Examination:
                    </span>
                    <span className="font-medium text-stone-900">
                      {exam.title}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Date of Issue:
                    </span>
                    <span className="font-mono text-stone-900">
                      {formatDateReadable(exam.date)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Academic Term:
                    </span>
                    <span className="text-stone-900">{exam.term}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Attendance:
                    </span>
                    <span className="font-mono text-stone-900">
                      {studentAttendance.length > 0
                        ? `${presentDays} / ${studentAttendance.length} Days`
                        : 'Regular'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-stone-500 w-28 shrink-0">
                      Final Result:
                    </span>
                    <span
                      className={`font-bold ${
                        summary.passed ? 'text-[#7A5B14]' : 'text-rose-700'
                      }`}
                    >
                      {summary.passed ? 'PASSED' : 'NEEDS IMPROVEMENT'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Marks & Grades Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-stone-400 text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-[#1C1917] text-[#F5ECD4]">
                      <th className="border border-stone-400 py-2 px-2.5 text-center w-12">
                        Sr.
                      </th>
                      <th className="border border-stone-400 py-2 px-3 text-left">
                        Subject
                      </th>
                      <th className="border border-stone-400 py-2 px-3 text-right">
                        Max Marks
                      </th>
                      <th className="border border-stone-400 py-2 px-3 text-right">
                        Obtained
                      </th>
                      <th className="border border-stone-400 py-2 px-3 text-right">
                        %
                      </th>
                      <th className="border border-stone-400 py-2 px-3 text-center">
                        Grade
                      </th>
                      <th className="border border-stone-400 py-2 px-3 text-center">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.rows.map((row, idx) => (
                      <tr
                        key={row.subjectId}
                        className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50'}
                      >
                        <td className="border border-stone-300 py-2 px-2.5 text-center font-mono tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="border border-stone-300 py-2 px-3 font-medium text-stone-900">
                          {row.subjectName}
                        </td>
                        <td className="border border-stone-300 py-2 px-3 text-right font-mono tabular-nums">
                          {row.maxMarks}
                        </td>
                        <td className="border border-stone-300 py-2 px-3 text-right font-mono tabular-nums font-semibold">
                          {row.obtainedMarks}
                        </td>
                        <td className="border border-stone-300 py-2 px-3 text-right font-mono tabular-nums">
                          {row.percentage.toFixed(1)}%
                        </td>
                        <td className="border border-stone-300 py-2 px-3 text-center font-semibold">
                          {row.grade}
                        </td>
                        <td
                          className={`border border-stone-300 py-2 px-3 text-center text-xs font-semibold ${
                            row.passed ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {row.passed ? 'Pass' : 'Fail'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-stone-100 font-bold text-stone-900 border-t-2 border-[#8B6B23]">
                      <td
                        colSpan={2}
                        className="border border-stone-400 py-2.5 px-3 text-left"
                      >
                        GRAND TOTAL
                      </td>
                      <td className="border border-stone-400 py-2.5 px-3 text-right font-mono tabular-nums">
                        {summary.totalMax}
                      </td>
                      <td className="border border-stone-400 py-2.5 px-3 text-right font-mono tabular-nums text-[#7A5B14]">
                        {summary.totalObtained}
                      </td>
                      <td className="border border-stone-400 py-2.5 px-3 text-right font-mono tabular-nums">
                        {summary.overallPercentage.toFixed(1)}%
                      </td>
                      <td className="border border-stone-400 py-2.5 px-3 text-center text-[#7A5B14]">
                        {summary.overallGrade}
                      </td>
                      <td className="border border-stone-400 py-2.5 px-3 text-center text-xs">
                        {summary.passed ? 'PASSED' : 'FAIL'}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Remarks & Signatures */}
              <div className="space-y-4 pt-2">
                <div className="p-3 border border-stone-300 bg-stone-50 text-xs sm:text-sm">
                  <span className="font-semibold text-stone-700">
                    Tutor&apos;s Remarks:{' '}
                  </span>
                  <span className="text-stone-900">
                    {remarkInput || '—'}
                  </span>
                </div>

                <p className="text-[11px] text-stone-500 text-center">
                  Grading Scale: A+ (90%+) · A (80%+) · B (70%+) · C (60%+) · D (50%+) · E (
                  {data.settings.passingPercentage}%+) · F (&lt;
                  {data.settings.passingPercentage}%)
                </p>

                <div className="grid grid-cols-2 gap-8 pt-6 text-xs text-stone-700">
                  <div className="text-center">
                    <div className="border-t border-stone-400 pt-1.5 font-medium">
                      {data.settings.tutorName}
                    </div>
                    <p className="text-[11px] text-stone-500">
                      Tutor Signature
                    </p>
                  </div>
                  <div className="text-center">
                    <div className="border-t border-stone-400 pt-1.5 font-medium">
                      Parent / Guardian
                    </div>
                    <p className="text-[11px] text-stone-500">
                      Parent Signature
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
