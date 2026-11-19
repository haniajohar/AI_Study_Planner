from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field

# --- Energy Profile Schemas ---
class BlockedSlot(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6, description="0=Monday, 6=Sunday")
    start_time: str = Field(..., description="HH:MM format, e.g. '14:00'")
    end_time: str = Field(..., description="HH:MM format, e.g. '16:00'")
    label: str = Field(default="Busy", description="Reason, e.g. 'Gym' or 'Lecture'")

class EnergyProfileBase(BaseModel):
    daily_study_hour_limit: float = Field(default=3.0, ge=0.5, le=14.0)
    preferred_peak_window: str = Field(default="morning", description="'morning', 'afternoon', or 'night'")
    buffer_percentage: float = Field(default=0.15, ge=0.0, le=0.5)
    blocked_slots: List[BlockedSlot] = []

class EnergyProfileResponse(EnergyProfileBase):
    id: int
    updated_at: datetime

    class Config:
        from_attributes = True

# --- Course Schemas ---
class CourseBase(BaseModel):
    name: str
    code: str
    color: str = "#3b82f6"
    term: str = "Current Term"

class CourseCreate(CourseBase):
    pass

class CourseResponse(CourseBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# --- Task Schemas ---
class TaskBase(BaseModel):
    course_id: Optional[int] = None
    title: str
    description: Optional[str] = ""
    task_type: str = "assignment"  # exam, assignment, lab, reading, topic, review
    deadline: datetime
    grade_weight: float = 10.0  # percentage
    cognitive_load: int = Field(default=3, ge=1, le=5)  # 1 to 5
    estimated_hours: float = Field(default=2.0, gt=0)

class TaskCreate(TaskBase):
    pass

class TaskResponse(TaskBase):
    id: int
    allocated_hours: float
    is_completed: bool
    completed_at: Optional[datetime] = None
    created_at: datetime
    course: Optional[CourseResponse] = None

    class Config:
        from_attributes = True

# --- Study Block Schemas ---
class StudyBlockBase(BaseModel):
    task_id: int
    title: str
    start_time: datetime
    end_time: datetime
    duration_minutes: int
    block_type: str = "deep_work"
    notes: Optional[str] = ""

class StudyBlockCreate(StudyBlockBase):
    pass

class StudyBlockResponse(StudyBlockBase):
    id: int
    is_completed: bool
    is_missed: bool
    created_at: datetime
    task: Optional[TaskResponse] = None

    class Config:
        from_attributes = True

# --- Quiz Schemas ---
class QuizQuestion(BaseModel):
    question: str
    options: List[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str

class QuizGenerateRequest(BaseModel):
    task_id: int
    study_block_id: Optional[int] = None
    topic: Optional[str] = None
    context_notes: Optional[str] = None

class ActiveRecallQuizResponse(BaseModel):
    id: int
    task_id: int
    study_block_id: Optional[int] = None
    topic: str
    questions: List[QuizQuestion]
    score: Optional[int] = None
    total_questions: int = 5
    created_at: datetime

class QuizSubmitRequest(BaseModel):
    answers: List[int]

# --- AI Parsing Schemas (Gemini Structured Outputs) ---
class ParsedTaskItem(BaseModel):
    title: str
    course_code_or_name: str
    task_type: str = Field(description="exam, assignment, lab, reading, or project")
    relative_or_exact_deadline: str = Field(description="e.g. '2026-11-27 23:59' or 'next Friday'")
    grade_weight: float = Field(default=10.0, description="Estimated percentage weight (0-100)")
    cognitive_load: int = Field(default=3, ge=1, le=5, description="1=light, 5=complex")
    estimated_study_hours: float = Field(default=2.0, description="Hours required to prepare")
    description: str = Field(default="")

class BrainDumpParseResult(BaseModel):
    tasks: List[ParsedTaskItem]
    detected_constraints: List[str] = Field(default=[], description="Detected student constraints like 'only free after 6 PM'")

class ParsedSyllabusCourse(BaseModel):
    course_name: str
    course_code: str
    instructor: Optional[str] = ""
    tasks_and_milestones: List[ParsedTaskItem]

class BrainDumpRequest(BaseModel):
    raw_text: str

class AutoScheduleResponse(BaseModel):
    created_blocks: int
    rescheduled_blocks: int
    message: str
