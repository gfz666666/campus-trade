import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.wallet import Wallet, WalletTransaction
from app.models.user import User
from fastapi import HTTPException, status


async def get_or_create_wallet(db: AsyncSession, user_id: uuid.UUID) -> Wallet:
    result = await db.execute(select(Wallet).where(Wallet.user_id == user_id))
    wallet = result.scalar_one_or_none()
    if not wallet:
        wallet = Wallet(user_id=user_id)
        db.add(wallet)
        await db.flush()
        await db.refresh(wallet)
    return wallet


async def add_transaction(
    db: AsyncSession, wallet: Wallet, order_type: str, order_id: str,
    txn_type: str, amount: int,
) -> WalletTransaction:
    txn = WalletTransaction(
        wallet_id=wallet.id,
        order_type=order_type,
        order_id=order_id,
        type=txn_type,
        amount=amount,
        balance_after=wallet.balance,
    )
    db.add(txn)
    await db.flush()
    return txn


async def recharge(db: AsyncSession, user_id: uuid.UUID, amount: float) -> Wallet:
    """充值（模拟）"""
    wallet = await get_or_create_wallet(db, user_id)
    amount_cents = int(amount * 100)
    wallet.balance += amount_cents
    await add_transaction(db, wallet, "", "", "recharge", amount_cents)
    await db.flush()
    await db.refresh(wallet)
    return wallet


async def freeze_for_order(
    db: AsyncSession, buyer_id: uuid.UUID, order_type: str, order_id: uuid.UUID, amount: float
) -> Wallet:
    """冻结金额用于交易"""
    wallet = await get_or_create_wallet(db, buyer_id)
    amount_cents = int(amount * 100)
    if wallet.balance < amount_cents:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="余额不足，请先充值")
    wallet.balance -= amount_cents
    wallet.frozen += amount_cents
    await add_transaction(db, wallet, order_type, str(order_id), "freeze", amount_cents)
    await db.flush()
    await db.refresh(wallet)
    return wallet


async def transfer_to_seller(
    db: AsyncSession, buyer_id: uuid.UUID, seller_id: uuid.UUID,
    order_type: str, order_id: uuid.UUID, amount: float,
) -> None:
    """解冻并转账给卖家"""
    buyer_wallet = await get_or_create_wallet(db, buyer_id)
    seller_wallet = await get_or_create_wallet(db, seller_id)
    amount_cents = int(amount * 100)

    if buyer_wallet.frozen < amount_cents:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="冻结金额不足")

    buyer_wallet.frozen -= amount_cents
    await add_transaction(db, buyer_wallet, order_type, str(order_id), "unfreeze", -amount_cents)

    seller_wallet.balance += amount_cents
    await add_transaction(db, seller_wallet, order_type, str(order_id), "transfer", amount_cents)

    await db.flush()


async def refund_from_order(
    db: AsyncSession, buyer_id: uuid.UUID, order_type: str, order_id: uuid.UUID, amount: float,
) -> None:
    """退款：解冻退回买方"""
    wallet = await get_or_create_wallet(db, buyer_id)
    amount_cents = int(amount * 100)

    if wallet.frozen < amount_cents:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="冻结金额不足")

    wallet.frozen -= amount_cents
    wallet.balance += amount_cents
    await add_transaction(db, wallet, order_type, str(order_id), "refund", amount_cents)
    await db.flush()


async def get_transactions(db: AsyncSession, user_id: uuid.UUID, limit: int = 50) -> list[dict]:
    wallet = await get_or_create_wallet(db, user_id)
    result = await db.execute(
        select(WalletTransaction)
        .where(WalletTransaction.wallet_id == wallet.id)
        .order_by(WalletTransaction.created_at.desc())
        .limit(limit)
    )
    return [
        {
            "id": str(t.id),
            "type": t.type,
            "amount": t.amount / 100.0,
            "balance_after": t.balance_after / 100.0,
            "order_type": t.order_type,
            "order_id": t.order_id,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t in result.scalars().all()
    ]
