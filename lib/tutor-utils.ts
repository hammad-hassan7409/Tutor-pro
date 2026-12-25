import {
  AcademySettings,
  Exam,
  FeeRecord,
  FeeStatus,
  MarkEntry,
  Student,
  TutorStoreData,
} from '@/types/tutor';

export const PRESET_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Computer Science',
  'Urdu',
  'Islamiat',
  'Pakistan Studies',
  'General Science',
  'Accounting',
  'Economics',
];

export const DEFAULT_SETTINGS: AcademySettings = {
  academyName: 'Al-Noor Home Tuition Academy',
  tutorName: 'Prof. Tariq Mahmood',
  tagline: 'Excellence in Personal Home Coaching & Exam Preparation',
  address: 'House 14-B, Street 6, Model Town',
  contactPhone: '+92 300 0000000',
  currencySymbol: 'Rs.',
  passingPercentage: 40,
};

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = Number(mStr) || 1;
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return monthKey;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('en-US', {month: 'long', year: 'numeric'});
}

export function formatDateReadable(dateKey: string): string {
  if (!dateKey) return '—';
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrency(amount: number, symbol: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function validatePhoneNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function sanitizePhoneForWhatsApp(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    return digits.slice(2);
  }
  return digits;
}

export function calculateGrade(percentage: number, passingPercentage = 40): string {
  if (percentage < passingPercentage) return 'F';
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  return 'E';
}

export function getDefaultRemark(percentage: number, passingPercentage = 40): string {
  if (percentage >= 90) return 'Outstanding academic performance. Keep up the dedication!';
  if (percentage >= 80) return 'Excellent result with strong conceptual clarity.';
  if (percentage >= 70) return 'Very good progress. Aim for even higher precision.';
  if (percentage >= 60) return 'Good effort. Regular revision will boost scores further.';
  if (percentage >= passingPercentage) return 'Satisfactory result. Needs extra practice in weaker topics.';
  return 'Needs focused improvement and regular parent-tutor follow-up.';
}

export function getFeeStatusLabel(status: FeeStatus): string {
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'pending':
      return 'Pending';
    case 'partial':
      return 'Partial';
    case 'overdue':
      return 'Overdue';
    case 'waived':
      return 'Waived';
  }
}

export function getFeeStatusClasses(status: FeeStatus): string {
  switch (status) {
    case 'paid':
      return 'text-emerald-400';
    case 'pending':
      return 'text-amber-300';
    case 'partial':
      return 'text-[#C4A050]';
    case 'overdue':
      return 'text-rose-400';
    case 'waived':
      return 'text-stone-400';
  }
}

export interface StudentExamSummary {
  rows: Array<{
    subjectId: string;
    subjectName: string;
    maxMarks: number;
    obtainedMarks: number;
    percentage: number;
    grade: string;
    passed: boolean;
  }>;
  totalObtained: number;
  totalMax: number;
  overallPercentage: number;
  overallGrade: string;
  passed: boolean;
}

export function computeStudentExamSummary(
  student: Student,
  examId: string,
  allMarks: MarkEntry[],
  passingPercentage: number
): StudentExamSummary {
  const studentMarks = allMarks.filter(
    (m) => m.examId === examId && m.studentId === student.id
  );

  const markBySubjectId = new Map<string, MarkEntry>();
  for (const entry of studentMarks) {
    markBySubjectId.set(entry.subjectId, entry);
  }

  const rows = student.subjects.map((sub) => {
    const entry = markBySubjectId.get(sub.id);
    const maxMarks = entry ? entry.maxMarks : sub.maxMarks;
    const obtainedMarks = entry ? entry.obtainedMarks : 0;
    const pct = maxMarks > 0 ? (obtainedMarks / maxMarks) * 100 : 0;
    const grade = calculateGrade(pct, passingPercentage);
    const passed = pct >= passingPercentage;
    return {
      subjectId: sub.id,
      subjectName: sub.name,
      maxMarks,
      obtainedMarks,
      percentage: pct,
      grade,
      passed,
    };
  });

  // Include any extra mark entries whose subject was later removed from student profile
  for (const entry of studentMarks) {
    if (!student.subjects.some((s) => s.id === entry.subjectId)) {
      const pct = entry.maxMarks > 0 ? (entry.obtainedMarks / entry.maxMarks) * 100 : 0;
      rows.push({
        subjectId: entry.subjectId,
        subjectName: entry.subjectName,
        maxMarks: entry.maxMarks,
        obtainedMarks: entry.obtainedMarks,
        percentage: pct,
        grade: calculateGrade(pct, passingPercentage),
        passed: pct >= passingPercentage,
      });
    }
  }

  const totalObtained = rows.reduce((acc, r) => acc + r.obtainedMarks, 0);
  const totalMax = rows.reduce((acc, r) => acc + r.maxMarks, 0);
  const overallPercentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
  const overallGrade = calculateGrade(overallPercentage, passingPercentage);
  const passed = rows.length > 0 && overallPercentage >= passingPercentage;

  return {
    rows,
    totalObtained,
    totalMax,
    overallPercentage,
    overallGrade,
    passed,
  };
}

