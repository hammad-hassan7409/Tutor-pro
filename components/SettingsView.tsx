'use client';

import React, {useRef, useState} from 'react';
import {Check, Download, FileSpreadsheet, RotateCcw, Upload} from 'lucide-react';
import {AcademySettings, TutorStoreData} from '@/types/tutor';

interface SettingsViewProps {
  data: TutorStoreData;
  onUpdateSettings: (patch: Partial<AcademySettings>) => void;
  onLoadSampleData: () => void;
  onImportData: (incoming: TutorStoreData) => void;
  onResetAllData: () => void;
}

export function SettingsView({
  data,
  onUpdateSettings,
  onLoadSampleData,
  onImportData,
  onResetAllData,
}: SettingsViewProps) {
  const [academyName, setAcademyName] = useState(data.settings.academyName);
  const [tutorName, setTutorName] = useState(data.settings.tutorName);
  const [tagline, setTagline] = useState(data.settings.tagline);
  const [address, setAddress] = useState(data.settings.address);
  const [contactPhone, setContactPhone] = useState(data.settings.contactPhone);
  const [currencySymbol, setCurrencySymbol] = useState(
    data.settings.currencySymbol
  );
  const [passingPercentage, setPassingPercentage] = useState(
    String(data.settings.passingPercentage)
  );
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      academyName: academyName.trim() || 'Home Tuition Academy',
      tutorName: tutorName.trim() || 'Lead Tutor',
      tagline: tagline.trim(),
      address: address.trim(),
      contactPhone: contactPhone.trim(),
      currencySymbol: currencySymbol.trim() || 'Rs.',
      passingPercentage: Math.max(
        1,
        Math.min(99, Number(passingPercentage) || 40)
      ),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tutordesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as TutorStoreData;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.students)) {
        setImportStatus('Invalid backup file format.');
        return;
      }
      onImportData(parsed);
      setImportStatus('Backup restored successfully.');
    } catch {
      setImportStatus('Could not parse the selected JSON file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Academy Profile Form */}
      <form
        onSubmit={handleSave}
        className="lux-card rounded-2xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#C8A24A]/15 pb-4">
          <div>
            <h2 className="text-base font-semibold text-stone-100">
              Academy &amp; Result Card Profile
            </h2>
            <p className="text-xs text-stone-400 mt-0.5">
              Printed at the top of every Classical Result Card and parent message.
            </p>
          </div>
          {saved && (
            <span className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1">
              <Check className="w-4 h-4" />
              Saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Academy Name *
            </label>
            <input
              type="text"
              required
              value={academyName}
              onChange={(e) => setAcademyName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Tutor Name
            </label>
            <input
              type="text"
              value={tutorName}
              onChange={(e) => setTutorName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Academy Contact Number
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Academy Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Address / Location
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Currency Symbol
            </label>
            <input
              type="text"
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              placeholder="Rs. or $"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-300 mb-1.5">
              Passing Percentage (%)
            </label>
            <input
              type="number"
              min={1}
              max={99}
              value={passingPercentage}
              onChange={(e) => setPassingPercentage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0C0C0F] border border-[#C8A24A]/20 focus:border-[#DFC070] focus:outline-none text-sm text-stone-100 font-mono"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl lux-btn-primary text-sm font-semibold text-[#120F08]"
          >
            Save Academy Settings
          </button>
        </div>
      </form>

      {/* Data Backup & Sample Controls */}
      <section className="lux-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-stone-100">
            Data Backup &amp; Management
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            All student, fee, and marks records are saved automatically on this device. Export a backup anytime.
          </p>
        </div>

        {importStatus && (
          <p className="text-xs text-[#E8CF88] bg-[#C8A24A]/10 border border-[#C8A24A]/30 rounded-xl px-3 py-2">
            {importStatus}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs sm:text-sm font-medium text-stone-100 inline-flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4 text-[#DFC070]" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs sm:text-sm font-medium text-stone-100 inline-flex items-center gap-2 transition-colors"
          >
            <Upload className="w-4 h-4 text-[#DFC070]" />
            <span>Restore Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={onLoadSampleData}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#141419] hover:bg-[#1C1C23] border border-[#C8A24A]/20 text-xs sm:text-sm font-medium text-stone-200 inline-flex items-center gap-2 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Load Sample Batch</span>
          </button>

          {confirmReset ? (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs sm:text-sm font-medium text-white"
              >
                Confirm Erase All Data
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] px-3 py-2 rounded-lg bg-stone-800 text-xs text-stone-300"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#141419] hover:bg-rose-950/60 border border-[#C8A24A]/20 hover:border-rose-500/40 text-xs sm:text-sm font-medium text-rose-400 inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Clear All Data</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
