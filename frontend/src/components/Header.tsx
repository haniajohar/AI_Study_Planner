'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  LifeBuoy,
  Clock,
  BatteryCharging,
  AlertTriangle,
  Zap,
  Plus,
  HelpCircle,
  FileText,
  Info
} from 'lucide-react';
import { StudyBlock, EnergyProfile } from '@/lib/types';

interface HeaderProps {
  blocks: StudyBlock[];
  profile: EnergyProfile | null;
  onOpenRescueModal: () => void;
  onOpenBrainDump: () => void;
  onOpenSyllabus: () => void;
  onOpenAddTask: () => void;
  onToggleGuide: () => void;
  geminiLive: boolean;
}

export default function Header({
  blocks,
  profile,
  onOpenRescueModal,
  onOpenBrainDump,
  onOpenSyllabus,
  onOpenAddTask,
  onToggleGuide,
  geminiLive,
}: HeaderProps) {
  const [showBufferTooltip, setShowBufferTooltip] = useState(false);

  // Calculate today's study load
  const todayStr = new Date().toISOString().split('T')[0];
  const todayBlocks = blocks.filter(b => b.start_time.startsWith(todayStr) && !b.is_missed);
  const totalTodayMinutes = todayBlocks.reduce((acc, b) => acc + b.duration_minutes, 0);
  const totalTodayHours = (totalTodayMinutes / 60).toFixed(1);

  const dailyLimit = profile?.daily_study_hour_limit || 3.0;
  const bufferPercent = profile?.buffer_percentage || 0.15;
  const maxSafeHours = (dailyLimit * (1 - bufferPercent)).toFixed(1);

  const percentUsed = Math.min(100, Math.round((Number(totalTodayHours) / dailyLimit) * 100));

  // Count overdue / missed uncompleted blocks
  const now = new Date();
  const overdueBlocks = blocks.filter(b => {
    return !b.is_completed && !b.is_missed && new Date(b.end_time) < now;
  });

  return (
    <header className="border-b border-dark-border bg-[#0b1120]/95 backdrop-blur-md sticky top-0 z-30 px-5 py-3 shadow-md">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3.5">
        {/* Left: Branding & Status */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white">Adaptive Study Flow</h1>
              <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${
                geminiLive
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
              }`}>
                {geminiLive ? '⚡ Gemini 2.5 Flash' : '🧠 Smart AI Mode'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Deterministic backward scheduling • 15% protected buffer • Active Recall
            </p>
          </div>
        </div>

        {/* Center: Cognitive Load Gauge with Interactive Info Tooltip */}
        <div className="relative flex-1 max-w-md bg-[#0f172a] border border-dark-border rounded-xl px-4 py-2">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span
              className="text-slate-300 font-medium flex items-center gap-1.5 cursor-pointer select-none"
              onClick={() => setShowBufferTooltip(!showBufferTooltip)}
            >
              <BatteryCharging className="w-3.5 h-3.5 text-blue-400" />
              Today&apos;s Cognitive Load
              <Info className="w-3 h-3 text-slate-500 hover:text-blue-400 transition-colors" />
            </span>
            <span className="text-slate-400 font-mono text-[11px]">
              <strong className="text-white">{totalTodayHours}h</strong> / {dailyLimit}h limit
              <span className="text-slate-500 ml-1">({maxSafeHours}h + 15% buffer)</span>
            </span>
          </div>

          <div className="w-full bg-slate-800/80 rounded-full h-2.5 overflow-hidden flex relative">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                percentUsed > 90
                  ? 'bg-rose-500'
                  : percentUsed > 75
                  ? 'bg-amber-500'
                  : 'bg-gradient-to-r from-blue-500 to-indigo-500'
              }`}
              style={{ width: `${percentUsed}%` }}
            />
            {/* 15% Buffer marker */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-yellow-400/80"
              style={{ left: `${(1 - bufferPercent) * 100}%` }}
              title="15% Daily Buffer Threshold"
            />
          </div>

          {/* Interactive Tooltip popover */}
          {showBufferTooltip && (
            <div className="absolute top-full left-0 right-0 mt-2 p-3 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-40 text-[11px] text-slate-300 animate-in fade-in">
              <div className="flex items-start justify-between gap-2 mb-1">
                <span className="font-bold text-white flex items-center gap-1">
                  🛡️ 15% Protected Cognitive Buffer
                </span>
                <button
                  onClick={() => setShowBufferTooltip(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-slate-400 leading-relaxed">
                The scheduler leaves 15% of your daily study limit unbooked so you never experience burnout, and contingency slots remain open if unexpected work arises.
              </p>
            </div>
          )}
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Guide toggle button */}
          <button
            onClick={onToggleGuide}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            title="Toggle How It Works Guide"
          >
            <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          {/* Add Task button */}
          <button
            onClick={onOpenAddTask}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-sm transition-all"
            title="Add Task Manually"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>

          {/* Brain Dump trigger */}
          <button
            onClick={onOpenBrainDump}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-indigo-950/70 hover:bg-indigo-900 border border-indigo-700/50 text-indigo-200 transition-colors shadow-sm"
            title="Natural Language Brain Dump"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Brain Dump</span>
          </button>

          {/* Rescue My Week Button */}
          <button
            onClick={onOpenRescueModal}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all shadow-md ${
              overdueBlocks.length > 0
                ? 'bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white animate-pulse-subtle shadow-amber-500/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
            }`}
            title="Rescue My Week: Cleanly redistribute overdue or missed blocks"
          >
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>Rescue Week</span>

            {overdueBlocks.length > 0 && (
              <span className="flex items-center justify-center px-1.5 py-0.2 text-[10px] bg-white text-rose-700 font-extrabold rounded-full">
                {overdueBlocks.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
