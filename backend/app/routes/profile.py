import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.schemas import EnergyProfileBase, EnergyProfileResponse, BlockedSlot
from app.services.scheduler import DeterministicScheduler

router = APIRouter(prefix="/api/profile", tags=["profile"])

@router.get("", response_model=EnergyProfileResponse)
def get_energy_profile(db: Session = Depends(get_db)):
    scheduler = DeterministicScheduler(db)
    profile = scheduler.get_or_create_profile()
    slots_raw = json.loads(profile.blocked_slots_json or "[]")
    slots = [BlockedSlot(**s) for s in slots_raw]

    return EnergyProfileResponse(
        id=profile.id,
        daily_study_hour_limit=profile.daily_study_hour_limit,
        preferred_peak_window=profile.preferred_peak_window,
        buffer_percentage=profile.buffer_percentage,
        blocked_slots=slots,
        updated_at=profile.updated_at
    )

@router.put("", response_model=EnergyProfileResponse)
def update_energy_profile(payload: EnergyProfileBase, db: Session = Depends(get_db)):
    scheduler = DeterministicScheduler(db)
    profile = scheduler.get_or_create_profile()

    profile.daily_study_hour_limit = payload.daily_study_hour_limit
    profile.preferred_peak_window = payload.preferred_peak_window
    profile.buffer_percentage = payload.buffer_percentage
    profile.blocked_slots_json = json.dumps([s.model_dump() for s in payload.blocked_slots])

    db.commit()
    db.refresh(profile)

    slots_raw = json.loads(profile.blocked_slots_json or "[]")
    slots = [BlockedSlot(**s) for s in slots_raw]

    return EnergyProfileResponse(
        id=profile.id,
        daily_study_hour_limit=profile.daily_study_hour_limit,
        preferred_peak_window=profile.preferred_peak_window,
        buffer_percentage=profile.buffer_percentage,
        blocked_slots=slots,
        updated_at=profile.updated_at
    )
