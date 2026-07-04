import uuid
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.service import ServiceCreate, ServiceUpdate
from app.services.service import (
    create_service, get_service_detail, list_services, update_service, delete_service,
)

router = APIRouter(prefix="/api/services", tags=["services"])


@router.get("")
async def list_services_api(
    category: str | None = Query(None),
    keyword: str | None = Query(None),
    sort_by: str = Query("latest"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    items, total = await list_services(
        db, category=category, keyword=keyword, sort_by=sort_by, page=page, page_size=page_size,
    )
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.post("")
async def create_service_api(
    data: ServiceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.email_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="请先验证邮箱")
    service = await create_service(db, current_user.id, data)
    return {"id": str(service.id), "message": "发布成功"}


@router.get("/{service_id}")
async def get_service_detail_api(service_id: str, db: AsyncSession = Depends(get_db)):
    return await get_service_detail(db, uuid.UUID(service_id))


@router.put("/{service_id}")
async def update_service_api(
    service_id: str,
    data: ServiceUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    service = await update_service(db, uuid.UUID(service_id), current_user.id, data.model_dump(exclude_none=True))
    return {"id": str(service.id), "message": "更新成功"}


@router.delete("/{service_id}")
async def delete_service_api(
    service_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await delete_service(db, uuid.UUID(service_id), current_user.id)
    return {"message": "删除成功"}
