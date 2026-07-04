from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.services.wallet import get_or_create_wallet, recharge, get_transactions

router = APIRouter(prefix="/api/wallet", tags=["wallet"])


@router.get("")
async def get_wallet(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    wallet = await get_or_create_wallet(db, current_user.id)
    return {
        "balance": wallet.balance / 100.0,
        "frozen": wallet.frozen / 100.0,
        "available": (wallet.balance - wallet.frozen) / 100.0,
    }


@router.post("/recharge")
async def recharge_wallet(
    amount: float,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if amount <= 0:
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="充值金额必须大于0")
    wallet = await recharge(db, current_user.id, amount)
    return {"balance": wallet.balance / 100.0, "message": f"成功充值 ¥{amount:.2f}"}


@router.get("/transactions")
async def list_transactions(
    limit: int = 50,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await get_transactions(db, current_user.id, limit)
