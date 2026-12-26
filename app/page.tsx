'use client';

import React, {useMemo, useState} from 'react';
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
  const [visitedTabs, setVisitedTabs] = useState<Record<TabView, boolean>>({
    dashboard: true,
    students: false,
    progress: false,
    fees: false,
    marks: false,
    attendance: false,
    settings: false,
  });
  const [progressStudentId, setProgressStudentId] = useState<string | null>(
    null
  );
  const [feeInitialFilter, setFeeInitialFilter] = useState<'all' | FeeStatus>(
    'all'
  );
  const [feeFilterSeq, setFeeFilterSeq] = useState(0);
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

  const switchTab = (tab: TabView) => {
    setActiveTab(tab);
    setVisitedTabs((prev) => (prev[tab] ? prev : {...prev, [tab]: true}));
  };

  const handleOpenStudentProgress = (studentId: string | null) => {
    setDetailStudent(null);
    setProgressStudentId(studentId);
    switchTab('progress');
  };

  const handleOpenPendingFees = () => {
    setFeeInitialFilter('pending');
    setFeeFilterSeq((n) => n + 1);
    switchTab('fees');
  };

  const handleTabChange = (tab: TabView) => {
    if (tab === 'progress') {
      setProgressStudentId(null);
    }
    switchTab(tab);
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
        {visitedTabs.dashboard && (
          <div className={activeTab === 'dashboard' ? 'td-tab-enter' : 'hidden'}>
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
          </div>
        )}

        {visitedTabs.students && (
          <div className={activeTab === 'students' ? 'td-tab-enter' : 'hidden'}>
            <StudentsView
              data={data}
              onAddStudent={handleOpenAddStudent}
              onEditStudent={handleEditStudent}
              onDeleteStudent={deleteStudent}
              onViewStudentDetail={setDetailStudent}
              onOpenResultCard={handleOpenResultCard}
            />
          </div>
        )}

        {visitedTabs.progress && (
          <div className={activeTab === 'progress' ? 'td-tab-enter' : 'hidden'}>
            <ProgressAnalyticsView
              data={data}
              selectedStudentId={progressStudentId}
              onSelectStudent={setProgressStudentId}
              onOpenResultCard={handleOpenResultCard}
            />
          </div>
        )}

        {visitedTabs.fees && (
          <div className={activeTab === 'fees' ? 'td-tab-enter' : 'hidden'}>
            <FeesView
              key={`fees-${feeFilterSeq}`}
              data={data}
              initialStatusFilter={feeInitialFilter}
              onUpsertFee={upsertFeeRecord}
              onUpdateStudentDefaultFee={(studentId, monthlyFee) =>
                updateStudent(studentId, {monthlyFee})
              }
            />
          </div>
        )}

        {visitedTabs.marks && (
          <div className={activeTab === 'marks' ? 'td-tab-enter' : 'hidden'}>
            <MarksView
              data={data}
              onCreateExam={createExam}
              onDeleteExam={deleteExam}
              onSaveStudentMarks={saveStudentExamMarks}
              onSaveBulkSubjectMarks={saveBulkSubjectMarks}
              onAddSubjectToStudent={addSubjectToStudent}
              onOpenResultCard={handleOpenResultCard}
            />
          </div>
        )}

        {visitedTabs.attendance && (
          <div className={activeTab === 'attendance' ? 'td-tab-enter' : 'hidden'}>
            <AttendanceView
              data={data}
              onSetAttendance={setAttendance}
              onMarkAllPresent={markAllPresent}
            />
          </div>
        )}

        {visitedTabs.settings && (
          <div className={activeTab === 'settings' ? 'td-tab-enter' : 'hidden'}>
            <SettingsView
              key={JSON.stringify(data.settings)}
              data={data}
              onUpdateSettings={updateSettings}
              onLoadSampleData={loadSampleData}
              onImportData={importStoreData}
              onResetAllData={resetAllData}
            />
          </div>
        )}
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
