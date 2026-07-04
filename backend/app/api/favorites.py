from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.services.favorite import toggle_favorite, get_user_favorites, check_favorite

router = APIRouter(prefix="/api/favorites", tags=["favorites"])


@router.post("/toggle")
async def toggle_favorite_api(
    target_type: str,
    target_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await toggle_favorite(db, current_user.id, target_type, target_id)


@router.get("")
async def list_favorites(
    target_type: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_user_favorites(db, current_user.id, target_type)


@router.get("/check")
async def check_favorite_api(
    target_type: str,
    target_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return {"favorited": await check_favorite(db, current_user.id, target_type, target_id)}
