import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.services.message import get_or_create_conversation, send_message, get_conversations, get_messages

router = APIRouter(prefix="/api/messages", tags=["messages"])


@router.post("/conversations")
async def create_conversation(
    product_id: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.email_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="请先验证邮箱")
    conv = await get_or_create_conversation(
        db, current_user.id, product_id=uuid.UUID(product_id) if product_id else None
    )
    return {"id": str(conv.id), "message": "对话已创建"}


@router.get("/conversations")
async def list_conversations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_conversations(db, current_user.id)


@router.get("/conversations/{conv_id}")
async def get_conversation_messages(
    conv_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_messages(db, uuid.UUID(conv_id), current_user.id)


@router.post("/conversations/{conv_id}")
async def send_message_api(
    conv_id: str,
    content: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.email_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="请先验证邮箱")
    msg = await send_message(db, uuid.UUID(conv_id), current_user.id, content.get("content", ""))
    return {"id": str(msg.id), "message": "发送成功"}
