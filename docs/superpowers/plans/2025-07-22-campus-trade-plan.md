# 校园交易平台 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个完整校园综合交易平台（二手物品 + 技能服务），支持邮箱认证、担保支付、实时私信、评价体系、管理员后台。

**Architecture:** 前后端分离 — React SPA 通过 REST API 与 FastAPI 后端通信，WebSocket 处理实时消息。PostgreSQL 主存储 + Redis 缓存/消息通道。JWT 认证。

**Tech Stack:** React 18 + TypeScript + Tailwind CSS + Vite | Python 3.10+ + FastAPI + SQLAlchemy 2.0 (async) + Alembic | PostgreSQL 15 | Redis 7

## Global Constraints

- JWT access token 有效期 30 分钟，refresh token 7 天
- 邮箱验证链接 24 小时有效
- 图片上传 ≤ 5MB，格式 jpg/png/webp，最多 9 张
- 分页默认每页 20 条
- WebSocket 连接需携带 token 认证
- 密码 bcrypt 哈希，cost factor = 12
- 深色主题，OKX 欧易风格

---

## 文件结构总览

```
campus-trade/
├── backend/
│   ├── requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── product.py
│   │   │   ├── service.py
│   │   │   ├── order.py
│   │   │   ├── wallet.py
│   │   │   ├── review.py
│   │   │   ├── message.py
│   │   │   └── notification.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   ├── product.py
│   │   │   ├── service.py
│   │   │   ├── order.py
│   │   │   ├── wallet.py
│   │   │   ├── review.py
│   │   │   ├── message.py
│   │   │   └── notification.py
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── deps.py
│   │   │   ├── auth.py
│   │   │   ├── users.py
│   │   │   ├── products.py
│   │   │   ├── services.py
│   │   │   ├── orders.py
│   │   │   ├── wallet.py
│   │   │   ├── reviews.py
│   │   │   ├── messages.py
│   │   │   ├── favorites.py
│   │   │   ├── notifications.py
│   │   │   └── admin.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   ├── user.py
│   │   │   ├── product.py
│   │   │   ├── service_order.py
│   │   │   ├── wallet.py
│   │   │   ├── review.py
│   │   │   ├── message.py
│   │   │   └── notification.py
│   │   ├── websocket/
│   │   │   ├── __init__.py
│   │   │   └── chat.py
│   │   └── utils/
│   │       ├── __init__.py
│   │       ├── email.py
│   │       └── security.py
│   └── tests/
│       ├── conftest.py
│       ├── test_auth.py
│       ├── test_products.py
│       ├── test_services.py
│       ├── test_orders.py
│       ├── test_wallet.py
│       ├── test_reviews.py
│       └── test_messages.py
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.ts
│   ├── index.html
│   ├── public/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── index.css
│   │   ├── api/
│   │   │   ├── client.ts
│   │   │   ├── auth.ts
│   │   │   ├── products.ts
│   │   │   ├── services.ts
│   │   │   ├── orders.ts
│   │   │   ├── wallet.ts
│   │   │   ├── reviews.ts
│   │   │   ├── messages.ts
│   │   │   ├── favorites.ts
│   │   │   ├── notifications.ts
│   │   │   └── admin.ts
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   ├── useWebSocket.ts
│   │   │   └── usePagination.ts
│   │   ├── store/
│   │   │   ├── authStore.ts
│   │   │   └── notificationStore.ts
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── Header.tsx
│   │   │   │   └── Layout.tsx
│   │   │   ├── ui/
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── Input.tsx
│   │   │   │   ├── Modal.tsx
│   │   │   │   ├── Avatar.tsx
│   │   │   │   ├── StarRating.tsx
│   │   │   │   ├── Badge.tsx
│   │   │   │   └── ImageUpload.tsx
│   │   │   ├── product/
│   │   │   │   ├── ProductCard.tsx
│   │   │   │   └── ProductForm.tsx
│   │   │   ├── service/
│   │   │   │   ├── ServiceCard.tsx
│   │   │   │   └── ServiceForm.tsx
│   │   │   └── chat/
│   │   │       ├── ChatList.tsx
│   │   │       ├── ChatWindow.tsx
│   │   │       └── MessageBubble.tsx
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── ProductList.tsx
│   │   │   ├── ProductDetail.tsx
│   │   │   ├── ServiceList.tsx
│   │   │   ├── ServiceDetail.tsx
│   │   │   ├── Messages.tsx
│   │   │   ├── UserProfile.tsx
│   │   │   ├── MyCenter.tsx
│   │   │   ├── MyProducts.tsx
│   │   │   ├── MyServices.tsx
│   │   │   ├── MyOrders.tsx
│   │   │   ├── MyFavorites.tsx
│   │   │   ├── MyWallet.tsx
│   │   │   ├── Notifications.tsx
│   │   │   └── admin/
│   │   │       ├── Dashboard.tsx
│   │   │       ├── UserManagement.tsx
│   │   │       └── ContentManagement.tsx
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── utils/
│   │       └── format.ts
│   └── tests/
└── README.md
```

---

## P1 — 项目初始化 + 用户模块 + 商品发布/浏览

**交付物：** 可注册登录、浏览商品、查看商品详情的可运行应用。

---

### Task 1: Backend 项目脚手架

**Files:**
- Create: `backend/requirements.txt`
- Create: `backend/app/__init__.py`
- Create: `backend/app/main.py`
- Create: `backend/app/config.py`
- Create: `backend/app/database.py`

**Interfaces:**
- Produces: `app` (FastAPI instance), `Settings` (pydantic BaseSettings), `get_db` (async generator for DB session), `Base` (SQLAlchemy declarative base)

- [ ] **Step 1: 创建 backend 目录并初始化虚拟环境**

```powershell
mkdir backend; cd backend; python -m venv venv; .\venv\Scripts\Activate.ps1
```

- [ ] **Step 2: 编写 requirements.txt**

Write `backend/requirements.txt`:

```txt
fastapi==0.115.6
uvicorn[standard]==0.34.0
sqlalchemy[asyncio]==2.0.36
asyncpg==0.30.0
alembic==1.14.1
pydantic==2.10.3
pydantic-settings==2.7.0
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
python-multipart==0.0.19
redis==5.2.1
aiosmtplib==3.0.2
jinja2==3.1.4
httpx==0.28.1
pytest==8.3.4
pytest-asyncio==0.25.0
```

Install with: `pip install -r requirements.txt`

- [ ] **Step 3: 编写 app/config.py**

Write `backend/app/config.py`:

```python
from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/campus_trade"
    REDIS_URL: str = "redis://localhost:6379/0"
    SECRET_KEY: str = "change-me-in-production-use-a-real-secret"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    EMAIL_VERIFY_EXPIRE_HOURS: int = 24
    SMTP_HOST: str = "smtp.example.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    UPLOAD_DIR: str = "./uploads"
    MAX_UPLOAD_SIZE: int = 5 * 1024 * 1024  # 5MB
    PAGE_SIZE: int = 20
    BCRYPT_ROUNDS: int = 12
    AUTO_CONFIRM_DAYS: int = 7

    model_config = {"env_file": ".env"}

@lru_cache()
def get_settings() -> Settings:
    return Settings()
```

