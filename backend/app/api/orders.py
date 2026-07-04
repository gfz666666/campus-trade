import uuid
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.order import OrderCreate
from app.services.order import create_order, seller_confirm_order, buyer_complete_order, cancel_order, get_user_orders

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.post("")
async def create_order_api(
    data: OrderCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.email_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="请先验证邮箱")
    order = await create_order(db, current_user.id, uuid.UUID(data.product_id), data.has_escrow)
    return {"id": str(order.id), "status": order.status, "message": "下单成功"}


@router.post("/{order_id}/confirm")
async def confirm_order_api(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = await seller_confirm_order(db, uuid.UUID(order_id), current_user.id)
    return {"id": str(order.id), "status": order.status, "message": "已确认订单"}


@router.post("/{order_id}/complete")
async def complete_order_api(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = await buyer_complete_order(db, uuid.UUID(order_id), current_user.id)
    return {"id": str(order.id), "status": order.status, "message": "交易完成"}


@router.post("/{order_id}/cancel")
async def cancel_order_api(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = await cancel_order(db, uuid.UUID(order_id), current_user.id)
    return {"id": str(order.id), "status": order.status, "message": "订单已取消"}


@router.get("")
async def list_my_orders(
    role: str = Query("buyer", regex="^(buyer|seller)$"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_user_orders(db, current_user.id, role)
