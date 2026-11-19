'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Plus,
  Flame,
  FileText,
  Sparkles,
  Sliders,
  CheckCircle2,
  Trash2,
  Clock,
  ChevronRight
} from 'lucide-react';
import { Course, Task, EnergyProfile } from '@/lib/types';

interface SidebarProps {
  courses: Course[];
  tasks: Task[];
  profile: EnergyProfile | null;
  onOpenSyllabus: () => void;
  onOpenBrainDump: () => void;
  onOpenProfile: () => void;
  onToggleTaskComplete: (taskId: number) => Promise<void>;
  onAddCourse: (name: string, code: string, color: string) => Promise<void>;
  onDeleteCourse: (courseId: number) => Promise<void>;
}

export default function Sidebar({
  courses,
  tasks,
  profile,
  onOpenSyllabus,
  onOpenBrainDump,
  onOpenProfile,
  onToggleTaskComplete,
  onAddCourse,
  onDeleteCourse,
}: SidebarProps) {
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseColor, setNewCourseColor] = useState('#3b82f6');

  // Sorted upcoming deadlines (uncompleted)
  const upcomingDeadlines = [...tasks]
    .filter(t => !t.is_completed)
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 6);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim() || !newCourseCode.trim()) return;
    await onAddCourse(newCourseName, newCourseCode, newCourseColor);
    setNewCourseName('');
    setNewCourseCode('');
    setShowAddCourse(false);
  };

  const getDaysLeft = (deadlineStr: string) => {
    const diffMs = new Date(deadlineStr).getTime() - new Date().getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (days < 0) return 'Overdue';
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return `In ${days} days`;
  };

  return (
    <aside className="w-80 shrink-0 border-r border-dark-border bg-[#0a0f1d] p-4 flex flex-col h-[calc(100vh-61px)] overflow-y-auto">
      {/* Action Triggers */}
      <div className="space-y-2 mb-6">
        <button
          onClick={onOpenBrainDump}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-950/80 to-purple-950/80 hover:from-indigo-900/90 hover:to-purple-900/90 border border-indigo-700/40 text-indigo-200 transition-all text-xs font-semibold shadow-sm group"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" />
            <span>AI Brain Dump</span>
          </div>
          <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-500/30">Quick Input</span>
        </button>

        <button
          onClick={onOpenSyllabus}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/60 text-slate-200 transition-all text-xs font-medium group"
        >
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
            <span>Upload Syllabus PDF</span>
          </div>
          <span className="text-[10px] text-slate-400">Extracts Milestones</span>
        </button>

        <button
          onClick={onOpenProfile}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/50 hover:bg-slate-800/80 border border-slate-800 text-slate-300 transition-all text-xs font-medium"
        >
          <div className="flex items-center gap-2.5">
            <Sliders className="w-4 h-4 text-amber-400" />
            <span>Energy Profile</span>
          </div>
          <span className="text-[10px] capitalize text-amber-400 font-mono">
            {profile?.preferred_peak_window || 'Morning'} Peak
          </span>
        </button>
      </div>

      {/* Courses Section */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-blue-400" />
            Enrolled Courses ({courses.length})
          </span>
          <button
            onClick={() => setShowAddCourse(!showAddCourse)}
            className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            title="Add Course"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {showAddCourse && (
          <form onSubmit={handleCreateCourse} className="p-3 bg-slate-900 border border-slate-700 rounded-xl mb-3 space-y-2 text-xs">
            <input
              type="text"
              placeholder="Course Code (e.g. CS 301)"
              value={newCourseCode}
              onChange={e => setNewCourseCode(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              required
            />
            <input
              type="text"
              placeholder="Course Name (e.g. Operating Systems)"
              value={newCourseName}
              onChange={e => setNewCourseName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              required
            />
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-slate-400">Color:</label>
              <input
                type="color"
                value={newCourseColor}
                onChange={e => setNewCourseColor(e.target.value)}
                className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
              />
              <div className="flex-1 flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAddCourse(false)}
                  className="px-2 py-1 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium"
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="space-y-1.5">
          {courses.map(course => {
            const courseTasks = tasks.filter(t => t.course_id === course.id);
            const pendingTasks = courseTasks.filter(t => !t.is_completed);

            return (
              <div
                key={course.id}
                className="group flex items-center justify-between p-2 rounded-lg bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 transition-colors text-xs"
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                    style={{ backgroundColor: course.color || '#3b82f6' }}
                  />
                  <div className="truncate">
                    <p className="font-semibold text-slate-200 truncate">{course.code}</p>
                    <p className="text-[10px] text-slate-400 truncate">{course.name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                    {pendingTasks.length} due
                  </span>
                  <button
                    onClick={() => onDeleteCourse(course.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-400 text-slate-500 transition-opacity"
                    title="Delete course"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upcoming Deadlines Timeline */}
      <div className="flex-1">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-400" />
            Upcoming Deadlines
          </span>
          <span className="text-[11px] text-slate-500 font-mono">{upcomingDeadlines.length} total</span>
        </div>

        <div className="space-y-2">
          {upcomingDeadlines.length === 0 ? (
            <p className="text-xs text-slate-500 italic p-3 text-center bg-slate-900/40 rounded-xl">
              No pending deadlines! All caught up.
            </p>
          ) : (
            upcomingDeadlines.map(task => {
              const daysLeftText = getDaysLeft(task.deadline);
              const isUrgent = daysLeftText === 'Due today' || daysLeftText === 'Due tomorrow' || daysLeftText === 'Overdue';

              return (
                <div
                  key={task.id}
                  className="p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-700 transition-all text-xs group"
                >
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span className="font-semibold text-slate-200 group-hover:text-blue-300 transition-colors line-clamp-1">
                      {task.title}
                    </span>
                    <button
                      onClick={() => onToggleTaskComplete(task.id)}
                      className="text-slate-500 hover:text-emerald-400 p-0.5 transition-colors"
                      title="Mark Complete (Injects Spaced Repetition)"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className={`font-medium ${isUrgent ? 'text-amber-400 font-semibold' : 'text-slate-400'}`}>
                      {daysLeftText}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-300 font-mono">
                        {task.grade_weight}% wt
                      </span>
                      <span className="px-1 py-0.2 rounded bg-amber-500/10 text-amber-300 font-mono">
                        L{task.cognitive_load}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