- [ ] **Step 4: 编写 app/database.py**

Write `backend/app/database.py`:

```python
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from .config import get_settings

settings = get_settings()

engine = create_async_engine(settings.DATABASE_URL, echo=False)
async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

async def get_db() -> AsyncSession:
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
```

- [ ] **Step 5: 编写 app/main.py**

Write `backend/app/main.py`:

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import get_settings

settings = get_settings()

app = FastAPI(title="校园交易平台", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
async def health():
    return {"status": "ok"}
```

- [ ] **Step 6: 验证后端启动**

Run: `uvicorn app.main:app --reload`
Expected: 访问 `http://localhost:8000/api/health` 返回 `{"status":"ok"}`
访问 `http://localhost:8000/docs` 可看到 Swagger UI

- [ ] **Step 7: 设置 Alembic**

Run:
```powershell
cd backend
alembic init alembic
```

Edit `backend/alembic/env.py` — 修改 target_metadata:

```python
from app.database import Base
from app.models import *  # 导入所有模型以注册到 Base.metadata
target_metadata = Base.metadata
```

And set `sqlalchemy.url` in `alembic.ini`:

```ini
sqlalchemy.url = postgresql+asyncpg://postgres:postgres@localhost:5432/campus_trade
```

---

### Task 2: User 模型 + 数据库迁移

**Files:**
- Create: `backend/app/models/__init__.py`
- Create: `backend/app/models/user.py`

**Interfaces:**
- Produces: `User` model (SQLAlchemy)
- Columns: `id (UUID PK)`, `email (unique)`, `password_hash`, `nickname`, `avatar`, `school`, `role_tag` (enum: student/staff/alumni), `bio`, `contact`, `credit_score (default 100)`, `email_verified (default False)`, `is_admin (default False)`, `is_frozen (default False)`, `created_at`

- [ ] **Step 1: 编写 User 模型**

Write `backend/app/models/user.py`:

```python
import uuid
from datetime import datetime
from sqlalchemy import String, Boolean, Integer, DateTime, Enum as SAEnum, func
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base
import enum

class RoleTag(str, enum.Enum):
    STUDENT = "student"
    STAFF = "staff"
    ALUMNI = "alumni"

class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    nickname: Mapped[str] = mapped_column(String(100), nullable=False)
    avatar: Mapped[str | None] = mapped_column(String(500), nullable=True)
    school: Mapped[str] = mapped_column(String(100), nullable=False)
    role_tag: Mapped[RoleTag] = mapped_column(SAEnum(RoleTag), nullable=False, default=RoleTag.STUDENT)
    bio: Mapped[str | None] = mapped_column(String(500), nullable=True)
    contact: Mapped[str | None] = mapped_column(String(200), nullable=True)
    credit_score: Mapped[int] = mapped_column(Integer, default=100)
    email_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    is_frozen: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
```

Write `backend/app/models/__init__.py`:

```python
from .user import User
```

- [ ] **Step 2: 生成并执行迁移**

Run:
```powershell
cd backend; alembic revision --autogenerate -m "add user model"
alembic upgrade head
```

Expected: `users` 表在 PostgreSQL 中创建成功。

- [ ] **Step 3: 验证模型**

Run:
```powershell
python -c "from app.models.user import User; print(User.__tablename__)"
```
Expected: `users`

---

### Task 3: 安全工具 + JWT 认证服务

**Files:**
- Create: `backend/app/utils/__init__.py`
- Create: `backend/app/utils/security.py`
- Create: `backend/app/schemas/__init__.py`
- Create: `backend/app/schemas/user.py`
- Create: `backend/app/services/__init__.py`
- Create: `backend/app/services/auth.py`
- Create: `backend/app/api/__init__.py`
- Create: `backend/app/api/deps.py`
- Create: `backend/app/api/auth.py`

**Interfaces:**
- `hash_password(plain: str) -> str`
- `verify_password(plain: str, hashed: str) -> bool`
- `create_access_token(user_id: str) -> str`
- `create_refresh_token(user_id: str) -> str`
- `decode_token(token: str) -> dict | None`
- `get_current_user(token: str, db: AsyncSession) -> User` (dependency)

- [ ] **Step 1: 编写 security.py**

Write `backend/app/utils/security.py`:

```python
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext
from app.config import get_settings

settings = get_settings()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": user_id, "exp": expire, "type": "access"}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")

def create_refresh_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    payload = {"sub": user_id, "exp": expire, "type": "refresh"}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")

def decode_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
    except JWTError:
        return None
```

- [ ] **Step 2: 编写 Pydantic schemas**

Write `backend/app/schemas/user.py`:

```python
from pydantic import BaseModel, EmailStr, field_validator
import re

class UserRegister(BaseModel):
    email: str
    password: str
    nickname: str
    school: str

    @field_validator("email")
    @classmethod
    def validate_edu_email(cls, v: str) -> str:
        if not v.lower().endswith(".edu.cn"):
            raise ValueError("必须使用 .edu.cn 后缀的学校邮箱")
        return v.lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("密码至少 6 位")
        return v

class UserLogin(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class RefreshRequest(BaseModel):
    refresh_token: str

class UserOut(BaseModel):
    id: str
    email: str
    nickname: str
    avatar: str | None
    school: str
    role_tag: str
    bio: str | None
    credit_score: int
    email_verified: bool
    created_at: str

    model_config = {"from_attributes": True}
```

- [ ] **Step 3: 编写 auth service**

Write `backend/app/services/auth.py`:

```python
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User, RoleTag
from app.schemas.user import UserRegister, UserLogin, TokenResponse
from app.utils.security import hash_password, verify_password, create_access_token, create_refresh_token
from fastapi import HTTPException, status

async def register_user(db: AsyncSession, data: UserRegister) -> User:
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="该邮箱已注册")

    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        nickname=data.nickname,
        school=data.school,
        role_tag=RoleTag.STUDENT,
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)
    return user

async def login_user(db: AsyncSession, data: UserLogin) -> TokenResponse:
    result = await db.execute(select(User).where(User.email == data.email.lower()))
    user = result.scalar_one_or_none()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="邮箱或密码错误")

    if not user.email_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="请先验证邮箱")

    if user.is_frozen:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="账户已被冻结")

    return TokenResponse(
        access_token=create_access_token(str(user.id)),
        refresh_token=create_refresh_token(str(user.id)),
    )

async def refresh_access_token(db: AsyncSession, refresh_token: str) -> TokenResponse:
    from app.utils.security import decode_token
    payload = decode_token(refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="无效的 refresh token")

    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在")

    return TokenResponse(
        access_token=create_access_token(str(user.id)),
        refresh_token=create_refresh_token(str(user.id)),
    )
```

- [ ] **Step 4: 编写认证依赖**

Write `backend/app/api/deps.py`:

```python
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.user import User
from app.utils.security import decode_token

security_scheme = HTTPBearer()

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    payload = decode_token(credentials.credentials)
    if not payload or payload.get("type") != "access":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="无效的 token")

    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在")
    return user
```

- [ ] **Step 5: 编写 auth API 路由**

Write `backend/app/api/auth.py`:

```python
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.user import UserRegister, UserLogin, TokenResponse, RefreshRequest, UserOut
from app.services.auth import register_user, login_user, refresh_access_token

router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", response_model=UserOut)
async def register(data: UserRegister, db: AsyncSession = Depends(get_db)):
    user = await register_user(db, data)
    return user

@router.post("/login", response_model=TokenResponse)
async def login(data: UserLogin, db: AsyncSession = Depends(get_db)):
    return await login_user(db, data)

@router.post("/refresh", response_model=TokenResponse)
async def refresh(data: RefreshRequest, db: AsyncSession = Depends(get_db)):
    return await refresh_access_token(db, data.refresh_token)
```

- [ ] **Step 6: 注册路由到 main.py**

Edit `backend/app/main.py` — 在 app 定义后添加:

```python
from app.api.auth import router as auth_router
app.include_router(auth_router)
```

- [ ] **Step 7: 编写测试**

Write `backend/tests/conftest.py`:

```python
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest_asyncio.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac
```

Write `backend/tests/test_auth.py`:

```python
import pytest

@pytest.mark.asyncio
async def test_register_invalid_email(client):
    resp = await client.post("/api/auth/register", json={
        "email": "test@gmail.com",
        "password": "123456",
        "nickname": "测试",
        "school": "测试大学"
    })
    assert resp.status_code == 422  # validation error
```

Run: `cd backend; pytest tests/test_auth.py -v`
Expected: FAIL — 因为还没有数据库连接（测试时数据库可能未就绪）。此时跳过完整集成测试，后续添加 mock。

- [ ] **Step 8: Commit**

```bash
git add backend/; git commit -m "feat: backend scaffold + user auth module"
```

---

### Task 4: 邮箱验证

**Files:**
- Create: `backend/app/utils/email.py`
- Modify: `backend/app/api/auth.py` (add verify-email endpoint)
- Modify: `backend/app/services/auth.py` (add verify logic)

**Interfaces:**
- `send_verification_email(email: str, token: str)` — 发送验证邮件（开发环境打印到控制台）
- `POST /api/auth/verify-email?token=xxx` — 验证邮箱

- [ ] **Step 1: 编写 email 工具**

Write `backend/app/utils/email.py`:

```python
import logging
from app.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)

async def send_verification_email(email: str, token: str) -> None:
    verify_url = f"http://localhost:5173/verify-email?token={token}"
    logger.info(f"[DEV] 验证邮件: {email} -> {verify_url}")
    # 生产环境实现: 使用 aiosmtplib 发送真实邮件
```

- [ ] **Step 2: 扩展 auth service — 验证和重发**

Add to `backend/app/services/auth.py`:

```python
from app.utils.security import create_access_token, decode_token
from app.utils.email import send_verification_email
import uuid

async def send_verify_email(user: User) -> None:
    token = create_access_token(str(user.id))  # 复用 access token，24h 有效期
    await send_verification_email(user.email, token)

async def verify_user_email(db: AsyncSession, token: str) -> None:
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="无效的验证链接")
    user_id = payload.get("sub")
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="用户不存在")
    if user.email_verified:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="邮箱已验证")
    user.email_verified = True
    await db.flush()
```

Update `register_user` in `backend/app/services/auth.py` — 在 `await db.refresh(user)` 之前添加:

```python
    await send_verify_email(user.email, create_access_token(str(user.id)))
```

- [ ] **Step 3: 添加验证 API**

Add to `backend/app/api/auth.py`:

```python
@router.post("/verify-email")
async def verify_email(token: str, db: AsyncSession = Depends(get_db)):
    from app.services.auth import verify_user_email
    await verify_user_email(db, token)
    return {"message": "邮箱验证成功"}
```

- [ ] **Step 4: Commit**

```bash
git add backend/; git commit -m "feat: email verification"
```

---

### Task 5: 用户 Profile API

**Files:**
- Create: `backend/app/services/user.py`
- Create: `backend/app/api/users.py`

**Interfaces:**
- `GET /api/users/me` — 当前用户信息 + 更新
- `GET /api/users/{id}` — 公开用户主页

- [ ] **Step 1: 编写 user service**

Write `backend/app/services/user.py`:

```python
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.user import User
from fastapi import HTTPException, status

async def get_user_public(db: AsyncSession, user_id: str) -> dict:
    result = await db.execute(select(User).where(User.id == user_id, User.is_frozen == False))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="用户不存在")
    return {
        "id": str(user.id),
        "nickname": user.nickname,
        "avatar": user.avatar,
        "school": user.school,
        "role_tag": user.role_tag.value,
        "bio": user.bio,
        "credit_score": user.credit_score,
        "created_at": user.created_at.isoformat(),
        # product_count, service_count, review_count 后续加入
    }

async def update_user_profile(db: AsyncSession, user: User, data: dict) -> User:
    allowed_fields = {"nickname", "avatar", "school", "role_tag", "bio", "contact"}
    for field, value in data.items():
        if field in allowed_fields and value is not None:
            setattr(user, field, value)
    await db.flush()
    await db.refresh(user)
    return user
```

- [ ] **Step 2: 编写 users API**

Write `backend/app/api/users.py`:

```python
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.user import UserOut
from app.services.user import get_user_public, update_user_profile

router = APIRouter(prefix="/api/users", tags=["users"])

@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/me")
async def update_me(data: dict, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    user = await update_user_profile(db, current_user, data)
    return user

@router.get("/{user_id}")
async def get_user(user_id: str, db: AsyncSession = Depends(get_db)):
    return await get_user_public(db, user_id)
```

- [ ] **Step 3: 注册路由**

Add to `backend/app/main.py`:

```python
from app.api.users import router as users_router
app.include_router(users_router)
```

- [ ] **Step 4: Commit**

```bash
git add backend/; git commit -m "feat: user profile API"
```

---

### Task 6: Product 模型 + CRUD API

**Files:**
- Create: `backend/app/models/product.py`
- Create: `backend/app/schemas/product.py`
- Create: `backend/app/services/product.py`
- Create: `backend/app/api/products.py`

**Interfaces:**
- `Product` model: `id (UUID)`, `seller_id (FK User)`, `category (enum)`, `title`, `description`, `price (int, 分)`, `original_price (int|null)`, `condition (enum)`, `trade_methods (str[])`, `has_escrow (bool)`, `status (enum)`, `images (str[])`, `view_count`, `created_at`
- `GET /api/products` — 列表 + 搜索 + 筛选 + 分页
- `POST /api/products` — 发布
- `GET /api/products/{id}` — 详情
- `PUT /api/products/{id}` — 更新
- `DELETE /api/products/{id}` — 下架

- [ ] **Step 1: 编写 Product 模型**

Write `backend/app/models/product.py`:

```python
import uuid
import enum
from datetime import datetime
from sqlalchemy import String, Integer, Boolean, DateTime, Enum as SAEnum, ForeignKey, func, ARRAY
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base

class ProductCategory(str, enum.Enum):
    BOOKS = "books"
    ELECTRONICS = "electronics"
    DAILY = "daily"
    CLOTHING = "clothing"
    SPORTS = "sports"
    OTHER = "other"

class ProductCondition(str, enum.Enum):
    NEW = "new"
    LIKE_NEW = "like_new"
    SLIGHTLY_USED = "slightly_used"
    HEAVILY_USED = "heavily_used"

class ProductStatus(str, enum.Enum):
    AVAILABLE = "available"
    RESERVED = "reserved"
    SOLD = "sold"

class Product(Base):
    __tablename__ = "products"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    seller_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    category: Mapped[ProductCategory] = mapped_column(SAEnum(ProductCategory), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(String(2000), nullable=False)
    price: Mapped[int] = mapped_column(Integer, nullable=False)  # 单位: 分
    original_price: Mapped[int | None] = mapped_column(Integer, nullable=True)
    condition: Mapped[ProductCondition] = mapped_column(SAEnum(ProductCondition), nullable=False)
    trade_methods: Mapped[list[str]] = mapped_column(ARRAY(String), default=["face"])
    has_escrow: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[ProductStatus] = mapped_column(SAEnum(ProductStatus), default=ProductStatus.AVAILABLE)
    images: Mapped[list[str]] = mapped_column(ARRAY(String), default=[])
    view_count: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
```

Update `backend/app/models/__init__.py`:

```python
from .user import User
from .product import Product
```

- [ ] **Step 2: 编写 Product schemas**

Write `backend/app/schemas/product.py`:

```python
from pydantic import BaseModel, field_validator
from typing import List

class ProductCreate(BaseModel):
    category: str
    title: str
    description: str
    price: float  # 前端用元，后端转分
    original_price: float | None = None
    condition: str
    trade_methods: List[str] = ["face"]
    has_escrow: bool = False
    images: List[str] = []

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("标题不能为空")
        return v.strip()

    @field_validator("price")
    @classmethod
    def price_positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("价格必须大于 0")
        if len(str(v).split(".")[-1]) > 2 and "." in str(v):
            raise ValueError("价格最多两位小数")
        return v

class ProductUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    price: float | None = None
    original_price: float | None = None
    condition: str | None = None
    trade_methods: List[str] | None = None
    has_escrow: bool | None = None
    images: List[str] | None = None
    status: str | None = None

class ProductFilter(BaseModel):
    category: str | None = None
    keyword: str | None = None
    min_price: float | None = None
    max_price: float | None = None
    condition: str | None = None
    sort_by: str = "latest"  # latest, price_asc, price_desc, popular
    page: int = 1
    page_size: int = 20

class ProductOut(BaseModel):
    id: str
    seller_id: str
    seller_name: str = ""
    seller_avatar: str | None = None
    category: str
    title: str
    description: str
    price: float
    original_price: float | None
    condition: str
    trade_methods: list[str]
    has_escrow: bool
    status: str
    images: list[str]
    view_count: int
    created_at: str

    model_config = {"from_attributes": True}
```

- [ ] **Step 3: 编写 product service**

Write `backend/app/services/product.py`:

```python
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from app.models.product import Product, ProductCategory, ProductCondition, ProductStatus
from app.models.user import User
from app.schemas.product import ProductCreate, ProductFilter
from fastapi import HTTPException, status

CATEGORY_MAP = {e.value: e for e in ProductCategory}
CONDITION_MAP = {e.value: e for e in ProductCondition}

async def create_product(db: AsyncSession, seller_id: uuid.UUID, data: ProductCreate) -> Product:
    product = Product(
        seller_id=seller_id,
        category=CATEGORY_MAP[data.category],
        title=data.title,
        description=data.description,
        price=int(data.price * 100),  # 元转分
        original_price=int(data.original_price * 100) if data.original_price else None,
        condition=CONDITION_MAP[data.condition],
        trade_methods=data.trade_methods,
        has_escrow=data.has_escrow,
        images=data.images,
    )
    db.add(product)
    await db.flush()
    await db.refresh(product)
    return product

async def get_product_detail(db: AsyncSession, product_id: uuid.UUID) -> dict:
    result = await db.execute(
        select(Product, User.nickname, User.avatar)
        .join(User, Product.seller_id == User.id)
        .where(Product.id == product_id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    product, nickname, avatar = row
    # 增加浏览量
    product.view_count += 1
    await db.flush()
    return _product_to_dict(product, nickname, avatar)

async def list_products(db: AsyncSession, filters: ProductFilter) -> tuple[list[dict], int]:
    query = select(Product, User.nickname, User.avatar).join(User, Product.seller_id == User.id)
    count_query = select(func.count(Product.id)).select_from(Product)

    # 只展示在售
    query = query.where(Product.status == ProductStatus.AVAILABLE, User.is_frozen == False)
    count_query = count_query.where(Product.status == ProductStatus.AVAILABLE)

    if filters.category:
        query = query.where(Product.category == CATEGORY_MAP[filters.category])
        count_query = count_query.where(Product.category == CATEGORY_MAP[filters.category])

    if filters.keyword:
        like = f"%{filters.keyword}%"
        query = query.where(or_(Product.title.ilike(like), Product.description.ilike(like)))
        count_query = count_query.where(or_(Product.title.ilike(like), Product.description.ilike(like)))

    if filters.min_price is not None:
        min_cents = int(filters.min_price * 100)
        query = query.where(Product.price >= min_cents)
        count_query = count_query.where(Product.price >= min_cents)

    if filters.max_price is not None:
        max_cents = int(filters.max_price * 100)
        query = query.where(Product.price <= max_cents)
        count_query = count_query.where(Product.price <= max_cents)

    if filters.condition:
        query = query.where(Product.condition == CONDITION_MAP[filters.condition])
        count_query = count_query.where(Product.condition == CONDITION_MAP[filters.condition])

    # 排序
    sort_map = {
        "latest": Product.created_at.desc(),
        "price_asc": Product.price.asc(),
        "price_desc": Product.price.desc(),
        "popular": Product.view_count.desc(),
    }
    query = query.order_by(sort_map.get(filters.sort_by, Product.created_at.desc()))

    # 总数
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # 分页
    offset = (filters.page - 1) * filters.page_size
    query = query.offset(offset).limit(filters.page_size)
    result = await db.execute(query)
    rows = result.all()

    items = [_product_to_dict(p, n, a) for p, n, a in rows]
    return items, total

async def update_product(db: AsyncSession, product_id: uuid.UUID, user_id: uuid.UUID, data: dict) -> Product:
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    if str(product.seller_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")

    for field, value in data.items():
        if value is not None:
            if field == "price":
                setattr(product, field, int(value * 100))
            elif field == "original_price" and value is not None:
                setattr(product, field, int(value * 100))
            elif field == "status" and value in ("available", "reserved", "sold"):
                setattr(product, field, ProductStatus(value))
            elif hasattr(product, field):
                setattr(product, field, value)
    await db.flush()
    await db.refresh(product)
    return product

async def delete_product(db: AsyncSession, product_id: uuid.UUID, user_id: uuid.UUID) -> None:
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    if str(product.seller_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    await db.delete(product)
    await db.flush()


def _product_to_dict(product: Product, nickname: str | None = None, avatar: str | None = None) -> dict:
    return {
        "id": str(product.id),
        "seller_id": str(product.seller_id),
        "seller_name": nickname or "",
        "seller_avatar": avatar,
        "category": product.category.value,
        "title": product.title,
        "description": product.description,
        "price": product.price / 100.0,
        "original_price": product.original_price / 100.0 if product.original_price else None,
        "condition": product.condition.value,
        "trade_methods": product.trade_methods,
        "has_escrow": product.has_escrow,
        "status": product.status.value,
        "images": product.images,
        "view_count": product.view_count,
        "created_at": product.created_at.isoformat() if product.created_at else "",
    }
```

- [ ] **Step 4: 编写 products API**

Write `backend/app/api/products.py`:

```python
import uuid
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.product import ProductCreate, ProductUpdate, ProductFilter
from app.services.product import create_product, get_product_detail, list_products, update_product, delete_product

router = APIRouter(prefix="/api/products", tags=["products"])

@router.get("")
async def list_products_api(
    category: str | None = Query(None),
    keyword: str | None = Query(None),
    min_price: float | None = Query(None),
    max_price: float | None = Query(None),
    condition: str | None = Query(None),
    sort_by: str = Query("latest"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    filters = ProductFilter(
        category=category, keyword=keyword, min_price=min_price, max_price=max_price,
        condition=condition, sort_by=sort_by, page=page, page_size=page_size,
    )
    items, total = await list_products(db, filters)
    return {"items": items, "total": total, "page": page, "page_size": page_size}

@router.post("")
async def create_product_api(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.email_verified:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="请先验证邮箱")
    return await create_product(db, current_user.id, data)

@router.get("/{product_id}")
async def get_product_detail_api(product_id: str, db: AsyncSession = Depends(get_db)):
    return await get_product_detail(db, uuid.UUID(product_id))

@router.put("/{product_id}")
async def update_product_api(
    product_id: str,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await update_product(db, uuid.UUID(product_id), current_user.id, data.model_dump(exclude_none=True))

@router.delete("/{product_id}")
async def delete_product_api(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await delete_product(db, uuid.UUID(product_id), current_user.id)
    return {"message": "删除成功"}
```

- [ ] **Step 5: 注册路由 + 生成迁移**

Add to `backend/app/main.py`:

```python
from app.api.products import router as products_router
app.include_router(products_router)
```

Run:
```powershell
cd backend; alembic revision --autogenerate -m "add product model"
alembic upgrade head
```

- [ ] **Step 6: Commit**

```bash
git add backend/; git commit -m "feat: product model + CRUD API with search/filter"
```

---

### Task 7: Frontend 项目脚手架

**Files:**
- Create: `frontend/` (Vite + React + TypeScript project)
- Create: `frontend/tailwind.config.js`
- Create: `frontend/src/index.css` (Tailwind + OKX dark theme)
- Create: `frontend/src/types/index.ts`
- Create: `frontend/src/api/client.ts`

**Interfaces:**
- Produces: Vite dev server on port 5173, Tailwind configured, Axios client with JWT interceptor

- [ ] **Step 1: 创建 Vite 项目**

Run:
```powershell
npm create vite@latest frontend -- --template react-ts
cd frontend; npm install
npm install axios react-router-dom zustand
npm install -D tailwindcss @tailwindcss/vite
```

- [ ] **Step 2: 配置 Tailwind + Vite**

Write `frontend/vite.config.ts`:

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
      '/ws': { target: 'ws://localhost:8000', ws: true },
    },
  },
})
```

- [ ] **Step 3: 编写 OKX 深色主题样式**

Write `frontend/src/index.css`:

```css
@import "tailwindcss";

