from pydantic import BaseModel, field_validator


class ServiceCreate(BaseModel):
    category: str
    title: str
    description: str
    price_type: str = "fixed"  # fixed / negotiable
    price: float | None = None
    available_hours: str = ""
    trade_methods: list[str] = ["face"]
    has_escrow: bool = False

    @field_validator("title")
    @classmethod
    def title_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("标题不能为空")
        return v.strip()


class ServiceUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    price_type: str | None = None
    price: float | None = None
    available_hours: str | None = None
    trade_methods: list[str] | None = None
    has_escrow: bool | None = None
    status: str | None = None
