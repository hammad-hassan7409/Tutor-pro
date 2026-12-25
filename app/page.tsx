'use client';

import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {useTutorStore} from '@/hooks/use-tutor-store';
import {FeeStatus, Student, TabView} from '@/types/tutor';
import {AppShell} from '@/components/AppShell';
import {DashboardView} from '@/components/DashboardView';
import {StudentsView} from '@/components/StudentsView';
import {FeesView} from '@/components/FeesView';
import {MarksView} from '@/components/MarksView';
import {AttendanceView} from '@/components/AttendanceView';
import {SettingsView} from '@/components/SettingsView';
import {StudentFormModal} from '@/components/StudentFormModal';
import {StudentDetailModal} from '@/components/StudentDetailModal';
import {ClassicalResultCardModal} from '@/components/ClassicalResultCardModal';
import {ProgressAnalyticsView} from '@/components/ProgressAnalyticsView';

export default function HomePage() {
  const {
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
  } = useTutorStore();

  const [activeTab, setActiveTab] = useState<TabView>('dashboard');
  const [progressStudentId, setProgressStudentId] = useState<string | null>(
    null
  );
  const [feeInitialFilter, setFeeInitialFilter] = useState<'all' | FeeStatus>(
    'all'
  );
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [detailStudent, setDetailStudent] = useState<Student | null>(null);
  const [resultCardTarget, setResultCardTarget] = useState<{
    studentId: string;
    examId: string;
  } | null>(null);

  const nextRollNo = useMemo(() => {
    const num = 101 + data.students.length;
    return `TD-${num}`;
  }, [data.students.length]);

  const handleOpenAddStudent = () => {
    setEditingStudent(null);
    setStudentModalOpen(true);
  };

  const handleEditStudent = (student: Student) => {
    setEditingStudent(student);
    setStudentModalOpen(true);
  };

  const handleSaveStudent = (
    studentInput: Omit<Student, 'id'>,
    existingId?: string
  ) => {
    if (existingId) {
      updateStudent(existingId, studentInput);
    } else {
      addStudent(studentInput);
    }
  };

  const handleOpenResultCard = (student: Student, examId: string) => {
    setDetailStudent(null);
    setResultCardTarget({studentId: student.id, examId});
  };

  const handleOpenStudentProgress = (studentId: string | null) => {
    setDetailStudent(null);
    setProgressStudentId(studentId);
    setActiveTab('progress');
  };

  const handleOpenPendingFees = () => {
    setFeeInitialFilter('pending');
    setActiveTab('fees');
  };

  const handleTabChange = (tab: TabView) => {
    if (tab === 'progress') {
      setProgressStudentId(null);
    }
    if (tab === 'fees') {
      setFeeInitialFilter('all');
    }
    setActiveTab(tab);
  };

  const activeResultStudent = resultCardTarget
    ? data.students.find((s) => s.id === resultCardTarget.studentId) || null
    : null;
  const activeResultExam = resultCardTarget
    ? data.exams.find((e) => e.id === resultCardTarget.examId) || null
    : null;

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="space-y-3 text-center">
          <div className="w-8 h-8 border-2 border-[#BA9445] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-stone-400">Loading academy register...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onTabChange={handleTabChange}
        settings={data.settings}
        onAddStudent={handleOpenAddStudent}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -4}}
            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
          >
            {activeTab === 'dashboard' && (
              <DashboardView
                data={data}
                onNavigate={handleTabChange}
                onOpenAddStudent={handleOpenAddStudent}
                onLoadSampleData={loadSampleData}
                onUpdateFeeStatus={upsertFeeRecord}
                onOpenResultCard={handleOpenResultCard}
                onSetAttendance={setAttendance}
                onOpenStudentProgress={handleOpenStudentProgress}
                onOpenPendingFees={handleOpenPendingFees}
              />
            )}

            {activeTab === 'students' && (
              <StudentsView
                data={data}
                onAddStudent={handleOpenAddStudent}
                onEditStudent={handleEditStudent}
                onDeleteStudent={deleteStudent}
                onViewStudentDetail={setDetailStudent}
                onOpenResultCard={handleOpenResultCard}
              />
            )}

            {activeTab === 'progress' && (
              <ProgressAnalyticsView
                data={data}
                selectedStudentId={progressStudentId}
                onSelectStudent={setProgressStudentId}
                onOpenResultCard={handleOpenResultCard}
              />
            )}

            {activeTab === 'fees' && (
              <FeesView
                key={`fees-${feeInitialFilter}`}
                data={data}
                initialStatusFilter={feeInitialFilter}
                onUpsertFee={upsertFeeRecord}
                onUpdateStudentDefaultFee={(studentId, monthlyFee) =>
                  updateStudent(studentId, {monthlyFee})
                }
              />
            )}

            {activeTab === 'marks' && (
              <MarksView
                data={data}
                onCreateExam={createExam}
                onDeleteExam={deleteExam}
                onSaveStudentMarks={saveStudentExamMarks}
                onSaveBulkSubjectMarks={saveBulkSubjectMarks}
                onAddSubjectToStudent={addSubjectToStudent}
                onOpenResultCard={handleOpenResultCard}
              />
            )}

            {activeTab === 'attendance' && (
              <AttendanceView
                data={data}
                onSetAttendance={setAttendance}
                onMarkAllPresent={markAllPresent}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                key={JSON.stringify(data.settings)}
                data={data}
                onUpdateSettings={updateSettings}
                onLoadSampleData={loadSampleData}
                onImportData={importStoreData}
                onResetAllData={resetAllData}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      <StudentFormModal
        open={studentModalOpen}
        initialStudent={editingStudent}
        nextRollNo={nextRollNo}
        currencySymbol={data.settings.currencySymbol}
        onClose={() => setStudentModalOpen(false)}
        onSave={handleSaveStudent}
      />

      <StudentDetailModal
        student={detailStudent}
        data={data}
        onClose={() => setDetailStudent(null)}
        onOpenResultCard={handleOpenResultCard}
        onOpenFullAnalytics={(id) => handleOpenStudentProgress(id)}
      />

      <ClassicalResultCardModal
        open={Boolean(resultCardTarget)}
        student={activeResultStudent}
        exam={activeResultExam}
        data={data}
        onClose={() => setResultCardTarget(null)}
        onSaveRemark={setStudentExamRemark}
      />
    </>
  );
}
