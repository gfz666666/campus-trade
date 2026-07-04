import uuid
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.services.service import (
    create_service_order, confirm_service_order, start_service_order,
    complete_service_order, cancel_service_order, get_user_service_orders,
)

router = APIRouter(prefix="/api/service-orders", tags=["service-orders"])


@router.post("")
async def create_order_api(
    service_id: str,
    has_escrow: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.email_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="请先验证邮箱")
    order = await create_service_order(db, current_user.id, uuid.UUID(service_id), has_escrow)
    return {"id": str(order.id), "status": order.status, "message": "预约成功"}


@router.post("/{order_id}/confirm")
async def confirm_order_api(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = await confirm_service_order(db, uuid.UUID(order_id), current_user.id)
    return {"id": str(order.id), "status": order.status, "message": "已确认"}


@router.post("/{order_id}/start")
async def start_order_api(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = await start_service_order(db, uuid.UUID(order_id), current_user.id)
    return {"id": str(order.id), "status": order.status, "message": "服务进行中"}


@router.post("/{order_id}/complete")
async def complete_order_api(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = await complete_service_order(db, uuid.UUID(order_id), current_user.id)
    return {"id": str(order.id), "status": order.status, "message": "服务完成"}


@router.post("/{order_id}/cancel")
async def cancel_order_api(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = await cancel_service_order(db, uuid.UUID(order_id), current_user.id)
    return {"id": str(order.id), "status": order.status, "message": "已取消"}


@router.get("")
async def list_orders_api(
    role: str = Query("buyer"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_user_service_orders(db, current_user.id, role)
