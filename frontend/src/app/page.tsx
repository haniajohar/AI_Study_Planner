'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import ScheduleTimeline from '@/components/ScheduleTimeline';
import TodayFocusQueue from '@/components/TodayFocusQueue';
import StudySessionModal from '@/components/StudySessionModal';
import BrainDumpModal from '@/components/BrainDumpModal';
import SyllabusUploadModal from '@/components/SyllabusUploadModal';
import EnergyProfileModal from '@/components/EnergyProfileModal';
import AddTaskModal from '@/components/AddTaskModal';
import WelcomeBanner from '@/components/WelcomeBanner';
import RescueModal from '@/components/RescueModal';
import { Course, Task, StudyBlock, EnergyProfile } from '@/lib/types';
import { api } from '@/lib/api';
import { sounds } from '@/lib/sound';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [blocks, setBlocks] = useState<StudyBlock[]>([]);
  const [profile, setProfile] = useState<EnergyProfile | null>(null);
  const [geminiLive, setGeminiLive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Active Modals & Views
  const [selectedBlock, setSelectedBlock] = useState<StudyBlock | null>(null);
  const [isBrainDumpOpen, setIsBrainDumpOpen] = useState(false);
  const [isSyllabusOpen, setIsSyllabusOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [isRescueModalOpen, setIsRescueModalOpen] = useState(false);
  const [isRescuing, setIsRescuing] = useState(false);
  const [showGuide, setShowGuide] = useState(true);

  // Filters
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<number | null>(null);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  const loadData = useCallback(async () => {
    try {
      const [healthRes, coursesRes, tasksRes, blocksRes, profileRes] = await Promise.all([
        api.getHealth().catch(() => ({ gemini_live_mode: false })),
        api.getCourses().catch(() => []),
        api.getTasks().catch(() => []),
        api.getStudyBlocks().catch(() => []),
        api.getProfile().catch(() => null),
      ]);

      setGeminiLive(Boolean(healthRes?.gemini_live_mode));
      setCourses(coursesRes);
      setTasks(tasksRes);
      setBlocks(blocksRes);
      setProfile(profileRes);
    } catch (e: any) {
      console.error('Error fetching study data:', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Load guide preference from localStorage
    const savedGuide = localStorage.getItem('hide_study_guide');
    if (savedGuide === 'true') {
      setShowGuide(false);
    }
  }, [loadData]);

  // Global ESC key listener to close modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedBlock(null);
        setIsBrainDumpOpen(false);
        setIsSyllabusOpen(false);
        setIsProfileOpen(false);
        setIsAddTaskOpen(false);
        setIsRescueModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleDismissGuide = () => {
    setShowGuide(false);
    localStorage.setItem('hide_study_guide', 'true');
  };

  const handleToggleGuide = () => {
    setShowGuide(prev => !prev);
  };

  // Actions
  const handleConfirmRescue = async () => {
    setIsRescuing(true);
    try {
      const res = await api.rescueMyWeek();
      await loadData();
      setIsRescueModalOpen(false);
      sounds.playSuccess();
      showToast(res.message || 'Successfully rescued overdue blocks and updated schedule!');
    } catch (e: any) {
      alert(`Rescue failed: ${e.message}`);
    } finally {
      setIsRescuing(false);
    }
  };

  const handleToggleBlockComplete = async (blockId: number) => {
    try {
      const updated = await api.toggleBlockComplete(blockId);
      await loadData();
      if (updated.is_completed) {
        sounds.playChime();
        showToast('Study session completed! Great job.');
      } else {
        showToast('Session marked incomplete.');
      }
    } catch (e: any) {
      alert(`Error toggling block: ${e.message}`);
    }
  };

  const handleToggleTaskComplete = async (taskId: number) => {
    try {
      const updated = await api.toggleTaskComplete(taskId);
      await loadData();
      if (updated.is_completed) {
        sounds.playSuccess();
        showToast('Topic completed! 1-day, 3-day, and 7-day Spaced Repetition reviews injected.');
      }
    } catch (e: any) {
      alert(`Error toggling task: ${e.message}`);
    }
  };

  const handleDeleteBlock = async (blockId: number) => {
    try {
      await api.deleteStudyBlock(blockId);
      await loadData();
      showToast('Block removed from schedule.');
    } catch (e: any) {
      alert(`Error deleting block: ${e.message}`);
    }
  };

  const handleAddCourse = async (name: string, code: string, color: string) => {
    try {
      await api.createCourse({ name, code, color });
      await loadData();
      sounds.playChime();
      showToast(`Created course: ${code}`);
    } catch (e: any) {
      alert(`Error adding course: ${e.message}`);
    }
  };

  const handleDeleteCourse = async (courseId: number) => {
    try {
      await api.deleteCourse(courseId);
      if (selectedCourseFilter === courseId) {
        setSelectedCourseFilter(null);
      }
      await loadData();
      showToast('Course removed.');
    } catch (e: any) {
      alert(`Error deleting course: ${e.message}`);
    }
  };

  // Find overdue blocks
  const now = new Date();
  const overdueBlocks = blocks.filter(b => {
    return !b.is_completed && !b.is_missed && new Date(b.end_time) < now;
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#090d16] flex flex-col items-center justify-center text-slate-300">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-3" />
        <p className="text-sm font-semibold tracking-wide">Initializing Adaptive AI Study Planner...</p>
        <p className="text-xs text-slate-500 mt-1">Calculating deterministic schedule & energy profile</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col">
      {/* Top Bar */}
      <Header
        blocks={blocks}
        profile={profile}
        onOpenRescueModal={() => setIsRescueModalOpen(true)}
        onOpenBrainDump={() => setIsBrainDumpOpen(true)}
        onOpenSyllabus={() => setIsSyllabusOpen(true)}
        onOpenAddTask={() => setIsAddTaskOpen(true)}
        onToggleGuide={handleToggleGuide}
        geminiLive={geminiLive}
      />

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar
          courses={courses}
          tasks={tasks}
          profile={profile}
          onOpenAddTask={() => setIsAddTaskOpen(true)}
          onOpenSyllabus={() => setIsSyllabusOpen(true)}
          onOpenBrainDump={() => setIsBrainDumpOpen(true)}
          onOpenProfile={() => setIsProfileOpen(true)}
          onToggleTaskComplete={handleToggleTaskComplete}
          onAddCourse={handleAddCourse}
          onDeleteCourse={handleDeleteCourse}
          selectedCourseFilter={selectedCourseFilter}
          onSelectCourseFilter={setSelectedCourseFilter}
        />

        {/* Dashboard Center */}
        <main className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Welcome / How It Works Banner (Dismissable & Re-openable) */}
          {showGuide && (
            <WelcomeBanner
              onDismiss={handleDismissGuide}
              onOpenProfile={() => setIsProfileOpen(true)}
              onOpenBrainDump={() => setIsBrainDumpOpen(true)}
            />
          )}

          {/* Today's Focus Priority Queue */}
          <TodayFocusQueue
            blocks={blocks}
            courses={courses}
            onSelectBlock={block => setSelectedBlock(block)}
            onToggleBlockComplete={handleToggleBlockComplete}
          />

          {/* Interactive Weekly Schedule Grid / Agenda View */}
          <ScheduleTimeline
            blocks={blocks}
            courses={courses}
            profile={profile}
            onSelectBlock={block => setSelectedBlock(block)}
            onToggleBlockComplete={handleToggleBlockComplete}
            onDeleteBlock={handleDeleteBlock}
            selectedCourseFilter={selectedCourseFilter}
          />
        </main>
      </div>

      {/* Manual Add Task Modal */}
      <AddTaskModal
        isOpen={isAddTaskOpen}
        courses={courses}
        onClose={() => setIsAddTaskOpen(false)}
        onTaskCreated={loadData}
        onOpenCreateCourse={() => {}}
      />

      {/* Rescue My Week Confirmation / Preview Modal */}
      <RescueModal
        isOpen={isRescueModalOpen}
        overdueBlocks={overdueBlocks}
        onClose={() => setIsRescueModalOpen(false)}
        onConfirmRescue={handleConfirmRescue}
        isRescuing={isRescuing}
      />

      {/* Study Session Modal (Pomodoro + Active Recall Quiz) */}
      <StudySessionModal
        block={selectedBlock}
        courses={courses}
        onClose={() => setSelectedBlock(null)}
        onToggleComplete={handleToggleBlockComplete}
      />

      {/* Natural Language Brain Dump Modal */}
      <BrainDumpModal
        isOpen={isBrainDumpOpen}
        onClose={() => setIsBrainDumpOpen(false)}
        onTasksCommitted={loadData}
      />

      {/* Syllabus PDF Upload Modal */}
      <SyllabusUploadModal
        isOpen={isSyllabusOpen}
        onClose={() => setIsSyllabusOpen(false)}
        onTasksCommitted={loadData}
      />

      {/* Energy Profile Settings Modal */}
      <EnergyProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        profile={profile}
        onProfileUpdated={loadData}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0f172a] border border-blue-500/60 text-slate-100 text-xs px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-5">
          <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
