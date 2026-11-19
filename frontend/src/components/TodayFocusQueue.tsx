'use client';

import React from 'react';
import {
  Flame,
  Clock,
  Play,
  CheckCircle,
  Repeat,
  Sparkles,
  Award
} from 'lucide-react';
import { StudyBlock, Task, Course } from '@/lib/types';

interface TodayFocusQueueProps {
  blocks: StudyBlock[];
  courses: Course[];
  onSelectBlock: (block: StudyBlock) => void;
  onToggleBlockComplete: (blockId: number) => Promise<void>;
}

export default function TodayFocusQueue({
  blocks,
  courses,
  onSelectBlock,
  onToggleBlockComplete,
}: TodayFocusQueueProps) {
  const todayStr = new Date().toISOString().split('T')[0];

  // Filter today's blocks or overdue uncompleted blocks
  const now = new Date();
  const queue = blocks
    .filter(b => {
      const isToday = b.start_time.startsWith(todayStr);
      const isOverdue = !b.is_completed && !b.is_missed && new Date(b.end_time) < now;
      return isToday || isOverdue;
    })
    .sort((a, b) => {
      // Incomplete first, then by start time
      if (a.is_completed !== b.is_completed) {
        return a.is_completed ? 1 : -1;
      }
      return new Date(a.start_time).getTime() - new Date(b.start_time).getTime();
    });

  const getCourse = (taskId?: number) => {
    const blockTask = blocks.find(b => b.task_id === taskId)?.task;
    if (blockTask?.course) return blockTask.course;
    return courses.find(c => c.id === blockTask?.course_id);
  };

  return (
    <div className="bg-[#0f172a] rounded-2xl border border-dark-border p-4 shadow-lg">
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Today&apos;s Focus Queue</h3>
            <p className="text-[11px] text-slate-400">Prioritized by cognitive load & proximity</p>
          </div>
        </div>

        <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
          {queue.filter(b => !b.is_completed).length} remaining
        </span>
      </div>

      {queue.length === 0 ? (
        <div className="text-center py-6 px-4 bg-slate-900/40 rounded-xl border border-slate-800/80">
          <Award className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
          <p className="text-xs font-semibold text-slate-200">All Done for Today!</p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            You hit your target hours. Rest well or add a new topic via Brain Dump.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {queue.map(block => {
            const course = getCourse(block.task_id);
            const isOverdue = !block.is_completed && !block.is_missed && new Date(block.end_time) < now;

            return (
              <div
                key={block.id}
                className={`p-3.5 rounded-xl border transition-all text-xs flex flex-col justify-between ${
                  block.is_completed
                    ? 'bg-slate-900/40 border-slate-800 opacity-60'
                    : isOverdue
                    ? 'bg-amber-950/20 border-amber-600/50 hover:border-amber-500'
                    : 'bg-[#141f36] border-slate-700/80 hover:border-blue-500 shadow-md'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider"
                      style={{
                        backgroundColor: `${course?.color || '#3b82f6'}20`,
                        color: course?.color || '#60a5fa',
                      }}
                    >
                      {course?.code || 'ACAD'}
                    </span>

                    <button
                      onClick={() => onToggleBlockComplete(block.id)}
                      className={`p-1 rounded transition-colors ${
                        block.is_completed
                          ? 'text-emerald-400'
                          : 'text-slate-500 hover:text-emerald-400'
                      }`}
                      title={block.is_completed ? 'Mark incomplete' : 'Mark complete'}
                    >
                      <CheckCircle className="w-4 h-4" />
                    </button>
                  </div>

                  <h4 className="font-semibold text-slate-100 text-xs mb-1 line-clamp-1">
                    {block.title}
                  </h4>

                  <p className="text-[11px] text-slate-400 line-clamp-2 mb-2">
                    {block.notes || 'Focus on active recall and practice problems.'}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span>{block.duration_minutes}m</span>
                    {isOverdue && (
                      <span className="text-[10px] text-amber-400 font-semibold ml-1">
                        (Overdue)
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => onSelectBlock(block)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[11px] transition-colors shadow-sm"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Start Session</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
