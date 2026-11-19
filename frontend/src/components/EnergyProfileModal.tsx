'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Sliders,
  Sun,
  Sunrise,
  Moon,
  Clock,
  Shield,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { EnergyProfile, BlockedSlot } from '@/lib/types';
import { api } from '@/lib/api';

interface EnergyProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: EnergyProfile | null;
  onProfileUpdated: () => Promise<void>;
}

const DAYS_OF_WEEK = [
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

export default function EnergyProfileModal({
  isOpen,
  onClose,
  profile,
  onProfileUpdated,
}: EnergyProfileModalProps) {
  const [dailyLimit, setDailyLimit] = useState(3.0);
  const [peakWindow, setPeakWindow] = useState<'morning' | 'afternoon' | 'night'>('morning');
  const [bufferPct, setBufferPct] = useState(0.15);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // New slot state
  const [newDay, setNewDay] = useState(0);
  const [newStart, setNewStart] = useState('14:00');
  const [newEnd, setNewEnd] = useState('15:30');
  const [newLabel, setNewLabel] = useState('');

  useEffect(() => {
    if (profile) {
      setDailyLimit(profile.daily_study_hour_limit || 3.0);
      setPeakWindow(profile.preferred_peak_window || 'morning');
      setBufferPct(profile.buffer_percentage || 0.15);
      setBlockedSlots(profile.blocked_slots || []);
    }
  }, [profile]);

  if (!isOpen) return null;

  const handleAddBlockedSlot = () => {
    if (!newLabel.trim()) return;
    setBlockedSlots([
      ...blockedSlots,
      {
        day_of_week: Number(newDay),
        start_time: newStart,
        end_time: newEnd,
        label: newLabel.trim(),
      },
    ]);
    setNewLabel('');
  };

  const handleRemoveBlockedSlot = (index: number) => {
    setBlockedSlots(blockedSlots.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await api.updateProfile({
        daily_study_hour_limit: Number(dailyLimit),
        preferred_peak_window: peakWindow,
        buffer_percentage: Number(bufferPct),
        blocked_slots: blockedSlots,
      });
      // Also trigger a re-schedule to adapt immediately
      await api.scheduleTasks();
      await onProfileUpdated();
      onClose();
    } catch (e: any) {
      alert(`Error saving profile: ${e.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#0b101e] border border-slate-700 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-dark-border flex items-center justify-between bg-gradient-to-r from-slate-900 via-amber-950/20 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Student Energy & Capacity Profile</h2>
              <p className="text-xs text-slate-400">
                Configure your peak focus windows, maximum study capacity, and blocked-out hours.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs">
          {/* Daily Study Hour Limit */}
          <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <label className="font-bold text-slate-200 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-400" />
                Daily Study Hour Limit
              </label>
              <span className="text-sm font-extrabold text-blue-400 font-mono">
                {dailyLimit} hrs/day
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              step="0.5"
              value={dailyLimit}
              onChange={e => setDailyLimit(parseFloat(e.target.value))}
              className="w-full accent-blue-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 mt-1">
              <span>1 hr (Light)</span>
              <span>3 hrs (Recommended)</span>
              <span>6 hrs (Intensive)</span>
              <span>10 hrs (Max)</span>
            </div>
          </div>

          {/* Preferred Peak Focus Window */}
          <div>
            <label className="block font-bold text-slate-200 mb-2">
              Preferred Peak Focus Window (Assigned Highest Cognitive Load Tasks):
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Morning */}
              <button
                type="button"
                onClick={() => setPeakWindow('morning')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  peakWindow === 'morning'
                    ? 'bg-amber-950/40 border-amber-500 text-amber-200 shadow-md'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Sunrise className="w-4 h-4 text-amber-400" />
                  <span className="font-bold text-xs text-white">Morning Peak</span>
                </div>
                <p className="text-[11px] text-slate-400">08:00 – 12:00</p>
                <p className="text-[10px] text-slate-500 mt-1">Optimal for analytical & math problems</p>
              </button>

              {/* Afternoon */}
              <button
                type="button"
                onClick={() => setPeakWindow('afternoon')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  peakWindow === 'afternoon'
                    ? 'bg-blue-950/40 border-blue-500 text-blue-200 shadow-md'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Sun className="w-4 h-4 text-blue-400" />
                  <span className="font-bold text-xs text-white">Afternoon Peak</span>
                </div>
                <p className="text-[11px] text-slate-400">13:00 – 17:00</p>
                <p className="text-[10px] text-slate-500 mt-1">Great for coding & lab assignments</p>
              </button>

              {/* Night */}
              <button
                type="button"
                onClick={() => setPeakWindow('night')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  peakWindow === 'night'
                    ? 'bg-purple-950/40 border-purple-500 text-purple-200 shadow-md'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <Moon className="w-4 h-4 text-purple-400" />
                  <span className="font-bold text-xs text-white">Night Owl Peak</span>
                </div>
                <p className="text-[11px] text-slate-400">19:00 – 23:00</p>
                <p className="text-[10px] text-slate-500 mt-1">Quiet focus without distractions</p>
              </button>
            </div>
          </div>

          {/* 15% Daily Buffer */}
          <div className="p-3.5 bg-slate-900/80 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-emerald-400" />
              <div>
                <span className="font-bold text-white block">15% Cognitive Buffer</span>
                <span className="text-[11px] text-slate-400">
                  Protects against burnout & preserves contingency slots for overdue topics.
                </span>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
              {(bufferPct * 100).toFixed(0)}% Active
            </span>
          </div>

          {/* Blocked-Out Busy Hours */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-bold text-slate-200">
                Blocked-Out Recurring Busy Hours ({blockedSlots.length})
              </label>
              <span className="text-[10px] text-slate-500">Scheduler will never book study here</span>
            </div>

            {/* List */}
            <div className="space-y-1.5 mb-3 max-h-40 overflow-y-auto pr-1">
              {blockedSlots.map((slot, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-slate-400 font-semibold w-20">
                      {DAYS_OF_WEEK[slot.day_of_week]}
                    </span>
                    <span className="font-mono text-slate-300">
                      {slot.start_time} - {slot.end_time}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">
                      {slot.label}
                    </span>
                  </div>

                  <button
                    onClick={() => handleRemoveBlockedSlot(idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add new blocked slot */}
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
              <select
                value={newDay}
                onChange={e => setNewDay(parseInt(e.target.value, 10))}
                className="bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white"
              >
                {DAYS_OF_WEEK.map((d, i) => (
                  <option key={i} value={i}>
                    {d}
                  </option>
                ))}
              </select>

              <input
                type="time"
                value={newStart}
                onChange={e => setNewStart(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white"
              />

              <input
                type="time"
                value={newEnd}
                onChange={e => setNewEnd(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white"
              />

              <input
                type="text"
                placeholder="Reason (e.g. CS Lab)"
                value={newLabel}
                onChange={e => setNewLabel(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white placeholder-slate-500"
              />

              <button
                type="button"
                onClick={handleAddBlockedSlot}
                className="flex items-center justify-center gap-1 py-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-dark-border bg-[#0f172a] flex items-center justify-between text-xs">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow-md shadow-blue-500/20"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isSaving ? 'Re-aligning Schedule...' : 'Save & Re-Align Calendar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
