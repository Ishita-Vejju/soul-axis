from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from database import engine, get_db, Base
import models, auth
from datetime import datetime, date, timedelta
import csv, io
from fastapi.responses import StreamingResponse

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Soul Axis API", version="1.0")

app.add_middleware(
  CORSMiddleware,
  allow_origins=["http://localhost:5173",
                 "https://soul-axis.vercel.app"],
  allow_credentials=True,
  allow_methods=["*"],
  allow_headers=["*"],
)

# ── Schemas ──────────────────────────────────────────
class UserCreate(BaseModel):
  email: str
  username: str
  password: str

class HabitCreate(BaseModel):
  name: str
  icon: str = "⚡"
  color: str = "#7C3AED"
  target_days: int = 21

class HabitUpdate(BaseModel):
  name: Optional[str]
  icon: Optional[str]
  color: Optional[str]
  sort_order: Optional[int]

class LogCreate(BaseModel):
  habit_id: int
  completed: bool
  date: str
  mood_score: Optional[float] = None
  note: Optional[str] = None

class JournalCreate(BaseModel):
  date: str
  title: Optional[str] = ""
  content: str
  reflection: Optional[str] = ""
  mood_score: Optional[float] = None
  mood_emoji: Optional[str] = None

class JournalUpdate(BaseModel):
  is_locked: Optional[bool]
  content: Optional[str]
  reflection: Optional[str]

# ── Auth Routes ───────────────────────────────────────
@app.post("/register")
def register(data: UserCreate, db: Session = Depends(get_db)):
  if db.query(models.User).filter(
    models.User.email == data.email).first():
    raise HTTPException(400, "Email already registered")
  user = models.User(
    email=data.email, username=data.username,
    hashed_password=auth.hash_password(data.password)
  )
  db.add(user); db.commit(); db.refresh(user)
  token = auth.create_token({"sub": str(user.id)})
  return {"access_token": token, "user": {
    "id": user.id, "username": user.username,
    "email": user.email, "avatar_emoji": user.avatar_emoji
  }}

@app.post("/login")
def login(data: UserCreate, db: Session = Depends(get_db)):
  user = db.query(models.User).filter(
    models.User.email == data.email).first()
  if not user or not auth.verify_password(
    data.password, user.hashed_password):
    raise HTTPException(401, "Invalid credentials")
  token = auth.create_token({"sub": str(user.id)})
  return {"access_token": token, "user": {
    "id": user.id, "username": user.username,
    "email": user.email, "avatar_emoji": user.avatar_emoji
  }}

