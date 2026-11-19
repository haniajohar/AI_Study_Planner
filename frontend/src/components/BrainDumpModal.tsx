'use client';

import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Calendar,
  Layers,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { BrainDumpResult, ParsedTaskItem } from '@/lib/types';
import { api } from '@/lib/api';

interface BrainDumpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTasksCommitted: () => Promise<void>;
}

const SAMPLE_CHIPS = [
  "OS midterm next Friday, DB lab due Wednesday night, free only after 6 PM",
  "Algorithms DP problem set due Sunday 11:59 PM, read networks chapter 4 tomorrow morning",
  "AI project milestone next Tuesday, Linear Algebra quiz on Thursday, busy Monday 2-4 PM",
];

export default function BrainDumpModal({
  isOpen,
  onClose,
  onTasksCommitted,
}: BrainDumpModalProps) {
  const [rawText, setRawText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parseResult, setParseResult] = useState<BrainDumpResult | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);

  if (!isOpen) return null;

  const handleParse = async () => {
    if (!rawText.trim()) return;
    setIsParsing(true);
    try {
      const res = await api.parseBrainDump(rawText);
      setParseResult(res);
    } catch (e: any) {
      alert(`Error parsing brain dump: ${e.message}`);
    } finally {
      setIsParsing(false);
    }
  };

  const handleCommit = async () => {
    if (!parseResult || parseResult.tasks.length === 0) return;
    setIsCommitting(true);
    try {
      await api.commitTasks(parseResult.tasks);
      await onTasksCommitted();
      onClose();
      setRawText('');
      setParseResult(null);
    } catch (e: any) {
      alert(`Error committing tasks: ${e.message}`);
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#0b101e] border border-indigo-700/50 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-dark-border flex items-center justify-between bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Natural Language &quot;Brain Dump&quot;</h2>
              <p className="text-xs text-slate-400">
                Type messy deadlines, course tasks, and daily constraints to generate prioritized blocks.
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
        <div className="p-6 overflow-y-auto space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Type or paste your messy notes:
            </label>
            <textarea
              rows={3}
              value={rawText}
              onChange={e => setRawText(e.target.value)}
              placeholder="e.g. OS midterm next Friday, DB lab due Wednesday night, free only after 6 PM..."
              className="w-full bg-[#080c16] border border-slate-700 rounded-xl p-3.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Quick prompt chips */}
          <div>
            <span className="text-[11px] text-slate-400 block mb-1.5 font-medium">Quick Examples:</span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_CHIPS.map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => setRawText(chip)}
                  className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 transition-colors text-left"
                >
                  &ldquo;{chip}&rdquo;
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleParse}
            disabled={isParsing || !rawText.trim()}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-500/20 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isParsing ? 'Parsing with Gemini 2.5 Flash...' : 'Extract Tasks & Constraints'}</span>
          </button>

          {/* Parsed Result Preview */}
          {parseResult && (
            <div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
              {parseResult.detected_constraints.length > 0 && (
                <div className="p-3 bg-indigo-950/30 border border-indigo-500/30 rounded-xl">
                  <span className="text-[11px] font-bold text-indigo-400 block mb-1">
                    Detected Availability Constraints:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {parseResult.detected_constraints.map((c, i) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="text-xs font-bold text-white block mb-2">
                  Extracted Tasks ({parseResult.tasks.length}):
                </span>
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {parseResult.tasks.map((task, i) => (
                    <div
                      key={i}
                      className="p-3 bg-[#0f172a] border border-slate-700/80 rounded-xl text-xs flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-slate-200">{task.title}</span>
                          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            {task.task_type}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Course: <strong className="text-slate-300">{task.course_code_or_name}</strong> • Deadline:{' '}
                          <strong className="text-slate-300">{task.relative_or_exact_deadline}</strong>
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[11px] text-slate-300 font-mono">
                          {task.estimated_study_hours}h est. • {task.grade_weight}% wt
                        </div>
                        <span className="text-[10px] text-amber-400 font-bold">
                          Load: {task.cognitive_load}/5
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-dark-border bg-[#0f172a] flex items-center justify-between text-xs">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            Cancel
          </button>

          {parseResult && (
            <button
              onClick={handleCommit}
              disabled={isCommitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow-md shadow-blue-500/20"
            >
              <span>{isCommitting ? 'Scheduling Blocks...' : 'Confirm & Auto-Schedule into Calendar'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
