from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
import models
from database import get_db

SECRET_KEY  = "soulaxis-secret-change-in-production-2024"
ALGORITHM   = "HS256"
EXPIRE_MINS = 60 * 24  # 24 hours

pwd_context = CryptContext(schemes=["bcrypt"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

def hash_password(p): 
  return pwd_context.hash(p)

def verify_password(plain, hashed): 
  return pwd_context.verify(plain, hashed)

def create_token(data: dict):
  payload = data.copy()
  payload["exp"] = datetime.utcnow() + \
    timedelta(minutes=EXPIRE_MINS)
  return jwt.encode(payload, SECRET_KEY, ALGORITHM)

def get_current_user(
  token: str = Depends(oauth2_scheme),
  db: Session = Depends(get_db)
):
  try:
    payload = jwt.decode(token, SECRET_KEY, [ALGORITHM])
    user_id = int(payload.get("sub"))
  except:
    raise HTTPException(401, "Invalid token")
  user = db.query(models.User).filter(
    models.User.id == user_id).first()
  if not user:
    raise HTTPException(401, "User not found")
  return user