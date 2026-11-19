'use client';

import React, { useState } from 'react';
import {
  X,
  FileText,
  Upload,
  Sparkles,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileCheck
} from 'lucide-react';
import { ParsedSyllabusCourse, ParsedTaskItem } from '@/lib/types';
import { api } from '@/lib/api';

interface SyllabusUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTasksCommitted: () => Promise<void>;
}

const SAMPLE_SYLLABUS_TEXT = `
COURSE SYLLABUS: CS 455 - Distributed Systems & Cloud Computing
Instructor: Dr. Elena Rostova (Office: Gates 304, email: erostova@cs.edu)
Term: Fall 2026

Course Overview:
This course covers principles, design, and implementation of scalable, fault-tolerant distributed systems. 
Topics include logical clocks, Raft consensus, distributed transactions, 2PC, MapReduce, and cloud architectures.

Grading & Key Deliverables:
1. Homework 1: Concurrency & Mutex Primitives (Weight: 10%, Due: in 6 days) - Est. Study: 4.0 hours, High Cognitive Load (L4).
2. Research Paper Synthesis: Google Spanner & TrueTime (Weight: 5%, Due: in 10 days) - Est. Study: 2.5 hours, Moderate Load (L3).
3. Midterm Exam: Virtual Memory, Consensus & CFS (Weight: 25%, Due: in 14 days) - Est. Study: 8.0 hours, Max Cognitive Load (L5).
4. Lab Project: 5-Node Raft Consensus in C++ (Weight: 20%, Due: in 22 days) - Est. Study: 10.0 hours, Max Cognitive Load (L5).
`;

export default function SyllabusUploadModal({
  isOpen,
  onClose,
  onTasksCommitted,
}: SyllabusUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [textInput, setTextInput] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parsedCourse, setParsedCourse] = useState<ParsedSyllabusCourse | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);

  if (!isOpen) return null;

  const handleParse = async () => {
    setIsParsing(true);
    try {
      const formData = new FormData();
      if (file) {
        formData.append('file', file);
      } else if (textInput.trim()) {
        formData.append('text_content', textInput);
      } else {
        alert('Please choose a PDF file or paste syllabus text.');
        setIsParsing(false);
        return;
      }

      const res = await api.parseSyllabus(formData);
      setParsedCourse(res);
    } catch (e: any) {
      alert(`Error parsing syllabus: ${e.message}`);
    } finally {
      setIsParsing(false);
    }
  };

  const handleLoadSample = () => {
    setTextInput(SAMPLE_SYLLABUS_TEXT);
    setFile(null);
  };

  const handleCommit = async () => {
    if (!parsedCourse || parsedCourse.tasks_and_milestones.length === 0) return;
    setIsCommitting(true);
    try {
      await api.commitTasks(parsedCourse.tasks_and_milestones);
      await onTasksCommitted();
      onClose();
      setFile(null);
      setTextInput('');
      setParsedCourse(null);
    } catch (e: any) {
      alert(`Error committing tasks: ${e.message}`);
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#0b101e] border border-blue-600/40 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-dark-border flex items-center justify-between bg-gradient-to-r from-blue-950/40 via-indigo-950/20 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Upload Syllabus PDF</h2>
              <p className="text-xs text-slate-400">
                Gemini 2.5 Flash extracts course metadata, milestones, exam weights, and study hours.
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
          {/* File dropzone */}
          <div className="border-2 border-dashed border-slate-700 hover:border-blue-500/80 rounded-2xl p-6 text-center transition-colors bg-[#080c16]">
            <Upload className="w-8 h-8 text-blue-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-200">
              {file ? file.name : 'Drag & drop your syllabus PDF here, or browse'}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Supports PDF or syllabus text documents</p>

            <input
              type="file"
              accept=".pdf,.txt"
              onChange={e => {
                if (e.target.files?.[0]) {
                  setFile(e.target.files[0]);
                  setTextInput('');
                }
              }}
              className="mt-3 text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
            />
          </div>

          {/* Quick sample loader button */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-slate-400">Don&apos;t have a PDF ready?</span>
            <button
              onClick={handleLoadSample}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold underline"
            >
              Load Sample CS Syllabus (CS 455 Distributed Systems)
            </button>
          </div>

          {textInput && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Syllabus Text:
              </label>
              <textarea
                rows={4}
                value={textInput}
                onChange={e => setTextInput(e.target.value)}
                className="w-full bg-[#080c16] border border-slate-700 rounded-xl p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          <button
            onClick={handleParse}
            disabled={isParsing || (!file && !textInput.trim())}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-500/20 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isParsing ? 'Extracting with Gemini 2.5 Flash...' : 'Extract Course & Milestones'}</span>
          </button>

          {/* Parsed Result */}
          {parsedCourse && (
            <div className="mt-5 space-y-4 border-t border-slate-800 pt-4">
              <div className="p-3 bg-blue-950/30 border border-blue-500/30 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                    {parsedCourse.course_code}: {parsedCourse.course_name}
                  </span>
                  {parsedCourse.instructor && (
                    <span className="text-[11px] text-slate-400">
                      Instructor: {parsedCourse.instructor}
                    </span>
                  )}
                </div>
                <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-mono">
                  {parsedCourse.tasks_and_milestones.length} Milestones
                </span>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {parsedCourse.tasks_and_milestones.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#0f172a] border border-slate-700/80 rounded-xl text-xs flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-slate-200">{item.title}</span>
                        <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {item.task_type}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Deadline: <strong className="text-slate-300">{item.relative_or_exact_deadline}</strong>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[11px] text-slate-300 font-mono">
                        {item.estimated_study_hours}h est. • {item.grade_weight}% wt
                      </div>
                      <span className="text-[10px] text-amber-400 font-bold">
                        Load: {item.cognitive_load}/5
                      </span>
                    </div>
                  </div>
                ))}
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

          {parsedCourse && (
            <button
              onClick={handleCommit}
              disabled={isCommitting}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow-md shadow-blue-500/20"
            >
              <span>{isCommitting ? 'Generating Schedule...' : 'Confirm & Generate Calendar Schedule'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
