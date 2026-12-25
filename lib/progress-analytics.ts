import {Exam, MarkEntry, Student} from '@/types/tutor';
import {calculateGrade, computeStudentExamSummary} from '@/lib/tutor-utils';

export type PerformanceTrend =
  | 'improving'
  | 'declining'
  | 'continuously_declining'
  | 'stable'
  | 'insufficient';

export interface StudentTestPoint {
  examId: string;
  examTitle: string;
  examDate: string;
  term: string;
  obtainedMarks: number;
  maxMarks: number;
  percentage: number;
  grade: string;
  passed: boolean;
  classAveragePct: number | null;
  diffFromClass: number | null;
}

export interface SubjectPerformanceItem {
  subjectName: string;
  testsCount: number;
  averagePct: number;
  totalObtained: number;
  totalMax: number;
  averageObtained: number;
  averageMax: number;
  latestPct: number;
  classSubjectAveragePct: number | null;
  diffFromClass: number | null;
  needsImprovement: boolean;
  improvementReason: string | null;
}

export interface StudentProgressReport {
  student: Student;
  testsChronological: StudentTestPoint[];
  lastFiveTests: StudentTestPoint[];
  testsTaken: number;
  averageObtained: number;
  averageMax: number;
  overallPercentage: number;
  overallGrade: string;
  classAveragePct: number | null;
  diffFromClass: number | null;
  highestTest: StudentTestPoint | null;
  lowestTest: StudentTestPoint | null;
  trend: PerformanceTrend;
  trendDelta: number; // latest minus previous (or first)
  consecutiveDrops: number;
  subjectPerformance: SubjectPerformanceItem[];
  weakSubjects: SubjectPerformanceItem[];
}

export function computeExamClassAverage(
  examId: string,
  studentClass: string,
  students: Student[],
  marks: MarkEntry[],
  passingPercentage: number
): number | null {
  const peers = students.filter(
    (s) => s.active && s.studentClass === studentClass
  );
  const pool = peers.length > 0 ? peers : students.filter((s) => s.active);

  const pcts: number[] = [];
  for (const peer of pool) {
    const hasMarks = marks.some(
      (m) => m.examId === examId && m.studentId === peer.id
    );
    if (!hasMarks) continue;
    const summary = computeStudentExamSummary(
      peer,
      examId,
      marks,
      passingPercentage
    );
    if (summary.totalMax > 0) {
      pcts.push(summary.overallPercentage);
    }
  }

  if (pcts.length === 0) return null;
  return pcts.reduce((a, b) => a + b, 0) / pcts.length;
}

export function computeClassSubjectAverage(
  subjectName: string,
  studentClass: string,
  students: Student[],
  marks: MarkEntry[]
): number | null {
  const peers = students.filter(
    (s) => s.active && s.studentClass === studentClass
  );
  const peerIds = new Set(
    (peers.length > 0 ? peers : students.filter((s) => s.active)).map(
      (s) => s.id
    )
  );

  const matching = marks.filter(
    (m) =>
      peerIds.has(m.studentId) &&
      m.subjectName.toLowerCase() === subjectName.toLowerCase() &&
      m.maxMarks > 0
  );

  if (matching.length === 0) return null;
  const totalPct = matching.reduce(
    (sum, m) => sum + (m.obtainedMarks / m.maxMarks) * 100,
    0
  );
  return totalPct / matching.length;
}

