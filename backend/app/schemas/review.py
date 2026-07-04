from pydantic import BaseModel


class ReviewCreate(BaseModel):
    order_type: str  # product / service
    order_id: str
    rating: int  # 1-5
    tags: list[str] = []
    content: str = ""
