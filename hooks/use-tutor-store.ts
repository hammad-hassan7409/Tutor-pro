'use client';

import {useCallback, useSyncExternalStore} from 'react';
import {
  AcademySettings,
  AttendanceStatus,
  Exam,
  FeeRecord,
  FeeStatus,
  PaymentMethod,
  Student,
  SubjectConfig,
  TutorStoreData,
} from '@/types/tutor';
import {
  createId,
  createSampleBatchData,
  DEFAULT_SETTINGS,
  getTodayDateKey,
} from '@/lib/tutor-utils';

const STORAGE_KEY = 'tutordesk_academy_data_v1';

const EMPTY_STORE: TutorStoreData = {
  settings: DEFAULT_SETTINGS,
  students: [],
  feeRecords: [],
  exams: [
    {
      id: 'exam_default_1',
      title: 'Monthly Assessment',
      date: getTodayDateKey(),
      term: 'Term I',
    },
  ],
  marks: [],
  remarks: [],
  attendance: [],
};

let cachedRaw: string | null = null;
let cachedSnapshot: TutorStoreData = EMPTY_STORE;
const listeners = new Set<() => void>();

function normalizeStore(raw: string | null): TutorStoreData {
  if (!raw) return EMPTY_STORE;
  try {
    const parsed = JSON.parse(raw) as Partial<TutorStoreData>;
    return {
      settings: {...DEFAULT_SETTINGS, ...(parsed.settings || {})},
      students: Array.isArray(parsed.students) ? parsed.students : [],
      feeRecords: Array.isArray(parsed.feeRecords) ? parsed.feeRecords : [],
      exams:
        Array.isArray(parsed.exams) && parsed.exams.length > 0
          ? parsed.exams
          : EMPTY_STORE.exams,
      marks: Array.isArray(parsed.marks) ? parsed.marks : [],
      remarks: Array.isArray(parsed.remarks) ? parsed.remarks : [],
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
    };
  } catch {
    return EMPTY_STORE;
  }
}

function getClientSnapshot(): TutorStoreData {
  if (typeof window === 'undefined') return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedSnapshot = normalizeStore(raw);
    }
  } catch {
    // Ignore storage access errors
  }
  return cachedSnapshot;
}

function getServerSnapshot(): TutorStoreData {
  return EMPTY_STORE;
}

function subscribeStore(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', onStorage);
  };
}

function subscribeHydrated(): () => void {
  return () => {};
}

