from pydantic import BaseModel, field_validator


class UserRegister(BaseModel):
    email: str
    password: str
    nickname: str
    school: str

    @field_validator("email")
    @classmethod
    def validate_edu_email(cls, v: str) -> str:
        if not v.lower().endswith(".edu.cn"):
            raise ValueError("必须使用 .edu.cn 后缀的学校邮箱")
        return v.lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("密码至少 6 位")
        return v


class UserLogin(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str


class UserOut(BaseModel):
    id: str
    email: str
    nickname: str
    avatar: str | None = None
    school: str
    role_tag: str
    bio: str | None = None
    credit_score: int
    email_verified: bool
    created_at: str | None = None

    model_config = {"from_attributes": True}
