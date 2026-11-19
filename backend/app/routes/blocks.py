from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.database import StudyBlock, Task
from app.models.schemas import StudyBlockResponse, StudyBlockCreate

router = APIRouter(prefix="/api/blocks", tags=["blocks"])

@router.get("", response_model=List[StudyBlockResponse])
def get_study_blocks(
    start: Optional[datetime] = Query(None),
    end: Optional[datetime] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(StudyBlock)
    if start:
        query = query.filter(StudyBlock.end_time >= start)
    if end:
        query = query.filter(StudyBlock.start_time <= end)
    return query.order_by(StudyBlock.start_time.asc()).all()

@router.patch("/{block_id}/toggle-complete", response_model=StudyBlockResponse)
def toggle_block_complete(block_id: int, db: Session = Depends(get_db)):
    block = db.query(StudyBlock).filter(StudyBlock.id == block_id).first()
    if not block:
        raise HTTPException(status_code=404, detail="Study block not found")

    block.is_completed = not block.is_completed
    db.commit()
    db.refresh(block)
    return block

@router.delete("/{block_id}")
def delete_study_block(block_id: int, db: Session = Depends(get_db)):
    block = db.query(StudyBlock).filter(StudyBlock.id == block_id).first()
    if not block:
        raise HTTPException(status_code=404, detail="Study block not found")
    db.delete(block)
    db.commit()
    return {"message": "Study block deleted"}