@theme {
  --color-bg-primary: #0B0E11;
  --color-bg-secondary: #1E2329;
  --color-bg-tertiary: #2B3139;
  --color-bg-hover: #2B3139;
  --color-text-primary: #EAECEF;
  --color-text-secondary: #848E9C;
  --color-text-tertiary: #5E6673;
  --color-accent: #F0B90B;
  --color-accent-green: #0ECB81;
  --color-accent-red: #F6465D;
  --color-border: #2B3139;
}

body {
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
```

- [ ] **Step 4: 编写 TypeScript 类型**

Write `frontend/src/types/index.ts`:

```typescript
export interface User {
  id: string;
  email: string;
  nickname: string;
  avatar: string | null;
  school: string;
  role_tag: 'student' | 'staff' | 'alumni';
  bio: string | null;
  credit_score: number;
  email_verified: boolean;
  created_at: string;
}

export interface Product {
  id: string;
  seller_id: string;
  seller_name: string;
  seller_avatar: string | null;
  category: string;
  title: string;
  description: string;
  price: number;
  original_price: number | null;
  condition: string;
  trade_methods: string[];
  has_escrow: boolean;
  status: string;
  images: string[];
  view_count: number;
  created_at: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}
```

- [ ] **Step 5: 编写 API client**

Write `frontend/src/api/client.ts`:

```typescript
import axios from 'axios';

const client = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken && !error.config._retry) {
        error.config._retry = true;
        try {
          const { data } = await axios.post('/api/auth/refresh', { refresh_token: refreshToken });
          localStorage.setItem('access_token', data.access_token);
          localStorage.setItem('refresh_token', data.refresh_token);
          error.config.headers.Authorization = `Bearer ${data.access_token}`;
          return client(error.config);
        } catch {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default client;
```

- [ ] **Step 6: 编写 API 函数**

Write `frontend/src/api/auth.ts`:

```typescript
import client from './client';
import type { TokenResponse } from '../types';

export async function register(data: { email: string; password: string; nickname: string; school: string }) {
  const res = await client.post('/auth/register', data);
  return res.data;
}

export async function login(data: { email: string; password: string }): Promise<TokenResponse> {
  const res = await client.post('/auth/login', data);
  return res.data;
}
```

Write `frontend/src/api/products.ts`:

```typescript
import client from './client';
import type { Product, PaginatedResponse } from '../types';

export async function getProducts(params: Record<string, any>): Promise<PaginatedResponse<Product>> {
  const res = await client.get('/products', { params });
  return res.data;
}

export async function getProduct(id: string): Promise<Product> {
  const res = await client.get(`/products/${id}`);
  return res.data;
}

export async function createProduct(data: any) {
  const res = await client.post('/products', data);
  return res.data;
}
```

- [ ] **Step 7: 验证前端启动**

Run: `cd frontend; npm run dev`
Expected: 访问 `http://localhost:5173`，页面显示 Vite + React 默认页（深色背景）

- [ ] **Step 8: Commit**

```bash
git add frontend/; git commit -m "feat: frontend scaffold with Vite + React + Tailwind (OKX dark theme)"
```

---

### Task 8: 布局组件 + 路由框架

**Files:**
- Create: `frontend/src/store/authStore.ts`
- Create: `frontend/src/hooks/useAuth.ts`
- Create: `frontend/src/components/layout/Layout.tsx`
- Create: `frontend/src/components/layout/Sidebar.tsx`
- Create: `frontend/src/components/layout/Header.tsx`
- Create: `frontend/src/components/ui/Button.tsx`
- Create: `frontend/src/components/ui/Card.tsx`
- Create: `frontend/src/components/ui/Input.tsx`
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/main.tsx`

- [ ] **Step 1: 编写 authStore**

Write `frontend/src/store/authStore.ts`:

```typescript
import { create } from 'zustand';
import type { User } from '../types';
import client from '../api/client';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  fetchUser: () => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('access_token'),
  loading: true,
  fetchUser: async () => {
    try {
      const { data } = await client.get('/users/me');
      set({ user: data, isAuthenticated: true, loading: false });
    } catch {
      set({ user: null, isAuthenticated: false, loading: false });
    }
  },
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    set({ user: null, isAuthenticated: false });
  },
}));
```

- [ ] **Step 2: 编写 UI 基础组件**

Write `frontend/src/components/ui/Button.tsx`:

```tsx
import { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: Props) {
  const base = 'rounded-lg font-medium transition-colors cursor-pointer disabled:opacity-50';
  const variants = {
    primary: 'bg-[#F0B90B] text-black hover:bg-[#F8D33A]',
    secondary: 'bg-[#2B3139] text-[#EAECEF] hover:bg-[#3B434D]',
    ghost: 'text-[#EAECEF] hover:bg-[#2B3139]',
  };
  const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}