export function useTutorStore() {
  const data = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false
  );

  const persist = useCallback((updater: (prev: TutorStoreData) => TutorStoreData) => {
    const current = getClientSnapshot();
    const next = updater(current);
    try {
      const serialized = JSON.stringify(next);
      cachedRaw = serialized;
      cachedSnapshot = next;
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      cachedSnapshot = next;
    }
    listeners.forEach((listener) => listener());
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<AcademySettings>) => {
      persist((prev) => ({
        ...prev,
        settings: {...prev.settings, ...patch},
      }));
    },
    [persist]
  );

  const addStudent = useCallback(
    (input: Omit<Student, 'id'>) => {
      const newId = createId('stu');
      persist((prev) => ({
        ...prev,
        students: [
          ...prev.students,
          {
            ...input,
            id: newId,
          },
        ],
      }));
      return newId;
    },
    [persist]
  );

  const updateStudent = useCallback(
    (studentId: string, patch: Partial<Omit<Student, 'id'>>) => {
      persist((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? {...s, ...patch} : s
        ),
      }));
    },
    [persist]
  );

  const deleteStudent = useCallback(
    (studentId: string) => {
      persist((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== studentId),
        feeRecords: prev.feeRecords.filter((f) => f.studentId !== studentId),
        marks: prev.marks.filter((m) => m.studentId !== studentId),
        remarks: prev.remarks.filter((r) => r.studentId !== studentId),
        attendance: prev.attendance.filter((a) => a.studentId !== studentId),
      }));
    },
    [persist]
  );

  const addSubjectToStudent = useCallback(
    (studentId: string, name: string, maxMarks = 100) => {
      const cleanName = name.trim();
      if (!cleanName) return null;
      const newSubject: SubjectConfig = {
        id: createId('sub'),
        name: cleanName,
        maxMarks: Math.max(1, maxMarks),
      };
      persist((prev) => ({
        ...prev,
        students: prev.students.map((s) => {
          if (s.id !== studentId) return s;
          if (s.subjects.some((sub) => sub.name.toLowerCase() === cleanName.toLowerCase())) {
            return s;
          }
          return {...s, subjects: [...s.subjects, newSubject]};
        }),
      }));
      return newSubject;
    },
    [persist]
  );

  const upsertFeeRecord = useCallback(
    (params: {
      studentId: string;
      month: string;
      amountDue?: number;
      amountPaid?: number;
      status: FeeStatus;
      paidDate?: string;
      method?: PaymentMethod;
      notes?: string;
    }) => {
      persist((prev) => {
        const student = prev.students.find((s) => s.id === params.studentId);
        const defaultFee = student ? student.monthlyFee : 0;
        const existingIndex = prev.feeRecords.findIndex(
          (f) => f.studentId === params.studentId && f.month === params.month
        );

        if (existingIndex >= 0) {
          const existing = prev.feeRecords[existingIndex];
          const amountDue = params.amountDue ?? existing.amountDue;
          let amountPaid = params.amountPaid ?? existing.amountPaid;
          if (params.status === 'paid' && params.amountPaid === undefined) {
            amountPaid = amountDue;
          } else if (params.status === 'pending' || params.status === 'overdue') {
            if (params.amountPaid === undefined) amountPaid = 0;
          } else if (params.status === 'waived') {
            amountPaid = 0;
          }

          const updated: FeeRecord = {
            ...existing,
            amountDue,
            amountPaid,
            status: params.status,
            paidDate:
              params.status === 'paid' || params.status === 'partial'
                ? params.paidDate ?? existing.paidDate ?? getTodayDateKey()
                : undefined,
            method: params.method ?? existing.method,
            notes: params.notes !== undefined ? params.notes : existing.notes,
          };

          const copy = [...prev.feeRecords];
          copy[existingIndex] = updated;
          return {...prev, feeRecords: copy};
        }

        const amountDue = params.amountDue ?? defaultFee;
        const amountPaid =
          params.amountPaid ?? (params.status === 'paid' ? amountDue : 0);

        const created: FeeRecord = {
          id: createId('fee'),
          studentId: params.studentId,
          month: params.month,
          amountDue,
          amountPaid,
          status: params.status,
          paidDate:
            params.status === 'paid' || params.status === 'partial'
              ? params.paidDate ?? getTodayDateKey()
              : undefined,
          method: params.method ?? 'Cash',
          notes: params.notes,
        };

        return {
          ...prev,
          feeRecords: [...prev.feeRecords, created],
        };
      });
    },
    [persist]
  );

  const createExam = useCallback(
    (input: Omit<Exam, 'id'>) => {
      const id = createId('exam');
      persist((prev) => ({
        ...prev,
        exams: [...prev.exams, {...input, id}],
      }));
      return id;
    },
    [persist]
  );

  const deleteExam = useCallback(
    (examId: string) => {
      persist((prev) => {
        const remainingExams = prev.exams.filter((e) => e.id !== examId);
        return {
          ...prev,
          exams: remainingExams.length > 0 ? remainingExams : EMPTY_STORE.exams,
          marks: prev.marks.filter((m) => m.examId !== examId),
          remarks: prev.remarks.filter((r) => r.examId !== examId),
        };
      });
    },
    [persist]
  );

  const saveStudentExamMarks = useCallback(
    (
      examId: string,
      studentId: string,
      entries: Array<{
        subjectId: string;
        subjectName: string;
        obtainedMarks: number;
        maxMarks: number;
      }>,
      remark?: string
    ) => {
      persist((prev) => {
        const filteredMarks = prev.marks.filter(
          (m) => !(m.examId === examId && m.studentId === studentId)
        );
        const newMarks = entries.map((e) => ({
          id: createId('mrk'),
          examId,
          studentId,
          subjectId: e.subjectId,
          subjectName: e.subjectName,
          obtainedMarks: Math.max(0, Math.min(e.maxMarks, e.obtainedMarks)),
          maxMarks: Math.max(1, e.maxMarks),
        }));

        // Also sync updated maxMarks to student's subject config if matching
        const updatedStudents = prev.students.map((s) => {
          if (s.id !== studentId) return s;
          return {
            ...s,
            subjects: s.subjects.map((sub) => {
              const matched = entries.find((e) => e.subjectId === sub.id);
              return matched ? {...sub, maxMarks: Math.max(1, matched.maxMarks)} : sub;
            }),
          };
        });

        let updatedRemarks = prev.remarks;
        if (remark !== undefined) {
          updatedRemarks = [
            ...prev.remarks.filter(
              (r) => !(r.examId === examId && r.studentId === studentId)
            ),
            {examId, studentId, remark},
          ];
        }

        return {
          ...prev,
          students: updatedStudents,
          marks: [...filteredMarks, ...newMarks],
          remarks: updatedRemarks,
        };
      });
    },
    [persist]
  );

  const saveBulkSubjectMarks = useCallback(
    (
      examId: string,
      subjectName: string,
      entries: Array<{
        studentId: string;
        obtainedMarks: number;
        maxMarks: number;
      }>
    ) => {
      const cleanSubject = subjectName.trim();
      if (!cleanSubject || entries.length === 0) return;

      persist((prev) => {
        let updatedStudents = [...prev.students];
        let updatedMarks = [...prev.marks];

        for (const entry of entries) {
          const maxMarks = Math.max(1, entry.maxMarks);
          const obtainedMarks = Math.max(0, Math.min(maxMarks, entry.obtainedMarks));

          let targetSubjectId = '';
          updatedStudents = updatedStudents.map((s) => {
            if (s.id !== entry.studentId) return s;
            const existingSub = s.subjects.find(
              (sub) => sub.name.toLowerCase() === cleanSubject.toLowerCase()
            );
            if (existingSub) {
              targetSubjectId = existingSub.id;
              return {
                ...s,
                subjects: s.subjects.map((sub) =>
                  sub.id === existingSub.id ? {...sub, maxMarks} : sub
                ),
              };
            }
            const newSubId = createId('sub');
            targetSubjectId = newSubId;
            return {
              ...s,
              subjects: [
                ...s.subjects,
                {id: newSubId, name: cleanSubject, maxMarks},
              ],
            };
          });

          if (!targetSubjectId) continue;

          updatedMarks = updatedMarks.filter(
            (m) =>
              !(
                m.examId === examId &&
                m.studentId === entry.studentId &&
                (m.subjectId === targetSubjectId ||
                  m.subjectName.toLowerCase() === cleanSubject.toLowerCase())
              )
          );

          updatedMarks.push({
            id: createId('mrk'),
            examId,
            studentId: entry.studentId,
            subjectId: targetSubjectId,
            subjectName: cleanSubject,
            obtainedMarks,
            maxMarks,
          });
        }

        return {
          ...prev,
          students: updatedStudents,
          marks: updatedMarks,
        };
      });
    },
    [persist]
  );

  const setStudentExamRemark = useCallback(
    (examId: string, studentId: string, remark: string) => {
      persist((prev) => ({
        ...prev,
        remarks: [
          ...prev.remarks.filter(
            (r) => !(r.examId === examId && r.studentId === studentId)
          ),
          {examId, studentId, remark},
        ],
      }));
    },
    [persist]
  );

  const setAttendance = useCallback(
    (date: string, studentId: string, status: AttendanceStatus) => {
      persist((prev) => {
        const filtered = prev.attendance.filter(
          (a) => !(a.date === date && a.studentId === studentId)
        );
        return {
          ...prev,
          attendance: [
            ...filtered,
            {id: createId('att'), date, studentId, status},
          ],
        };
      });
    },
    [persist]
  );

  const markAllPresent = useCallback(
    (date: string, studentIds: string[]) => {
      persist((prev) => {
        const idSet = new Set(studentIds);
        const filtered = prev.attendance.filter(
          (a) => !(a.date === date && idSet.has(a.studentId))
        );
        const added = studentIds.map((studentId) => ({
          id: createId('att'),
          date,
          studentId,
          status: 'present' as const,
        }));
        return {
          ...prev,
          attendance: [...filtered, ...added],
        };
      });
    },
    [persist]
  );

  const loadSampleData = useCallback(() => {
    persist(() => createSampleBatchData());
  }, [persist]);

  const importStoreData = useCallback(
    (incoming: TutorStoreData) => {
      persist(() => ({
        settings: {...DEFAULT_SETTINGS, ...(incoming.settings || {})},
        students: Array.isArray(incoming.students) ? incoming.students : [],
        feeRecords: Array.isArray(incoming.feeRecords) ? incoming.feeRecords : [],
        exams:
          Array.isArray(incoming.exams) && incoming.exams.length > 0
            ? incoming.exams
            : EMPTY_STORE.exams,
        marks: Array.isArray(incoming.marks) ? incoming.marks : [],
        remarks: Array.isArray(incoming.remarks) ? incoming.remarks : [],
        attendance: Array.isArray(incoming.attendance) ? incoming.attendance : [],
      }));
    },
    [persist]
  );

  const resetAllData = useCallback(() => {
    persist(() => EMPTY_STORE);
  }, [persist]);

  return {
    data,
    hydrated,
    updateSettings,
    addStudent,
    updateStudent,
    deleteStudent,
    addSubjectToStudent,
    upsertFeeRecord,
    createExam,
    deleteExam,
    saveStudentExamMarks,
    saveBulkSubjectMarks,
    setStudentExamRemark,
    setAttendance,
    markAllPresent,
    loadSampleData,
    importStoreData,
    resetAllData,
  };
}
