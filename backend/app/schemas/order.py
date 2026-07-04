from pydantic import BaseModel


class OrderCreate(BaseModel):
    product_id: str
    has_escrow: bool = False


class OrderOut(BaseModel):
    id: str
    product_id: str
    product_title: str = ""
    buyer_id: str
    buyer_name: str = ""
    seller_id: str
    seller_name: str = ""
    status: str
    has_escrow: bool
    created_at: str | None = None
    updated_at: str | None = None
