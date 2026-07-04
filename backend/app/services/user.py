from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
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
        "role_tag": user.role_tag,
        "bio": user.bio,
        "credit_score": user.credit_score,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


async def update_user_profile(db: AsyncSession, user: User, data: dict) -> User:
    allowed_fields = {"nickname", "avatar", "school", "role_tag", "bio", "contact"}
    for field, value in data.items():
        if field in allowed_fields and value is not None:
            setattr(user, field, value)
    await db.flush()
    await db.refresh(user)
    return user