export function buildResultWhatsAppMessage(params: {
  settings: AcademySettings;
  student: Student;
  exam: Exam;
  summary: StudentExamSummary;
  remark: string;
}): string {
  const {settings, student, exam, summary, remark} = params;
  const lines: string[] = [
    `*${settings.academyName.toUpperCase()}*`,
    `Academic Result Card — ${exam.title}`,
    `Date: ${formatDateReadable(exam.date)}`,
    ``,
    `Student: *${student.name}*`,
    `Father's Name: ${student.fatherName}`,
    `Roll No: ${student.rollNo} | Class: ${student.studentClass}`,
    `--------------------------------`,
    `*Subject-Wise Marks:*`,
  ];

  for (const r of summary.rows) {
    lines.push(
      `• ${r.subjectName}: *${r.obtainedMarks}/${r.maxMarks}* (${r.percentage.toFixed(1)}% · Grade ${r.grade})`
    );
  }

  lines.push(`--------------------------------`);
  lines.push(
    `*Total Marks:* ${summary.totalObtained} / ${summary.totalMax}`
  );
  lines.push(
    `*Percentage:* ${summary.overallPercentage.toFixed(1)}% | *Grade:* ${summary.overallGrade}`
  );
  lines.push(`*Result:* ${summary.passed ? 'PASSED' : 'NEEDS IMPROVEMENT'}`);
  if (remark.trim()) {
    lines.push(`*Tutor Remarks:* ${remark.trim()}`);
  }
  lines.push(``);
  lines.push(`Regards,`);
  lines.push(`${settings.tutorName} — ${settings.academyName}`);

  return lines.join('\n');
}

export function buildFeeWhatsAppMessage(params: {
  settings: AcademySettings;
  student: Student;
  fee: FeeRecord;
}): string {
  const {settings, student, fee} = params;
  const monthLabel = formatMonthLabel(fee.month);
  const remaining = Math.max(0, fee.amountDue - fee.amountPaid);

  if (fee.status === 'paid') {
    return [
      `*${settings.academyName}*`,
      `Fee Payment Receipt — ${monthLabel}`,
      ``,
      `Dear Parent of *${student.name}* (S/O, D/O ${student.fatherName}),`,
      `Monthly tuition fee of *${formatCurrency(fee.amountPaid, settings.currencySymbol)}* for ${monthLabel} has been received${fee.method ? ` via ${fee.method}` : ''}.`,
      `Status: *PAID*`,
      ``,
      `Thank you,`,
      `${settings.tutorName}`,
    ].join('\n');
  }

  return [
    `*${settings.academyName}*`,
    `Monthly Fee Reminder — ${monthLabel}`,
    ``,
    `Assalam-o-Alaikum / Dear Parent of *${student.name}* (${student.studentClass}),`,
    `This is a polite reminder regarding the tuition fee for *${monthLabel}*.`,
    `• Total Monthly Fee: ${formatCurrency(fee.amountDue, settings.currencySymbol)}`,
    ...(fee.amountPaid > 0
      ? [
          `• Amount Paid: ${formatCurrency(fee.amountPaid, settings.currencySymbol)}`,
          `• Remaining Balance: *${formatCurrency(remaining, settings.currencySymbol)}*`,
        ]
      : [`• Pending Amount: *${formatCurrency(remaining, settings.currencySymbol)}*`]),
    `• Status: *${getFeeStatusLabel(fee.status).toUpperCase()}*`,
    ``,
    `Kindly clear the dues at your earliest convenience. Thank you!`,
    `${settings.tutorName}`,
  ].join('\n');
}

