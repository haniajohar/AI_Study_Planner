from datetime import datetime, timedelta, time
import json
from app.database import SessionLocal, Base, engine
from app.models.database import Course, Task, StudyBlock, UserEnergyProfile
from app.services.scheduler import DeterministicScheduler

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # If already seeded with tasks, skip
    if db.query(Course).count() > 0:
        db.close()
        return

    print("Seeding initial data...")
    now = datetime.utcnow()

    # 1. User Energy Profile
    profile = UserEnergyProfile(
        daily_study_hour_limit=3.0,
        preferred_peak_window="morning",
        buffer_percentage=0.15,
        blocked_slots_json=json.dumps([
            {"day_of_week": 1, "start_time": "14:00", "end_time": "15:30", "label": "CS Lab Section"},
            {"day_of_week": 3, "start_time": "14:00", "end_time": "15:30", "label": "CS Lab Section"},
            {"day_of_week": 0, "start_time": "17:00", "end_time": "18:30", "label": "Fitness & Gym"},
            {"day_of_week": 4, "start_time": "17:00", "end_time": "18:30", "label": "Fitness & Gym"}
        ])
    )
    db.add(profile)
    db.commit()

    # 2. Courses
    c_os = Course(name="Operating Systems Principles", code="CS 301", color="#3b82f6", term="Fall 2026")
    c_db = Course(name="Database System Concepts", code="CS 340", color="#10b981", term="Fall 2026")
    c_algo = Course(name="Algorithms & Complexity", code="CS 250", color="#8b5cf6", term="Fall 2026")
    c_net = Course(name="Computer Networks & Protocols", code="CS 420", color="#f59e0b", term="Fall 2026")

    db.add_all([c_os, c_db, c_algo, c_net])
    db.commit()

    # 3. Tasks
    t1 = Task(
        course_id=c_os.id,
        title="OS Midterm: Virtual Memory & Concurrency",
        description="Paging, multi-level page tables, TLB miss handling, condition variables, and deadlock detection.",
        task_type="exam",
        deadline=now + timedelta(days=4, hours=3),
        grade_weight=30.0,
        cognitive_load=5,
        estimated_hours=5.0,
        allocated_hours=0.0,
        is_completed=False
    )

    t2 = Task(
        course_id=c_db.id,
        title="B+ Tree Indexing & Query Optimizer Lab",
        description="Implement node splitting and merge algorithms for B+ Tree indices in C++.",
        task_type="lab",
        deadline=now + timedelta(days=2, hours=5),
        grade_weight=15.0,
        cognitive_load=4,
        estimated_hours=3.0,
        allocated_hours=0.0,
        is_completed=False
    )

    t3 = Task(
        course_id=c_algo.id,
        title="Dynamic Programming & Network Flow Problem Set",
        description="Solve 6 DP optimization formulations and Ford-Fulkerson max-flow reductions.",
        task_type="assignment",
        deadline=now + timedelta(days=6),
        grade_weight=12.0,
        cognitive_load=4,
        estimated_hours=3.5,
        allocated_hours=0.0,
        is_completed=False
    )

    t4 = Task(
        course_id=c_net.id,
        title="Wireshark TCP Congestion Control Trace Analysis",
        description="Analyze TCP Reno vs BBR throughput, duplicate ACKs, and window scaling graphs.",
        task_type="assignment",
        deadline=now + timedelta(days=8),
        grade_weight=10.0,
        cognitive_load=2,
        estimated_hours=2.0,
        allocated_hours=0.0,
        is_completed=False
    )

    # Completed topic to demonstrate spaced repetition
    t_completed = Task(
        course_id=c_os.id,
        title="POSIX Threads & Semaphore Synchronization",
        description="Foundational concurrency primitives and dining philosophers problem.",
        task_type="topic",
        deadline=now - timedelta(days=1),
        grade_weight=8.0,
        cognitive_load=3,
        estimated_hours=2.0,
        allocated_hours=2.0,
        is_completed=True,
        completed_at=now - timedelta(hours=6)
    )

    db.add_all([t1, t2, t3, t4, t_completed])
    db.commit()

    # 4. Schedule tasks using the deterministic scheduler
    scheduler = DeterministicScheduler(db)
    scheduler.schedule_tasks_backward(reference_time=now)

    # 5. Inject Spaced Repetition for the completed task
    scheduler.inject_spaced_repetition(t_completed.id, t_completed.completed_at)

    # 6. Add an overdue block from yesterday/earlier today to demonstrate "Rescue My Week"
    overdue_block = StudyBlock(
        task_id=t2.id,
        title="Deep Work: B+ Tree Indexing (Overdue)",
        start_time=now - timedelta(hours=14),
        end_time=now - timedelta(hours=13),
        duration_minutes=60,
        block_type="deep_work",
        is_completed=False,
        is_missed=False,
        notes="Missed study session from earlier. Use Rescue My Week to redistribute automatically!"
    )
    db.add(overdue_block)
    db.commit()

    print("Initial seed completed successfully!")
    db.close()

if __name__ == "__main__":
    seed_database()
