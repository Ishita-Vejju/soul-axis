from sqlalchemy import (Column, Integer, String, Boolean,
  DateTime, Float, ForeignKey, Text)
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime

class User(Base):
  __tablename__ = "users"
  id            = Column(Integer, primary_key=True)
  email         = Column(String, unique=True, index=True)
  username      = Column(String, unique=True)
  hashed_password = Column(String)
  theme         = Column(String, default="dark")
  avatar_emoji  = Column(String, default="🌒")
  created_at    = Column(DateTime, default=datetime.utcnow)
  habits        = relationship("Habit", back_populates="owner")
  journals      = relationship("Journal", back_populates="owner")

class Habit(Base):
  __tablename__ = "habits"
  id            = Column(Integer, primary_key=True)
  user_id       = Column(Integer, ForeignKey("users.id"))
  name          = Column(String)
  icon          = Column(String, default="⚡")
  color         = Column(String, default="#7C3AED")
  target_days   = Column(Integer, default=21)
  sort_order    = Column(Integer, default=0)   # for drag reorder
  created_at    = Column(DateTime, default=datetime.utcnow)
  owner         = relationship("User", back_populates="habits")
  logs          = relationship("HabitLog", back_populates="habit")

class HabitLog(Base):
  __tablename__ = "habit_logs"
  id            = Column(Integer, primary_key=True)
  habit_id      = Column(Integer, ForeignKey("habits.id"))
  completed     = Column(Boolean, default=False)
  date          = Column(String)      # "YYYY-MM-DD"
  mood_score    = Column(Float, nullable=True)  # 1-10
  note          = Column(String, nullable=True)
  habit         = relationship("Habit", back_populates="logs")

class Journal(Base):
  __tablename__ = "journals"
  id            = Column(Integer, primary_key=True)
  user_id       = Column(Integer, ForeignKey("users.id"))
  date          = Column(String)
  title         = Column(String, nullable=True)
  content       = Column(Text)
  reflection    = Column(Text, nullable=True)
  mood_score    = Column(Float, nullable=True)
  mood_emoji    = Column(String, nullable=True)
  is_locked     = Column(Boolean, default=False)
  created_at    = Column(DateTime, default=datetime.utcnow)
  owner         = relationship("User", back_populates="journals")