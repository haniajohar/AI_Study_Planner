from datetime import datetime, date, time, timedelta
import json
from typing import List, Tuple, Optional, Dict
from sqlalchemy.orm import Session
from app.models.database import Task, StudyBlock, UserEnergyProfile, Course

PEAK_HOURS_MAP = {
    "morning": {"start": 8, "end": 12, "alt_start": 14, "alt_end": 18},
    "afternoon": {"start": 13, "end": 17, "alt_start": 9, "alt_end": 12},
    "night": {"start": 19, "end": 23, "alt_start": 14, "alt_end": 18},
}

class DeterministicScheduler:
    """
    Pure Python deterministic scheduler that executes backward scheduling from deadlines,
    respecting energy windows, cognitive load constraints, buffer limits, and zero-overlap guarantees.
    """

    def __init__(self, db: Session):
        self.db = db

    def get_or_create_profile(self) -> UserEnergyProfile:
        profile = self.db.query(UserEnergyProfile).first()
        if not profile:
            profile = UserEnergyProfile(
                daily_study_hour_limit=3.0,
                preferred_peak_window="morning",
                buffer_percentage=0.15,
                blocked_slots_json=json.dumps([
                    {"day_of_week": 1, "start_time": "14:00", "end_time": "15:30", "label": "CS Lab"},
                    {"day_of_week": 3, "start_time": "14:00", "end_time": "15:30", "label": "CS Lab"},
                    {"day_of_week": 4, "start_time": "17:00", "end_time": "18:30", "label": "Gym/Club"}
                ])
            )
            self.db.add(profile)
            self.db.commit()
            self.db.refresh(profile)
        return profile

    def calculate_task_priority(self, task: Task, reference_time: datetime) -> float:
        """
        Calculates priority score:
        Priority = (1 / max(0.2, days_to_deadline)) * grade_weight * cognitive_load
        Higher score = scheduled first in optimal peak slots.
        """
        time_to_deadline = (task.deadline - reference_time).total_seconds() / 86400.0
        days_to_deadline = max(0.2, time_to_deadline)
        # Closer deadline, higher grade weight, higher cognitive load = higher urgency
        urgency = 10.0 / days_to_deadline
        score = urgency * (task.grade_weight or 10.0) * (task.cognitive_load or 3)
        return score

    def is_slot_available(
        self,
        candidate_start: datetime,
        candidate_end: datetime,
        existing_blocks: List[StudyBlock],
        blocked_slots: List[dict]
    ) -> bool:
        """
        Guarantees zero overlap with existing blocks and recurring blocked hours.
        """
        # Check against existing study blocks
        for block in existing_blocks:
            if block.is_missed:
                continue
            if not (candidate_end <= block.start_time or candidate_start >= block.end_time):
                return False

        # Check against blocked slots for the candidate's day of week
        cand_dow = candidate_start.weekday()  # 0=Monday, 6=Sunday
        cand_start_t = candidate_start.time()
        cand_end_t = candidate_end.time()

        for slot in blocked_slots:
            if slot.get("day_of_week") == cand_dow:
                try:
                    s_parts = [int(p) for p in slot["start_time"].split(":")]
                    e_parts = [int(p) for p in slot["end_time"].split(":")]
                    b_start = time(s_parts[0], s_parts[1])
                    b_end = time(e_parts[0], e_parts[1])
                    if not (cand_end_t <= b_start or cand_start_t >= b_end):
                        return False
                except Exception:
                    continue

        return True

    def get_candidate_windows_for_day(
        self,
        day: date,
        peak_window: str,
        high_cognitive: bool
    ) -> List[Tuple[datetime, datetime]]:
        """
        Returns time windows for a given date in order of preference.
        If high_cognitive, prioritizes the user's peak window.
        """
        cfg = PEAK_HOURS_MAP.get(peak_window, PEAK_HOURS_MAP["morning"])
        peak_start = datetime.combine(day, time(cfg["start"], 0))
        peak_end = datetime.combine(day, time(cfg["end"], 0))

        alt_start = datetime.combine(day, time(cfg["alt_start"], 0))
        alt_end = datetime.combine(day, time(cfg["alt_end"], 0))

        # Secondary window (e.g. early evening or afternoon)
        extra_start = datetime.combine(day, time(19, 0))
        extra_end = datetime.combine(day, time(22, 0))

        if high_cognitive:
            # Peak first, then alt, then extra
            return [(peak_start, peak_end), (alt_start, alt_end), (extra_start, extra_end)]
        else:
            # Alt first or peak, spread out
            return [(alt_start, alt_end), (peak_start, peak_end), (extra_start, extra_end)]

    def schedule_tasks_backward(
        self,
        task_ids: Optional[List[int]] = None,
        reference_time: Optional[datetime] = None
    ) -> int:
        """
        Deterministic backward scheduler.
        Allocates study blocks backward from deadlines without overlaps.
        Assigns high-cognitive tasks to peak hours.
        Leaves a 15% daily buffer under the daily study hour limit.
        """
        if reference_time is None:
            reference_time = datetime.utcnow()

        profile = self.get_or_create_profile()
        daily_limit_hours = profile.daily_study_hour_limit or 3.0
        buffer_pct = profile.buffer_percentage or 0.15
        # Effective max study minutes per day (e.g. 3.0 * (1 - 0.15) * 60 = 153 min)
        max_daily_minutes = int(daily_limit_hours * (1.0 - buffer_pct) * 60)
        blocked_slots = json.loads(profile.blocked_slots_json or "[]")
        peak_window = profile.preferred_peak_window or "morning"

        # Fetch eligible tasks
        query = self.db.query(Task).filter(Task.is_completed == False)
        if task_ids:
            query = query.filter(Task.id.in_(task_ids))
        tasks = query.all()

        if not tasks:
            return 0

        # Sort tasks by priority score descending
        prioritized_tasks = sorted(
            tasks,
            key=lambda t: self.calculate_task_priority(t, reference_time),
            reverse=True
        )

        existing_blocks = self.db.query(StudyBlock).filter(
            StudyBlock.end_time >= reference_time,
            StudyBlock.is_missed == False
        ).all()

        # Track daily scheduled minutes: date -> minutes
        daily_scheduled_minutes: Dict[date, int] = {}
        for b in existing_blocks:
            b_date = b.start_time.date()
            daily_scheduled_minutes[b_date] = daily_scheduled_minutes.get(b_date, 0) + b.duration_minutes

        new_blocks_created = 0

        for task in prioritized_tasks:
            # Calculate remaining hours needed
            already_scheduled_mins = sum(
                b.duration_minutes for b in existing_blocks if b.task_id == task.id
            )
            total_needed_mins = int((task.estimated_hours or 2.0) * 60)
            remaining_mins = max(0, total_needed_mins - already_scheduled_mins)

            if remaining_mins <= 0:
                continue

            high_cog = (task.cognitive_load or 3) >= 3

            # Determine chunk size (default 60 min, or remaining if smaller)
            target_deadline = task.deadline
            curr_date = target_deadline.date()
            start_floor_date = reference_time.date()

            # Schedule backwards day by day from deadline towards today
            # We iterate dates from (deadline - 1 day) back to reference_time.date()
            days_range = []
            d = curr_date
            while d >= start_floor_date:
                days_range.append(d)
                d -= timedelta(days=1)

            # If task deadline is soon, try each day backwards
            for candidate_date in days_range:
                if remaining_mins <= 0:
                    break

                curr_day_minutes = daily_scheduled_minutes.get(candidate_date, 0)
                available_for_day = max_daily_minutes - curr_day_minutes
                if available_for_day < 30:
                    continue  # Day is already at or near buffered capacity

                chunk_duration = min(60, remaining_mins, available_for_day)
                if chunk_duration < 30:
                    continue

                # Get preferred windows for this candidate date
                windows = self.get_candidate_windows_for_day(candidate_date, peak_window, high_cog)

                scheduled_for_this_date = False
                for win_start, win_end in windows:
                    if scheduled_for_this_date:
                        break

                    # Step in 30-min increments across the window
                    slot_start = win_start
                    while slot_start + timedelta(minutes=chunk_duration) <= win_end:
                        slot_end = slot_start + timedelta(minutes=chunk_duration)

                        # Must be after reference_time and before deadline
                        if slot_start < reference_time or slot_end > target_deadline:
                            slot_start += timedelta(minutes=30)
                            continue

                        if self.is_slot_available(slot_start, slot_end, existing_blocks, blocked_slots):
                            # Found valid slot!
                            block_title = f"{task.title} - Prep"
                            if high_cog:
                                block_title = f"Deep Work: {task.title}"

                            new_block = StudyBlock(
                                task_id=task.id,
                                title=block_title,
                                start_time=slot_start,
                                end_time=slot_end,
                                duration_minutes=chunk_duration,
                                block_type="deep_work" if high_cog else "active_recall",
                                notes=f"Focus on {task.title}. Cognitive Load: {task.cognitive_load}/5. Target: {chunk_duration}m."
                            )
                            self.db.add(new_block)
                            self.db.flush()

                            existing_blocks.append(new_block)
                            daily_scheduled_minutes[candidate_date] = curr_day_minutes + chunk_duration
                            remaining_mins -= chunk_duration
                            new_blocks_created += 1
                            scheduled_for_this_date = True
                            break

                        slot_start += timedelta(minutes=30)

            # Update allocated hours on task
            task.allocated_hours = round(
                (already_scheduled_mins + (total_needed_mins - remaining_mins)) / 60.0, 1
            )

        self.db.commit()
        return new_blocks_created

    def inject_spaced_repetition(self, task_id: int, completed_at: Optional[datetime] = None) -> List[StudyBlock]:
        """
        Automatically injects 1-day, 3-day, and 7-day spaced repetition micro-blocks (25-30 mins)
        after a topic/task is marked complete.
        """
        if completed_at is None:
            completed_at = datetime.utcnow()

        task = self.db.query(Task).filter(Task.id == task_id).first()
        if not task:
            return []

        profile = self.get_or_create_profile()
        blocked_slots = json.loads(profile.blocked_slots_json or "[]")
        peak_window = profile.preferred_peak_window or "morning"
        existing_blocks = self.db.query(StudyBlock).filter(
            StudyBlock.end_time >= completed_at,
            StudyBlock.is_missed == False
        ).all()

        intervals = [
            (1, "spaced_rep_1d", "1-Day Active Recall Review"),
            (3, "spaced_rep_3d", "3-Day Retention Spaced Review"),
            (7, "spaced_rep_7d", "7-Day Mastery Consolidation"),
        ]

        created_review_blocks = []

        for days_offset, block_type, label in intervals:
            target_date = (completed_at + timedelta(days=days_offset)).date()
            windows = self.get_candidate_windows_for_day(target_date, peak_window, high_cognitive=False)
            duration = 30  # 30-minute micro-review

            scheduled = False
            for win_start, win_end in windows:
                if scheduled:
                    break
                slot_start = win_start
                while slot_start + timedelta(minutes=duration) <= win_end:
                    slot_end = slot_start + timedelta(minutes=duration)
                    if slot_start > completed_at and self.is_slot_available(slot_start, slot_end, existing_blocks, blocked_slots):
                        review_block = StudyBlock(
                            task_id=task.id,
                            title=f"Spaced Review: {task.title} ({label})",
                            start_time=slot_start,
                            end_time=slot_end,
                            duration_minutes=duration,
                            block_type=block_type,
                            notes=f"Quick active recall session for {task.title}. 5-minute flashcards + 25-minute practice questions."
                        )
                        self.db.add(review_block)
                        self.db.flush()
                        existing_blocks.append(review_block)
                        created_review_blocks.append(review_block)
                        scheduled = True
                        break
                    slot_start += timedelta(minutes=30)

        self.db.commit()
        return created_review_blocks

    def rescue_my_week(self, reference_time: Optional[datetime] = None) -> Dict:
        """
        One-Tap 'Rescue My Week' Rescheduler:
        1. Detects any missed or overdue study blocks (past start_time and not completed).
        2. Marks them as missed/rescheduled.
        3. Clears future non-completed blocks for pending tasks so we can cleanly redistribute.
        4. Re-runs the backward scheduler with priority weights, ensuring zero overlaps and
           never exceeding daily max capacity with 15% buffer.
        """
        if reference_time is None:
            reference_time = datetime.utcnow()

        # Find overdue blocks
        overdue_blocks = self.db.query(StudyBlock).filter(
            StudyBlock.start_time < reference_time,
            StudyBlock.is_completed == False,
            StudyBlock.is_missed == False
        ).all()

        rescued_task_ids = set()
        for b in overdue_blocks:
            b.is_missed = True
            rescued_task_ids.add(b.task_id)

        # Also find future incomplete study blocks to redistribute cleanly
        future_blocks = self.db.query(StudyBlock).filter(
            StudyBlock.start_time >= reference_time,
            StudyBlock.is_completed == False
        ).all()

        for fb in future_blocks:
            rescued_task_ids.add(fb.task_id)
            self.db.delete(fb)

        self.db.flush()

        # Recalculate allocated hours for these tasks
        for tid in rescued_task_ids:
            t = self.db.query(Task).filter(Task.id == tid).first()
            if t:
                completed_mins = sum(
                    b.duration_minutes for b in t.study_blocks if b.is_completed
                )
                t.allocated_hours = round(completed_mins / 60.0, 1)

        self.db.flush()

        # Run fresh backward scheduling across all incomplete tasks
        new_blocks = self.schedule_tasks_backward(reference_time=reference_time)

        self.db.commit()

        return {
            "overdue_rescued": len(overdue_blocks),
            "new_blocks_scheduled": new_blocks,
            "tasks_affected": len(rescued_task_ids),
            "message": f"Successfully rescued {len(overdue_blocks)} overdue blocks and scheduled {new_blocks} optimized study sessions."
        }
