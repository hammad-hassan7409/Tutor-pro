export type FeeStatus = 'paid' | 'pending' | 'partial' | 'overdue' | 'waived';

export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Mobile Wallet' | 'Card';

export type AttendanceStatus = 'present' | 'absent' | 'late';

export type TabView =
  | 'dashboard'
  | 'students'
  | 'progress'
  | 'fees'
  | 'marks'
  | 'attendance'
  | 'settings';

export interface SubjectConfig {
  id: string;
  name: string;
  maxMarks: number;
}

export interface Student {
  id: string;
  rollNo: string;
  name: string;
  fatherName: string;
  parentPhone: string;
  studentClass: string;
  batchTiming: string;
  monthlyFee: number;
  subjects: SubjectConfig[];
  admissionDate: string;
  notes?: string;
  active: boolean;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  month: string; // YYYY-MM
  amountDue: number;
  amountPaid: number;
  status: FeeStatus;
  paidDate?: string;
  method?: PaymentMethod;
  notes?: string;
}

export interface Exam {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  term: string;
}

export interface MarkEntry {
  id: string;
  examId: string;
  studentId: string;
  subjectId: string;
  subjectName: string;
  obtainedMarks: number;
  maxMarks: number;
}

export interface ExamStudentRemark {
  examId: string;
  studentId: string;
  remark: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  status: AttendanceStatus;
}

export interface AcademySettings {
  academyName: string;
  tutorName: string;
  tagline: string;
  address: string;
  contactPhone: string;
  currencySymbol: string;
  passingPercentage: number;
}

export interface TutorStoreData {
  settings: AcademySettings;
  students: Student[];
  feeRecords: FeeRecord[];
  exams: Exam[];
  marks: MarkEntry[];
  remarks: ExamStudentRemark[];
  attendance: AttendanceRecord[];
}
