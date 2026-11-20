'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  Flame,
  BrainCircuit,
  Award,
  Maximize2,
  Minimize2,
  Volume2
} from 'lucide-react';
import { StudyBlock, Task, Course, ActiveRecallQuiz, QuizQuestion } from '@/lib/types';
import { api } from '@/lib/api';
import { sounds } from '@/lib/sound';

interface StudySessionModalProps {
  block: StudyBlock | null;
  courses: Course[];
  onClose: () => void;
  onToggleComplete: (blockId: number) => Promise<void>;
}

export default function StudySessionModal({
  block,
  courses,
  onClose,
  onToggleComplete,
}: StudySessionModalProps) {
  // Pomodoro Timer State
  const defaultSeconds = (block?.duration_minutes || 25) * 60;
  const [timeLeft, setTimeLeft] = useState(defaultSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [timerMode, setTimerMode] = useState<'focus' | 'break'>('focus');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Quiz State
  const [quiz, setQuiz] = useState<ActiveRecallQuiz | null>(null);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'pomodoro' | 'quiz'>('pomodoro');

  useEffect(() => {
    if (block) {
      const secs = (block.duration_minutes || 25) * 60;
      setTimeLeft(secs);
      setIsRunning(false);
      setTimerMode('focus');
      setIsFullscreen(false);
      setQuiz(null);
      setSelectedAnswers([]);
      setQuizSubmitted(false);
      setQuizFeedback(null);
    }
  }, [block]);

  // Pomodoro countdown ticker
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      sounds.playChime();
      if (timerMode === 'focus') {
        alert('🎉 Focus session completed! Great job! Take a 5-minute break.');
        setTimerMode('break');
        setTimeLeft(5 * 60);
      } else {
        alert('Break ended! Ready to focus again?');
        setTimerMode('focus');
        setTimeLeft(defaultSeconds);
      }
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, timeLeft, timerMode, defaultSeconds]);

  if (!block) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  const totalTargetSecs = timerMode === 'focus' ? defaultSeconds : 5 * 60;
  const progressPercent = Math.max(0, Math.min(100, ((totalTargetSecs - timeLeft) / totalTargetSecs) * 100));

  const handleToggleTimer = () => {
    sounds.playClick();
    setIsRunning(!isRunning);
  };

  const handleGenerateQuiz = async () => {
    setIsGeneratingQuiz(true);
    try {
      const generated = await api.generateQuiz({
        task_id: block.task_id,
        study_block_id: block.id,
        topic: block.title,
        context_notes: block.notes,
      });
      setQuiz(generated);
      setSelectedAnswers(new Array(generated.questions.length).fill(-1));
      setQuizSubmitted(false);
      setQuizFeedback(null);
      setActiveTab('quiz');
    } catch (e: any) {
      alert(`Error generating quiz: ${e.message}`);
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (quizSubmitted) return;
    sounds.playClick();
    const next = [...selectedAnswers];
    next[qIdx] = optIdx;
    setSelectedAnswers(next);
  };

  const handleSubmitQuiz = async () => {
    if (!quiz) return;
    try {
      const res = await api.submitQuiz(quiz.id, selectedAnswers);
      setQuizFeedback(res);
      setQuizSubmitted(true);
      if (res.percentage >= 80) {
        sounds.playSuccess();
      } else {
        sounds.playChime();
      }
    } catch (e: any) {
      alert(`Error submitting quiz: ${e.message}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className={`bg-[#0b101d] border border-slate-700/80 rounded-2xl overflow-hidden shadow-2xl flex flex-col transition-all duration-300 ${
        isFullscreen ? 'w-full h-full max-w-none rounded-none' : 'w-full max-w-3xl max-h-[92vh]'
      }`}>
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-dark-border flex items-start justify-between bg-[#0f172a]/95">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                Study Session
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {block.duration_minutes} minutes
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">{block.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{block.notes}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title={isFullscreen ? 'Exit Fullscreen Focus' : 'Fullscreen Focus Mode'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-dark-border bg-[#0a0e1a] px-5 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('pomodoro')}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'pomodoro'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Pomodoro Focus Timer</span>
          </button>

          <button
            onClick={() => setActiveTab('quiz')}
            className={`py-3 px-4 border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'quiz'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BrainCircuit className="w-4 h-4" />
            <span>Active Recall Quiz {quiz ? `(5 Questions)` : ''}</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'pomodoro' ? (
            <div className="flex flex-col items-center justify-center py-4">
              {/* Circular Progress & Timer */}
              <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center mb-6">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="50%"
                    cy="50%"
                    r="40%"
                    stroke="#1e293b"
                    strokeWidth="12"
                    fill="transparent"
                  />
                  <circle
                    cx="50%"
                    cy="50%"
                    r="40%"
                    stroke={timerMode === 'focus' ? '#3b82f6' : '#10b981'}
                    strokeWidth="12"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 115}
                    strokeDashoffset={2 * Math.PI * 115 * (1 - progressPercent / 100)}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-linear"
                  />
                </svg>

                <div className="absolute flex flex-col items-center">
                  <span className="text-5xl font-extrabold text-white font-mono tracking-wider">
                    {formattedTime}
                  </span>
                  <span className="text-xs uppercase tracking-widest text-slate-400 mt-2 font-semibold">
                    {timerMode === 'focus' ? '🎯 Deep Work Interval' : '☕ Rest Interval'}
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center gap-4 mb-6">
                <button
                  onClick={handleToggleTimer}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm shadow-lg transition-all ${
                    isRunning
                      ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-500/20'
                      : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/25'
                  }`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" /> Start Focus
                    </>
                  )}
                </button>

                <button
                  onClick={() => {
                    setIsRunning(false);
                    setTimeLeft(defaultSeconds);
                  }}
                  className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                  title="Reset Timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* Action Banner to test knowledge */}
              <div className="w-full max-w-md bg-gradient-to-r from-indigo-950/40 to-purple-950/40 border border-indigo-700/30 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-indigo-300">Test Your Retention</h4>
                  <p className="text-[11px] text-slate-400">Generate 5 questions powered by Gemini.</p>
                </div>
                <button
                  onClick={handleGenerateQuiz}
                  disabled={isGeneratingQuiz}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isGeneratingQuiz ? 'Generating...' : 'Launch Quiz'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              {/* Quiz View */}
              {!quiz ? (
                <div className="text-center py-12">
                  <BrainCircuit className="w-12 h-12 text-indigo-400 mx-auto mb-3" />
                  <h3 className="text-sm font-bold text-white mb-1">Active Recall Quiz</h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto mb-5">
                    Reinforce learning using Gemini 2.5 Flash active recall testing. 5 questions with comprehensive explanations.
                  </p>
                  <button
                    onClick={handleGenerateQuiz}
                    disabled={isGeneratingQuiz}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-500/20"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isGeneratingQuiz ? 'Generating Questions...' : 'Generate 5-Question Active Recall Quiz'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Quiz Header Score */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-900/80 rounded-xl border border-slate-800">
                    <div>
                      <h3 className="text-xs font-bold text-white">Topic: {quiz.topic}</h3>
                      <p className="text-[11px] text-slate-400">Answer all 5 questions then click Submit.</p>
                    </div>

                    {quizSubmitted && quizFeedback && (
                      <div className="flex items-center gap-2 bg-emerald-950/60 border border-emerald-500/40 px-3 py-1.5 rounded-lg">
                        <Award className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-bold text-emerald-300">
                          Score: {quizFeedback.score} / {quizFeedback.total_questions} ({quizFeedback.percentage}%)
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Questions List */}
                  <div className="space-y-5">
                    {quiz.questions.map((q, qIdx) => {
                      const userSelection = selectedAnswers[qIdx];
                      const isQDone = quizSubmitted;
                      const feedbackItem = quizFeedback?.feedback?.[qIdx];

                      return (
                        <div
                          key={qIdx}
                          className="p-4 bg-[#0e1629] border border-slate-800 rounded-xl space-y-3 text-xs"
                        >
                          <div className="flex items-start gap-2">
                            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-indigo-600/30 text-indigo-300 font-bold flex items-center justify-center text-[10px]">
                              {qIdx + 1}
                            </span>
                            <p className="font-semibold text-slate-100">{q.question}</p>
                          </div>

                          {/* Options */}
                          <div className="grid grid-cols-1 gap-2 pl-7">
                            {q.options.map((opt, optIdx) => {
                              const isSelected = userSelection === optIdx;
                              let btnClass = 'bg-slate-900 hover:bg-slate-800/80 border-slate-800 text-slate-300';

                              if (isQDone) {
                                if (optIdx === q.correct_index) {
                                  btnClass = 'bg-emerald-950/60 border-emerald-500 text-emerald-200 font-semibold';
                                } else if (isSelected && optIdx !== q.correct_index) {
                                  btnClass = 'bg-rose-950/60 border-rose-500 text-rose-200';
                                } else {
                                  btnClass = 'bg-slate-900/40 border-slate-800/50 text-slate-500 opacity-60';
                                }
                              } else if (isSelected) {
                                btnClass = 'bg-indigo-950/80 border-indigo-500 text-indigo-200 font-semibold';
                              }

                              return (
                                <button
                                  key={optIdx}
                                  onClick={() => handleSelectOption(qIdx, optIdx)}
                                  disabled={quizSubmitted}
                                  className={`w-full text-left p-2.5 rounded-lg border transition-all text-xs flex items-center justify-between ${btnClass}`}
                                >
                                  <span>{opt}</span>
                                  {isQDone && optIdx === q.correct_index && (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-2" />
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {/* Explanation banner if submitted */}
                          {isQDone && feedbackItem && (
                            <div className="mt-2 pl-7 text-[11px] p-2.5 bg-slate-900/80 rounded-lg border border-slate-700/60 text-slate-300">
                              <span className="font-bold text-indigo-400 block mb-0.5">Explanation:</span>
                              {feedbackItem.explanation}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Submit Button */}
                  <div className="flex items-center justify-between pt-4 border-t border-dark-border">
                    <button
                      onClick={handleGenerateQuiz}
                      disabled={isGeneratingQuiz}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                    >
                      New Quiz
                    </button>

                    {!quizSubmitted ? (
                      <button
                        onClick={handleSubmitQuiz}
                        disabled={selectedAnswers.some(ans => ans === -1)}
                        className={`px-5 py-2 rounded-xl text-xs font-bold transition-all ${
                          selectedAnswers.some(ans => ans === -1)
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                        }`}
                      >
                        Submit Answers
                      </button>
                    ) : (
                      <button
                        onClick={onClose}
                        className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                      >
                        Finish & Close
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-dark-border bg-[#0f172a] flex items-center justify-between text-xs">
          <button
            onClick={() => {
              onToggleComplete(block.id);
              onClose();
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 font-semibold"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{block.is_completed ? 'Mark Incomplete' : 'Complete Block (Inject Spaced Repetition)'}</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