# ── Habit Routes ──────────────────────────────────────
@app.post("/habits")
def create_habit(
  data: HabitCreate,
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  habit = models.Habit(**data.dict(), user_id=user.id)
  db.add(habit); db.commit(); db.refresh(habit)
  return habit

@app.get("/habits")
def get_habits(
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  return db.query(models.Habit).filter(
    models.Habit.user_id == user.id
  ).order_by(models.Habit.sort_order).all()

@app.patch("/habits/{habit_id}")
def update_habit(
  habit_id: int, data: HabitUpdate,
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  habit = db.query(models.Habit).filter(
    models.Habit.id == habit_id,
    models.Habit.user_id == user.id
  ).first()
  if not habit: raise HTTPException(404, "Not found")
  for k, v in data.dict(exclude_none=True).items():
    setattr(habit, k, v)
  db.commit()
  return habit

@app.delete("/habits/{habit_id}")
def delete_habit(
  habit_id: int,
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  habit = db.query(models.Habit).filter(
    models.Habit.id == habit_id,
    models.Habit.user_id == user.id
  ).first()
  if not habit: raise HTTPException(404, "Not found")
  db.delete(habit); db.commit()
  return {"message": "Deleted"}

@app.post("/habits/log")
def log_habit(
  data: LogCreate,
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  # Remove existing log for same habit+date first
  existing = db.query(models.HabitLog).filter(
    models.HabitLog.habit_id == data.habit_id,
    models.HabitLog.date == data.date
  ).first()
  if existing:
    existing.completed = data.completed
    existing.mood_score = data.mood_score
    db.commit()
    return existing
  log = models.HabitLog(**data.dict())
  db.add(log); db.commit()
  return log

@app.get("/habits/{habit_id}/analytics")
def get_analytics(
  habit_id: int,
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  logs = db.query(models.HabitLog).filter(
    models.HabitLog.habit_id == habit_id
  ).order_by(models.HabitLog.date).all()
  
  total     = len(logs)
  completed = sum(1 for l in logs if l.completed)
  streak    = 0
  for log in reversed(logs):
    if log.completed: streak += 1
    else: break
  
  # Mood correlation
  mood_on_complete = [l.mood_score for l in logs 
    if l.completed and l.mood_score]
  mood_on_miss     = [l.mood_score for l in logs 
    if not l.completed and l.mood_score]
  
  return {
    "total_days":       total,
    "completed_days":   completed,
    "completion_rate":  round(completed/total, 2) if total else 0,
    "current_streak":   streak,
    "avg_mood_complete": round(sum(mood_on_complete)/
      len(mood_on_complete), 1) if mood_on_complete else None,
    "avg_mood_miss":    round(sum(mood_on_miss)/
      len(mood_on_miss), 1) if mood_on_miss else None,
    "logs": [{"date": l.date, "completed": l.completed,
              "mood": l.mood_score} for l in logs]
  }

# ── Journal Routes ────────────────────────────────────
@app.post("/journal")
def create_journal(
  data: JournalCreate,
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  entry = models.Journal(**data.dict(), user_id=user.id)
  db.add(entry); db.commit(); db.refresh(entry)
  return entry

@app.get("/journal")
def get_journals(
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  return db.query(models.Journal).filter(
    models.Journal.user_id == user.id
  ).order_by(models.Journal.date.desc()).all()

@app.patch("/journal/{entry_id}")
def update_journal(
  entry_id: int, data: JournalUpdate,
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  entry = db.query(models.Journal).filter(
    models.Journal.id == entry_id,
    models.Journal.user_id == user.id
  ).first()
  if not entry: raise HTTPException(404, "Not found")
  if entry.is_locked and not data.is_locked:
    raise HTTPException(403, "Entry is locked")
  for k, v in data.dict(exclude_none=True).items():
    setattr(entry, k, v)
  db.commit()
  return entry

# ── Dashboard Summary ─────────────────────────────────
@app.get("/dashboard")
def get_dashboard(
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  today = str(date.today())
  habits = db.query(models.Habit).filter(
    models.Habit.user_id == user.id).all()
  
  # Today's completion status
  today_logs = db.query(models.HabitLog).filter(
    models.HabitLog.date == today,
    models.HabitLog.habit_id.in_([h.id for h in habits])
  ).all()
  completed_today = sum(1 for l in today_logs if l.completed)
  
  # Weekly insight
  week_ago = str(date.today() - timedelta(days=7))
  week_logs = db.query(models.HabitLog).filter(
    models.HabitLog.date >= week_ago,
    models.HabitLog.habit_id.in_([h.id for h in habits])
  ).all()
  week_rate = sum(1 for l in week_logs 
    if l.completed) / len(week_logs) if week_logs else 0
  
  return {
    "username": user.username,
    "avatar_emoji": user.avatar_emoji,
    "total_habits": len(habits),
    "completed_today": completed_today,
    "week_completion_rate": round(week_rate * 100),
    "today": today
  }

# ── CSV Export ────────────────────────────────────────
@app.get("/export/csv")
def export_csv(
  user: models.User = Depends(auth.get_current_user),
  db: Session = Depends(get_db)
):
  habits = db.query(models.Habit).filter(
    models.Habit.user_id == user.id).all()
  
  output = io.StringIO()
  writer = csv.writer(output)
  writer.writerow(["date","habit_name","completed",
    "mood_score","streak_day","week_number"])
  
  for habit in habits:
    streak = 0
    for log in sorted(habit.logs, key=lambda x: x.date):
      if log.completed: streak += 1
      else: streak = 0
      week = datetime.strptime(
        log.date, "%Y-%m-%d").isocalendar()[1]
      writer.writerow([
        log.date, habit.name, log.completed,
        log.mood_score or "", streak, week
      ])
  
  output.seek(0)
  return StreamingResponse(
    iter([output.getvalue()]),
    media_type="text/csv",
    headers={"Content-Disposition": 
      "attachment; filename=soul-axis-data.csv"}
  )