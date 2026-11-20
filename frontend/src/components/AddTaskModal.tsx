'use client';

import React, { useState } from 'react';
import {
  X,
  Plus,
  Calendar,
  Clock,
  Flame,
  Award,
  BookOpen,
  CheckCircle2,
  HelpCircle
} from 'lucide-react';
import { Course } from '@/lib/types';
import { api } from '@/lib/api';

interface AddTaskModalProps {
  isOpen: boolean;
  courses: Course[];
  onClose: () => void;
  onTaskCreated: () => Promise<void>;
  onOpenCreateCourse: () => void;
}

const TASK_TYPES = [
  { id: 'assignment', label: 'Assignment' },
  { id: 'exam', label: 'Exam / Midterm' },
  { id: 'lab', label: 'Lab Work' },
  { id: 'reading', label: 'Reading' },
  { id: 'topic', label: 'Study Topic' },
  { id: 'review', label: 'Review' },
];

const COGNITIVE_LEVELS = [
  { level: 1, label: 'L1: Light Reading / Vocab', desc: 'Low strain, can do anytime' },
  { level: 2, label: 'L2: Conceptual Review', desc: 'Moderate focus needed' },
  { level: 3, label: 'L3: Problem Sets & Exercises', desc: 'Standard study session' },
  { level: 4, label: 'L4: Complex Coding / Design', desc: 'Requires deep focus window' },
  { level: 5, label: 'L5: Hard Proofs & Midterm Prep', desc: 'High mental load (scheduled at peak hours)' },
];

export default function AddTaskModal({
  isOpen,
  courses,
  onClose,
  onTaskCreated,
  onOpenCreateCourse,
}: AddTaskModalProps) {
  const [courseId, setCourseId] = useState<number | ''>(courses[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskType, setTaskType] = useState('assignment');

  // Default deadline 3 days in the future at 23:59
  const defaultDate = new Date();
  defaultDate.setDate(defaultDate.getDate() + 3);
  defaultDate.setHours(23, 59, 0, 0);
  const formattedDefault = defaultDate.toISOString().slice(0, 16);

  const [deadline, setDeadline] = useState(formattedDefault);
  const [estimatedHours, setEstimatedHours] = useState(2.0);
  const [gradeWeight, setGradeWeight] = useState(15.0);
  const [cognitiveLoad, setCognitiveLoad] = useState(3);
  const [autoSchedule, setAutoSchedule] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      await api.createTask({
        course_id: courseId ? Number(courseId) : undefined,
        title: title.trim(),
        description: description.trim(),
        task_type: taskType,
        deadline: new Date(deadline).toISOString(),
        grade_weight: Number(gradeWeight),
        cognitive_load: Number(cognitiveLoad),
        estimated_hours: Number(estimatedHours),
      }, autoSchedule);

      await onTaskCreated();
      onClose();
      setTitle('');
      setDescription('');
    } catch (err: any) {
      alert(`Error creating task: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#0b101e] border border-slate-700 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-dark-border flex items-center justify-between bg-gradient-to-r from-blue-950/30 via-slate-900 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Add New Study Task</h2>
              <p className="text-xs text-slate-400">
                Create a task and let the deterministic scheduler place it into your optimal peak windows.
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

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          {/* Course Selection */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-slate-200 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-400" /> Course:
              </label>
              <button
                type="button"
                onClick={onOpenCreateCourse}
                className="text-[11px] text-blue-400 hover:text-blue-300 font-medium"
              >
                + Create New Course
              </button>
            </div>
            <select
              value={courseId}
              onChange={e => setCourseId(e.target.value ? Number(e.target.value) : '')}
              className="w-full bg-[#080c16] border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {courses.map(c => (
                <option key={c.id} value={c.id}>
                  {c.code} – {c.name}
                </option>
              ))}
              <option value="">No Course (General Study)</option>
            </select>
          </div>

          {/* Title */}
          <div>
            <label className="block font-semibold text-slate-200 mb-1.5">
              Task Title:
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Memory Management & Paging Problem Set"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full bg-[#080c16] border border-slate-700 rounded-xl px-3.5 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Type & Deadline */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-200 mb-1.5">
                Task Type:
              </label>
              <select
                value={taskType}
                onChange={e => setTaskType(e.target.value)}
                className="w-full bg-[#080c16] border border-slate-700 rounded-xl px-3 py-2 text-slate-100 focus:outline-none focus:border-blue-500"
              >
                {TASK_TYPES.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-200 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Deadline Date & Time:
              </label>
              <input
                type="datetime-local"
                required
                value={deadline}
                onChange={e => setDeadline(e.target.value)}
                className="w-full bg-[#080c16] border border-slate-700 rounded-xl px-3 py-1.5 text-slate-100 focus:outline-none focus:border-blue-500 font-mono text-[11px]"
              />
            </div>
          </div>

          {/* Study Hours & Grade Weight */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-slate-900/60 rounded-xl border border-slate-800">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-slate-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-400" /> Est. Study Hours:
                </span>
                <span className="font-mono font-bold text-amber-400">{estimatedHours} hrs</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="12"
                step="0.5"
                value={estimatedHours}
                onChange={e => setEstimatedHours(parseFloat(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-slate-300 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-emerald-400" /> Grade Weight:
                </span>
                <span className="font-mono font-bold text-emerald-400">{gradeWeight}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                value={gradeWeight}
                onChange={e => setGradeWeight(parseFloat(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Cognitive Load */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-rose-400" /> Cognitive Load Level:
              </label>
              <span className="text-[11px] text-slate-400">
                {COGNITIVE_LEVELS.find(c => c.level === cognitiveLoad)?.desc}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {COGNITIVE_LEVELS.map(c => (
                <button
                  type="button"
                  key={c.level}
                  onClick={() => setCognitiveLoad(c.level)}
                  className={`py-2 px-1 rounded-xl text-center border transition-all ${
                    cognitiveLoad === c.level
                      ? 'bg-rose-500/20 border-rose-500 text-rose-300 font-bold shadow-sm'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <span className="text-xs block">L{c.level}</span>
                  <span className="text-[9px] block text-slate-400 truncate">
                    {c.level <= 2 ? 'Light' : c.level === 3 ? 'Medium' : 'Heavy'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Auto-schedule checkbox */}
          <div className="flex items-center gap-2 p-3 bg-blue-950/20 border border-blue-600/30 rounded-xl">
            <input
              type="checkbox"
              id="autoSchedule"
              checked={autoSchedule}
              onChange={e => setAutoSchedule(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 accent-blue-600 cursor-pointer"
            />
            <label htmlFor="autoSchedule" className="text-slate-300 text-[11px] cursor-pointer">
              <strong>Automatically schedule study blocks backward from deadline</strong> into my peak windows with zero overlaps.
            </label>
          </div>

          {/* Submit buttons */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow-md shadow-blue-500/25 disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Scheduling...' : 'Create & Schedule Task'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
