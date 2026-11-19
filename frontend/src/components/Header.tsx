'use client';

import React from 'react';
import {
  Sparkles,
  LifeBuoy,
  Clock,
  BatteryCharging,
  AlertTriangle,
  Zap
} from 'lucide-react';
import { StudyBlock, EnergyProfile } from '@/lib/types';

interface HeaderProps {
  blocks: StudyBlock[];
  profile: EnergyProfile | null;
  onRescueMyWeek: () => Promise<void>;
  isRescuing: boolean;
  onOpenBrainDump: () => void;
  onOpenSyllabus: () => void;
  geminiLive: boolean;
}

export default function Header({
  blocks,
  profile,
  onRescueMyWeek,
  isRescuing,
  onOpenBrainDump,
  onOpenSyllabus,
  geminiLive,
}: HeaderProps) {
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
    <header className="border-b border-dark-border bg-[#0b1120]/90 backdrop-blur-md sticky top-0 z-30 px-6 py-3.5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Left: Branding & Status */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">Adaptive Study Flow</h1>
              <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${
                geminiLive
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
              }`}>
                {geminiLive ? '⚡ Gemini 2.5 Flash' : '🧠 Smart AI Mode'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Deterministic backward scheduling • Zero-overlap calendar • Active Recall
            </p>
          </div>
        </div>

        {/* Center: Cognitive Load Gauge */}
        <div className="flex-1 max-w-md bg-[#0f172a] border border-dark-border rounded-xl px-4 py-2">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <BatteryCharging className="w-3.5 h-3.5 text-blue-400" />
              Today&apos;s Cognitive Load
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
              className="absolute top-0 bottom-0 w-0.5 bg-yellow-400/70"
              style={{ left: `${(1 - bufferPercent) * 100}%` }}
              title="15% Daily Buffer Threshold"
            />
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenBrainDump}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/80 transition-colors shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Brain Dump</span>
          </button>

          {/* Rescue My Week Button */}
          <button
            onClick={onRescueMyWeek}
            disabled={isRescuing}
            className={`relative flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all shadow-md ${
              overdueBlocks.length > 0
                ? 'bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white animate-pulse-subtle shadow-amber-500/20'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-blue-500/20'
            }`}
          >
            <LifeBuoy className={`w-4 h-4 ${isRescuing ? 'animate-spin' : ''}`} />
            <span>{isRescuing ? 'Rescheduling...' : 'Rescue My Week'}</span>

            {overdueBlocks.length > 0 && (
              <span className="flex items-center justify-center px-1.5 py-0.2 text-[10px] bg-white text-rose-700 font-extrabold rounded-full">
                {overdueBlocks.length} overdue
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
