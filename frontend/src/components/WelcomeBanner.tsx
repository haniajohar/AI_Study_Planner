'use client';

import React from 'react';
import {
  Sparkles,
  Zap,
  Sliders,
  LifeBuoy,
  BrainCircuit,
  Clock,
  X,
  ArrowRight
} from 'lucide-react';

interface WelcomeBannerProps {
  onDismiss: () => void;
  onOpenProfile: () => void;
  onOpenBrainDump: () => void;
}

export default function WelcomeBanner({
  onDismiss,
  onOpenProfile,
  onOpenBrainDump,
}: WelcomeBannerProps) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-950/60 via-indigo-950/50 to-purple-950/40 border border-indigo-700/40 p-5 shadow-xl text-xs mb-5">
      {/* Background ambient glow */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-blue-300">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-tight">
              Welcome to Your Adaptive Study Flow 🚀
            </h3>
            <p className="text-slate-300 text-xs mt-0.5">
              Science-backed study planning that adapts to your energy, guarantees zero overlaps, and tests active recall.
            </p>
          </div>
        </div>

        <button
          onClick={onDismiss}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          title="Dismiss guide"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 4 Step Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Step 1 */}
        <div
          onClick={onOpenProfile}
          className="cursor-pointer p-3 rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-amber-500/50 transition-all group"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-bold flex items-center justify-center text-[10px]">
              1
            </span>
            <span className="font-bold text-slate-200 group-hover:text-amber-300 flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5 text-amber-400" /> Energy Profile
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Set your daily limit (e.g. 3h/day) and peak hours. High-load tasks auto-map to your peak window.
          </p>
        </div>

        {/* Step 2 */}
        <div
          onClick={onOpenBrainDump}
          className="cursor-pointer p-3 rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/50 transition-all group"
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold flex items-center justify-center text-[10px]">
              2
            </span>
            <span className="font-bold text-slate-200 group-hover:text-indigo-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Brain Dump
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Type messy deadlines (*&ldquo;OS exam next Friday, free after 6 PM&rdquo;*). Gemini structures them instantly.
          </p>
        </div>

        {/* Step 3 */}
        <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-300 font-bold flex items-center justify-center text-[10px]">
              3
            </span>
            <span className="font-bold text-slate-200 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-400" /> Focus & Quizzes
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Click any block on the calendar for a 25m Pomodoro session and generate 5 active recall questions.
          </p>
        </div>

        {/* Step 4 */}
        <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-300 font-bold flex items-center justify-center text-[10px]">
              4
            </span>
            <span className="font-bold text-slate-200 flex items-center gap-1">
              <LifeBuoy className="w-3.5 h-3.5 text-rose-400" /> Rescue My Week
            </span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Missed a session? One click redistributes overdue blocks without overloading any single day.
          </p>
        </div>
      </div>
    </div>
  );
}
