from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.review import ReviewCreate
from app.services.review import create_review, get_user_reviews

router = APIRouter(prefix="/api/reviews", tags=["reviews"])


@router.post("")
async def create_review_api(
    data: ReviewCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    review = await create_review(db, current_user.id, data.model_dump())
    return {"id": str(review.id), "message": "评价成功"}


@router.get("/user/{user_id}")
async def get_reviews_api(user_id: str, db: AsyncSession = Depends(get_db)):
    import uuid
    return await get_user_reviews(db, uuid.UUID(user_id))
