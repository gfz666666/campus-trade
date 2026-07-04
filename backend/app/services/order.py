import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_
from app.models.order import ProductOrder
from app.models.product import Product
from app.models.user import User
from app.models.message import Conversation
from fastapi import HTTPException, status


async def _send_system_msg(
    db: AsyncSession, buyer_id: uuid.UUID, seller_id: uuid.UUID,
    product_id: uuid.UUID, text: str
):
    """在买卖双方对话中发送系统消息"""
    conv = (
        await db.execute(
            select(Conversation).where(
                Conversation.buyer_id == buyer_id,
                Conversation.seller_id == seller_id,
                Conversation.product_id == product_id,
            )
        )
    ).scalar_one_or_none()
    if not conv:
        return
    from app.services.message import send_message as send_msg
    await send_msg(db, conv.id, buyer_id, text, is_system=True)


def _order_to_dict(order: ProductOrder) -> dict:
    return {
        "id": str(order.id),
        "product_id": str(order.product_id),
        "buyer_id": str(order.buyer_id),
        "seller_id": str(order.seller_id),
        "status": order.status,
        "has_escrow": order.has_escrow,
        "created_at": order.created_at.isoformat() if order.created_at else None,
        "updated_at": order.updated_at.isoformat() if order.updated_at else None,
    }


async def create_order(
    db: AsyncSession, buyer_id: uuid.UUID, product_id: uuid.UUID, has_escrow: bool
) -> ProductOrder:
    product = (await db.execute(select(Product).where(Product.id == product_id))).scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    if product.status != "available":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="商品不在售")
    if str(product.seller_id) == str(buyer_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="不能购买自己的商品")

    existing = (
        await db.execute(
            select(ProductOrder).where(
                ProductOrder.product_id == product_id,
                ProductOrder.buyer_id == buyer_id,
                ProductOrder.status.in_(["pending", "accepted"]),
            )
        )
    ).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="已有待处理的订单")

    order = ProductOrder(
        product_id=product_id,
        buyer_id=buyer_id,
        seller_id=product.seller_id,
        has_escrow=has_escrow,
        status="pending",
    )
    db.add(order)
    product.status = "reserved"
    await db.flush()
    await db.refresh(order)

    # 担保支付：冻结买方余额
    if has_escrow:
        from app.services.wallet import freeze_for_order
        await freeze_for_order(db, buyer_id, "product_order", order.id, product.price / 100.0)

    await _send_system_msg(db, buyer_id, product.seller_id, product_id, "买家已下单，等待卖家确认")
    return order


async def seller_confirm_order(
    db: AsyncSession, order_id: uuid.UUID, seller_id: uuid.UUID
) -> ProductOrder:
    order = (await db.execute(select(ProductOrder).where(ProductOrder.id == order_id))).scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="订单不存在")
    if str(order.seller_id) != str(seller_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    if order.status != "pending":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="订单状态不允许此操作")
    order.status = "accepted"
    await db.flush()
    await db.refresh(order)
    await _send_system_msg(
        db, order.buyer_id, seller_id, order.product_id, "卖家已确认订单，请尽快完成交易"
    )
    return order


async def buyer_complete_order(
    db: AsyncSession, order_id: uuid.UUID, buyer_id: uuid.UUID
) -> ProductOrder:
    order = (await db.execute(select(ProductOrder).where(ProductOrder.id == order_id))).scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="订单不存在")
    if str(order.buyer_id) != str(buyer_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    if order.status != "accepted":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="订单状态不允许此操作")
    order.status = "completed"
    product = (await db.execute(select(Product).where(Product.id == order.product_id))).scalar_one()
    product.status = "sold"
    await db.flush()
    await db.refresh(order)

    # 担保支付：划转给卖家
    if order.has_escrow:
        from app.services.wallet import transfer_to_seller
        await transfer_to_seller(db, buyer_id, order.seller_id, "product_order", order.id, product.price / 100.0)

    await _send_system_msg(
        db, buyer_id, order.seller_id, order.product_id, "买家已确认收货，交易完成"
    )
    return order


async def cancel_order(
    db: AsyncSession, order_id: uuid.UUID, user_id: uuid.UUID
) -> ProductOrder:
    order = (await db.execute(select(ProductOrder).where(ProductOrder.id == order_id))).scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="订单不存在")
    if str(order.buyer_id) != str(user_id) and str(order.seller_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    if order.status not in ("pending", "accepted"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="订单状态不允许取消")
    
    # 担保支付：退款
    if order.has_escrow and order.status == "accepted":
        from app.services.wallet import refund_from_order
        product = (await db.execute(select(Product).where(Product.id == order.product_id))).scalar_one()
        await refund_from_order(db, order.buyer_id, "product_order", order.id, product.price / 100.0)

    order.status = "cancelled"
    product = (await db.execute(select(Product).where(Product.id == order.product_id))).scalar_one()
    product.status = "available"
    await db.flush()
    await db.refresh(order)
    await _send_system_msg(db, order.buyer_id, order.seller_id, order.product_id, "订单已取消")
    return order


async def get_user_orders(
    db: AsyncSession, user_id: uuid.UUID, role: str = "buyer"
) -> list[dict]:
    cond = ProductOrder.buyer_id == user_id if role == "buyer" else ProductOrder.seller_id == user_id
    result = await db.execute(
        select(ProductOrder, Product.title)
        .join(Product, ProductOrder.product_id == Product.id)
        .where(cond)
        .order_by(ProductOrder.created_at.desc())
        .limit(50)
    )
    orders = []
    for order, title in result.all():
        d = _order_to_dict(order)
        d["product_title"] = title
        orders.append(d)
    return orders
