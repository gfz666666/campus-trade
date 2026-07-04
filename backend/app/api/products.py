import uuid
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.product import ProductCreate, ProductUpdate
from app.services.product import create_product, get_product_detail, list_products, update_product, delete_product

router = APIRouter(prefix="/api/products", tags=["products"])


@router.get("")
async def list_products_api(
    category: str | None = Query(None),
    keyword: str | None = Query(None),
    min_price: float | None = Query(None),
    max_price: float | None = Query(None),
    condition: str | None = Query(None),
    sort_by: str = Query("latest"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    items, total = await list_products(
        db, category=category, keyword=keyword, min_price=min_price,
        max_price=max_price, condition=condition, sort_by=sort_by,
        page=page, page_size=page_size,
    )
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.post("")
async def create_product_api(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not current_user.email_verified:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="请先验证邮箱")
    product = await create_product(db, current_user.id, data)
    return {"id": str(product.id), "message": "发布成功"}


@router.get("/{product_id}")
async def get_product_detail_api(product_id: str, db: AsyncSession = Depends(get_db)):
    return await get_product_detail(db, uuid.UUID(product_id))


@router.put("/{product_id}")
async def update_product_api(
    product_id: str,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    product = await update_product(db, uuid.UUID(product_id), current_user.id, data.model_dump(exclude_none=True))
    return {"id": str(product.id), "message": "更新成功"}


@router.delete("/{product_id}")
async def delete_product_api(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await delete_product(db, uuid.UUID(product_id), current_user.id)
    return {"message": "删除成功"}
