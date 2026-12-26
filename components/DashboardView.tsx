'use client';

import React, {useMemo} from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpenCheck,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  MessageCircle,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AttendanceStatus,
  FeeStatus,
  PaymentMethod,
  Student,
  TabView,
  TutorStoreData,
} from '@/types/tutor';
import {
  buildFeeWhatsAppMessage,
  computeStudentExamSummary,
  formatCurrency,
  formatMonthLabel,
  getCurrentMonthKey,
  getFeeStatusClasses,
  getFeeStatusLabel,
  getTodayDateKey,
  sanitizePhoneForWhatsApp,
} from '@/lib/tutor-utils';
import {computeStudentProgressReport} from '@/lib/progress-analytics';

interface DashboardViewProps {
  data: TutorStoreData;
  onNavigate: (tab: TabView) => void;
  onOpenAddStudent: () => void;
  onLoadSampleData: () => void;
  onUpdateFeeStatus: (params: {
    studentId: string;
    month: string;
    status: FeeStatus;
    amountDue?: number;
    amountPaid?: number;
    method?: PaymentMethod;
  }) => void;
  onOpenResultCard: (student: Student, examId: string) => void;
  onSetAttendance: (date: string, studentId: string, status: AttendanceStatus) => void;
  onOpenStudentProgress: (studentId: string | null) => void;
  onOpenPendingFees?: () => void;
}

