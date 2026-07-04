import json
import uuid
from fastapi import WebSocket, WebSocketDisconnect, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import async_session
from app.utils.security import decode_token
from app.models.user import User
from app.models.message import Conversation
from app.services.message import send_message
from sqlalchemy import select

# 活跃连接: user_id -> WebSocket
active_connections: dict[str, WebSocket] = {}


async def handle_chat(websocket: WebSocket, token: str = Query(...)):
    # 验证 token
    payload = decode_token(token)
    if not payload or payload.get("type") != "access":
        await websocket.close(code=4001, reason="无效的 token")
        return

    user_id = payload.get("sub")

    # 验证用户存在
    async with async_session() as db:
        user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
        if not user:
            await websocket.close(code=4001, reason="用户不存在")
            return

    await websocket.accept()
    active_connections[user_id] = websocket

    try:
        while True:
            data = await websocket.receive_text()
            msg_data = json.loads(data)
            action = msg_data.get("action", "send")

            async with async_session() as db:
                if action == "send":
                    content = msg_data.get("content", "")
                    conv_id = msg_data.get("conversation_id", "")
                    if not conv_id or not content.strip():
                        await websocket.send_json({"error": "缺少参数"})
                        continue

                    msg = await send_message(db, uuid.UUID(conv_id), uuid.UUID(user_id), content)

                    # 查找对话和对方
                    conv = (await db.execute(
                        select(Conversation).where(Conversation.id == uuid.UUID(conv_id))
                    )).scalar_one_or_none()

                    if conv:
                        other_id = str(conv.buyer_id) if str(conv.seller_id) == user_id else str(conv.seller_id)
                        other_ws = active_connections.get(other_id)
                        if other_ws:
                            await other_ws.send_json({
                                "type": "message",
                                "conversation_id": conv_id,
                                "message": {
                                    "id": str(msg.id),
                                    "sender_id": user_id,
                                    "content": content,
                                    "is_system": False,
                                    "created_at": msg.created_at.isoformat() if msg.created_at else None,
                                },
                            })

                    await websocket.send_json({
                        "type": "sent",
                        "message_id": str(msg.id),
                    })

    except WebSocketDisconnect:
        pass
    finally:
        active_connections.pop(user_id, None)


def get_other_user_id(conv: Conversation, current_user_id: str) -> str:
    if str(conv.buyer_id) == current_user_id:
        return str(conv.seller_id)
    return str(conv.buyer_id)
