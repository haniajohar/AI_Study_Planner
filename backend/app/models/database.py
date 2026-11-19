from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
)
from sqlalchemy.orm import relationship
from app.database import Base

class UserEnergyProfile(Base):
    __tablename__ = "user_energy_profiles"

    id = Column(Integer, primary_key=True, index=True)
    daily_study_hour_limit = Column(Float, default=3.0)  # e.g., 3.0 hrs/day
    preferred_peak_window = Column(String, default="morning")  # "morning" (08:00-12:00), "afternoon" (13:00-17:00), "night" (19:00-23:00)
    buffer_percentage = Column(Float, default=0.15)  # 15% daily buffer
    blocked_slots_json = Column(Text, default="[]")  # e.g. [{"day_of_week": 1, "start_time": "14:00", "end_time": "16:00", "label": "Lab"}]
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    code = Column(String, nullable=False)
    color = Column(String, default="#3b82f6")  # Hex color for badges & calendar
    term = Column(String, default="Current Term")
    created_at = Column(DateTime, default=datetime.utcnow)

    tasks = relationship("Task", back_populates="course", cascade="all, delete-orphan")

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, default="")
    task_type = Column(String, default="assignment")  # exam, assignment, lab, reading, project, topic
    deadline = Column(DateTime, nullable=False)
    grade_weight = Column(Float, default=10.0)  # Weight in final course grade (e.g. 20.0 = 20%)
    cognitive_load = Column(Integer, default=3)  # 1 (light reading/flashcards) to 5 (dense math/hard coding)
    estimated_hours = Column(Float, default=2.0)  # Total study time required
    allocated_hours = Column(Float, default=0.0)  # Scheduled so far
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    course = relationship("Course", back_populates="tasks")
    study_blocks = relationship("StudyBlock", back_populates="task", cascade="all, delete-orphan")
    quizzes = relationship("ActiveRecallQuiz", back_populates="task", cascade="all, delete-orphan")

class StudyBlock(Base):
    __tablename__ = "study_blocks"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=False)
    title = Column(String, nullable=False)
    start_time = Column(DateTime, nullable=False, index=True)
    end_time = Column(DateTime, nullable=False, index=True)
    duration_minutes = Column(Integer, nullable=False)
    block_type = Column(String, default="deep_work")  # deep_work, active_recall, spaced_rep_1d, spaced_rep_3d, spaced_rep_7d, rescue_session
    is_completed = Column(Boolean, default=False)
    is_missed = Column(Boolean, default=False)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    task = relationship("Task", back_populates="study_blocks")

class ActiveRecallQuiz(Base):
    __tablename__ = "active_recall_quizzes"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id"), nullable=False)
    study_block_id = Column(Integer, nullable=True)
    topic = Column(String, nullable=False)
    questions_json = Column(Text, nullable=False)  # JSON serialized list of 5 question dicts
    score = Column(Integer, nullable=True)  # E.g. 4 (out of 5)
    total_questions = Column(Integer, default=5)
    created_at = Column(DateTime, default=datetime.utcnow)

    task = relationship("Task", back_populates="quizzes")
