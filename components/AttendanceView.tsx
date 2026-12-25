'use client';

import React, {useMemo, useState} from 'react';
import {CalendarCheck, CheckCheck} from 'lucide-react';
import {AttendanceStatus, TutorStoreData} from '@/types/tutor';
import {getTodayDateKey} from '@/lib/tutor-utils';

interface AttendanceViewProps {
  data: TutorStoreData;
  onSetAttendance: (date: string, studentId: string, status: AttendanceStatus) => void;
  onMarkAllPresent: (date: string, studentIds: string[]) => void;
}

export function AttendanceView({
  data,
  onSetAttendance,
  onMarkAllPresent,
}: AttendanceViewProps) {
  const [selectedDate, setSelectedDate] = useState(getTodayDateKey());
  const activeStudents = data.students.filter((s) => s.active);

  const dayMap = useMemo(() => {
    const map = new Map<string, AttendanceStatus>();
    for (const rec of data.attendance) {
      if (rec.date === selectedDate) {
        map.set(rec.studentId, rec.status);
      }
    }
    return map;
  }, [data.attendance, selectedDate]);

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    for (const s of activeStudents) {
      const st = dayMap.get(s.id);
      if (st === 'present') present++;
      else if (st === 'absent') absent++;
      else if (st === 'late') late++;
    }
    return {present, absent, late};
  }, [activeStudents, dayMap]);

  return (
    <div className="space-y-5">
      <div className="lux-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            aria-label="Attendance date"
            className="px-3.5 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono"
          />
          <div className="text-xs text-stone-400 font-mono tabular-nums">
            P: <span className="text-emerald-400">{counts.present}</span> · A:{' '}
            <span className="text-rose-400">{counts.absent}</span> · L:{' '}
            <span className="text-amber-300">{counts.late}</span>
          </div>
        </div>

        {activeStudents.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onMarkAllPresent(
                selectedDate,
                activeStudents.map((s) => s.id)
              )
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl lux-btn-primary text-xs sm:text-sm font-semibold text-[#120F08] whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Present</span>
          </button>
        )}
      </div>

      {activeStudents.length === 0 ? (
        <div className="lux-card rounded-2xl p-10 text-center">
          <CalendarCheck className="w-8 h-8 text-[#DFC070] mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-100">No students enrolled</p>
          <p className="text-xs text-stone-400 mt-1">
            Add students to mark their daily tuition attendance.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeStudents.map((student) => {
            const currentStatus = dayMap.get(student.id);
            const allRecords = data.attendance.filter(
              (a) => a.studentId === student.id
            );
            const totalPresent = allRecords.filter(
              (a) => a.status === 'present' || a.status === 'late'
            ).length;
            const rate =
              allRecords.length > 0
                ? Math.round((totalPresent / allRecords.length) * 100)
                : null;

            return (
              <div
                key={student.id}
                className="lux-card rounded-2xl px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-100 truncate">
                    {student.name}
                  </p>
                  <p className="text-xs text-stone-400">
                    {student.studentClass} · {student.batchTiming || 'Regular'}
                    {rate !== null ? ` · Overall ${rate}%` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  {(
                    [
                      {
                        id: 'present',
                        label: 'Present',
                        active:
                          'bg-emerald-600 text-white shadow-[inset_8px_8px_24px_rgba(0,0,0,0.62),inset_-6px_-6px_24px_rgba(255,255,255,0.16),inset_0_8px_24px_-12px_rgba(200,162,74,0.28)]',
                      },
                      {
                        id: 'absent',
                        label: 'Absent',
                        active:
                          'bg-rose-600 text-white shadow-[inset_8px_8px_24px_rgba(0,0,0,0.62),inset_-6px_-6px_24px_rgba(255,255,255,0.16),inset_0_8px_24px_-12px_rgba(200,162,74,0.28)]',
                      },
                      {
                        id: 'late',
                        label: 'Late',
                        active:
                          'bg-amber-600 text-white shadow-[inset_8px_8px_24px_rgba(0,0,0,0.62),inset_-6px_-6px_24px_rgba(255,255,255,0.16),inset_0_8px_24px_-12px_rgba(200,162,74,0.28)]',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onSetAttendance(selectedDate, student.id, opt.id)
                      }
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium ${
                        currentStatus === opt.id
                          ? opt.active
                          : 'neu-btn text-stone-300 hover:text-stone-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
