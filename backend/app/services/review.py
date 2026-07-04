import json
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.review import Review
from app.models.user import User
from app.models.order import ProductOrder
from app.models.service import ServiceOrder
from fastapi import HTTPException, status


async def create_review(
    db: AsyncSession, reviewer_id: uuid.UUID, data: dict
) -> Review:
    # 验证订单存在且已完成
    order_type = data["order_type"]
    order_id = data["order_id"]
    
    if order_type == "product":
        order = (await db.execute(select(ProductOrder).where(ProductOrder.id == order_id))).scalar_one_or_none()
    else:
        order = (await db.execute(select(ServiceOrder).where(ServiceOrder.id == order_id))).scalar_one_or_none()
    
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="订单不存在")
    if order.status != "completed":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="订单未完成，不能评价")
    if str(order.buyer_id) != str(reviewer_id) and str(order.seller_id) != str(reviewer_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权评价")

    # 确定被评价者
    reviewee_id = order.seller_id if str(order.buyer_id) == str(reviewer_id) else order.buyer_id

    # 检查是否已评价
    existing = (
        await db.execute(
            select(Review).where(
                Review.reviewer_id == reviewer_id,
                Review.order_id == order_id,
                Review.order_type == order_type,
            )
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="已评价过此订单")

    review = Review(
        reviewer_id=reviewer_id,
        reviewee_id=reviewee_id,
        order_type=order_type,
        order_id=order_id,
        rating=data.get("rating", 5),
        tags=json.dumps(data.get("tags", [])),
        content=data.get("content", ""),
    )
    db.add(review)
    
    # 更新信用分
    user_result = await db.execute(select(User).where(User.id == reviewee_id))
    reviewee = user_result.scalar_one_or_none()
    if reviewee:
        if data["rating"] >= 4:
            reviewee.credit_score = min(200, reviewee.credit_score + 2)
        else:
            reviewee.credit_score = max(0, reviewee.credit_score - 5)
        reviewee.credit_score = min(200, reviewee.credit_score + 1)  # 交易完成 +1

    await db.flush()
    await db.refresh(review)
    return review


async def get_user_reviews(db: AsyncSession, user_id: uuid.UUID) -> dict:
    result = await db.execute(
        select(Review, User.nickname)
        .join(User, Review.reviewer_id == User.id)
        .where(Review.reviewee_id == user_id)
        .order_by(Review.created_at.desc())
        .limit(50)
    )
    reviews = []
    total_rating = 0
    for review, nickname in result.all():
        reviews.append({
            "id": str(review.id),
            "reviewer_name": nickname,
            "rating": review.rating,
            "tags": json.loads(review.tags) if isinstance(review.tags, str) else [],
            "content": review.content,
            "created_at": review.created_at.isoformat() if review.created_at else None,
        })
        total_rating += review.rating

    avg_rating = total_rating / len(reviews) if reviews else 0
    return {"reviews": reviews, "avg_rating": round(avg_rating, 1), "count": len(reviews)}
