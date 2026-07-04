import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.favorite import Favorite
from app.models.product import Product
from app.models.service import Service
from app.models.user import User
from fastapi import HTTPException, status


async def toggle_favorite(
    db: AsyncSession, user_id: uuid.UUID, target_type: str, target_id: str
) -> dict:
    existing = (
        await db.execute(
            select(Favorite).where(
                Favorite.user_id == user_id,
                Favorite.target_type == target_type,
                Favorite.target_id == target_id,
            )
        )
    ).scalar_one_or_none()

    if existing:
        await db.delete(existing)
        await db.flush()
        return {"favorited": False, "message": "已取消收藏"}
    else:
        fav = Favorite(user_id=user_id, target_type=target_type, target_id=target_id)
        db.add(fav)
        await db.flush()
        return {"favorited": True, "message": "已收藏"}


async def get_user_favorites(
    db: AsyncSession, user_id: uuid.UUID, target_type: str | None = None, limit: int = 50
) -> list[dict]:
    cond = [Favorite.user_id == user_id]
    if target_type:
        cond.append(Favorite.target_type == target_type)

    result = await db.execute(
        select(Favorite).where(*cond).order_by(Favorite.created_at.desc()).limit(limit)
    )
    favs = result.scalars().all()

    items = []
    for fav in favs:
        item = {
            "id": str(fav.id),
            "target_type": fav.target_type,
            "target_id": fav.target_id,
            "created_at": fav.created_at.isoformat() if fav.created_at else None,
        }
        # 获取目标信息
        if fav.target_type == "product":
            p = (await db.execute(select(Product).where(Product.id == fav.target_id))).scalar_one_or_none()
            if p:
                item["title"] = p.title
                item["price"] = p.price / 100.0
                item["status"] = p.status
                item["image"] = (__import__("json").loads(p.images)[0] if p.images else None)
        elif fav.target_type == "service":
            s = (await db.execute(select(Service).where(Service.id == fav.target_id))).scalar_one_or_none()
            if s:
                item["title"] = s.title
                item["price"] = s.price / 100.0 if s.price else None
                item["status"] = s.status

        items.append(item)
    return items


async def check_favorite(
    db: AsyncSession, user_id: uuid.UUID, target_type: str, target_id: str
) -> bool:
    result = await db.execute(
        select(Favorite).where(
            Favorite.user_id == user_id,
            Favorite.target_type == target_type,
            Favorite.target_id == target_id,
        )
    )
    return result.scalar_one_or_none() is not None