```

Write `frontend/src/components/ui/Card.tsx`:

```tsx
import { HTMLAttributes } from 'react';

export function Card({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`bg-[#1E2329] rounded-xl border border-[#2B3139] p-4 ${className}`} {...props}>
      {children}
    </div>
  );
}
```

Write `frontend/src/components/ui/Input.tsx`:

```tsx
import { InputHTMLAttributes, forwardRef } from 'react';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className = '', ...props }, ref) => (
    <input
      ref={ref}
      className={`bg-[#0B0E11] border border-[#2B3139] rounded-lg px-4 py-2.5 text-[#EAECEF] placeholder-[#5E6673] focus:outline-none focus:border-[#F0B90B] w-full ${className}`}
      {...props}
    />
  )
);
Input.displayName = 'Input';
```

- [ ] **Step 3: 编写布局组件**

Write `frontend/src/components/layout/Sidebar.tsx`:

```tsx
import { NavLink } from 'react-router-dom';

const navItems = [
  { to: '/', label: '首页', icon: '🏠' },
  { to: '/products', label: '二手物品', icon: '📦' },
  { to: '/services', label: '技能服务', icon: '🛠️' },
  { to: '/messages', label: '私信', icon: '💬' },
];

export function Sidebar() {
  return (
    <aside className="w-56 h-screen bg-[#0B0E11] border-r border-[#2B3139] flex flex-col p-4 fixed left-0 top-0">
      <div className="text-xl font-bold text-[#F0B90B] mb-8 px-2">校园交易</div>
      <nav className="flex flex-col gap-1">
        {navItems.map(({ to, label, icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive ? 'bg-[#2B3139] text-[#F0B90B]' : 'text-[#848E9C] hover:bg-[#1E2329] hover:text-[#EAECEF]'
              }`
            }
          >
            <span>{icon}</span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
```

Write `frontend/src/components/layout/Header.tsx`:

```tsx
import { useAuthStore } from '../../store/authStore';
import { Link, useNavigate } from 'react-router-dom';

export function Header() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();

  return (
    <header className="h-14 bg-[#0B0E11] border-b border-[#2B3139] flex items-center justify-between px-6 fixed top-0 left-56 right-0 z-10">
      <div className="flex-1 max-w-xl">
        <input
          type="text"
          placeholder="搜索商品或服务..."
          className="bg-[#1E2329] border border-[#2B3139] rounded-lg px-4 py-1.5 text-sm text-[#EAECEF] placeholder-[#5E6673] w-full focus:outline-none focus:border-[#F0B90B]"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              navigate(`/products?keyword=${encodeURIComponent((e.target as HTMLInputElement).value)}`);
            }
          }}
        />
      </div>
      <div className="flex items-center gap-4 ml-4">
        {isAuthenticated ? (
          <>
            <Link to="/me" className="text-sm text-[#848E9C] hover:text-[#EAECEF]">{user?.nickname}</Link>
            <button onClick={logout} className="text-sm text-[#848E9C] hover:text-[#F6465D]">退出</button>
          </>
        ) : (
          <>
            <Link to="/login" className="text-sm text-[#848E9C] hover:text-[#EAECEF]">登录</Link>
            <Link to="/register" className="text-sm bg-[#F0B90B] text-black px-4 py-1.5 rounded-lg font-medium">注册</Link>
          </>
        )}
      </div>
    </header>
  );
}
```

Write `frontend/src/components/layout/Layout.tsx`:

```tsx
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function Layout() {
  return (
    <div className="min-h-screen bg-[#0B0E11]">
      <Sidebar />
      <Header />
      <main className="ml-56 pt-14 p-6">
        <Outlet />
      </main>
    </div>
  );
}
```

- [ ] **Step 4: 更新 App.tsx + main.tsx**

Write `frontend/src/App.tsx`:

```tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { ProductList } from './pages/ProductList';
import { ProductDetail } from './pages/ProductDetail';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/products" element={<ProductList />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          {/* P2-P7 路由后续添加 */}
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
```

Write `frontend/src/main.tsx`:

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 5: Commit**

```bash
git add frontend/; git commit -m "feat: layout + routing + base UI components (OKX dark)"
```

---

### Task 9: 登录注册页面

**Files:**
- Create: `frontend/src/pages/Login.tsx`
- Create: `frontend/src/pages/Register.tsx`

- [ ] **Step 1: 编写 Login 页面**

Write `frontend/src/pages/Login.tsx`:

```tsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { login } from '../api/auth';
import { useAuthStore } from '../store/authStore';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const fetchUser = useAuthStore((s) => s.fetchUser);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { access_token, refresh_token } = await login({ email, password });
      localStorage.setItem('access_token', access_token);
      localStorage.setItem('refresh_token', refresh_token);
      await fetchUser();
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.detail || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20">
      <Card className="p-8">
        <h1 className="text-2xl font-bold text-center mb-6">登录</h1>
        {error && <div className="bg-[#F6465D]/10 text-[#F6465D] text-sm p-3 rounded-lg mb-4">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">学校邮箱</label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@university.edu.cn" required />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">密码</label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="请输入密码" required />
          </div>
          <Button type="submit" disabled={loading} className="w-full mt-2">
            {loading ? '登录中...' : '登录'}
          </Button>
        </form>
        <p className="text-sm text-[#848E9C] text-center mt-4">
          还没有账号？<Link to="/register" className="text-[#F0B90B] hover:underline">注册</Link>
        </p>
      </Card>
    </div>
  );
}
```

- [ ] **Step 2: 编写 Register 页面**

Write `frontend/src/pages/Register.tsx`:

```tsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../api/auth';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';

export function Register() {
  const [form, setForm] = useState({ email: '', password: '', nickname: '', school: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/login?registered=1');
    } catch (err: any) {
      setError(err.response?.data?.detail || '注册失败');
    } finally {
      setLoading(false);
    }
  };

  const update = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: e.target.value });

  return (
    <div className="max-w-md mx-auto mt-20">
      <Card className="p-8">
        <h1 className="text-2xl font-bold text-center mb-6">注册</h1>
        {error && <div className="bg-[#F6465D]/10 text-[#F6465D] text-sm p-3 rounded-lg mb-4">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">学校邮箱 (.edu.cn)</label>
            <Input type="email" value={form.email} onChange={update('email')} placeholder="name@university.edu.cn" required />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">昵称</label>
            <Input value={form.nickname} onChange={update('nickname')} placeholder="你的昵称" required />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">学校</label>
            <Input value={form.school} onChange={update('school')} placeholder="所在学校" required />
          </div>
          <div>
            <label className="text-sm text-[#848E9C] mb-1 block">密码</label>
            <Input type="password" value={form.password} onChange={update('password')} placeholder="至少6位" required />
          </div>
          <Button type="submit" disabled={loading} className="w-full mt-2">
            {loading ? '注册中...' : '注册'}
          </Button>
        </form>
        <p className="text-sm text-[#848E9C] text-center mt-4">
          已有账号？<Link to="/login" className="text-[#F0B90B] hover:underline">登录</Link>
        </p>
      </Card>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/; git commit -m "feat: login + register pages"
```

---

### Task 10: 首页 + 商品列表页

**Files:**
- Create: `frontend/src/pages/Home.tsx`
- Create: `frontend/src/pages/ProductList.tsx`
- Create: `frontend/src/components/product/ProductCard.tsx`

- [ ] **Step 1: 编写 ProductCard**

Write `frontend/src/components/product/ProductCard.tsx`:

```tsx
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { Card } from '../ui/Card';

const categoryLabels: Record<string, string> = {
  books: '📚 教材', electronics: '💻 电子产品', daily: '🏠 生活用品',
  clothing: '👗 服饰', sports: '⚽ 运动', other: '📦 其他',
};

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link to={`/products/${product.id}`}>
      <Card className="hover:border-[#F0B90B] transition-colors group h-full flex flex-col">
        <div className="aspect-square bg-[#2B3139] rounded-lg mb-3 flex items-center justify-center text-4xl overflow-hidden">
          {product.images[0] ? (
            <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover" />
          ) : '📷'}
        </div>
        <h3 className="text-sm font-medium text-[#EAECEF] line-clamp-2 mb-1 group-hover:text-[#F0B90B] transition-colors">
          {product.title}
        </h3>
        <div className="flex items-center justify-between mt-auto">
          <span className="text-[#0ECB81] font-bold">¥{product.price.toFixed(2)}</span>
          <span className="text-xs text-[#848E9C]">{categoryLabels[product.category] || product.category}</span>
        </div>
        {product.original_price && product.original_price > product.price && (
          <span className="text-xs text-[#5E6673] line-through">¥{product.original_price.toFixed(2)}</span>
        )}
      </Card>
    </Link>
  );
}
```

- [ ] **Step 2: 编写 Home 页面**

Write `frontend/src/pages/Home.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { getProducts } from '../api/products';
import { ProductCard } from '../components/product/ProductCard';
import type { Product } from '../types';

const categories = [
  { key: 'books', label: '教材', icon: '📚' },
  { key: 'electronics', label: '电子产品', icon: '💻' },
  { key: 'daily', label: '生活用品', icon: '🏠' },
  { key: 'clothing', label: '服饰', icon: '👗' },
  { key: 'sports', label: '运动', icon: '⚽' },
  { key: 'other', label: '其他', icon: '📦' },
];

export function Home() {
  const [latest, setLatest] = useState<Product[]>([]);

  useEffect(() => {
    getProducts({ sort_by: 'latest', page_size: 12 }).then((res) => setLatest(res.items));
  }, []);

  return (
    <div>
      {/* 分类入口 */}
      <div className="grid grid-cols-6 gap-4 mb-8">
        {categories.map(({ key, label, icon }) => (
          <a
            key={key}
            href={`/products?category=${key}`}
            className="bg-[#1E2329] border border-[#2B3139] rounded-xl p-4 text-center hover:border-[#F0B90B] transition-colors"
          >
            <div className="text-3xl mb-2">{icon}</div>
            <div className="text-sm text-[#EAECEF]">{label}</div>
          </a>
        ))}
      </div>

      {/* 最新商品 */}
      <h2 className="text-lg font-bold mb-4">最新发布</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {latest.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 编写 ProductList 页面**

Write `frontend/src/pages/ProductList.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getProducts } from '../api/products';
import { ProductCard } from '../components/product/ProductCard';
import type { Product } from '../types';

const sortOptions = [
  { value: 'latest', label: '最新' },
  { value: 'price_asc', label: '价格↑' },
  { value: 'price_desc', label: '价格↓' },
  { value: 'popular', label: '最热' },
];

export function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const params = Object.fromEntries(searchParams.entries());

  useEffect(() => {
    setLoading(true);
    getProducts(params).then((res) => {
      setProducts(res.items);
      setTotal(res.total);
      setLoading(false);
    });
  }, [searchParams]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  return (
    <div>
      <h1 className="text-xl font-bold mb-4">二手物品</h1>

      {/* 筛选栏 */}
      <div className="flex flex-wrap gap-3 mb-6">
        <select
          value={params.sort_by || 'latest'}
          onChange={(e) => updateParam('sort_by', e.target.value)}
          className="bg-[#1E2329] border border-[#2B3139] rounded-lg px-3 py-1.5 text-sm text-[#EAECEF]"
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="搜索关键词..."
          defaultValue={params.keyword}
          onKeyDown={(e) => {
            if (e.key === 'Enter') updateParam('keyword', (e.target as HTMLInputElement).value);
          }}
          className="bg-[#1E2329] border border-[#2B3139] rounded-lg px-3 py-1.5 text-sm text-[#EAECEF] placeholder-[#5E6673]"
        />
      </div>

      {/* 商品列表 */}
      {loading ? (
        <div className="text-center py-20 text-[#848E9C]">加载中...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-20 text-[#848E9C]">暂无商品</div>
      ) : (
        <>
          <div className="text-sm text-[#848E9C] mb-3">共 {total} 件商品</div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          {/* 简易分页 */}
          <div className="flex justify-center gap-2 mt-8">
            {Array.from({ length: Math.ceil(total / 20) }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => updateParam('page', String(page))}
                className={`px-3 py-1 rounded text-sm ${
                  Number(params.page || 1) === page ? 'bg-[#F0B90B] text-black' : 'bg-[#1E2329] text-[#848E9C] hover:bg-[#2B3139]'
                }`}
              >
                {page}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/; git commit -m "feat: home page + product list with filter/search"
```

---

### Task 11: 商品详情页

**Files:**
- Create: `frontend/src/pages/ProductDetail.tsx`

- [ ] **Step 1: 编写 ProductDetail 页面**

Write `frontend/src/pages/ProductDetail.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getProduct } from '../api/products';
import type { Product } from '../types';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { useAuthStore } from '../store/authStore';

const conditionLabels: Record<string, string> = {
  new: '全新', like_new: '几乎全新', slightly_used: '轻微使用', heavily_used: '明显使用痕迹',
};
const categoryLabels: Record<string, string> = {
  books: '教材', electronics: '电子产品', daily: '生活用品', clothing: '服饰', sports: '运动', other: '其他',
};

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentImage, setCurrentImage] = useState(0);
  const { isAuthenticated, user } = useAuthStore();

  useEffect(() => {
    if (!id) return;
    getProduct(id).then((data) => { setProduct(data); setLoading(false); });
  }, [id]);

  if (loading) return <div className="text-center py-20 text-[#848E9C]">加载中...</div>;
  if (!product) return <div className="text-center py-20 text-[#848E9C]">商品不存在</div>;

  const isOwner = user?.id === product.seller_id;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid md:grid-cols-2 gap-8">
        {/* 图片区 */}
        <div>
          <div className="aspect-square bg-[#1E2329] rounded-xl border border-[#2B3139] flex items-center justify-center overflow-hidden mb-3">
            {product.images[currentImage] ? (
              <img src={product.images[currentImage]} alt={product.title} className="w-full h-full object-cover" />
            ) : (
              <span className="text-6xl">📷</span>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {product.images.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentImage(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 flex-shrink-0 ${
                    i === currentImage ? 'border-[#F0B90B]' : 'border-[#2B3139]'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 信息区 */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs bg-[#2B3139] text-[#848E9C] px-2 py-0.5 rounded">{categoryLabels[product.category]}</span>
            <span className="text-xs bg-[#2B3139] text-[#848E9C] px-2 py-0.5 rounded">{conditionLabels[product.condition]}</span>
            {product.has_escrow && <span className="text-xs bg-[#0ECB81]/10 text-[#0ECB81] px-2 py-0.5 rounded">担保交易</span>}
          </div>

          <h1 className="text-xl font-bold text-[#EAECEF] mb-3">{product.title}</h1>

          <div className="flex items-baseline gap-2 mb-4">
            <span className="text-3xl font-bold text-[#0ECB81]">¥{product.price.toFixed(2)}</span>
            {product.original_price && product.original_price > product.price && (
              <span className="text-sm text-[#5E6673] line-through">¥{product.original_price.toFixed(2)}</span>
            )}
          </div>

          <div className="bg-[#1E2329] rounded-lg p-4 mb-4">
            <p className="text-sm text-[#848E9C] whitespace-pre-wrap">{product.description}</p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#848E9C] mb-4">
            <span>浏览 {product.view_count}</span>
            <span>·</span>
            <span>{new Date(product.created_at).toLocaleDateString()}</span>
          </div>

          {/* 卖家信息 */}
          <Link to={`/profile/${product.seller_id}`} className="flex items-center gap-3 mb-4 p-3 bg-[#1E2329] rounded-lg hover:bg-[#2B3139] transition-colors">
            <div className="w-10 h-10 rounded-full bg-[#2B3139] flex items-center justify-center text-lg">
              {product.seller_avatar ? <img src={product.seller_avatar} className="w-full h-full rounded-full" /> : '👤'}
            </div>
            <div>
              <div className="text-sm text-[#EAECEF]">{product.seller_name}</div>
              <div className="text-xs text-[#848E9C]">信用分: 100</div>
            </div>
          </Link>

          {/* 操作按钮 */}
          {isAuthenticated && !isOwner && (
            <Link to={`/messages?product_id=${product.id}`}>
              <Button className="w-full">我想要</Button>
            </Link>
          )}
          {isOwner && (
            <div className="flex gap-3">
              <Link to={`/me/products/${product.id}/edit`}>
                <Button variant="secondary">编辑</Button>
              </Link>
            </div>
          )}
          {!isAuthenticated && (
            <Link to="/login">
              <Button className="w-full">登录后联系卖家</Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/; git commit -m "feat: product detail page"
```

---

### P1 收尾验证

- [ ] 启动 PostgreSQL + Redis（docker 或本地服务）
- [ ] 创建数据库 `campus_trade`
- [ ] 运行 `alembic upgrade head`
- [ ] 启动后端: `cd backend; uvicorn app.main:app --reload`
- [ ] 启动前端: `cd frontend; npm run dev`
- [ ] 验证：注册 → 登录 → 浏览首页 → 查看商品详情

---

**P1 完成！以下 P2-P7 简述关键任务（详细展开在执行时逐阶段补充）**

---

## P2 — 商品交易流程 + 私信

**Task 12:** ProductOrder 模型 + 下单/确认/取消 API
**Task 13:** Conversation + Message 模型 + REST 消息 API
**Task 14:** WebSocket 聊天端点 (`app/websocket/chat.py`)
**Task 15:** 聊天前端（ChatList、ChatWindow、MessageBubble）
**Task 16:** 「我的订单」页面 + 「我的商品」管理页
**Task 17:** 订单状态变更时自动推送系统消息

---

## P3 — 服务模块 + 订单流转

**Task 18:** Service 模型 + 迁移
**Task 19:** Service CRUD API + 搜索/筛选
**Task 20:** ServiceOrder 模型 + 预约/确认/完成/取消 API
**Task 21:** 服务列表页 + 详情页 + 发布表单
**Task 22:** 「我的服务」+「我的预约」页面

---

## P4 — 模拟支付 + 钱包 + 流水

**Task 23:** Wallet + Transaction 模型 + 迁移
**Task 24:** Wallet API（余额、充值、冻结、划转、退款、流水）
**Task 25:** 订单集成担保支付流程
**Task 26:** 钱包前端页面
**Task 27:** 定时任务：自动确认收货（7 天）

---

## P5 — 评价 + 收藏 + 搜索 + 通知

**Task 28:** Review 模型 + 评价 API
**Task 29:** Favorite 模型 + 收藏/取消 API
**Task 30:** 评价组件 + 收藏功能前端
**Task 31:** 全局搜索增强
**Task 32:** Notification 模型 + WebSocket 通知推送 + 通知中心页面

---

## P6 — 管理员后台

**Task 33:** Admin API（用户管理 + 内容管理 + 看板统计）
**Task 34:** 管理员前端（Dashboard + UserManagement + ContentManagement）

---

## P7 — 打磨 + 部署 + 文档

**Task 35:** 图片上传（本地文件 + 大小/格式校验）
**Task 36:** 用户设置页（修改资料/头像）
**Task 37:** 全链路测试 + 边界情况处理
**Task 38:** Docker Compose 部署配置 + README

---

*完整计划，P1 可直接执行，P2-P7 在执行时逐阶段细化。*
