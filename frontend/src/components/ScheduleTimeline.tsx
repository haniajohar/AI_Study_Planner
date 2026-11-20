'use client';

import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Clock,
  Sparkles,
  Repeat,
  CheckCircle,
  AlertCircle,
  Play,
  Trash2,
  Calendar as CalendarIcon,
  ListOrdered,
  Plus,
  HelpCircle,
  Filter
} from 'lucide-react';
import { StudyBlock, Course, EnergyProfile } from '@/lib/types';

interface ScheduleTimelineProps {
  blocks: StudyBlock[];
  courses: Course[];
  profile: EnergyProfile | null;
  onSelectBlock: (block: StudyBlock) => void;
  onToggleBlockComplete: (blockId: number) => Promise<void>;
  onDeleteBlock: (blockId: number) => Promise<void>;
  selectedCourseFilter: number | null;
}

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 8 AM to 10 PM (22:00)

export default function ScheduleTimeline({
  blocks,
  courses,
  profile,
  onSelectBlock,
  onToggleBlockComplete,
  onDeleteBlock,
  selectedCourseFilter,
}: ScheduleTimelineProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [viewMode, setViewMode] = useState<'week' | 'agenda'>('week');
  const [blockTypeFilter, setBlockTypeFilter] = useState<string>('all');
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  // Update current time indicator every minute
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Calculate 7 days for the current view
  const baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + weekOffset * 7);
  const currentDayOfWeek = baseDate.getDay(); // 0=Sun, 1=Mon
  const distanceToMonday = (currentDayOfWeek + 6) % 7;
  const monday = new Date(baseDate);
  monday.setDate(baseDate.getDate() - distanceToMonday);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });

  const getPeakHours = () => {
    const window = profile?.preferred_peak_window || 'morning';
    if (window === 'morning') return { start: 8, end: 12 };
    if (window === 'afternoon') return { start: 13, end: 17 };
    return { start: 19, end: 23 };
  };

  const peak = getPeakHours();

  const getCourse = (taskId?: number) => {
    const blockTask = blocks.find(b => b.task_id === taskId)?.task;
    if (blockTask?.course) return blockTask.course;
    return courses.find(c => c.id === blockTask?.course_id);
  };

  const getBlockTypeBadge = (type: string) => {
    if (type === 'deep_work') {
      return (
        <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold border border-rose-500/30">
          <Flame className="w-2.5 h-2.5 text-rose-400" /> Deep Work
        </span>
      );
    }
    if (type.startsWith('spaced_rep')) {
      const tag = type.split('_')[2]?.toUpperCase() || 'REP';
      return (
        <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-semibold border border-purple-500/30">
          <Repeat className="w-2.5 h-2.5 text-purple-400" /> {tag} Review
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-semibold border border-blue-500/30">
        <Sparkles className="w-2.5 h-2.5 text-blue-400" /> Active Recall
      </span>
    );
  };

  // Filter blocks
  const visibleBlocks = blocks
    .filter(b => {
      if (selectedCourseFilter) {
        const course = getCourse(b.task_id);
        if (course?.id !== selectedCourseFilter) return false;
      }
      if (blockTypeFilter !== 'all') {
        if (blockTypeFilter === 'spaced_rep') {
          return b.block_type.startsWith('spaced_rep');
        }
        return b.block_type === blockTypeFilter;
      }
      return true;
    });

  // Current day agenda items
  const todayStr = currentTime.toISOString().split('T')[0];
  const todayAgenda = visibleBlocks
    .filter(b => b.start_time.startsWith(todayStr))
    .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());

  return (
    <div className="flex flex-col h-full bg-[#0d1322] rounded-2xl border border-dark-border overflow-hidden shadow-xl">
      {/* Calendar Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between px-5 py-3 border-b border-dark-border bg-[#0f172a]/90 gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            Interactive Schedule
          </h2>

          {/* View Mode Toggle */}
          <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg p-0.5 text-xs">
            <button
              onClick={() => setViewMode('week')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                viewMode === 'week' ? 'bg-blue-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Weekly Grid</span>
            </button>
            <button
              onClick={() => setViewMode('agenda')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                viewMode === 'agenda' ? 'bg-blue-600 text-white font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              <ListOrdered className="w-3.5 h-3.5" />
              <span>Today&apos;s Agenda</span>
            </button>
          </div>

          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono hidden md:inline">
            {monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} –{' '}
            {days[6].toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>

        {/* Filter & Date controls */}
        <div className="flex items-center gap-2 text-xs flex-wrap">
          {/* Type filter */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1">
            <Filter className="w-3 h-3 text-slate-400" />
            <select
              value={blockTypeFilter}
              onChange={e => setBlockTypeFilter(e.target.value)}
              className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="all">All Session Types</option>
              <option value="deep_work">Deep Work Only</option>
              <option value="active_recall">Active Recall Only</option>
              <option value="spaced_rep">Spaced Repetition Only</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 mr-1 text-slate-400 hidden lg:flex">
            <span className="w-2 h-2 rounded-full bg-amber-400/50 border border-amber-400" />
            <span className="text-[11px]">
              Peak ({profile?.preferred_peak_window || 'morning'})
            </span>
          </div>

          <button
            onClick={() => setWeekOffset(0)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700"
          >
            Today
          </button>
          <button
            onClick={() => setWeekOffset(prev => prev - 1)}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            title="Previous Week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setWeekOffset(prev => prev + 1)}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            title="Next Week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {viewMode === 'agenda' ? (
        /* Agenda View */
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          <div className="flex items-center justify-between pb-3 border-b border-dark-border">
            <div>
              <h3 className="text-sm font-bold text-white">
                Today&apos;s Chronological Schedule ({currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })})
              </h3>
              <p className="text-xs text-slate-400">
                Peak Window: <strong className="text-amber-400 capitalize">{profile?.preferred_peak_window}</strong> • {todayAgenda.length} scheduled sessions
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-lg border border-blue-500/20">
              Live Time: {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>

          {todayAgenda.length === 0 ? (
            <div className="p-8 text-center bg-slate-900/30 rounded-2xl border border-slate-800/80">
              <Sparkles className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-200">No scheduled sessions for today!</p>
              <p className="text-[11px] text-slate-500 mt-1">
                You are completely clear. Click &quot;Add Task&quot; or &quot;Brain Dump&quot; to plan upcoming study goals.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayAgenda.map(block => {
                const course = getCourse(block.task_id);
                const startTimeStr = new Date(block.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const endTimeStr = new Date(block.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const isOverdue = !block.is_completed && !block.is_missed && new Date(block.end_time) < currentTime;

                return (
                  <div
                    key={block.id}
                    onClick={() => onSelectBlock(block)}
                    className={`cursor-pointer p-4 rounded-xl border transition-all flex items-center justify-between gap-4 group ${
                      block.is_completed
                        ? 'bg-slate-900/40 border-emerald-800/40 opacity-70'
                        : isOverdue
                        ? 'bg-amber-950/30 border-amber-500/60'
                        : 'bg-[#121c32] hover:bg-[#182644] border-slate-700/80 hover:border-blue-500 shadow-md'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      {/* Time Block Badge */}
                      <div className="text-center px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 font-mono shrink-0">
                        <span className="text-xs font-bold text-slate-200 block">{startTimeStr}</span>
                        <span className="text-[10px] text-slate-400 block">{endTimeStr}</span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: course?.color || '#3b82f6' }}
                          />
                          <span className="text-xs font-bold text-white group-hover:text-blue-300">
                            {block.title}
                          </span>
                          {getBlockTypeBadge(block.block_type)}
                        </div>
                        <p className="text-[11px] text-slate-400">{block.notes}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBlock(block);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-sm"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Launch Pomodoro</span>
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleBlockComplete(block.id);
                        }}
                        className={`p-1.5 rounded-lg transition-colors ${
                          block.is_completed ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-500 hover:text-emerald-400'
                        }`}
                        title={block.is_completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        <CheckCircle className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Weekly Grid View */
        <div className="flex-1 overflow-x-auto overflow-y-auto">
          <div className="min-w-[850px] grid grid-cols-8 divide-x divide-dark-border text-xs">
            {/* Hour labels header column */}
            <div className="sticky left-0 z-10 bg-[#0b101e] border-b border-dark-border p-3 text-slate-400 font-mono text-[11px] text-center">
              TIME
            </div>

            {/* Day Headers */}
            {days.map((day, idx) => {
              const isToday = day.toDateString() === new Date().toDateString();
              return (
                <div
                  key={idx}
                  className={`p-3 text-center border-b border-dark-border ${
                    isToday ? 'bg-blue-950/30 font-bold' : 'bg-[#0f172a]'
                  }`}
                >
                  <p className={`text-[11px] uppercase tracking-wider ${isToday ? 'text-blue-400' : 'text-slate-400'}`}>
                    {day.toLocaleDateString('en-US', { weekday: 'short' })}
                  </p>
                  <p className={`text-base font-semibold ${isToday ? 'text-white' : 'text-slate-200'}`}>
                    {day.getDate()}
                  </p>
                </div>
              );
            })}

            {/* Time Rows */}
            {HOURS.map(hour => {
              const isPeak = hour >= peak.start && hour < peak.end;
              return (
                <React.Fragment key={hour}>
                  {/* Hour label */}
                  <div className="sticky left-0 z-10 bg-[#0b101e] p-2 border-b border-dark-border/50 text-[11px] text-slate-400 font-mono flex items-center justify-center">
                    {hour.toString().padStart(2, '0')}:00
                  </div>

                  {/* Day cells for this hour */}
                  {days.map((day, dayIdx) => {
                    const dayStr = day.toISOString().split('T')[0];
                    const dayOfWeek = (day.getDay() + 6) % 7; // 0=Monday

                    // Check for blocked slot
                    const blocked = profile?.blocked_slots.find(slot => {
                      if (slot.day_of_week !== dayOfWeek) return false;
                      const startH = parseInt(slot.start_time.split(':')[0], 10);
                      const endH = parseInt(slot.end_time.split(':')[0], 10);
                      return hour >= startH && hour < endH;
                    });

                    // Check for study blocks falling into this hour
                    const cellBlocks = visibleBlocks.filter(b => {
                      if (!b.start_time.startsWith(dayStr)) return false;
                      const bHour = new Date(b.start_time).getUTCHours();
                      const localHour = new Date(b.start_time).getHours();
                      return localHour === hour || bHour === hour;
                    });

                    return (
                      <div
                        key={dayIdx}
                        className={`min-h-[74px] p-1.5 border-b border-dark-border/40 relative transition-colors ${
                          blocked
                            ? 'blocked-stripes opacity-70'
                            : isPeak
                            ? 'bg-amber-500/[0.03] hover:bg-amber-500/[0.06]'
                            : 'hover:bg-slate-800/20'
                        }`}
                      >
                        {/* Blocked Slot Tag */}
                        {blocked && cellBlocks.length === 0 && (
                          <div className="text-[10px] text-slate-400 font-medium px-2 py-1 rounded bg-slate-900/80 border border-slate-700/60 truncate">
                            🔒 {blocked.label}
                          </div>
                        )}

                        {/* Study Block Cards */}
                        {cellBlocks.map(block => {
                          const course = getCourse(block.task_id);
                          const isOverdue = !block.is_completed && !block.is_missed && new Date(block.end_time) < new Date();

                          return (
                            <div
                              key={block.id}
                              onClick={() => onSelectBlock(block)}
                              className={`group cursor-pointer rounded-xl p-2.5 text-xs transition-all mb-1 border shadow-sm ${
                                block.is_completed
                                  ? 'bg-slate-900/60 border-emerald-800/40 opacity-75'
                                  : isOverdue
                                  ? 'bg-amber-950/40 border-amber-600/80 hover:border-amber-500'
                                  : 'bg-[#141e33] hover:bg-[#1a2744] border-slate-700 hover:border-blue-500'
                              }`}
                              style={{
                                borderLeftWidth: '4px',
                                borderLeftColor: course?.color || '#3b82f6',
                              }}
                            >
                              <div className="flex items-start justify-between gap-1 mb-1">
                                <span className="font-semibold text-slate-100 line-clamp-1 group-hover:text-blue-300">
                                  {block.title}
                                </span>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleBlockComplete(block.id);
                                    }}
                                    className={`p-0.5 rounded transition-colors ${
                                      block.is_completed ? 'text-emerald-400' : 'text-slate-500 hover:text-emerald-400'
                                    }`}
                                    title={block.is_completed ? 'Mark incomplete' : 'Mark complete'}
                                  >
                                    <CheckCircle className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteBlock(block.id);
                                    }}
                                    className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-rose-400 transition-opacity"
                                    title="Delete block"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between text-[10px] text-slate-400">
                                <div className="flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-500" />
                                  <span>{block.duration_minutes}m</span>
                                </div>
                                {getBlockTypeBadge(block.block_type)}
                              </div>

                              {/* Launch Pomodoro Cue on hover */}
                              <div className="mt-1.5 flex items-center justify-between pt-1 border-t border-slate-700/40 text-[10px] text-blue-400 font-medium">
                                <span className="flex items-center gap-1 group-hover:underline">
                                  <Play className="w-2.5 h-2.5 fill-current" /> Focus & Quiz
                                </span>
                                {isOverdue && (
                                  <span className="text-amber-400 font-bold flex items-center gap-0.5">
                                    <AlertCircle className="w-2.5 h-2.5" /> Overdue
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
