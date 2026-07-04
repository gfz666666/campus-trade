import logging
from app.config import get_settings

settings = get_settings()
logger = logging.getLogger(__name__)


async def send_verification_email(email: str, token: str) -> None:
    verify_url = f"http://localhost:5173/verify-email?token={token}"
    logger.info(f"[DEV] 验证邮件 -> {email}: {verify_url}")
    # 生产环境: 使用 aiosmtplib 发送真实邮件
