"""
SOUL AXIS — Complete Backend (Production Ready)
File: backend/main.py
Run locally:  uvicorn main:app --reload
Run on Render: uvicorn main:app --host 0.0.0.0 --port 10000
"""

import os
import csv
import io
from datetime import datetime, date, timedelta
from typing import Optional

from dotenv import load_dotenv
load_dotenv()  # loads backend/.env when running locally — ignored on Render

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship, Session
from pydantic import BaseModel
from jose import jwt
from passlib.context import CryptContext

# ── Import our database config ────────────────────────────────────────
from database import engine, SessionLocal, Base, get_db

# ── Models ────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"
    id               = Column(Integer, primary_key=True, index=True)
    email            = Column(String, unique=True, index=True, nullable=True)
    username         = Column(String, unique=True, nullable=False)
    hashed_password  = Column(String, nullable=False)
    avatar_emoji     = Column(String, default="🌒")
    created_at       = Column(DateTime, default=datetime.utcnow)
    habits           = relationship("Habit",   back_populates="owner", cascade="all, delete")
    journals         = relationship("Journal", back_populates="owner", cascade="all, delete")
    todos            = relationship("Todo",    back_populates="owner", cascade="all, delete")

class Habit(Base):
    __tablename__ = "habits"
    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id"))
    name        = Column(String, nullable=False)
    icon        = Column(String, default="⚡")
    color       = Column(String, default="#7C3AED")
    target_days = Column(Integer, default=21)
    sort_order  = Column(Integer, default=0)
    time_of_day = Column(String, default="morning")
    created_at  = Column(DateTime, default=datetime.utcnow)
    owner       = relationship("User",     back_populates="habits")
    logs        = relationship("HabitLog", back_populates="habit", cascade="all, delete")

class HabitLog(Base):
    __tablename__ = "habit_logs"
    id          = Column(Integer, primary_key=True, index=True)
    habit_id    = Column(Integer, ForeignKey("habits.id"))
    completed   = Column(Boolean, default=False)
    date        = Column(String, nullable=False)
    mood_score  = Column(Float, nullable=True)
    habit       = relationship("Habit", back_populates="logs")

class Journal(Base):
    __tablename__ = "journals"
    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id"))
    date        = Column(String, nullable=False)
    title       = Column(String, nullable=True)
    content     = Column(Text, nullable=False, default="")
    reflection  = Column(Text, nullable=True)
    mood_score  = Column(Float, nullable=True)
    mood_emoji  = Column(String, nullable=True)
    stickers    = Column(Text, nullable=True)   # JSON string
    page_style  = Column(Text, nullable=True)   # JSON string
    is_locked   = Column(Boolean, default=False)
    created_at  = Column(DateTime, default=datetime.utcnow)
    owner       = relationship("User", back_populates="journals")

class Todo(Base):
    __tablename__ = "todos"
    id           = Column(Integer, primary_key=True, index=True)
    user_id      = Column(Integer, ForeignKey("users.id"))
    text         = Column(String, nullable=False)
    completed    = Column(Boolean, default=False)
    type         = Column(String, default="day")   # "day" or "week"
    created_at   = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    owner        = relationship("User", back_populates="todos")

class GlobalStat(Base):
    __tablename__ = "global_stats"
    key   = Column(String, primary_key=True)
    value = Column(Integer, default=0)

# ── Create all tables ─────────────────────────────────────────────────
# On Postgres this is safe to call every startup — only creates missing tables
# On SQLite same behaviour
Base.metadata.create_all(bind=engine)

# NOTE: We no longer run inline ALTER TABLE migrations here.
# Postgres handles schema through create_all. If you need to add
# columns to an existing Postgres DB later, use Alembic migrations.

# ── Auth config ───────────────────────────────────────────────────────
# SECRET_KEY must be set as an environment variable on Render.
# Locally it falls back to a dev key via backend/.env
SECRET_KEY  = os.environ.get("SECRET_KEY", "local-dev-only-insecure-key")
ALGORITHM   = "HS256"
EXPIRE_MINS = 60 * 24  # 24 hours

pwd_ctx       = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

def hash_pw(p: str) -> str:
    return pwd_ctx.hash(p)

def verify_pw(plain: str, hashed: str) -> bool:
    return pwd_ctx.verify(plain, hashed)

