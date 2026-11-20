'use client';

import React from 'react';
import {
  X,
  LifeBuoy,
  AlertTriangle,
  Clock,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { StudyBlock } from '@/lib/types';

interface RescueModalProps {
  isOpen: boolean;
  overdueBlocks: StudyBlock[];
  onClose: () => void;
  onConfirmRescue: () => Promise<void>;
  isRescuing: boolean;
}

export default function RescueModal({
  isOpen,
  overdueBlocks,
  onClose,
  onConfirmRescue,
  isRescuing,
}: RescueModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#0b101e] border border-amber-600/50 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-dark-border flex items-center justify-between bg-gradient-to-r from-amber-950/40 via-rose-950/20 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Rescue My Week</h2>
              <p className="text-xs text-slate-400">
                Adaptive redistribution of missed or overdue study blocks.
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
        <div className="p-6 space-y-4 text-xs">
          {overdueBlocks.length > 0 ? (
            <div>
              <div className="flex items-center gap-2 p-3 bg-amber-950/30 border border-amber-500/30 rounded-xl text-amber-300 mb-3">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>
                  <strong>{overdueBlocks.length} overdue or missed session(s)</strong> detected from earlier this week.
                </span>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {overdueBlocks.map(block => (
                  <div
                    key={block.id}
                    className="p-3 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold text-slate-200 block">{block.title}</span>
                      <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" /> {block.duration_minutes}m duration
                      </span>
                    </div>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Needs Reschedule
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-emerald-300 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-slate-200">No overdue sessions!</span>
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  You are completely on schedule. Running Rescue will re-optimize all upcoming tasks evenly leading up to their deadlines.
                </span>
              </div>
            </div>
          )}

          {/* Guarantee details */}
          <div className="p-3.5 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
            <span className="font-bold text-slate-300 block">How Rescue Works:</span>
            <ul className="space-y-1.5 text-slate-400 text-[11px]">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>Zero clashes with your locked classes or gym commitments.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Enforces your 15% daily buffer threshold so you don&apos;t cram.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>High-cognitive tasks are prioritized into your peak focus window.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-dark-border bg-[#0f172a] flex items-center justify-between text-xs">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
          >
            Cancel
          </button>

          <button
            onClick={onConfirmRescue}
            disabled={isRescuing}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white font-bold transition-all shadow-md shadow-amber-500/25"
          >
            <LifeBuoy className={`w-4 h-4 ${isRescuing ? 'animate-spin' : ''}`} />
            <span>{isRescuing ? 'Re-optimizing Calendar...' : 'Redistribute & Rescue Now'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
