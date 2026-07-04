import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.notification import Notification
from app.websocket.chat import active_connections


async def create_notification(
    db: AsyncSession, user_id: uuid.UUID, type_: str, content: str, link: str = ""
) -> Notification:
    notif = Notification(user_id=user_id, type=type_, content=content, link=link)
    db.add(notif)
    await db.flush()
    await db.refresh(notif)

    # WebSocket 推送
    ws = active_connections.get(str(user_id))
    if ws:
        import asyncio
        try:
            await ws.send_json({
                "type": "notification",
                "data": {
                    "id": str(notif.id),
                    "type": type_,
                    "content": content,
                    "link": link,
                    "created_at": notif.created_at.isoformat() if notif.created_at else None,
                },
            })
        except Exception:
            pass

    return notif


async def get_notifications(
    db: AsyncSession, user_id: uuid.UUID, limit: int = 50, unread_only: bool = False
) -> list[dict]:
    query = select(Notification).where(Notification.user_id == user_id)
    if unread_only:
        query = query.where(Notification.is_read == False)
    query = query.order_by(Notification.created_at.desc()).limit(limit)
    result = await db.execute(query)
    return [
        {
            "id": str(n.id),
            "type": n.type,
            "content": n.content,
            "link": n.link,
            "is_read": n.is_read,
            "created_at": n.created_at.isoformat() if n.created_at else None,
        }
        for n in result.scalars().all()
    ]


async def mark_read(db: AsyncSession, user_id: uuid.UUID, notif_id: uuid.UUID | None = None) -> int:
    query = select(Notification).where(Notification.user_id == user_id)
    if notif_id:
        query = query.where(Notification.id == notif_id)
    else:
        query = query.where(Notification.is_read == False)
    result = await db.execute(query)
    notifs = result.scalars().all()
    count = 0
    for n in notifs:
        n.is_read = True
        count += 1
    await db.flush()
    return count


async def get_unread_count(db: AsyncSession, user_id: uuid.UUID) -> int:
    result = await db.execute(
        select(func.count(Notification.id)).where(
            Notification.user_id == user_id, Notification.is_read == False
        )
    )
    return result.scalar() or 0
