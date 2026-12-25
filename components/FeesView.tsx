'use client';

import React, {useMemo, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Edit2,
  MessageCircle,
  Search,
} from 'lucide-react';
import {
  FeeRecord,
  FeeStatus,
  PaymentMethod,
  Student,
  TutorStoreData,
} from '@/types/tutor';
import {
  buildFeeWhatsAppMessage,
  formatCurrency,
  formatMonthLabel,
  getCurrentMonthKey,
  getFeeStatusClasses,
  getFeeStatusLabel,
  getTodayDateKey,
  sanitizePhoneForWhatsApp,
  shiftMonth,
} from '@/lib/tutor-utils';

interface FeesViewProps {
  data: TutorStoreData;
  onUpsertFee: (params: {
    studentId: string;
    month: string;
    amountDue?: number;
    amountPaid?: number;
    status: FeeStatus;
    paidDate?: string;
    method?: PaymentMethod;
    notes?: string;
  }) => void;
  onUpdateStudentDefaultFee: (studentId: string, monthlyFee: number) => void;
  initialStatusFilter?: 'all' | FeeStatus;
}

const STATUS_FILTERS: Array<{id: 'all' | FeeStatus; label: string}> = [
  {id: 'all', label: 'All'},
  {id: 'pending', label: 'Pending'},
  {id: 'partial', label: 'Partial'},
  {id: 'overdue', label: 'Overdue'},
  {id: 'paid', label: 'Paid'},
  {id: 'waived', label: 'Waived'},
];

const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash',
  'Bank Transfer',
  'Mobile Wallet',
  'Card',
];

