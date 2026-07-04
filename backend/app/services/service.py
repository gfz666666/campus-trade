import json
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from app.models.service import Service
from app.models.user import User
from app.schemas.service import ServiceCreate
from fastapi import HTTPException, status


def _service_to_dict(service: Service, provider_name: str = "", provider_avatar: str | None = None) -> dict:
    return {
        "id": str(service.id),
        "provider_id": str(service.provider_id),
        "provider_name": provider_name,
        "provider_avatar": provider_avatar,
        "category": service.category,
        "title": service.title,
        "description": service.description,
        "price_type": service.price_type,
        "price": service.price / 100.0 if service.price else None,
        "available_hours": service.available_hours,
        "trade_methods": json.loads(service.trade_methods) if isinstance(service.trade_methods, str) else [],
        "has_escrow": service.has_escrow,
        "status": service.status,
        "view_count": service.view_count,
        "created_at": service.created_at.isoformat() if service.created_at else "",
    }


async def create_service(db: AsyncSession, provider_id: uuid.UUID, data: ServiceCreate) -> Service:
    service = Service(
        provider_id=provider_id,
        category=data.category,
        title=data.title,
        description=data.description,
        price_type=data.price_type,
        price=int(data.price * 100) if data.price is not None else None,
        available_hours=data.available_hours,
        trade_methods=json.dumps(data.trade_methods),
        has_escrow=data.has_escrow,
    )
    db.add(service)
    await db.flush()
    await db.refresh(service)
    return service


async def get_service_detail(db: AsyncSession, service_id: uuid.UUID) -> dict:
    result = await db.execute(
        select(Service, User.nickname, User.avatar)
        .join(User, Service.provider_id == User.id)
        .where(Service.id == service_id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="服务不存在")
    service, nickname, avatar = row
    service.view_count += 1
    await db.flush()
    return _service_to_dict(service, nickname, avatar)


async def list_services(
    db: AsyncSession,
    category: str | None = None,
    keyword: str | None = None,
    sort_by: str = "latest",
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[dict], int]:
    base_cond = (Service.status == "available", User.is_frozen == False)
    conditions = list(base_cond)
    if category:
        conditions.append(Service.category == category)
    if keyword:
        like = f"%{keyword}%"
        conditions.append(or_(Service.title.ilike(like), Service.description.ilike(like)))

    count_stmt = select(func.count(Service.id)).select_from(Service).join(User, Service.provider_id == User.id)
    count_stmt = count_stmt.where(*conditions)
    total = (await db.execute(count_stmt)).scalar() or 0

    stmt = (
        select(Service, User.nickname, User.avatar)
        .join(User, Service.provider_id == User.id)
        .where(*conditions)
    )
    sort_map = {
        "latest": Service.created_at.desc(),
        "popular": Service.view_count.desc(),
    }
    stmt = stmt.order_by(sort_map.get(sort_by, Service.created_at.desc()))
    stmt = stmt.offset((page - 1) * page_size).limit(page_size)

    rows = (await db.execute(stmt)).all()
    items = [_service_to_dict(s, n, a) for s, n, a in rows]
    return items, total


async def update_service(
    db: AsyncSession, service_id: uuid.UUID, user_id: uuid.UUID, data: dict
) -> Service:
    result = await db.execute(select(Service).where(Service.id == service_id))
    service = result.scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="服务不存在")
    if str(service.provider_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")

    for field, value in data.items():
        if value is None:
            continue
        if field == "price":
            setattr(service, field, int(value * 100) if value is not None else None)
        elif field == "trade_methods":
            setattr(service, field, json.dumps(value))
        elif field in ("title", "description", "category", "price_type", "available_hours", "status", "has_escrow"):
            setattr(service, field, value)
    await db.flush()
    await db.refresh(service)
    return service


async def delete_service(db: AsyncSession, service_id: uuid.UUID, user_id: uuid.UUID) -> None:
    result = await db.execute(select(Service).where(Service.id == service_id))
    service = result.scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="服务不存在")
    if str(service.provider_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    await db.delete(service)
    await db.flush()


# ============ Service Order ============

async def create_service_order(
    db: AsyncSession, buyer_id: uuid.UUID, service_id: uuid.UUID, has_escrow: bool = False
) -> "ServiceOrder":
    from app.models.service import ServiceOrder
    
    service = (await db.execute(select(Service).where(Service.id == service_id))).scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="服务不存在")
    if service.status != "available":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="服务不可预约")
    if str(service.provider_id) == str(buyer_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="不能预约自己的服务")

    order = ServiceOrder(
        service_id=service_id,
        buyer_id=buyer_id,
        seller_id=service.provider_id,
        has_escrow=has_escrow,
        status="pending",
    )
    db.add(order)
    service.status = "reserved"
    await db.flush()
    await db.refresh(order)
    return order


