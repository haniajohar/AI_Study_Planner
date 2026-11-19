from datetime import datetime
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Body
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.database import Course, Task, StudyBlock, ActiveRecallQuiz
from app.models.schemas import (
    BrainDumpRequest, BrainDumpParseResult, ParsedTaskItem,
    ParsedSyllabusCourse, AutoScheduleResponse,
    QuizGenerateRequest, ActiveRecallQuizResponse, QuizQuestion, QuizSubmitRequest
)
from app.services.ai_service import AIService
from app.services.pdf_service import extract_text_from_pdf_bytes
from app.services.scheduler import DeterministicScheduler

router = APIRouter(prefix="/api/ai", tags=["ai"])
ai_service = AIService()

COURSE_COLOR_PALETTE = [
    "#3b82f6",  # Blue
    "#10b981",  # Emerald
    "#8b5cf6",  # Purple
    "#f59e0b",  # Amber
    "#ec4899",  # Pink
    "#06b6d4",  # Cyan
    "#f97316",  # Orange
]

def get_or_create_course(db: Session, course_identifier: str) -> Course:
    course = db.query(Course).filter(
        (Course.name.ilike(f"%{course_identifier}%")) | (Course.code.ilike(f"%{course_identifier}%"))
    ).first()
    if not course:
        # Generate code & name
        parts = course_identifier.split("-")
        code = parts[0].strip()[:10] if len(parts) > 1 else course_identifier[:8].upper()
        name = parts[1].strip() if len(parts) > 1 else course_identifier
        count = db.query(Course).count()
        color = COURSE_COLOR_PALETTE[count % len(COURSE_COLOR_PALETTE)]

        course = Course(name=name, code=code, color=color)
        db.add(course)
        db.commit()
        db.refresh(course)
    return course

@router.post("/parse-braindump", response_model=BrainDumpParseResult)
async def parse_brain_dump(payload: BrainDumpRequest):
    return await ai_service.parse_brain_dump(payload.raw_text, datetime.utcnow())

@router.post("/commit-tasks", response_model=AutoScheduleResponse)
def commit_tasks(
    items: List[ParsedTaskItem],
    db: Session = Depends(get_db)
):
    created_tasks = []
    now = datetime.utcnow()

    for item in items:
        course = get_or_create_course(db, item.course_code_or_name)
        # Parse deadline
        try:
            deadline = datetime.fromisoformat(item.relative_or_exact_deadline.replace("Z", ""))
        except Exception:
            # Fallback
            from datetime import timedelta
            deadline = now + timedelta(days=5)

        task = Task(
            course_id=course.id,
            title=item.title,
            description=item.description or "",
            task_type=item.task_type,
            deadline=deadline,
            grade_weight=item.grade_weight,
            cognitive_load=item.cognitive_load,
            estimated_hours=item.estimated_study_hours,
            allocated_hours=0.0,
            is_completed=False
        )
        db.add(task)
        db.flush()
        created_tasks.append(task)

    db.commit()

    # Trigger deterministic scheduler
    scheduler = DeterministicScheduler(db)
    new_blocks = scheduler.schedule_tasks_backward(
        task_ids=[t.id for t in created_tasks],
        reference_time=now
    )

    return AutoScheduleResponse(
        created_blocks=new_blocks,
        rescheduled_blocks=0,
        message=f"Created {len(created_tasks)} tasks and scheduled {new_blocks} study blocks without overlaps."
    )

@router.post("/parse-syllabus", response_model=ParsedSyllabusCourse)
async def parse_syllabus(
    file: Optional[UploadFile] = File(None),
    text_content: Optional[str] = Form(None)
):
    text = ""
    if file:
        content = await file.read()
        if file.filename.lower().endswith(".pdf"):
            text = extract_text_from_pdf_bytes(content)
        else:
            text = content.decode("utf-8", errors="ignore")
    elif text_content:
        text = text_content
    else:
        raise HTTPException(status_code=400, detail="Provide a PDF file or text_content")

    if not text.strip():
        raise HTTPException(status_code=400, detail="Could not extract text from the provided file.")

    return await ai_service.parse_syllabus(text, datetime.utcnow())

@router.post("/schedule", response_model=AutoScheduleResponse)
def trigger_auto_schedule(db: Session = Depends(get_db)):
    scheduler = DeterministicScheduler(db)
    blocks_count = scheduler.schedule_tasks_backward(reference_time=datetime.utcnow())
    return AutoScheduleResponse(
        created_blocks=blocks_count,
        rescheduled_blocks=0,
        message=f"Deterministic scheduler generated {blocks_count} clash-free study blocks."
    )

@router.post("/rescue", response_model=dict)
def trigger_rescue_my_week(db: Session = Depends(get_db)):
    scheduler = DeterministicScheduler(db)
    result = scheduler.rescue_my_week(reference_time=datetime.utcnow())
    return result

@router.post("/generate-quiz", response_model=ActiveRecallQuizResponse)
async def generate_quiz(
    payload: QuizGenerateRequest,
    db: Session = Depends(get_db)
):
    task = db.query(Task).filter(Task.id == payload.task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    topic = payload.topic or task.title
    context = payload.context_notes or task.description

    questions = await ai_service.generate_active_recall_quiz(topic, context)

    quiz = ActiveRecallQuiz(
        task_id=task.id,
        study_block_id=payload.study_block_id,
        topic=topic,
        questions_json=json.dumps([q.model_dump() for q in questions]),
        score=None,
        total_questions=len(questions)
    )
    db.add(quiz)
    db.commit()
    db.refresh(quiz)

    return ActiveRecallQuizResponse(
        id=quiz.id,
        task_id=quiz.task_id,
        study_block_id=quiz.study_block_id,
        topic=quiz.topic,
        questions=questions,
        score=quiz.score,
        total_questions=quiz.total_questions,
        created_at=quiz.created_at
    )

@router.post("/quizzes/{quiz_id}/submit")
def submit_quiz(
    quiz_id: int,
    payload: QuizSubmitRequest,
    db: Session = Depends(get_db)
):
    quiz = db.query(ActiveRecallQuiz).filter(ActiveRecallQuiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    raw_questions = json.loads(quiz.questions_json)
    score = 0
    feedback = []

    for i, q in enumerate(raw_questions):
        user_ans = payload.answers[i] if i < len(payload.answers) else -1
        is_correct = (user_ans == q["correct_index"])
        if is_correct:
            score += 1
        feedback.append({
            "question_index": i,
            "user_answer": user_ans,
            "correct_answer": q["correct_index"],
            "is_correct": is_correct,
            "explanation": q.get("explanation", "")
        })

    quiz.score = score
    db.commit()

    return {
        "quiz_id": quiz.id,
        "score": score,
        "total_questions": len(raw_questions),
        "percentage": round((score / len(raw_questions)) * 100, 1),
        "feedback": feedback
    }
