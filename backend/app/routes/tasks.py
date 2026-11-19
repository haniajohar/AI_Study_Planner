from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.database import Task, Course
from app.models.schemas import TaskResponse, TaskCreate
from app.services.scheduler import DeterministicScheduler

router = APIRouter(prefix="/api/tasks", tags=["tasks"])

@router.get("", response_model=List[TaskResponse])
def get_tasks(
    course_id: Optional[int] = Query(None),
    is_completed: Optional[bool] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Task)
    if course_id is not None:
        query = query.filter(Task.course_id == course_id)
    if is_completed is not None:
        query = query.filter(Task.is_completed == is_completed)
    return query.order_by(Task.deadline.asc()).all()

@router.post("", response_model=TaskResponse)
def create_task(task_in: TaskCreate, auto_schedule: bool = True, db: Session = Depends(get_db)):
    task = Task(
        course_id=task_in.course_id,
        title=task_in.title,
        description=task_in.description or "",
        task_type=task_in.task_type,
        deadline=task_in.deadline,
        grade_weight=task_in.grade_weight,
        cognitive_load=task_in.cognitive_load,
        estimated_hours=task_in.estimated_hours,
        allocated_hours=0.0,
        is_completed=False
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    if auto_schedule:
        scheduler = DeterministicScheduler(db)
        scheduler.schedule_tasks_backward(task_ids=[task.id])
        db.refresh(task)

    return task

@router.patch("/{task_id}/toggle-complete", response_model=TaskResponse)
def toggle_task_complete(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    task.is_completed = not task.is_completed
    if task.is_completed:
        task.completed_at = datetime.utcnow()
        # Mark associated study blocks complete
        for b in task.study_blocks:
            b.is_completed = True

        # Inject Spaced Repetition (1-day, 3-day, 7-day micro-blocks)
        scheduler = DeterministicScheduler(db)
        scheduler.inject_spaced_repetition(task.id, task.completed_at)
    else:
        task.completed_at = None

    db.commit()
    db.refresh(task)
    return task

@router.delete("/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()
    return {"message": "Task deleted"}