async def confirm_service_order(db: AsyncSession, order_id: uuid.UUID, seller_id: uuid.UUID) -> "ServiceOrder":
    from app.models.service import ServiceOrder
    
    order = (await db.execute(select(ServiceOrder).where(ServiceOrder.id == order_id))).scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="订单不存在")
    if str(order.seller_id) != str(seller_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    if order.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="订单状态不允许")
    order.status = "accepted"
    await db.flush()
    await db.refresh(order)
    return order


async def start_service_order(db: AsyncSession, order_id: uuid.UUID, seller_id: uuid.UUID) -> "ServiceOrder":
    from app.models.service import ServiceOrder
    
    order = (await db.execute(select(ServiceOrder).where(ServiceOrder.id == order_id))).scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="订单不存在")
    if str(order.seller_id) != str(seller_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    if order.status != "accepted":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="订单状态不允许")
    order.status = "in_progress"
    await db.flush()
    await db.refresh(order)
    return order


async def complete_service_order(db: AsyncSession, order_id: uuid.UUID, buyer_id: uuid.UUID) -> "ServiceOrder":
    from app.models.service import ServiceOrder
    
    order = (await db.execute(select(ServiceOrder).where(ServiceOrder.id == order_id))).scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="订单不存在")
    if str(order.buyer_id) != str(buyer_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    if order.status not in ("accepted", "in_progress"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="订单状态不允许")
    order.status = "completed"
    # 服务回到在售
    service = (await db.execute(select(Service).where(Service.id == order.service_id))).scalar_one()
    service.status = "available"
    await db.flush()
    await db.refresh(order)
    return order


async def cancel_service_order(db: AsyncSession, order_id: uuid.UUID, user_id: uuid.UUID) -> "ServiceOrder":
    from app.models.service import ServiceOrder
    
    order = (await db.execute(select(ServiceOrder).where(ServiceOrder.id == order_id))).scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="订单不存在")
    if str(order.buyer_id) != str(user_id) and str(order.seller_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    if order.status not in ("pending", "accepted", "in_progress"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="订单状态不允许取消")
    order.status = "cancelled"
    service = (await db.execute(select(Service).where(Service.id == order.service_id))).scalar_one()
    service.status = "available"
    await db.flush()
    await db.refresh(order)
    return order


async def get_user_service_orders(db: AsyncSession, user_id: uuid.UUID, role: str = "buyer") -> list[dict]:
    from app.models.service import ServiceOrder
    
    cond = ServiceOrder.buyer_id == user_id if role == "buyer" else ServiceOrder.seller_id == user_id
    result = await db.execute(
        select(ServiceOrder, Service.title)
        .join(Service, ServiceOrder.service_id == Service.id)
        .where(cond)
        .order_by(ServiceOrder.created_at.desc())
        .limit(50)
    )
    orders = []
    for order, title in result.all():
        orders.append({
            "id": str(order.id),
            "service_id": str(order.service_id),
            "service_title": title,
            "buyer_id": str(order.buyer_id),
            "seller_id": str(order.seller_id),
            "status": order.status,
            "has_escrow": order.has_escrow,
            "created_at": order.created_at.isoformat() if order.created_at else None,
            "updated_at": order.updated_at.isoformat() if order.updated_at else None,
        })
    return orders