export function FeesView({
  data,
  onUpsertFee,
  onUpdateStudentDefaultFee,
  initialStatusFilter = 'all',
}: FeesViewProps) {
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthKey());
  const [statusFilter, setStatusFilter] = useState<'all' | FeeStatus>(
    initialStatusFilter
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);

  // Draft values when editing a fee row in detail
  const [draftDue, setDraftDue] = useState('');
  const [draftPaid, setDraftPaid] = useState('');
  const [draftStatus, setDraftStatus] = useState<FeeStatus>('pending');
  const [draftMethod, setDraftMethod] = useState<PaymentMethod>('Cash');
  const [draftNotes, setDraftNotes] = useState('');
  const [applyToFutureMonths, setApplyToFutureMonths] = useState(false);

  const feeRows = useMemo(() => {
    return data.students
      .filter((s) => s.active)
      .map((student) => {
        const record = data.feeRecords.find(
          (f) => f.studentId === student.id && f.month === selectedMonth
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
          method: record?.method || 'Cash',
          paidDate: record?.paidDate,
          notes: record?.notes || '',
        };
      });
  }, [data.students, data.feeRecords, selectedMonth]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return feeRows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.student.name.toLowerCase().includes(q) ||
        row.student.rollNo.toLowerCase().includes(q) ||
        row.student.parentPhone.toLowerCase().includes(q)
      );
    });
  }, [feeRows, statusFilter, searchQuery]);

  const totals = useMemo(() => {
    const expected = feeRows.reduce(
      (sum, r) => sum + (r.status === 'waived' ? 0 : r.amountDue),
      0
    );
    const collected = feeRows.reduce((sum, r) => sum + r.amountPaid, 0);
    const pending = feeRows.reduce((sum, r) => sum + r.remaining, 0);
    const pct = expected > 0 ? Math.round((collected / expected) * 100) : 0;
    return {expected, collected, pending, pct};
  }, [feeRows]);

  const openEditor = (row: (typeof feeRows)[number]) => {
    setEditingStudentId(row.student.id);
    setDraftDue(String(row.amountDue));
    setDraftPaid(String(row.amountPaid));
    setDraftStatus(row.status);
    setDraftMethod(row.method);
    setDraftNotes(row.notes);
    setApplyToFutureMonths(false);
  };

  const saveEditor = (student: Student) => {
    const due = Math.max(0, Number(draftDue) || 0);
    let paid = Math.max(0, Number(draftPaid) || 0);
    if (draftStatus === 'paid') {
      paid = due;
    } else if (draftStatus === 'pending' || draftStatus === 'overdue' || draftStatus === 'waived') {
      paid = 0;
    }

    onUpsertFee({
      studentId: student.id,
      month: selectedMonth,
      amountDue: due,
      amountPaid: paid,
      status: draftStatus,
      paidDate:
        draftStatus === 'paid' || draftStatus === 'partial'
          ? getTodayDateKey()
          : undefined,
      method: draftMethod,
      notes: draftNotes.trim() || undefined,
    });

    if (applyToFutureMonths) {
      onUpdateStudentDefaultFee(student.id, due);
    }
    setEditingStudentId(null);
  };

  const handleQuickStatusChange = (
    row: (typeof feeRows)[number],
    newStatus: FeeStatus
  ) => {
    if (newStatus === 'partial') {
      openEditor({...row, status: 'partial'});
      setDraftStatus('partial');
      return;
    }
    const amountPaid = newStatus === 'paid' ? row.amountDue : 0;
    onUpsertFee({
      studentId: row.student.id,
      month: selectedMonth,
      amountDue: row.amountDue,
      amountPaid,
      status: newStatus,
      paidDate: newStatus === 'paid' ? getTodayDateKey() : undefined,
      method: row.method,
      notes: row.notes || undefined,
    });
  };

  const getWhatsAppHref = (row: (typeof feeRows)[number]) => {
    const waPhone = sanitizePhoneForWhatsApp(row.student.parentPhone);
    if (!waPhone) return '#';
    const feeObj: FeeRecord = row.record || {
      id: 'temp',
      studentId: row.student.id,
      month: selectedMonth,
      amountDue: row.amountDue,
      amountPaid: row.amountPaid,
      status: row.status,
      method: row.method,
    };
    const msg = buildFeeWhatsAppMessage({
      settings: data.settings,
      student: row.student,
      fee: feeObj,
    });
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-5">
      {/* Month Switcher & Summary Strip */}
      <div className="lux-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl neu-btn text-stone-200"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-4 py-2 rounded-xl neu-chip text-sm font-semibold text-stone-100 min-w-[165px] text-center">
              {formatMonthLabel(selectedMonth)}
            </div>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl neu-btn text-stone-200"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-8 text-left sm:text-right">
            <div>
              <p className="text-xs text-stone-400">Expected</p>
              <p className="text-sm sm:text-base font-semibold font-mono tabular-nums text-stone-100">
                {formatCurrency(totals.expected, data.settings.currencySymbol)}
              </p>
            </div>
            <div>
              <p className="text-xs text-stone-400">Collected</p>
              <p className="text-sm sm:text-base font-semibold font-mono tabular-nums text-emerald-400">
                {formatCurrency(totals.collected, data.settings.currencySymbol)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('pending');
                document
                  .getElementById('fee-student-list')
                  ?.scrollIntoView({behavior: 'smooth', block: 'start'});
              }}
              className="text-left cursor-pointer"
            >
              <p className="text-xs text-stone-400">Pending</p>
              <p className="text-sm sm:text-base font-semibold font-mono tabular-nums text-[#66101F]">
                {formatCurrency(totals.pending, data.settings.currencySymbol)}
              </p>
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-stone-400">
            <span>Monthly Collection Progress</span>
            <span className="font-mono tabular-nums text-stone-200">
              {totals.pct}% collected
            </span>
          </div>
          <div className="w-full h-3 neu-subcard rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#B89038] to-[#E2C374] transition-all"
              style={{width: `${Math.min(100, totals.pct)}%`}}
            />
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto py-1 px-0.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3.5 py-2 rounded-xl text-xs whitespace-nowrap ${
                statusFilter === f.id
                  ? 'lux-btn-primary text-[#120F08] font-semibold'
                  : 'neu-btn font-medium text-stone-300 hover:text-stone-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative max-w-sm w-full">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student or parent phone..."
            className="w-full pl-10 pr-3.5 py-2 rounded-xl neu-input border border-[#C8A24A]/20 focus:border-[#DFC070] text-sm text-stone-100 placeholder:text-stone-500"
          />
        </div>
      </div>

      {/* Fee Ledger */}
      {feeRows.length === 0 ? (
        <div className="lux-card rounded-2xl p-10 text-center">
          <CreditCard className="w-8 h-8 text-[#DFC070] mx-auto mb-3" />
          <p className="text-sm font-medium text-stone-100">No active students</p>
          <p className="text-xs text-stone-400 mt-1">
            Enroll students first to track their monthly tuition fees.
          </p>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="lux-card rounded-2xl p-8 text-center">
          <p className="text-sm text-stone-300">No fee records match this filter.</p>
        </div>
      ) : (
        <div id="fee-student-list" className="space-y-3 scroll-mt-20">
          {filteredRows.map((row) => {
            const isEditing = editingStudentId === row.student.id;
            const waPhone = sanitizePhoneForWhatsApp(row.student.parentPhone);

            return (
              <div
                key={row.student.id}
                className="lux-card rounded-2xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="text-base font-semibold text-stone-100">
                        {row.student.name}
                      </h3>
                      <span className="text-xs font-mono text-stone-400">
                        {row.student.rollNo}
                      </span>
                      <span
                        className={`text-xs font-semibold ${getFeeStatusClasses(
                          row.status
                        )}`}
                      >
                        {getFeeStatusLabel(row.status)}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 mt-1">
                      Father: {row.student.fatherName} · Parent: {row.student.parentPhone}
                      {row.paidDate ? ` · Paid ${row.paidDate}` : ''}
                      {row.notes ? ` · ${row.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-left sm:text-right mr-2">
                      <p className="text-xs text-stone-400">Fee / Paid</p>
                      <p className="text-sm font-semibold font-mono tabular-nums text-stone-100">
                        {formatCurrency(
                          row.amountDue,
                          data.settings.currencySymbol
                        )}{' '}
                        <span className="text-stone-500">/</span>{' '}
                        <span className="text-emerald-400">
                          {formatCurrency(
                            row.amountPaid,
                            data.settings.currencySymbol
                          )}
                        </span>
                      </p>
                    </div>

                    <select
                      value={row.status}
                      onChange={(e) =>
                        handleQuickStatusChange(row, e.target.value as FeeStatus)
                      }
                      aria-label={`Payment status for ${row.student.name}`}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/25 focus:border-[#DFC070] focus:outline-none text-xs font-medium text-stone-100"
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="partial">Partial</option>
                      <option value="overdue">Overdue</option>
                      <option value="waived">Waived</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        isEditing ? setEditingStudentId(null) : openEditor(row)
                      }
                      className="min-h-[40px] px-3 py-1.5 rounded-xl neu-btn text-xs font-medium text-stone-200 inline-flex items-center gap-1.5"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>{isEditing ? 'Close' : 'Edit Fee'}</span>
                    </button>

                    {waPhone && (
                      <a
                        href={getWhatsAppHref(row)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3 py-1.5 rounded-xl neu-btn-active text-xs font-medium text-[#E8CF88] inline-flex items-center gap-1.5 whitespace-nowrap"
                        title={`Send ${row.status === 'paid' ? 'Receipt' : 'Fee Reminder'} to ${row.student.parentPhone}`}
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                        <span>
                          {row.status === 'paid' ? 'Send Receipt' : 'Remind Parent'}
                        </span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Expanded Fee / Partial Payment Editor */}
                {isEditing && (
                  <div className="pt-4 border-t border-[#C8A24A]/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs text-stone-400 mb-1">
                        Total Monthly Fee ({data.settings.currencySymbol})
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={draftDue}
                        onChange={(e) => setDraftDue(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-stone-400 mb-1">
                        Payment Status
                      </label>
                      <select
                        value={draftStatus}
                        onChange={(e) => {
                          const st = e.target.value as FeeStatus;
                          setDraftStatus(st);
                          if (st === 'paid') setDraftPaid(draftDue);
                          if (st === 'pending' || st === 'overdue' || st === 'waived')
                            setDraftPaid('0');
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100"
                      >
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="partial">Partial</option>
                        <option value="overdue">Overdue</option>
                        <option value="waived">Waived</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-stone-400 mb-1">
                        Amount Paid ({data.settings.currencySymbol})
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={draftPaid}
                        onChange={(e) => setDraftPaid(e.target.value)}
                        disabled={
                          draftStatus === 'pending' ||
                          draftStatus === 'overdue' ||
                          draftStatus === 'waived'
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-stone-400 mb-1">
                        Payment Method
                      </label>
                      <select
                        value={draftMethod}
                        onChange={(e) =>
                          setDraftMethod(e.target.value as PaymentMethod)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100"
                      >
                        {PAYMENT_METHODS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-xs text-stone-400 mb-1">
                        Notes (Optional)
                      </label>
                      <input
                        type="text"
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        placeholder="e.g. Paid half via bank transfer, rest next week"
                        className="w-full px-3 py-2 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 placeholder:text-stone-500"
                      />
                      <label className="inline-flex items-center gap-2 mt-2 text-xs text-stone-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={applyToFutureMonths}
                          onChange={(e) =>
                            setApplyToFutureMonths(e.target.checked)
                          }
                          className="rounded border-[#C8A24A]/40 bg-[#0C0C0F] accent-[#D6B45E]"
                        />
                        <span>
                          Also update student&apos;s default monthly fee to{' '}
                          {formatCurrency(
                            Number(draftDue) || 0,
                            data.settings.currencySymbol
                          )}
                        </span>
                      </label>
                    </div>

                    <div className="flex items-end justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingStudentId(null)}
                        className="px-3.5 py-2 rounded-xl neu-btn text-xs font-medium text-stone-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEditor(row.student)}
                        className="px-4 py-2 rounded-xl lux-btn-primary text-xs font-semibold text-[#120F08]"
                      >
                        Save Fee
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
