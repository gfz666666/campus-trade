import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, or_, and_
from app.models.message import Conversation, Message
from app.models.product import Product
from app.models.user import User
from fastapi import HTTPException, status


async def get_or_create_conversation(
    db: AsyncSession, buyer_id: uuid.UUID, product_id: uuid.UUID | None = None, service_id: uuid.UUID | None = None
) -> Conversation:
    # 获取商品卖家
    if product_id:
        product = (await db.execute(select(Product).where(Product.id == product_id))).scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
        seller_id = product.seller_id
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="目前仅支持商品私信")

    if str(seller_id) == str(buyer_id):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="不能和自己对话")

    # 查找已有对话
    existing = (
        await db.execute(
            select(Conversation).where(
                Conversation.buyer_id == buyer_id,
                Conversation.seller_id == seller_id,
                Conversation.product_id == product_id,
            )
        )
    ).scalar_one_or_none()

    if existing:
        return existing

    conv = Conversation(buyer_id=buyer_id, seller_id=seller_id, product_id=product_id)
    db.add(conv)
    await db.flush()
    await db.refresh(conv)
    return conv


async def send_message(
    db: AsyncSession, conversation_id: uuid.UUID, sender_id: uuid.UUID, content: str, is_system: bool = False
) -> Message:
    conv = (await db.execute(select(Conversation).where(Conversation.id == conversation_id))).scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="对话不存在")

    msg = Message(
        conversation_id=conversation_id,
        sender_id=sender_id,
        content=content,
        is_system=is_system,
    )
    db.add(msg)
    # 更新对话时间
    from datetime import datetime, timezone
    conv.updated_at = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(msg)
    return msg


async def get_conversations(db: AsyncSession, user_id: uuid.UUID) -> list[dict]:
    result = await db.execute(
        select(Conversation, User.nickname, User.avatar)
        .join(User, or_(
            and_(Conversation.seller_id == User.id, Conversation.buyer_id == user_id),
            and_(Conversation.buyer_id == User.id, Conversation.seller_id == user_id),
        ))
        .where(or_(Conversation.buyer_id == user_id, Conversation.seller_id == user_id))
        .order_by(Conversation.updated_at.desc())
    )
    rows = result.all()
    # 由于 join 条件复杂，需要去重
    seen = set()
    convs = []
    for conv, nickname, avatar in rows:
        if conv.id in seen:
            continue
        seen.add(conv.id)
        # 获取最后一条消息
        last_msg = (
            await db.execute(
                select(Message).where(Message.conversation_id == conv.id).order_by(Message.created_at.desc()).limit(1)
            )
        ).scalar_one_or_none()
        # 获取未读数
        unread = (
            await db.execute(
                select(Message).where(
                    Message.conversation_id == conv.id,
                    Message.sender_id != user_id,
                    Message.is_read == False,
                )
            )
        ).scalars().all()

        convs.append({
            "id": str(conv.id),
            "product_id": str(conv.product_id) if conv.product_id else None,
            "other_name": nickname,
            "other_avatar": avatar,
            "last_message": last_msg.content[:100] if last_msg else "",
            "last_time": last_msg.created_at.isoformat() if last_msg and last_msg.created_at else None,
            "unread_count": len(unread),
            "updated_at": conv.updated_at.isoformat() if conv.updated_at else None,
        })
    return convs


async def get_messages(db: AsyncSession, conversation_id: uuid.UUID, user_id: uuid.UUID) -> list[dict]:
    # 验证用户属于此对话
    conv = (await db.execute(select(Conversation).where(Conversation.id == conversation_id))).scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="对话不存在")
    if str(conv.buyer_id) != str(user_id) and str(conv.seller_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权查看")

    # 标记已读
    messages = (
        await db.execute(
            select(Message)
            .where(Message.conversation_id == conversation_id, Message.sender_id != user_id, Message.is_read == False)
        )
    ).scalars().all()
    for m in messages:
        m.is_read = True

    # 获取全部消息
    result = await db.execute(
        select(Message, User.nickname)
        .join(User, Message.sender_id == User.id)
        .where(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
        .limit(200)
    )
    return [
        {
            "id": str(msg.id),
            "sender_id": str(msg.sender_id),
            "sender_name": nickname,
            "content": msg.content,
            "is_system": msg.is_system,
            "is_mine": str(msg.sender_id) == str(user_id),
            "created_at": msg.created_at.isoformat() if msg.created_at else None,
        }
        for msg, nickname in result.all()
    ]