export function computeStudentProgressReport(
  student: Student,
  students: Student[],
  exams: Exam[],
  marks: MarkEntry[],
  passingPercentage: number
): StudentProgressReport {
  const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));

  const testsChronological: StudentTestPoint[] = [];

  for (const exam of sortedExams) {
    const hasMarks = marks.some(
      (m) => m.examId === exam.id && m.studentId === student.id
    );
    if (!hasMarks) continue;

    const summary = computeStudentExamSummary(
      student,
      exam.id,
      marks,
      passingPercentage
    );
    if (summary.totalMax <= 0) continue;

    const classAvg = computeExamClassAverage(
      exam.id,
      student.studentClass,
      students,
      marks,
      passingPercentage
    );

    testsChronological.push({
      examId: exam.id,
      examTitle: exam.title,
      examDate: exam.date,
      term: exam.term,
      obtainedMarks: summary.totalObtained,
      maxMarks: summary.totalMax,
      percentage: summary.overallPercentage,
      grade: summary.overallGrade,
      passed: summary.passed,
      classAveragePct: classAvg,
      diffFromClass:
        classAvg !== null ? summary.overallPercentage - classAvg : null,
    });
  }

  const testsTaken = testsChronological.length;
  const totalObtainedAll = testsChronological.reduce(
    (sum, t) => sum + t.obtainedMarks,
    0
  );
  const totalMaxAll = testsChronological.reduce((sum, t) => sum + t.maxMarks, 0);
  const averageObtained = testsTaken > 0 ? totalObtainedAll / testsTaken : 0;
  const averageMax = testsTaken > 0 ? totalMaxAll / testsTaken : 0;
  const overallPercentage =
    testsTaken > 0
      ? testsChronological.reduce((sum, t) => sum + t.percentage, 0) / testsTaken
      : 0;
  const overallGrade = calculateGrade(overallPercentage, passingPercentage);

  const testsWithClassAvg = testsChronological.filter(
    (t) => t.classAveragePct !== null
  );
  const classAveragePct =
    testsWithClassAvg.length > 0
      ? testsWithClassAvg.reduce((sum, t) => sum + (t.classAveragePct || 0), 0) /
        testsWithClassAvg.length
      : null;
  const diffFromClass =
    classAveragePct !== null ? overallPercentage - classAveragePct : null;

  let highestTest: StudentTestPoint | null = null;
  let lowestTest: StudentTestPoint | null = null;
  for (const t of testsChronological) {
    if (!highestTest || t.percentage > highestTest.percentage) highestTest = t;
    if (!lowestTest || t.percentage < lowestTest.percentage) lowestTest = t;
  }

  // Trend & consecutive decline calculation
  let consecutiveDrops = 0;
  for (let i = testsChronological.length - 1; i >= 1; i--) {
    if (testsChronological[i].percentage < testsChronological[i - 1].percentage - 0.5) {
      consecutiveDrops++;
    } else {
      break;
    }
  }

  let trend: PerformanceTrend = 'insufficient';
  let trendDelta = 0;
  if (testsChronological.length >= 2) {
    const first = testsChronological[0].percentage;
    const prev = testsChronological[testsChronological.length - 2].percentage;
    const latest = testsChronological[testsChronological.length - 1].percentage;
    trendDelta = latest - prev;
    const overallSlope = latest - first;

    if (consecutiveDrops >= 2) {
      trend = 'continuously_declining';
    } else if (trendDelta <= -2 || overallSlope <= -3) {
      trend = 'declining';
    } else if (trendDelta >= 2 || overallSlope >= 3) {
      trend = 'improving';
    } else {
      trend = 'stable';
    }
  }

  // Subject-wise performance
  const subjectMap = new Map<
    string,
    {
      name: string;
      entries: Array<{obtained: number; max: number; pct: number; date: string}>;
    }
  >();

  for (const exam of sortedExams) {
    const studentExamMarks = marks.filter(
      (m) => m.examId === exam.id && m.studentId === student.id && m.maxMarks > 0
    );
    for (const m of studentExamMarks) {
      const key = m.subjectName.trim().toLowerCase();
      const pct = (m.obtainedMarks / m.maxMarks) * 100;
      const existing = subjectMap.get(key);
      if (existing) {
        existing.entries.push({
          obtained: m.obtainedMarks,
          max: m.maxMarks,
          pct,
          date: exam.date,
        });
      } else {
        subjectMap.set(key, {
          name: m.subjectName.trim(),
          entries: [
            {
              obtained: m.obtainedMarks,
              max: m.maxMarks,
              pct,
              date: exam.date,
            },
          ],
        });
      }
    }
  }

  const subjectPerformance: SubjectPerformanceItem[] = [];
  for (const sub of subjectMap.values()) {
    const count = sub.entries.length;
    const totalObt = sub.entries.reduce((a, b) => a + b.obtained, 0);
    const totalMax = sub.entries.reduce((a, b) => a + b.max, 0);
    const avgPct = sub.entries.reduce((a, b) => a + b.pct, 0) / count;
    const latestPct = sub.entries[sub.entries.length - 1].pct;
    const classSubAvg = computeClassSubjectAverage(
      sub.name,
      student.studentClass,
      students,
      marks
    );
    const subDiff = classSubAvg !== null ? avgPct - classSubAvg : null;

    let needsImprovement = false;
    let improvementReason: string | null = null;
    if (avgPct < passingPercentage) {
      needsImprovement = true;
      improvementReason = `Below passing mark (${passingPercentage}%)`;
    } else if (avgPct < 60) {
      needsImprovement = true;
      improvementReason = 'Average below 60%';
    } else if (subDiff !== null && subDiff <= -10) {
      needsImprovement = true;
      improvementReason = `${Math.abs(subDiff).toFixed(1)}% below class avg`;
    }

    subjectPerformance.push({
      subjectName: sub.name,
      testsCount: count,
      averagePct: avgPct,
      totalObtained: totalObt,
      totalMax,
      averageObtained: totalObt / count,
      averageMax: totalMax / count,
      latestPct,
      classSubjectAveragePct: classSubAvg,
      diffFromClass: subDiff,
      needsImprovement,
      improvementReason,
    });
  }

  subjectPerformance.sort((a, b) => a.averagePct - b.averagePct);
  const weakSubjects = subjectPerformance.filter((s) => s.needsImprovement);
  const lastFiveTests = [...testsChronological].slice(-5).reverse();

  return {
    student,
    testsChronological,
    lastFiveTests,
    testsTaken,
    averageObtained,
    averageMax,
    overallPercentage,
    overallGrade,
    classAveragePct,
    diffFromClass,
    highestTest,
    lowestTest,
    trend,
    trendDelta,
    consecutiveDrops,
    subjectPerformance,
    weakSubjects,
  };
}

export function getTrendMeta(trend: PerformanceTrend): {
  label: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
} {
  switch (trend) {
    case 'improving':
      return {
        label: 'Improving',
        colorClass: 'text-emerald-400',
        bgClass: 'bg-emerald-950/40',
        borderClass: 'border-emerald-500/40',
      };
    case 'continuously_declining':
      return {
        label: 'Continuously Declining',
        colorClass: 'text-rose-400',
        bgClass: 'bg-rose-950/50',
        borderClass: 'border-rose-500/50',
      };
    case 'declining':
      return {
        label: 'Declining',
        colorClass: 'text-amber-400',
        bgClass: 'bg-amber-950/40',
        borderClass: 'border-amber-500/40',
      };
    case 'stable':
      return {
        label: 'Consistent',
        colorClass: 'text-[#DFC070]',
        bgClass: 'bg-[#C8A24A]/10',
        borderClass: 'border-[#C8A24A]/35',
      };
    case 'insufficient':
      return {
        label: 'Needs 2+ Tests',
        colorClass: 'text-stone-400',
        bgClass: 'bg-stone-900/80',
        borderClass: 'border-stone-700',
      };
  }
}