export function DashboardView({
  data,
  onNavigate,
  onOpenAddStudent,
  onLoadSampleData,
  onUpdateFeeStatus,
  onOpenResultCard,
  onSetAttendance,
  onOpenStudentProgress,
  onOpenPendingFees,
}: DashboardViewProps) {
  const currentMonth = getCurrentMonthKey();
  const today = getTodayDateKey();
  const activeStudents = useMemo(
    () => data.students.filter((s) => s.active),
    [data.students]
  );

  // Fee Calculations for current month
  const feeRows = useMemo(
    () =>
      activeStudents.map((student) => {
        const record = data.feeRecords.find(
          (f) => f.studentId === student.id && f.month === currentMonth
        );
        const amountDue = record ? record.amountDue : student.monthlyFee;
        const amountPaid = record ? record.amountPaid : 0;
        const status: FeeStatus = record ? record.status : 'pending';
        const remaining =
          status === 'waived' ? 0 : Math.max(0, amountDue - amountPaid);
        return {
          student,
          record,
          amountDue,
          amountPaid,
          status,
          remaining,
        };
      }),
    [activeStudents, data.feeRecords, currentMonth]
  );

  const totalExpected = feeRows.reduce(
    (sum, row) => sum + (row.status === 'waived' ? 0 : row.amountDue),
    0
  );
  const totalCollected = feeRows.reduce((sum, row) => sum + row.amountPaid, 0);
  const totalPending = feeRows.reduce((sum, row) => sum + row.remaining, 0);
  const collectionPct =
    totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0;

  const unpaidRows = useMemo(
    () =>
      feeRows.filter(
        (r) => r.status === 'pending' || r.status === 'overdue' || r.status === 'partial'
      ),
    [feeRows]
  );

  // Latest Exam Averages
  const latestExam = data.exams[data.exams.length - 1];
  const examSummaries = useMemo(
    () =>
      latestExam
        ? activeStudents.map((student) => ({
            student,
            summary: computeStudentExamSummary(
              student,
              latestExam.id,
              data.marks,
              data.settings.passingPercentage
            ),
          }))
        : [],
    [activeStudents, latestExam, data.marks, data.settings.passingPercentage]
  );

  const gradedStudents = useMemo(
    () =>
      examSummaries.filter((e) =>
        data.marks.some(
          (m) => m.examId === latestExam?.id && m.studentId === e.student.id
        )
      ),
    [examSummaries, data.marks, latestExam]
  );
  const avgScore =
    gradedStudents.length > 0
      ? gradedStudents.reduce((acc, g) => acc + g.summary.overallPercentage, 0) /
        gradedStudents.length
      : 0;

  // Today's Attendance
  const todayAttendanceMap = useMemo(
    () =>
      new Map(
        data.attendance
          .filter((a) => a.date === today)
          .map((a) => [a.studentId, a.status])
      ),
    [data.attendance, today]
  );
  const presentTodayCount = activeStudents.filter(
    (s) => todayAttendanceMap.get(s.id) === 'present'
  ).length;

  const decliningStudents = useMemo(
    () =>
      activeStudents
        .map((s) =>
          computeStudentProgressReport(
            s,
            activeStudents,
            data.exams,
            data.marks,
            data.settings.passingPercentage
          )
        )
        .filter((r) => r.trend === 'continuously_declining'),
    [activeStudents, data.exams, data.marks, data.settings.passingPercentage]
  );

  const getFeeReminderHref = (row: (typeof feeRows)[number]) => {
    const phone = sanitizePhoneForWhatsApp(row.student.parentPhone);
    if (!phone) return '#';
    const message = buildFeeWhatsAppMessage({
      settings: data.settings,
      student: row.student,
      fee: row.record || {
        id: 'temp',
        studentId: row.student.id,
        month: currentMonth,
        amountDue: row.amountDue,
        amountPaid: row.amountPaid,
        status: row.status,
      },
    });
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  };

  if (activeStudents.length === 0) {
    return (
      <div className="space-y-6">
        <section className="lux-card rounded-2xl p-6 sm:p-10 text-center max-w-2xl mx-auto mt-6">
          <div className="w-12 h-12 rounded-xl neu-icon-tile flex items-center justify-center mx-auto mb-4">
            <Users className="w-6 h-6 text-[#C4A050]" />
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-stone-100 text-balance">
            Welcome to {data.settings.academyName}
          </h2>
          <p className="text-sm text-stone-400 mt-2 max-w-md mx-auto leading-relaxed">
            Automate your home tuition register: enroll students with parent phone
            numbers, track monthly fees, enter subject marks, and send classical
            result cards directly to parents.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
            <button
              type="button"
              onClick={onOpenAddStudent}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl lux-btn-primary text-[#120F08] text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Student</span>
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl neu-btn text-stone-200 text-sm font-medium"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#C4A050]" />
              <span>Load Sample Batch (4 Students)</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Access Widgets */}
      <section aria-label="Quick access actions">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-medium text-stone-300">Quick Access</h2>
          <span className="text-xs text-stone-400 font-mono tabular-nums">
            {formatMonthLabel(currentMonth)}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <button
            type="button"
            onClick={() => onOpenStudentProgress(null)}
            className="flex items-center gap-3 p-4 rounded-2xl lux-card-interactive border-[#A98436]/30 text-left min-h-[72px]"
          >
            <div className="w-10 h-10 rounded-xl neu-icon-tile flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5 text-[#CFAF64]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-100 truncate">
                Student Progress
              </p>
              <p className="text-xs text-[#C4A050]/85 truncate">
                {decliningStudents.length > 0
                  ? `${decliningStudents.length} declining`
                  : 'Profiles & graphs'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenAddStudent}
            className="flex items-center gap-3 p-4 rounded-2xl lux-card-interactive text-left min-h-[72px]"
          >
            <div className="w-10 h-10 rounded-xl neu-icon-tile flex items-center justify-center shrink-0">
              <UserPlus className="w-5 h-5 text-[#C4A050]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-100 truncate">Add Student</p>
              <p className="text-xs text-stone-400 truncate">Enroll &amp; set fee</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('fees')}
            className="flex items-center gap-3 p-4 rounded-2xl lux-card-interactive text-left min-h-[72px]"
          >
            <div className="w-10 h-10 rounded-xl neu-icon-tile flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-[#C4A050]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-100 truncate">Manage Fees</p>
              <p className="text-xs text-stone-400 truncate">
                {unpaidRows.length} pending
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('marks')}
            className="flex items-center gap-3 p-4 rounded-2xl lux-card-interactive text-left min-h-[72px]"
          >
            <div className="w-10 h-10 rounded-xl neu-icon-tile flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-5 h-5 text-[#C4A050]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-100 truncate">Enter Marks</p>
              <p className="text-xs text-stone-400 truncate">One-list &amp; cards</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="flex items-center gap-3 p-4 rounded-2xl lux-card-interactive text-left min-h-[72px]"
          >
            <div className="w-10 h-10 rounded-xl neu-icon-tile flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5 text-[#C4A050]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-stone-100 truncate">Attendance</p>
              <p className="text-xs text-stone-400 truncate">
                {presentTodayCount}/{activeStudents.length} today
              </p>
            </div>
          </button>
        </div>

        {decliningStudents.length > 0 && (
          <div className="mt-4 p-4 rounded-2xl lux-card bg-rose-950/25 border-rose-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-rose-200">
              <div className="w-8 h-8 rounded-xl neu-icon-tile border-rose-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
              </div>
              <span>
                <strong className="text-rose-300">Attention:</strong>{' '}
                {decliningStudents.map((r) => r.student.name).join(', ')}{' '}
                {decliningStudents.length === 1 ? 'has' : 'have'} continuously
                declining test scores.
              </span>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              {decliningStudents.slice(0, 3).map((r) => (
                <button
                  key={r.student.id}
                  type="button"
                  onClick={() => onOpenStudentProgress(r.student.id)}
                  className="px-3.5 py-1.5 rounded-xl neu-btn border-rose-500/30 text-xs font-medium text-stone-100 whitespace-nowrap"
                >
                  Inspect {r.student.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4-Column KPI Strip */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="p-4 sm:p-5 rounded-2xl lux-card">
          <p className="text-xs text-stone-400">Active Students</p>
          <p className="text-2xl font-bold text-stone-100 mt-1.5 font-mono tabular-nums">
            {activeStudents.length}
          </p>
          <p className="text-xs text-stone-400 mt-1">
            {presentTodayCount} marked present today
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl lux-card">
          <p className="text-xs text-stone-400">Collected ({formatMonthLabel(currentMonth).split(' ')[0]})</p>
          <p className="text-2xl font-bold text-emerald-400 mt-1.5 font-mono tabular-nums">
            {formatCurrency(totalCollected, data.settings.currencySymbol)}
          </p>
          <p className="text-xs text-stone-400 mt-1 font-mono tabular-nums">
            {collectionPct}% of {formatCurrency(totalExpected, data.settings.currencySymbol)}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenPendingFees ? onOpenPendingFees() : onNavigate('fees')
          }
          className="p-4 sm:p-5 rounded-2xl lux-card-interactive text-left w-full cursor-pointer"
        >
          <p className="text-xs text-stone-400">Pending Fee Balance</p>
          <p className="text-2xl font-bold text-[#66101F] mt-1.5 font-mono tabular-nums">
            {formatCurrency(totalPending, data.settings.currencySymbol)}
          </p>
          <p className="text-xs text-stone-400 mt-1">
            {unpaidRows.length} student{unpaidRows.length === 1 ? '' : 's'} with dues
          </p>
        </button>

        <div className="p-4 sm:p-5 rounded-2xl lux-card">
          <p className="text-xs text-stone-400">Latest Exam Average</p>
          <p className="text-2xl font-bold text-[#C4A050] mt-1.5 font-mono tabular-nums">
            {gradedStudents.length > 0 ? `${avgScore.toFixed(1)}%` : '—'}
          </p>
          <p className="text-xs text-stone-400 mt-1 truncate">
            {latestExam ? latestExam.title : 'No exam recorded'}
          </p>
        </div>
      </section>

      {/* Main Two-Column Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Pending & Overdue Fees Queue */}
        <section className="lg:col-span-7 lux-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#A98436]/15 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-stone-100">
                Pending Fee Follow-Ups
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                {formatMonthLabel(currentMonth)} · One-tap mark paid or remind parent
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('fees')}
              className="px-3 py-1.5 rounded-xl neu-btn text-xs font-medium text-[#C4A050] hover:text-[#D4B770] whitespace-nowrap"
            >
              View All Fees
            </button>
          </div>

          {unpaidRows.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-stone-100">
                All monthly fees collected!
              </p>
              <p className="text-xs text-stone-400 mt-1">
                Every active student is marked paid or waived for{' '}
                {formatMonthLabel(currentMonth)}.
              </p>
            </div>
          ) : (
            <div className="p-3.5 space-y-3">
              {unpaidRows.slice(0, 6).map((row) => (
                <div
                  key={row.student.id}
                  className="px-4 py-3.5 rounded-xl neu-subcard flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-stone-100 truncate">
                        {row.student.name}
                      </p>
                      <span
                        className={`text-xs font-medium ${getFeeStatusClasses(
                          row.status
                        )}`}
                      >
                        {getFeeStatusLabel(row.status)}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 mt-0.5 truncate">
                      {row.student.studentClass} · Parent: {row.student.parentPhone}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-sm font-semibold font-mono tabular-nums text-stone-100">
                      {formatCurrency(row.remaining, data.settings.currencySymbol)}
                    </span>
                    <div className="flex items-center gap-2">
                      {sanitizePhoneForWhatsApp(row.student.parentPhone) && (
                        <a
                          href={getFeeReminderHref(row)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3 py-1.5 rounded-xl neu-btn text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                          title="Send WhatsApp reminder to parent"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Remind</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateFeeStatus({
                            studentId: row.student.id,
                            month: currentMonth,
                            status: 'paid',
                            amountDue: row.amountDue,
                            amountPaid: row.amountDue,
                            method: 'Cash',
                          })
                        }
                        className="min-h-[36px] px-3.5 py-1.5 rounded-xl lux-btn-primary text-xs font-semibold text-[#120F08] whitespace-nowrap"
                      >
                        Mark Paid
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Exam Results & Today's Attendance */}
        <div className="lg:col-span-5 space-y-6">
          {/* Latest Exam Results */}
          <section className="lux-card rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#A98436]/15 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-stone-100 truncate">
                  {latestExam ? latestExam.title : 'Exam Results'}
                </h2>
                <p className="text-xs text-stone-400 mt-0.5">
                  Tap a student to view & share Classical Result Card
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('marks')}
                className="px-3 py-1.5 rounded-xl neu-btn text-xs font-medium text-[#C4A050] hover:text-[#D4B770] whitespace-nowrap shrink-0"
              >
                Marks Book
              </button>
            </div>

            {gradedStudents.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-stone-300">No marks entered yet</p>
                <button
                  type="button"
                  onClick={() => onNavigate('marks')}
                  className="mt-3 px-4 py-2 rounded-xl lux-btn-primary text-xs font-semibold text-[#120F08]"
                >
                  Enter Exam Marks
                </button>
              </div>
            ) : (
              <div className="p-3.5 space-y-2.5">
                {gradedStudents.slice(0, 5).map(({student, summary}) => (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() => latestExam && onOpenResultCard(student, latestExam.id)}
                    className="w-full px-4 py-3 rounded-xl neu-btn flex items-center justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-100 truncate">
                        {student.name}
                      </p>
                      <p className="text-xs text-stone-400 truncate">
                        {student.studentClass} · {summary.rows.length} subjects
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold font-mono tabular-nums text-stone-100">
                        {summary.overallPercentage.toFixed(1)}%
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          summary.passed ? 'text-[#C4A050]' : 'text-rose-400'
                        }`}
                      >
                        Grade {summary.overallGrade}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Today's Quick Attendance */}
          <section className="lux-card rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#A98436]/15 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-stone-100">
                  Today&apos;s Attendance
                </h2>
                <p className="text-xs text-stone-400 mt-0.5 font-mono tabular-nums">
                  {today}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="px-3 py-1.5 rounded-xl neu-btn text-xs font-medium text-[#C4A050] hover:text-[#D4B770] whitespace-nowrap"
              >
                Full Register
              </button>
            </div>
            <div className="p-3.5 space-y-2.5">
              {activeStudents.slice(0, 4).map((student) => {
                const status = todayAttendanceMap.get(student.id);
                return (
                  <div
                    key={student.id}
                    className="px-4 py-3 rounded-xl neu-subcard flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-stone-100 truncate">
                        {student.name}
                      </p>
                      <p className="text-xs text-stone-400 truncate">
                        {student.batchTiming || student.studentClass}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(['present', 'absent', 'late'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onSetAttendance(today, student.id, st)}
                          className={`min-w-[32px] px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                            status === st
                              ? st === 'present'
                                ? 'bg-emerald-600 text-white shadow-[-3px_-3px_8px_rgba(52,47,38,0.24),5px_8px_16px_rgba(0,0,0,0.88),0_6px_16px_-6px_rgba(169, 132, 54,0.3)]'
                                : st === 'absent'
                                  ? 'bg-rose-600 text-white shadow-[-3px_-3px_8px_rgba(52,47,38,0.24),5px_8px_16px_rgba(0,0,0,0.88),0_6px_16px_-6px_rgba(169, 132, 54,0.3)]'
                                  : 'bg-amber-600 text-white shadow-[-3px_-3px_8px_rgba(52,47,38,0.24),5px_8px_16px_rgba(0,0,0,0.88),0_6px_16px_-6px_rgba(169, 132, 54,0.3)]'
                              : 'neu-btn text-stone-400 hover:text-stone-100'
                          }`}
                        >
                          {st[0].toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
