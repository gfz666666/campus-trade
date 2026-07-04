import uuid
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.order import ProductOrder
from app.models.service import ServiceOrder
from app.models.product import Product
from app.models.service import Service as ServiceModel
from app.config import get_settings

router = APIRouter(prefix="/api/system", tags=["system"])


@router.post("/auto-confirm")
async def auto_confirm_completed(db: AsyncSession = Depends(get_db)):
    """自动确认收货：将超过 N 天的已确认订单标记为完成（管理员调用或定时任务）"""
    settings = get_settings()
    cutoff = datetime.now(timezone.utc) - timedelta(days=settings.AUTO_CONFIRM_DAYS)

    # 处理商品订单
    orders = (
        await db.execute(
            select(ProductOrder).where(
                ProductOrder.status == "accepted",
                ProductOrder.updated_at < cutoff,
            )
        )
    ).scalars().all()

    results = []
    for order in orders:
        order.status = "completed"
        product = (await db.execute(select(Product).where(Product.id == order.product_id))).scalar_one()
        product.status = "sold"
        results.append(f"product_order:{order.id}")

    # 处理服务订单
    srv_orders = (
        await db.execute(
            select(ServiceOrder).where(
                ServiceOrder.status.in_(["accepted", "in_progress"]),
                ServiceOrder.updated_at < cutoff,
            )
        )
    ).scalars().all()
    for order in srv_orders:
        order.status = "completed"
        service = (await db.execute(select(ServiceModel).where(ServiceModel.id == order.service_id))).scalar_one()
        service.status = "available"
        results.append(f"service_order:{order.id}")

    await db.flush()
    return {"confirmed": len(results), "orders": results}