export function createSampleBatchData(): TutorStoreData {
  const currentMonth = getCurrentMonthKey();
  const prevMonth = shiftMonth(currentMonth, -1);
  const today = getTodayDateKey();

  const s1Id = 'stu_sample_1';
  const s2Id = 'stu_sample_2';
  const s3Id = 'stu_sample_3';
  const s4Id = 'stu_sample_4';

  const students: Student[] = [
    {
      id: s1Id,
      rollNo: 'TD-101',
      name: 'Zainab Fatima',
      fatherName: 'Muhammad Imran',
      parentPhone: '+923001234567',
      studentClass: 'Grade 10 (Science)',
      batchTiming: '4:00 PM – 6:00 PM',
      monthlyFee: 6000,
      admissionDate: `${prevMonth}-01`,
      active: true,
      subjects: [
        {id: 'sub_1a', name: 'Mathematics', maxMarks: 100},
        {id: 'sub_1b', name: 'Physics', maxMarks: 100},
        {id: 'sub_1c', name: 'Chemistry', maxMarks: 100},
        {id: 'sub_1d', name: 'English', maxMarks: 100},
      ],
    },
    {
      id: s2Id,
      rollNo: 'TD-102',
      name: 'Hamza Raza',
      fatherName: 'Tariq Raza',
      parentPhone: '+923217654321',
      studentClass: 'Grade 10 (Science)',
      batchTiming: '4:00 PM – 6:00 PM',
      monthlyFee: 5500,
      admissionDate: `${prevMonth}-03`,
      active: true,
      subjects: [
        {id: 'sub_2a', name: 'Mathematics', maxMarks: 100},
        {id: 'sub_2b', name: 'Physics', maxMarks: 100},
        {id: 'sub_2c', name: 'Computer Science', maxMarks: 100},
        {id: 'sub_2d', name: 'English', maxMarks: 100},
      ],
    },
    {
      id: s3Id,
      rollNo: 'TD-103',
      name: 'Ayesha Siddiqui',
      fatherName: 'Khalid Mehmood',
      parentPhone: '+923339876543',
      studentClass: 'Grade 9',
      batchTiming: '6:00 PM – 7:30 PM',
      monthlyFee: 5000,
      admissionDate: `${prevMonth}-05`,
      active: true,
      subjects: [
        {id: 'sub_3a', name: 'Mathematics', maxMarks: 100},
        {id: 'sub_3b', name: 'Biology', maxMarks: 100},
        {id: 'sub_3c', name: 'Chemistry', maxMarks: 100},
        {id: 'sub_3d', name: 'English', maxMarks: 100},
      ],
    },
    {
      id: s4Id,
      rollNo: 'TD-104',
      name: 'Bilal Ahmed',
      fatherName: 'Nadeem Ahmed',
      parentPhone: '+923451122334',
      studentClass: 'Grade 9',
      batchTiming: '6:00 PM – 7:30 PM',
      monthlyFee: 4500,
      admissionDate: `${prevMonth}-10`,
      active: true,
      subjects: [
        {id: 'sub_4a', name: 'Mathematics', maxMarks: 100},
        {id: 'sub_4b', name: 'General Science', maxMarks: 100},
        {id: 'sub_4c', name: 'English', maxMarks: 100},
      ],
    },
  ];

  const feeRecords: FeeRecord[] = [
    {
      id: 'fee_1_curr',
      studentId: s1Id,
      month: currentMonth,
      amountDue: 6000,
      amountPaid: 6000,
      status: 'paid',
      paidDate: `${currentMonth}-04`,
      method: 'Bank Transfer',
    },
    {
      id: 'fee_2_curr',
      studentId: s2Id,
      month: currentMonth,
      amountDue: 5500,
      amountPaid: 3000,
      status: 'partial',
      paidDate: `${currentMonth}-06`,
      method: 'Cash',
      notes: 'Remaining Rs. 2,500 promised on 15th',
    },
    {
      id: 'fee_3_curr',
      studentId: s3Id,
      month: currentMonth,
      amountDue: 5000,
      amountPaid: 0,
      status: 'pending',
    },
    {
      id: 'fee_4_curr',
      studentId: s4Id,
      month: currentMonth,
      amountDue: 4500,
      amountPaid: 0,
      status: 'overdue',
      notes: 'Last month reminder sent',
    },
  ];

  const twoMonthsAgo = shiftMonth(currentMonth, -2);
  const threeMonthsAgo = shiftMonth(currentMonth, -3);

  const exam1Id = 'exam_monthly_1';
  const exam2Id = 'exam_monthly_2';
  const exam3Id = 'exam_monthly_3';
  const exam4Id = 'exam_monthly_4';
  const exams: Exam[] = [
    {
      id: exam1Id,
      title: 'Monthly Test — Series I',
      date: `${threeMonthsAgo}-24`,
      term: 'Term I',
    },
    {
      id: exam2Id,
      title: 'Monthly Test — Series II',
      date: `${twoMonthsAgo}-25`,
      term: 'Term I',
    },
    {
      id: exam3Id,
      title: 'Mid-Term Assessment',
      date: `${prevMonth}-25`,
      term: 'Term I',
    },
    {
      id: exam4Id,
      title: 'Monthly Test — Series IV',
      date: today,
      term: 'Term II',
    },
  ];

  const marks: MarkEntry[] = [
    // Series I
    {id: 'm1_1', examId: exam1Id, studentId: s1Id, subjectId: 'sub_1a', subjectName: 'Mathematics', obtainedMarks: 80, maxMarks: 100},
    {id: 'm1_2', examId: exam1Id, studentId: s1Id, subjectId: 'sub_1b', subjectName: 'Physics', obtainedMarks: 78, maxMarks: 100},
    {id: 'm1_3', examId: exam1Id, studentId: s1Id, subjectId: 'sub_1c', subjectName: 'Chemistry', obtainedMarks: 84, maxMarks: 100},
    {id: 'm1_4', examId: exam1Id, studentId: s1Id, subjectId: 'sub_1d', subjectName: 'English', obtainedMarks: 77, maxMarks: 100},

    {id: 'm1_5', examId: exam1Id, studentId: s2Id, subjectId: 'sub_2a', subjectName: 'Mathematics', obtainedMarks: 68, maxMarks: 100},
    {id: 'm1_6', examId: exam1Id, studentId: s2Id, subjectId: 'sub_2b', subjectName: 'Physics', obtainedMarks: 65, maxMarks: 100},
    {id: 'm1_7', examId: exam1Id, studentId: s2Id, subjectId: 'sub_2c', subjectName: 'Computer Science', obtainedMarks: 80, maxMarks: 100},
    {id: 'm1_8', examId: exam1Id, studentId: s2Id, subjectId: 'sub_2d', subjectName: 'English', obtainedMarks: 70, maxMarks: 100},

    {id: 'm1_9', examId: exam1Id, studentId: s3Id, subjectId: 'sub_3a', subjectName: 'Mathematics', obtainedMarks: 81, maxMarks: 100},
    {id: 'm1_10', examId: exam1Id, studentId: s3Id, subjectId: 'sub_3b', subjectName: 'Biology', obtainedMarks: 85, maxMarks: 100},
    {id: 'm1_11', examId: exam1Id, studentId: s3Id, subjectId: 'sub_3c', subjectName: 'Chemistry', obtainedMarks: 78, maxMarks: 100},
    {id: 'm1_12', examId: exam1Id, studentId: s3Id, subjectId: 'sub_3d', subjectName: 'English', obtainedMarks: 80, maxMarks: 100},

    {id: 'm1_13', examId: exam1Id, studentId: s4Id, subjectId: 'sub_4a', subjectName: 'Mathematics', obtainedMarks: 74, maxMarks: 100},
    {id: 'm1_14', examId: exam1Id, studentId: s4Id, subjectId: 'sub_4b', subjectName: 'General Science', obtainedMarks: 76, maxMarks: 100},
    {id: 'm1_15', examId: exam1Id, studentId: s4Id, subjectId: 'sub_4c', subjectName: 'English', obtainedMarks: 78, maxMarks: 100},

    // Series II
    {id: 'm2_1', examId: exam2Id, studentId: s1Id, subjectId: 'sub_1a', subjectName: 'Mathematics', obtainedMarks: 85, maxMarks: 100},
    {id: 'm2_2', examId: exam2Id, studentId: s1Id, subjectId: 'sub_1b', subjectName: 'Physics', obtainedMarks: 82, maxMarks: 100},
    {id: 'm2_3', examId: exam2Id, studentId: s1Id, subjectId: 'sub_1c', subjectName: 'Chemistry', obtainedMarks: 86, maxMarks: 100},
    {id: 'm2_4', examId: exam2Id, studentId: s1Id, subjectId: 'sub_1d', subjectName: 'English', obtainedMarks: 80, maxMarks: 100},

    {id: 'm2_5', examId: exam2Id, studentId: s2Id, subjectId: 'sub_2a', subjectName: 'Mathematics', obtainedMarks: 71, maxMarks: 100},
    {id: 'm2_6', examId: exam2Id, studentId: s2Id, subjectId: 'sub_2b', subjectName: 'Physics', obtainedMarks: 66, maxMarks: 100},
    {id: 'm2_7', examId: exam2Id, studentId: s2Id, subjectId: 'sub_2c', subjectName: 'Computer Science', obtainedMarks: 83, maxMarks: 100},
    {id: 'm2_8', examId: exam2Id, studentId: s2Id, subjectId: 'sub_2d', subjectName: 'English', obtainedMarks: 73, maxMarks: 100},

    {id: 'm2_9', examId: exam2Id, studentId: s3Id, subjectId: 'sub_3a', subjectName: 'Mathematics', obtainedMarks: 82, maxMarks: 100},
    {id: 'm2_10', examId: exam2Id, studentId: s3Id, subjectId: 'sub_3b', subjectName: 'Biology', obtainedMarks: 84, maxMarks: 100},
    {id: 'm2_11', examId: exam2Id, studentId: s3Id, subjectId: 'sub_3c', subjectName: 'Chemistry', obtainedMarks: 77, maxMarks: 100},
    {id: 'm2_12', examId: exam2Id, studentId: s3Id, subjectId: 'sub_3d', subjectName: 'English', obtainedMarks: 82, maxMarks: 100},

    {id: 'm2_13', examId: exam2Id, studentId: s4Id, subjectId: 'sub_4a', subjectName: 'Mathematics', obtainedMarks: 62, maxMarks: 100},
    {id: 'm2_14', examId: exam2Id, studentId: s4Id, subjectId: 'sub_4b', subjectName: 'General Science', obtainedMarks: 68, maxMarks: 100},
    {id: 'm2_15', examId: exam2Id, studentId: s4Id, subjectId: 'sub_4c', subjectName: 'English', obtainedMarks: 72, maxMarks: 100},

    // Series III (Mid-Term)
    {id: 'm3_1', examId: exam3Id, studentId: s1Id, subjectId: 'sub_1a', subjectName: 'Mathematics', obtainedMarks: 89, maxMarks: 100},
    {id: 'm3_2', examId: exam3Id, studentId: s1Id, subjectId: 'sub_1b', subjectName: 'Physics', obtainedMarks: 85, maxMarks: 100},
    {id: 'm3_3', examId: exam3Id, studentId: s1Id, subjectId: 'sub_1c', subjectName: 'Chemistry', obtainedMarks: 90, maxMarks: 100},
    {id: 'm3_4', examId: exam3Id, studentId: s1Id, subjectId: 'sub_1d', subjectName: 'English', obtainedMarks: 84, maxMarks: 100},

    {id: 'm3_5', examId: exam3Id, studentId: s2Id, subjectId: 'sub_2a', subjectName: 'Mathematics', obtainedMarks: 75, maxMarks: 100},
    {id: 'm3_6', examId: exam3Id, studentId: s2Id, subjectId: 'sub_2b', subjectName: 'Physics', obtainedMarks: 70, maxMarks: 100},
    {id: 'm3_7', examId: exam3Id, studentId: s2Id, subjectId: 'sub_2c', subjectName: 'Computer Science', obtainedMarks: 87, maxMarks: 100},
    {id: 'm3_8', examId: exam3Id, studentId: s2Id, subjectId: 'sub_2d', subjectName: 'English', obtainedMarks: 76, maxMarks: 100},

    {id: 'm3_9', examId: exam3Id, studentId: s3Id, subjectId: 'sub_3a', subjectName: 'Mathematics', obtainedMarks: 80, maxMarks: 100},
    {id: 'm3_10', examId: exam3Id, studentId: s3Id, subjectId: 'sub_3b', subjectName: 'Biology', obtainedMarks: 87, maxMarks: 100},
    {id: 'm3_11', examId: exam3Id, studentId: s3Id, subjectId: 'sub_3c', subjectName: 'Chemistry', obtainedMarks: 75, maxMarks: 100},
    {id: 'm3_12', examId: exam3Id, studentId: s3Id, subjectId: 'sub_3d', subjectName: 'English', obtainedMarks: 80, maxMarks: 100},

    {id: 'm3_13', examId: exam3Id, studentId: s4Id, subjectId: 'sub_4a', subjectName: 'Mathematics', obtainedMarks: 52, maxMarks: 100},
    {id: 'm3_14', examId: exam3Id, studentId: s4Id, subjectId: 'sub_4b', subjectName: 'General Science', obtainedMarks: 60, maxMarks: 100},
    {id: 'm3_15', examId: exam3Id, studentId: s4Id, subjectId: 'sub_4c', subjectName: 'English', obtainedMarks: 66, maxMarks: 100},

    // Series IV (Latest)
    {id: 'm4_1', examId: exam4Id, studentId: s1Id, subjectId: 'sub_1a', subjectName: 'Mathematics', obtainedMarks: 94, maxMarks: 100},
    {id: 'm4_2', examId: exam4Id, studentId: s1Id, subjectId: 'sub_1b', subjectName: 'Physics', obtainedMarks: 91, maxMarks: 100},
    {id: 'm4_3', examId: exam4Id, studentId: s1Id, subjectId: 'sub_1c', subjectName: 'Chemistry', obtainedMarks: 92, maxMarks: 100},
    {id: 'm4_4', examId: exam4Id, studentId: s1Id, subjectId: 'sub_1d', subjectName: 'English', obtainedMarks: 87, maxMarks: 100},

    {id: 'm4_5', examId: exam4Id, studentId: s2Id, subjectId: 'sub_2a', subjectName: 'Mathematics', obtainedMarks: 78, maxMarks: 100},
    {id: 'm4_6', examId: exam4Id, studentId: s2Id, subjectId: 'sub_2b', subjectName: 'Physics', obtainedMarks: 74, maxMarks: 100},
    {id: 'm4_7', examId: exam4Id, studentId: s2Id, subjectId: 'sub_2c', subjectName: 'Computer Science', obtainedMarks: 90, maxMarks: 100},
    {id: 'm4_8', examId: exam4Id, studentId: s2Id, subjectId: 'sub_2d', subjectName: 'English', obtainedMarks: 79, maxMarks: 100},

    {id: 'm4_9', examId: exam4Id, studentId: s3Id, subjectId: 'sub_3a', subjectName: 'Mathematics', obtainedMarks: 83, maxMarks: 100},
    {id: 'm4_10', examId: exam4Id, studentId: s3Id, subjectId: 'sub_3b', subjectName: 'Biology', obtainedMarks: 88, maxMarks: 100},
    {id: 'm4_11', examId: exam4Id, studentId: s3Id, subjectId: 'sub_3c', subjectName: 'Chemistry', obtainedMarks: 76, maxMarks: 100},
    {id: 'm4_12', examId: exam4Id, studentId: s3Id, subjectId: 'sub_3d', subjectName: 'English', obtainedMarks: 81, maxMarks: 100},

    {id: 'm4_13', examId: exam4Id, studentId: s4Id, subjectId: 'sub_4a', subjectName: 'Mathematics', obtainedMarks: 42, maxMarks: 100},
    {id: 'm4_14', examId: exam4Id, studentId: s4Id, subjectId: 'sub_4b', subjectName: 'General Science', obtainedMarks: 51, maxMarks: 100},
    {id: 'm4_15', examId: exam4Id, studentId: s4Id, subjectId: 'sub_4c', subjectName: 'English', obtainedMarks: 60, maxMarks: 100},
  ];

  const attendance = [
    {id: 'att_1', date: today, studentId: s1Id, status: 'present' as const},
    {id: 'att_2', date: today, studentId: s2Id, status: 'present' as const},
    {id: 'att_3', date: today, studentId: s3Id, status: 'late' as const},
    {id: 'att_4', date: today, studentId: s4Id, status: 'absent' as const},
  ];

  return {
    settings: DEFAULT_SETTINGS,
    students,
    feeRecords,
    exams,
    marks,
    remarks: [],
    attendance,
  };
}