def make_token(user_id: int) -> str:
    payload = {
        "sub": str(user_id),
        "exp": datetime.utcnow() + timedelta(minutes=EXPIRE_MINS)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload["sub"])
    except Exception:
        raise HTTPException(401, "Session expired. Please sign in again.")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(401, "Account not found.")
    return user

# ── App setup ─────────────────────────────────────────────────────────
app = FastAPI(title="Soul Axis API", version="1.0.0")

# CORS: read from env var so it can be updated without changing code.
# On Render, set ALLOWED_ORIGINS=https://soul-axis.vercel.app
# Locally it allows localhost dev server.
ALLOWED_ORIGINS = os.environ.get(
    "ALLOWED_ORIGINS",
    "http://localhost:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Schemas ───────────────────────────────────────────────────────────
class RegisterSchema(BaseModel):
    username: str
    password: str

class LoginSchema(BaseModel):
    username: str
    password: str

class UserUpdateSchema(BaseModel):
    username:         Optional[str] = None
    avatar_emoji:     Optional[str] = None
    current_password: Optional[str] = None
    new_password:     Optional[str] = None

class HabitSchema(BaseModel):
    name:        str
    icon:        str = "⚡"
    color:       str = "#7C3AED"
    target_days: int = 21
    time_of_day: str = "morning"

class HabitUpdateSchema(BaseModel):
    name:        Optional[str] = None
    icon:        Optional[str] = None
    color:       Optional[str] = None
    sort_order:  Optional[int] = None
    time_of_day: Optional[str] = None

class LogSchema(BaseModel):
    habit_id:   int
    completed:  bool
    date:       str
    mood_score: Optional[float] = None

class JournalSchema(BaseModel):
    date:       str
    title:      Optional[str] = ""
    content:    str
    reflection: Optional[str] = ""
    mood_score: Optional[float] = None
    mood_emoji: Optional[str] = None
    stickers:   Optional[str] = None
    page_style: Optional[str] = None

class JournalUpdateSchema(BaseModel):
    title:      Optional[str] = None
    content:    Optional[str] = None
    reflection: Optional[str] = None
    is_locked:  Optional[bool] = None
    mood_score: Optional[float] = None
    mood_emoji: Optional[str] = None
    stickers:   Optional[str] = None
    page_style: Optional[str] = None

class MoodLogSchema(BaseModel):
    date:       str
    mood_score: float
    mood_emoji: str

class TodoCreateSchema(BaseModel):
    text: str
    type: str   # "day" or "week"

class TodoUpdateSchema(BaseModel):
    completed: bool

# ── Helpers ───────────────────────────────────────────────────────────
def user_dict(u: User, token: str) -> dict:
    return {
        "access_token": token,
        "user": {
            "id":           u.id,
            "username":     u.username,
            "avatar_emoji": u.avatar_emoji,
        }
    }

def calc_streak(logs) -> int:
    completed_dates = {l.date for l in logs if l.completed}
    if not completed_dates:
        return 0
    today     = date.today()
    yesterday = today - timedelta(days=1)
    curr      = today
    if str(today) not in completed_dates:
        if str(yesterday) not in completed_dates:
            return 0
        curr = yesterday
    streak = 0
    while str(curr) in completed_dates:
        streak += 1
        curr -= timedelta(days=1)
    return streak

# ── Auth routes ───────────────────────────────────────────────────────
@app.post("/register")
def register(data: RegisterSchema, db: Session = Depends(get_db)):
    if not data.username or len(data.username.strip()) < 2:
        raise HTTPException(400, "Username must be at least 2 characters.")
    if not data.password or len(data.password) < 6:
        raise HTTPException(400, "Password must be at least 6 characters.")
    if db.query(User).filter(User.username == data.username.strip()).first():
        raise HTTPException(400, "Username already taken. Choose another.")
    user = User(
        username=data.username.strip(),
        # store a placeholder email so the unique column doesn't clash
        email=f"{data.username.strip()}@soulaxis.internal",
        hashed_password=hash_pw(data.password)
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user_dict(user, make_token(user.id))

@app.post("/login")
def login(data: LoginSchema, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == data.username).first()
    if not user or not verify_pw(data.password, user.hashed_password):
        raise HTTPException(401, "Username or password is incorrect.")
    return user_dict(user, make_token(user.id))

# ── User routes ───────────────────────────────────────────────────────
@app.patch("/user")
def update_user(
    data: UserUpdateSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    if data.username:
        existing = db.query(User).filter(
            User.username == data.username,
            User.id != user.id
        ).first()
        if existing:
            raise HTTPException(400, "Username already taken.")
        user.username = data.username

    if data.avatar_emoji:
        user.avatar_emoji = data.avatar_emoji

    if data.new_password:
        if not data.current_password:
            raise HTTPException(400, "Current password is required.")
        if not verify_pw(data.current_password, user.hashed_password):
            raise HTTPException(401, "Current password is incorrect.")
        if len(data.new_password) < 6:
            raise HTTPException(400, "New password must be at least 6 characters.")
        user.hashed_password = hash_pw(data.new_password)

    db.commit()
    db.refresh(user)
    return {"id": user.id, "username": user.username, "avatar_emoji": user.avatar_emoji}

# ── Dashboard ─────────────────────────────────────────────────────────
@app.get("/dashboard")
def dashboard(
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    today     = str(date.today())
    yesterday = str(date.today() - timedelta(days=1))
    week_ago  = str(date.today() - timedelta(days=7))
    habits    = db.query(Habit).filter(Habit.user_id == user.id).all()
    habit_ids = [h.id for h in habits]

    today_logs = db.query(HabitLog).filter(
        HabitLog.date == today,
        HabitLog.habit_id.in_(habit_ids)
    ).all()

    week_logs = db.query(HabitLog).filter(
        HabitLog.date >= week_ago,
        HabitLog.habit_id.in_(habit_ids)
    ).all()

    week_rate = (
        sum(1 for l in week_logs if l.completed) / len(week_logs) * 100
    ) if week_logs else 0

    best_streak = 0
    for h in habits:
        s = calc_streak(h.logs)
        if s > best_streak:
            best_streak = s

    missed_yesterday = []
    for h in habits:
        yesterday_log = next((l for l in h.logs if l.date == yesterday), None)
        if not yesterday_log or not yesterday_log.completed:
            missed_yesterday.append({
                "id":    h.id,
                "name":  h.name,
                "icon":  h.icon,
                "color": h.color
            })

    return {
        "username":             user.username,
        "avatar_emoji":         user.avatar_emoji,
        "total_habits":         len(habits),
        "completed_today":      sum(1 for l in today_logs if l.completed),
        "week_completion_rate": round(week_rate),
        "best_streak":          best_streak,
        "today":                today,
        "missed_yesterday":     missed_yesterday
    }

# ── Habits ────────────────────────────────────────────────────────────
@app.get("/habits")
def get_habits(
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    habits = db.query(Habit).filter(Habit.user_id == user.id).all()
    time_order = {"morning": 0, "afternoon": 1, "evening": 2, "anytime": 3}
    habits = sorted(habits, key=lambda x: (time_order.get(x.time_of_day, 3), x.sort_order))
    today = str(date.today())
    result = []
    for h in habits:
        today_log = next((l for l in h.logs if l.date == today), None)
        result.append({
            "id":          h.id,
            "name":        h.name,
            "icon":        h.icon,
            "color":       h.color,
            "target_days": h.target_days,
            "sort_order":  h.sort_order,
            "time_of_day": h.time_of_day,
            "streak":      calc_streak(h.logs),
            "done_today":  today_log.completed if today_log else False,
        })
    return result

@app.post("/habits")
def create_habit(
    data: HabitSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    count = db.query(Habit).filter(Habit.user_id == user.id).count()
    h = Habit(**data.dict(), user_id=user.id, sort_order=count)
    db.add(h); db.commit(); db.refresh(h)
    return {
        "id": h.id, "name": h.name, "icon": h.icon,
        "color": h.color, "target_days": h.target_days,
        "sort_order": h.sort_order, "time_of_day": h.time_of_day,
        "streak": 0, "done_today": False
    }

@app.patch("/habits/{habit_id}")
def update_habit(
    habit_id: int,
    data: HabitUpdateSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    h = db.query(Habit).filter(
        Habit.id == habit_id, Habit.user_id == user.id
    ).first()
    if not h:
        raise HTTPException(404, "Habit not found.")
    for k, v in data.dict(exclude_none=True).items():
        setattr(h, k, v)
    db.commit()
    return {"message": "Updated"}

@app.delete("/habits/{habit_id}")
def delete_habit(
    habit_id: int,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    h = db.query(Habit).filter(
        Habit.id == habit_id, Habit.user_id == user.id
    ).first()
    if not h:
        raise HTTPException(404, "Habit not found.")
    db.delete(h); db.commit()
    return {"message": "Deleted"}

@app.post("/habits/log")
def log_habit(
    data: LogSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    existing = db.query(HabitLog).filter(
        HabitLog.habit_id == data.habit_id,
        HabitLog.date     == data.date
    ).first()
    if existing:
        existing.completed  = data.completed
        existing.mood_score = data.mood_score
        db.commit()
        return {"message": "Updated"}
    log = HabitLog(**data.dict())
    db.add(log); db.commit()
    return {"message": "Logged"}

@app.get("/habits/{habit_id}/analytics")
def habit_analytics(
    habit_id: int,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    h = db.query(Habit).filter(
        Habit.id == habit_id, Habit.user_id == user.id
    ).first()
    if not h:
        raise HTTPException(404, "Habit not found.")

    logs      = sorted(h.logs, key=lambda x: x.date)
    total     = len(logs)
    completed = sum(1 for l in logs if l.completed)
    streak    = calc_streak(h.logs)

    # Cross-reference journal mood when habit log has no mood score
    journal_moods = {
        j.date: j.mood_score
        for j in db.query(Journal).filter(
            Journal.user_id == user.id,
            Journal.mood_score.isnot(None)
        ).all()
    }

    mood_done, mood_miss = [], []
    for l in logs:
        m = l.mood_score or journal_moods.get(l.date)
        if m:
            (mood_done if l.completed else mood_miss).append(m)

    return {
        "total_days":        total,
        "completed_days":    completed,
        "completion_rate":   round(completed / total, 3) if total else 0,
        "current_streak":    streak,
        "avg_mood_complete": round(sum(mood_done) / len(mood_done), 1) if mood_done else None,
        "avg_mood_miss":     round(sum(mood_miss) / len(mood_miss), 1) if mood_miss else None,
        "logs": [
            {"date": l.date, "completed": l.completed,
             "mood": l.mood_score or journal_moods.get(l.date)}
            for l in logs
        ],
    }

# ── Journal ───────────────────────────────────────────────────────────
@app.get("/journal")
def get_journals(
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    entries = (
        db.query(Journal)
          .filter(Journal.user_id == user.id)
          .order_by(Journal.date.desc())
          .all()
    )
    return [
        {"id": e.id, "date": e.date, "title": e.title,
         "content": e.content, "reflection": e.reflection,
         "mood_score": e.mood_score, "mood_emoji": e.mood_emoji,
         "stickers": e.stickers, "page_style": e.page_style,
         "is_locked": e.is_locked}
        for e in entries
    ]

@app.post("/journal")
def create_journal(
    data: JournalSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    entry = Journal(**data.dict(), user_id=user.id)
    db.add(entry); db.commit(); db.refresh(entry)
    return {
        "id": entry.id, "date": entry.date, "title": entry.title,
        "content": entry.content, "reflection": entry.reflection,
        "mood_score": entry.mood_score, "mood_emoji": entry.mood_emoji,
        "stickers": entry.stickers, "page_style": entry.page_style,
        "is_locked": entry.is_locked
    }

@app.patch("/journal/{entry_id}")
def update_journal(
    entry_id: int,
    data: JournalUpdateSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    entry = db.query(Journal).filter(
        Journal.id == entry_id, Journal.user_id == user.id
    ).first()
    if not entry:
        raise HTTPException(404, "Entry not found.")
    if entry.is_locked and data.is_locked is not False:
        raise HTTPException(403, "This entry is locked.")
    for k, v in data.dict(exclude_none=True).items():
        setattr(entry, k, v)
    db.commit()
    return {"message": "Saved"}

# ── Mood ──────────────────────────────────────────────────────────────
@app.post("/mood")
def log_mood(
    data: MoodLogSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    entry = db.query(Journal).filter(
        Journal.user_id == user.id,
        Journal.date    == data.date
    ).first()
    if entry:
        entry.mood_score = data.mood_score
        entry.mood_emoji = data.mood_emoji
    else:
        entry = Journal(
            user_id    = user.id,
            date       = data.date,
            title      = "Daily Mood",
            content    = "Mood logged from dashboard.",
            mood_score = data.mood_score,
            mood_emoji = data.mood_emoji
        )
        db.add(entry)
    db.commit()
    return {"message": "Mood logged"}

# ── Public stats (landing page counters) ──────────────────────────────
@app.get("/public-stats")
def public_stats(db: Session = Depends(get_db)):
    stat = db.query(GlobalStat).filter(GlobalStat.key == "page_views").first()
    if not stat:
        stat = GlobalStat(key="page_views", value=0)
        db.add(stat); db.commit(); db.refresh(stat)
    stat.value += 1
    db.commit()

    # Active Users: Count unique users active in the last 30 days (logged a habit, created a journal, or registered)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    thirty_days_ago_str = (date.today() - timedelta(days=30)).strftime("%Y-%m-%d")

    # Get user IDs active via registration
    active_by_registration = db.query(User.id).filter(User.created_at >= thirty_days_ago).all()
    # Get user IDs active via habit logging
    active_by_logs = db.query(Habit.user_id).join(HabitLog).filter(HabitLog.date >= thirty_days_ago_str).distinct().all()
    # Get user IDs active via journal entries
    active_by_journals = db.query(Journal.user_id).filter(Journal.date >= thirty_days_ago_str).distinct().all()

    active_user_ids = set()
    for (uid,) in active_by_registration:
        active_user_ids.add(uid)
    for (uid,) in active_by_logs:
        active_user_ids.add(uid)
    for (uid,) in active_by_journals:
        active_user_ids.add(uid)

    total_users_count = db.query(User).count()
    active_users = max(len(active_user_ids), min(total_users_count, 1))

    habits_tracked = db.query(Habit).count()
    
    # Insights generated can be calculated as the sum of all habits (each has individual drill-down insights)
    # plus all journals (each provides daily alignment and mood correlations)
    # plus total active users (each user has overall alignment coefficient insights)
    insights_generated = db.query(Journal).count() + habits_tracked + active_users

    return {
        "active_users":       active_users,
        "habits_tracked":     habits_tracked,
        "page_views":         stat.value,
        "insights_generated": insights_generated,
    }

# ── To-dos ────────────────────────────────────────────────────────────
@app.get("/todos")
def get_todos(
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    all_todos  = db.query(Todo).filter(Todo.user_id == user.id).all()
    today_date = date.today()
    for todo in all_todos:
        if todo.completed and todo.completed_at:
            if todo.completed_at.date() < today_date:
                db.delete(todo)
    db.commit()
    todos = db.query(Todo).filter(Todo.user_id == user.id).all()
    return [
        {"id": t.id, "text": t.text, "completed": t.completed,
         "type": t.type, "created_at": t.created_at}
        for t in todos
    ]

@app.post("/todos")
def create_todo(
    data: TodoCreateSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    todo = Todo(user_id=user.id, text=data.text, type=data.type)
    db.add(todo); db.commit(); db.refresh(todo)
    return {"id": todo.id, "text": todo.text,
            "completed": todo.completed, "type": todo.type,
            "created_at": todo.created_at}

@app.patch("/todos/{todo_id}")
def update_todo(
    todo_id: int,
    data: TodoUpdateSchema,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    todo = db.query(Todo).filter(
        Todo.id == todo_id, Todo.user_id == user.id
    ).first()
    if not todo:
        raise HTTPException(404, "Todo not found.")
    todo.completed   = data.completed
    todo.completed_at = datetime.utcnow() if data.completed else None
    db.commit()
    return {"message": "Updated"}

@app.delete("/todos/{todo_id}")
def delete_todo(
    todo_id: int,
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    todo = db.query(Todo).filter(
        Todo.id == todo_id, Todo.user_id == user.id
    ).first()
    if not todo:
        raise HTTPException(404, "Todo not found.")
    db.delete(todo); db.commit()
    return {"message": "Deleted"}

# ── CSV Export ────────────────────────────────────────────────────────
@app.get("/export/csv")
def export_csv(
    user: User = Depends(current_user),
    db:   Session = Depends(get_db)
):
    habits = db.query(Habit).filter(Habit.user_id == user.id).all()
    buf    = io.StringIO()
    w      = csv.writer(buf)
    w.writerow(["date", "habit_name", "completed", "mood_score",
                "streak_day", "week_number"])
    for h in habits:
        streak = 0
        for log in sorted(h.logs, key=lambda x: x.date):
            streak = streak + 1 if log.completed else 0
            try:
                week = datetime.strptime(log.date, "%Y-%m-%d").isocalendar()[1]
            except Exception:
                week = ""
            w.writerow([log.date, h.name, log.completed,
                        log.mood_score or "", streak, week])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=soul-axis-export.csv"}
    )

# ── Health check ──────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "Soul Axis API running", "version": "1.0.0"}