import json
from pydantic import BaseModel, field_validator


class ProductCreate(BaseModel):
    category: str
    title: str
    description: str
    price: float
    original_price: float | None = None
    condition: str
    trade_methods: list[str] = ["face"]
    has_escrow: bool = False
    images: list[str] = []

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("标题不能为空")
        return v.strip()

    @field_validator("price")
    @classmethod
    def price_positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("价格必须大于 0")
        return round(v, 2)


class ProductUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    price: float | None = None
    original_price: float | None = None
    condition: str | None = None
    trade_methods: list[str] | None = None
    has_escrow: bool | None = None
    images: list[str] | None = None
    status: str | None = None
