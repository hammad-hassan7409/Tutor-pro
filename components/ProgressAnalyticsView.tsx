'use client';

import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  CheckCircle2,
  MessageCircle,
  Minus,
  Search,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {Student, TutorStoreData} from '@/types/tutor';
import {
  computeStudentProgressReport,
  getTrendMeta,
  PerformanceTrend,
  StudentProgressReport,
} from '@/lib/progress-analytics';
import {
  formatDateReadable,
  sanitizePhoneForWhatsApp,
} from '@/lib/tutor-utils';

interface ProgressAnalyticsViewProps {
  data: TutorStoreData;
  selectedStudentId: string | null;
  onSelectStudent: (studentId: string | null) => void;
  onOpenResultCard: (student: Student, examId: string) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

function TrendIcon({
  trend,
  className = 'w-4 h-4',
}: {
  trend: PerformanceTrend;
  className?: string;
}) {
  if (trend === 'improving') return <TrendingUp className={className} />;
  if (trend === 'continuously_declining' || trend === 'declining') {
    return <TrendingDown className={className} />;
  }
  return <Minus className={className} />;
}

function PerformanceLineChart({report}: {report: StudentProgressReport}) {
  const points = report.testsChronological;
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="p-8 text-center text-xs text-stone-400">
        No test scores recorded yet for this student.
      </div>
    );
  }

  const width = 680;
  const height = 240;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (index: number) => {
    if (points.length === 1) return padLeft + plotW / 2;
    return padLeft + (index / (points.length - 1)) * plotW;
  };
  const getY = (pct: number) => {
    const clamped = Math.max(0, Math.min(100, pct));
    return padTop + plotH - (clamped / 100) * plotH;
  };

  const studentCoords = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.percentage),
    point: p,
  }));

  const studentLineD = studentCoords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');

  const areaD =
    studentCoords.length > 1
      ? `${studentLineD} L ${studentCoords[studentCoords.length - 1].x} ${
          padTop + plotH
        } L ${studentCoords[0].x} ${padTop + plotH} Z`
      : '';

  const classCoords = points
    .map((p, idx) =>
      p.classAveragePct !== null
        ? {x: getX(idx), y: getY(p.classAveragePct)}
        : null
    )
    .filter((c): c is {x: number; y: number} => c !== null);

  const classLineD =
    classCoords.length > 1
      ? classCoords
          .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
          .join(' ')
      : '';

  const activeIndex =
    hoveredIdx !== null && hoveredIdx < points.length
      ? hoveredIdx
      : points.length - 1;
  const inspected = points[activeIndex];

  return (
    <div className="space-y-3">
      {/* Legend & Active Test Inspector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-stone-300">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#DFC070] inline-block" />
            <span>{report.student.name}</span>
          </span>
          {classCoords.length > 0 && (
            <span className="inline-flex items-center gap-2 text-stone-400">
              <span className="w-3 h-0.5 border-t border-dashed border-stone-400 inline-block" />
              <span>Class Average</span>
            </span>
          )}
        </div>

        {inspected && (
          <div className="text-xs font-mono tabular-nums text-stone-300 bg-[#0C0C0F] border border-[#C8A24A]/20 rounded-xl px-3 py-1.5">
            <span className="font-sans text-stone-400">{inspected.examTitle}: </span>
            <span className="text-stone-100 font-semibold">
              {inspected.percentage.toFixed(1)}%
            </span>{' '}
            ({inspected.obtainedMarks}/{inspected.maxMarks})
            {inspected.classAveragePct !== null && (
              <span className="text-stone-400">
                {' '}
                · Class {inspected.classAveragePct.toFixed(1)}%
              </span>
            )}
          </div>
        )}
      </div>

      {/* Responsive SVG Line & Area Chart */}
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[460px]"
          role="img"
          aria-label={`Performance over time graph for ${report.student.name}`}
        >
          <defs>
            <linearGradient id="studentAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D6B45E" stopOpacity="0.30" />
              <stop offset="100%" stopColor="#D6B45E" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid Lines (0, 25, 50, 75, 100) */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#26231D"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#78716C"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {/* Area Under Student Curve */}
          {areaD && <path d={areaD} fill="url(#studentAreaGrad)" />}

          {/* Dashed Class Average Line */}
          {classLineD && (
            <path
              d={classLineD}
              fill="none"
              stroke="#A8A29E"
              strokeWidth="1.75"
              strokeDasharray="5 4"
            />
          )}

          {/* Student Performance Line */}
          {points.length > 1 && (
            <path
              d={studentLineD}
              fill="none"
              stroke="#DFC070"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Data Points & X-Axis Labels */}
          {studentCoords.map((coord, idx) => {
            const isSelected = idx === activeIndex;
            const shortLabel =
              coord.point.examTitle.length > 14
                ? `${coord.point.examTitle.slice(0, 13)}…`
                : coord.point.examTitle;

            return (
              <g
                key={coord.point.examId}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => setHoveredIdx(idx)}
              >
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={isSelected ? 6 : 4.5}
                  fill={isSelected ? '#E8CF88' : '#C8A24A'}
                  stroke="#0E0E12"
                  strokeWidth="2"
                />
                <text
                  x={coord.x}
                  y={coord.y - 11}
                  textAnchor="middle"
                  fill={isSelected ? '#F5F5F4' : '#A8A29E'}
                  fontSize="10"
                  fontWeight={isSelected ? '600' : '400'}
                  fontFamily="var(--font-mono)"
                >
                  {coord.point.percentage.toFixed(0)}%
                </text>
                <text
                  x={coord.x}
                  y={height - 12}
                  textAnchor="middle"
                  fill="#A8A29E"
                  fontSize="10"
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function ProgressAnalyticsView({
  data,
  selectedStudentId,
  onSelectStudent,
  onOpenResultCard,
}: ProgressAnalyticsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [trendFilter, setTrendFilter] = useState<
    'all' | 'declining' | 'improving'
  >('all');
  const [showAllTests, setShowAllTests] = useState(false);

  const activeStudents = useMemo(
    () => data.students.filter((s) => s.active),
    [data.students]
  );

  const reports = useMemo(() => {
    return activeStudents.map((student) =>
      computeStudentProgressReport(
        student,
        activeStudents,
        data.exams,
        data.marks,
        data.settings.passingPercentage
      )
    );
  }, [
    activeStudents,
    data.exams,
    data.marks,
    data.settings.passingPercentage,
  ]);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of activeStudents) {
      if (s.studentClass) set.add(s.studentClass);
    }
    return Array.from(set).sort();
  }, [activeStudents]);

  const continuouslyDecliningReports = useMemo(
    () => reports.filter((r) => r.trend === 'continuously_declining'),
    [reports]
  );

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (classFilter !== 'all' && r.student.studentClass !== classFilter) {
        return false;
      }
      if (
        trendFilter === 'declining' &&
        r.trend !== 'continuously_declining' &&
        r.trend !== 'declining'
      ) {
        return false;
      }
      if (trendFilter === 'improving' && r.trend !== 'improving') {
        return false;
      }
      if (!q) return true;
      return (
        r.student.name.toLowerCase().includes(q) ||
        r.student.rollNo.toLowerCase().includes(q) ||
        r.student.fatherName.toLowerCase().includes(q) ||
        r.student.studentClass.toLowerCase().includes(q)
      );
    });
  }, [reports, classFilter, trendFilter, searchQuery]);

  const selectedReport = selectedStudentId
    ? reports.find((r) => r.student.id === selectedStudentId) || null
    : null;

  // MODE 2: INDIVIDUAL STUDENT PROGRESS DASHBOARD (only that respective student's data)
  if (selectedReport) {
    const {student} = selectedReport;
    const trendMeta = getTrendMeta(selectedReport.trend);
    const waPhone = sanitizePhoneForWhatsApp(student.parentPhone);
    const latestExamId =
      selectedReport.testsChronological[
        selectedReport.testsChronological.length - 1
      ]?.examId || data.exams[data.exams.length - 1]?.id;

    const displayedTests = showAllTests
      ? [...selectedReport.testsChronological].reverse()
      : selectedReport.lastFiveTests;

    return (
      <div className="space-y-6">
        {/* Top Back & Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setShowAllTests(false);
              onSelectStudent(null);
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs sm:text-sm font-medium text-stone-200 inline-flex items-center gap-2 self-start transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Student Profiles</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {waPhone && (
              <a
                href={`https://wa.me/${waPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs font-medium text-stone-200 inline-flex items-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>WhatsApp Parent</span>
              </a>
            )}
            {latestExamId && (
              <button
                type="button"
                onClick={() => onOpenResultCard(student, latestExamId)}
                className="min-h-[40px] px-4 py-2 rounded-xl lux-btn-primary text-xs sm:text-sm font-semibold text-[#120F08] inline-flex items-center gap-1.5"
              >
                <Award className="w-4 h-4" />
                <span>Open Result Card</span>
              </button>
            )}
          </div>
        </div>

        {/* Student Profile Header Banner */}
        <section className="lux-card rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#C8A24A]/25 to-[#161410] border-2 border-[#DFC070]/60 shadow-[0_0_24px_-4px_rgba(200,162,74,0.35)] flex items-center justify-center text-lg sm:text-xl font-bold text-[#E8CF88] shrink-0">
              {getInitials(student.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold text-stone-100 truncate">
                  {student.name}
                </h2>
                <span className="text-xs font-mono text-[#DFC070]">
                  @{student.rollNo}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-400 mt-1">
                Father: {student.fatherName} · {student.studentClass}
                {student.batchTiming ? ` · ${student.batchTiming}` : ''}
              </p>
              <p className="text-xs text-stone-400 mt-0.5 font-mono">
                Parent: {student.parentPhone}
              </p>
            </div>
          </div>

          <div
            className={`px-4 py-3 rounded-xl border ${trendMeta.bgClass} ${trendMeta.borderClass} shrink-0`}
          >
            <div
              className={`flex items-center gap-2 text-sm font-semibold ${trendMeta.colorClass}`}
            >
              <TrendIcon trend={selectedReport.trend} className="w-4 h-4" />
              <span>{trendMeta.label}</span>
            </div>
            <p className="text-xs text-stone-300 mt-0.5 font-mono tabular-nums">
              {selectedReport.testsTaken >= 2
                ? `${selectedReport.trendDelta >= 0 ? '+' : ''}${selectedReport.trendDelta.toFixed(
                    1
                  )}% vs previous test`
                : `${selectedReport.testsTaken} test recorded`}
            </p>
          </div>
        </section>

        {/* Continuous Decline Alert for This Student */}
        {selectedReport.trend === 'continuously_declining' && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/40 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-rose-200">
              <p className="font-semibold text-rose-300">
                Continuous Decline Detected ({selectedReport.consecutiveDrops}{' '}
                consecutive drops)
              </p>
              <p className="mt-0.5 text-rose-200/80">
                {student.name}&apos;s scores have dropped across recent tests.
                Review the weak subjects below and consider contacting their
                parents.
              </p>
            </div>
          </div>
        )}

        {/* 4-Column Individual Metrics Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 sm:p-5 rounded-2xl lux-card">
            <p className="text-xs text-stone-400">Overall Average</p>
            <p className="text-2xl font-bold text-stone-100 mt-1.5 font-mono tabular-nums">
              {selectedReport.testsTaken > 0
                ? `${selectedReport.overallPercentage.toFixed(1)}%`
                : '—'}
            </p>
            <p className="text-xs text-stone-400 mt-1 font-mono tabular-nums">
              {selectedReport.testsTaken > 0
                ? `Avg ${selectedReport.averageObtained.toFixed(
                    0
                  )} / ${selectedReport.averageMax.toFixed(0)} · Grade ${
                    selectedReport.overallGrade
                  }`
                : 'No graded tests'}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl lux-card">
            <p className="text-xs text-stone-400">vs Class Average</p>
            <p
              className={`text-2xl font-bold mt-1.5 font-mono tabular-nums ${
                selectedReport.diffFromClass === null
                  ? 'text-stone-300'
                  : selectedReport.diffFromClass >= 0
                    ? 'text-emerald-400'
                    : 'text-rose-400'
              }`}
            >
              {selectedReport.diffFromClass !== null
                ? `${selectedReport.diffFromClass >= 0 ? '+' : ''}${selectedReport.diffFromClass.toFixed(
                    1
                  )}%`
                : '—'}
            </p>
            <p className="text-xs text-stone-400 mt-1 font-mono tabular-nums">
              {selectedReport.classAveragePct !== null
                ? `Class Avg ${selectedReport.classAveragePct.toFixed(1)}%`
                : 'No peer comparison yet'}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl lux-card">
            <p className="text-xs text-stone-400">Highest Test Score</p>
            <p className="text-2xl font-bold text-[#DFC070] mt-1.5 font-mono tabular-nums">
              {selectedReport.highestTest
                ? `${selectedReport.highestTest.percentage.toFixed(1)}%`
                : '—'}
            </p>
            <p className="text-xs text-stone-400 mt-1 truncate">
              {selectedReport.highestTest
                ? `${selectedReport.highestTest.obtainedMarks}/${selectedReport.highestTest.maxMarks} · ${selectedReport.highestTest.examTitle}`
                : '—'}
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl lux-card">
            <p className="text-xs text-stone-400">Lowest Test Score</p>
            <p className="text-2xl font-bold text-amber-300 mt-1.5 font-mono tabular-nums">
              {selectedReport.lowestTest
                ? `${selectedReport.lowestTest.percentage.toFixed(1)}%`
                : '—'}
            </p>
            <p className="text-xs text-stone-400 mt-1 truncate">
              {selectedReport.lowestTest
                ? `${selectedReport.lowestTest.obtainedMarks}/${selectedReport.lowestTest.maxMarks} · ${selectedReport.lowestTest.examTitle}`
                : '—'}
            </p>
          </div>
        </section>

        {/* Automatic Performance Over Time Graph */}
        <section className="lux-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-stone-100">
                Performance Over Time
              </h3>
              <p className="text-xs text-stone-400">
                Updates automatically whenever new exam marks are saved
              </p>
            </div>
            <span className="text-xs font-mono text-stone-400">
              {selectedReport.testsTaken} test
              {selectedReport.testsTaken === 1 ? '' : 's'} plotted
            </span>
          </div>
          <PerformanceLineChart report={selectedReport} />
        </section>

        {/* Subject-Wise Performance & Weak Subjects */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 lux-card rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-stone-100">
                Subject-Wise Performance &amp; Class Comparison
              </h3>
              <p className="text-xs text-stone-400">
                Gold bar shows {student.name}&apos;s average; vertical marker shows class average
              </p>
            </div>

            {selectedReport.subjectPerformance.length === 0 ? (
              <p className="text-xs text-stone-400 py-4">
                No subject marks recorded yet.
              </p>
            ) : (
              <div className="space-y-4">
                {selectedReport.subjectPerformance.map((sub) => (
                  <div key={sub.subjectName} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-stone-100">
                          {sub.subjectName}
                        </span>
                        {sub.needsImprovement && (
                          <span className="text-xs font-medium text-rose-400">
                            · Needs Improvement
                          </span>
                        )}
                      </div>
                      <div className="font-mono tabular-nums text-xs text-stone-300">
                        <span className="text-stone-100 font-semibold">
                          {sub.averagePct.toFixed(1)}%
                        </span>
                        {sub.classSubjectAveragePct !== null && (
                          <span className="text-stone-400">
                            {' '}
                            (Class {sub.classSubjectAveragePct.toFixed(1)}%)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="relative w-full h-2.5 bg-[#0C0C0F] border border-[#C8A24A]/20 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          sub.needsImprovement
                            ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                            : 'bg-gradient-to-r from-[#B89038] to-[#E2C374]'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(0, sub.averagePct))}%`,
                        }}
                      />
                      {sub.classSubjectAveragePct !== null && (
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-stone-200"
                          style={{
                            left: `${Math.min(
                              99,
                              Math.max(1, sub.classSubjectAveragePct)
                            )}%`,
                          }}
                          title={`Class Average: ${sub.classSubjectAveragePct.toFixed(1)}%`}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Subjects Needing Improvement Focus Panel */}
          <section className="lg:col-span-4 lux-card rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-base font-semibold text-stone-100">
                Subjects Needing Improvement
              </h3>
              <p className="text-xs text-stone-400">
                Flagged when below 60%, below passing mark, or 10%+ behind class
              </p>
            </div>

            {selectedReport.subjectPerformance.length === 0 ? (
              <p className="text-xs text-stone-400">
                Add test scores to identify focus subjects.
              </p>
            ) : selectedReport.weakSubjects.length === 0 ? (
              <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-200">
                  <p className="font-semibold text-emerald-300">
                    All subjects on track
                  </p>
                  <p className="mt-0.5 text-emerald-200/80">
                    {student.name} is performing solidly across all enrolled
                    subjects.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {selectedReport.weakSubjects.map((sub) => (
                  <div
                    key={sub.subjectName}
                    className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/30 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-stone-100">
                        {sub.subjectName}
                      </span>
                      <span className="text-sm font-mono font-bold text-rose-400">
                        {sub.averagePct.toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-xs text-rose-300/90">
                      {sub.improvementReason}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Last 5 Test Results Table */}
        <section className="lux-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#C8A24A]/15 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-stone-100">
                {showAllTests
                  ? `All Test Results (${selectedReport.testsTaken})`
                  : `Last ${Math.min(5, selectedReport.testsTaken)} Test Results`}
              </h3>
              <p className="text-xs text-stone-400">
                Marks, percentage, grade, and class comparison per test
              </p>
            </div>
            {selectedReport.testsTaken > 5 && (
              <button
                type="button"
                onClick={() => setShowAllTests((v) => !v)}
                className="text-xs font-medium text-[#DFC070] hover:text-[#ECD48E] whitespace-nowrap"
              >
                {showAllTests ? 'Show Last 5 Only' : 'View All Tests'}
              </button>
            )}
          </div>

          {displayedTests.length === 0 ? (
            <div className="p-8 text-center text-xs text-stone-400">
              No test marks recorded for {student.name} yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#C8A24A]/15 text-xs font-medium text-stone-400 bg-[#0B0B0E]">
                    <th className="py-3 px-4">Test / Exam</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Marks</th>
                    <th className="py-3 px-4 text-right">Percentage</th>
                    <th className="py-3 px-4 text-center">Grade</th>
                    <th className="py-3 px-4 text-right">Class Avg</th>
                    <th className="py-3 px-4 text-right">Result Card</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C8A24A]/10 text-sm">
                  {displayedTests.map((t) => (
                    <tr
                      key={t.examId}
                      className="hover:bg-[#19191F] transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-stone-100">
                        {t.examTitle}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-stone-400 whitespace-nowrap">
                        {formatDateReadable(t.examDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-stone-200 whitespace-nowrap">
                        {t.obtainedMarks} / {t.maxMarks}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-stone-100 whitespace-nowrap">
                        {t.percentage.toFixed(1)}%
                      </td>
                      <td
                        className={`py-3 px-4 text-center font-semibold ${
                          t.passed ? 'text-[#DFC070]' : 'text-rose-400'
                        }`}
                      >
                        {t.grade}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs whitespace-nowrap">
                        {t.classAveragePct !== null ? (
                          <span className="text-stone-300">
                            {t.classAveragePct.toFixed(1)}%{' '}
                            <span
                              className={
                                (t.diffFromClass || 0) >= 0
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                              }
                            >
                              ({(t.diffFromClass || 0) >= 0 ? '+' : ''}
                              {(t.diffFromClass || 0).toFixed(1)}%)
                            </span>
                          </span>
                        ) : (
                          <span className="text-stone-500">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenResultCard(student, t.examId)}
                          className="px-3 py-1.5 rounded-xl bg-[#141419] hover:bg-[#C8A24A] border border-[#C8A24A]/25 hover:border-[#E2C374] text-xs font-medium text-stone-200 hover:text-[#120F08] inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>Card</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }

  // MODE 1: SOCIAL-MEDIA-STYLE STUDENT PROFILES DIRECTORY
  return (
    <div className="space-y-5">
      {/* Continuously Declining Alert Banner */}
      {continuouslyDecliningReports.length > 0 && (
        <section className="bg-rose-950/35 border border-rose-500/40 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-rose-300">
                Students With Continuously Declining Performance (
                {continuouslyDecliningReports.length})
              </h2>
              <p className="text-xs text-rose-200/80 mt-0.5">
                Click any profile below to inspect weak subjects and recent test drops.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {continuouslyDecliningReports.map((r) => (
              <button
                key={r.student.id}
                type="button"
                onClick={() => onSelectStudent(r.student.id)}
                className="px-3.5 py-2 rounded-xl bg-[#0C0C0F]/90 hover:bg-rose-950/60 border border-rose-500/40 text-xs text-left transition-colors"
              >
                <span className="font-semibold text-stone-100">{r.student.name}</span>
                <span className="text-rose-300 font-mono ml-2">
                  {r.testsChronological
                    .slice(-3)
                    .map((t) => `${t.percentage.toFixed(0)}%`)
                    .join(' → ')}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#0C0C0F] border border-[#C8A24A]/20 rounded-xl overflow-x-auto">
          {(
            [
              {id: 'all', label: `All Profiles (${reports.length})`},
              {
                id: 'declining',
                label: `Declining (${
                  reports.filter(
                    (r) =>
                      r.trend === 'continuously_declining' ||
                      r.trend === 'declining'
                  ).length
                })`,
              },
              {
                id: 'improving',
                label: `Improving (${
                  reports.filter((r) => r.trend === 'improving').length
                })`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTrendFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all ${
                trendFilter === tab.id
                  ? 'lux-btn-primary text-[#120F08] font-semibold'
                  : 'font-medium text-stone-400 hover:text-stone-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 flex-1 lg:max-w-lg">
          {classOptions.length > 0 && (
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Filter profiles by class"
              className="px-3.5 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-200"
            >
              <option value="all">All Classes</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student profile or ID..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
            />
          </div>
        </div>
      </div>

      {/* Social-Media-Style Student Profile Grid */}
      {reports.length === 0 ? (
        <div className="lux-card rounded-2xl p-10 text-center">
          <BarChart3 className="w-8 h-8 text-[#DFC070] mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-100">No student profiles yet</p>
          <p className="text-xs text-stone-400 mt-1">
            Enroll students and enter exam marks to view individual progress analytics.
          </p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="lux-card rounded-2xl p-8 text-center">
          <p className="text-sm text-stone-300">
            No student profiles match this filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredReports.map((report) => {
            const {student} = report;
            const trendMeta = getTrendMeta(report.trend);
            const isContinuousDecline =
              report.trend === 'continuously_declining';

            return (
              <button
                key={student.id}
                type="button"
                onClick={() => onSelectStudent(student.id)}
                className={`text-left p-5 rounded-2xl lux-card-interactive flex flex-col justify-between gap-4 ${
                  isContinuousDecline
                    ? 'border-rose-500/45 hover:border-rose-400'
                    : ''
                }`}
              >
                {/* Profile Top */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold shrink-0 border-2 ${
                        isContinuousDecline
                          ? 'bg-gradient-to-br from-rose-500/25 to-rose-950/40 border-rose-500/60 text-rose-200'
                          : 'bg-gradient-to-br from-[#C8A24A]/25 to-[#161410] border-[#DFC070]/60 shadow-[0_0_20px_-6px_rgba(200,162,74,0.4)] text-[#E8CF88]'
                      }`}
                    >
                      {getInitials(student.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-stone-100 truncate">
                        {student.name}
                      </h3>
                      <p className="text-xs font-mono text-[#DFC070] truncate">
                        @{student.rollNo}
                      </p>
                      <p className="text-xs text-stone-400 truncate mt-0.5">
                        {student.studentClass} · {student.fatherName}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Social-Style Profile Stats Strip */}
                <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#C8A24A]/15 text-center">
                  <div>
                    <p className="text-base font-bold font-mono tabular-nums text-stone-100">
                      {report.testsTaken > 0
                        ? `${report.overallPercentage.toFixed(1)}%`
                        : '—'}
                    </p>
                    <p className="text-[11px] text-stone-400">Overall Avg</p>
                  </div>
                  <div>
                    <p className="text-base font-bold font-mono tabular-nums text-stone-100">
                      {report.testsTaken}
                    </p>
                    <p className="text-[11px] text-stone-400">Tests</p>
                  </div>
                  <div>
                    <p
                      className={`text-base font-bold font-mono tabular-nums ${
                        report.diffFromClass === null
                          ? 'text-stone-400'
                          : report.diffFromClass >= 0
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                      }`}
                    >
                      {report.diffFromClass !== null
                        ? `${report.diffFromClass >= 0 ? '+' : ''}${report.diffFromClass.toFixed(
                            0
                          )}%`
                        : '—'}
                    </p>
                    <p className="text-[11px] text-stone-400">vs Class</p>
                  </div>
                </div>

                {/* Trend & Action Footer */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${trendMeta.colorClass}`}
                  >
                    <TrendIcon trend={report.trend} className="w-3.5 h-3.5" />
                    <span>{trendMeta.label}</span>
                  </span>
                  <span className="text-[#DFC070] font-medium">
                    Open Dashboard →
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
