from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.product import Product
from app.models.service import Service as ServiceModel
from app.models.order import ProductOrder

router = APIRouter(prefix="/api/admin", tags=["admin"])


async def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="需要管理员权限")
    return current_user


@router.get("/dashboard")
async def dashboard(db: AsyncSession = Depends(get_db), _admin: User = Depends(require_admin)):
    users = (await db.execute(select(func.count(User.id)))).scalar() or 0
    products = (await db.execute(select(func.count(Product.id)))).scalar() or 0
    available = (await db.execute(select(func.count(Product.id)).where(Product.status == "available"))).scalar() or 0
    services = (await db.execute(select(func.count(ServiceModel.id)))).scalar() or 0
    orders = (await db.execute(select(func.count(ProductOrder.id)))).scalar() or 0
    completed = (await db.execute(
        select(func.count(ProductOrder.id)).where(ProductOrder.status == "completed")
    )).scalar() or 0

    # 计算总交易额
    total_volume = 0
    completed_orders = (await db.execute(
        select(ProductOrder, Product.price).join(Product).where(ProductOrder.status == "completed")
    )).all()
    for order, price in completed_orders:
        total_volume += price

    return {
        "users": users,
        "products": products,
        "available_products": available,
        "services": services,
        "orders": orders,
        "completed_orders": completed,
        "total_volume": total_volume / 100.0,
    }


@router.get("/users")
async def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    result = await db.execute(
        select(User).order_by(User.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    )
    users = result.scalars().all()
    total = (await db.execute(select(func.count(User.id)))).scalar() or 0
    return {
        "items": [
            {
                "id": str(u.id),
                "email": u.email,
                "nickname": u.nickname,
                "school": u.school,
                "credit_score": u.credit_score,
                "email_verified": u.email_verified,
                "is_frozen": u.is_frozen,
                "is_admin": u.is_admin,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in users
        ],
        "total": total,
        "page": page,
    }


@router.post("/users/{user_id}/freeze")
async def toggle_freeze_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    import uuid
    user = (await db.execute(select(User).where(User.id == uuid.UUID(user_id)))).scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="用户不存在")
    user.is_frozen = not user.is_frozen
    await db.flush()
    return {"is_frozen": user.is_frozen, "message": "已冻结" if user.is_frozen else "已解冻"}


@router.get("/products")
async def list_all_products(
    page: int = Query(1, ge=1),
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    result = await db.execute(
        select(Product, User.nickname)
        .join(User).order_by(Product.created_at.desc())
        .offset((page - 1) * 20).limit(20)
    )
    return {
        "items": [
            {
                "id": str(p.id),
                "title": p.title,
                "seller_name": n,
                "status": p.status,
                "price": p.price / 100.0,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p, n in result.all()
        ],
    }


@router.delete("/products/{product_id}")
async def admin_delete_product(
    product_id: str,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    import uuid
    product = (await db.execute(select(Product).where(Product.id == uuid.UUID(product_id)))).scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    await db.delete(product)
    await db.flush()
    return {"message": "已下架"}
