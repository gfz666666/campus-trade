import json
import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_
from app.models.product import Product
from app.models.user import User
from app.schemas.product import ProductCreate
from fastapi import HTTPException, status


def _product_to_dict(product: Product, seller_name: str = "", seller_avatar: str | None = None) -> dict:
    return {
        "id": str(product.id),
        "seller_id": str(product.seller_id),
        "seller_name": seller_name,
        "seller_avatar": seller_avatar,
        "category": product.category,
        "title": product.title,
        "description": product.description,
        "price": product.price / 100.0,
        "original_price": product.original_price / 100.0 if product.original_price else None,
        "condition": product.condition,
        "trade_methods": json.loads(product.trade_methods) if isinstance(product.trade_methods, str) else [],
        "has_escrow": product.has_escrow,
        "status": product.status,
        "images": json.loads(product.images) if isinstance(product.images, str) else [],
        "view_count": product.view_count,
        "created_at": product.created_at.isoformat() if product.created_at else "",
    }


async def create_product(db: AsyncSession, seller_id: uuid.UUID, data: ProductCreate) -> Product:
    product = Product(
        seller_id=seller_id,
        category=data.category,
        title=data.title,
        description=data.description,
        price=int(data.price * 100),
        original_price=int(data.original_price * 100) if data.original_price else None,
        condition=data.condition,
        trade_methods=json.dumps(data.trade_methods),
        has_escrow=data.has_escrow,
        images=json.dumps(data.images),
    )
    db.add(product)
    await db.flush()
    await db.refresh(product)
    return product


async def get_product_detail(db: AsyncSession, product_id: uuid.UUID) -> dict:
    result = await db.execute(
        select(Product, User.nickname, User.avatar)
        .join(User, Product.seller_id == User.id)
        .where(Product.id == product_id)
    )
    row = result.one_or_none()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    product, nickname, avatar = row
    product.view_count += 1
    await db.flush()
    return _product_to_dict(product, nickname, avatar)


async def list_products(
    db: AsyncSession,
    category: str | None = None,
    keyword: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    condition: str | None = None,
    sort_by: str = "latest",
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[dict], int]:
    base_cond = (Product.status == "available", User.is_frozen == False)

    conditions = list(base_cond)
    if category:
        conditions.append(Product.category == category)
    if condition:
        conditions.append(Product.condition == condition)
    if keyword:
        like = f"%{keyword}%"
        conditions.append(or_(Product.title.ilike(like), Product.description.ilike(like)))
    if min_price is not None:
        conditions.append(Product.price >= int(min_price * 100))
    if max_price is not None:
        conditions.append(Product.price <= int(max_price * 100))

    # Count
    count_stmt = select(func.count(Product.id)).select_from(Product).join(User, Product.seller_id == User.id)
    count_stmt = count_stmt.where(*conditions)
    total = (await db.execute(count_stmt)).scalar() or 0

    # Query
    stmt = select(Product, User.nickname, User.avatar).join(User, Product.seller_id == User.id).where(*conditions)

    sort_map = {
        "latest": Product.created_at.desc(),
        "price_asc": Product.price.asc(),
        "price_desc": Product.price.desc(),
        "popular": Product.view_count.desc(),
    }
    stmt = stmt.order_by(sort_map.get(sort_by, Product.created_at.desc()))
    stmt = stmt.offset((page - 1) * page_size).limit(page_size)

    rows = (await db.execute(stmt)).all()
    items = [_product_to_dict(p, n, a) for p, n, a in rows]
    return items, total


async def update_product(db: AsyncSession, product_id: uuid.UUID, user_id: uuid.UUID, data: dict) -> Product:
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    if str(product.seller_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")

    for field, value in data.items():
        if value is None:
            continue
        if field == "price":
            setattr(product, field, int(value * 100))
        elif field == "original_price":
            setattr(product, field, int(value * 100) if value is not None else None)
        elif field in ("trade_methods", "images"):
            setattr(product, field, json.dumps(value))
        elif field in ("title", "description", "condition", "status", "category", "has_escrow"):
            setattr(product, field, value)
    await db.flush()
    await db.refresh(product)
    return product


async def delete_product(db: AsyncSession, product_id: uuid.UUID, user_id: uuid.UUID) -> None:
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    if str(product.seller_id) != str(user_id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="无权操作")
    await db.delete(product)
    await db.flush()
