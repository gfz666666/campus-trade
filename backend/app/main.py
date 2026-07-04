from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os


app = FastAPI(title="校园交易平台", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.api.products import router as products_router
from app.api.orders import router as orders_router
from app.api.messages import router as messages_router
from app.api.services import router as services_router
from app.api.service_orders import router as service_orders_router
from app.api.wallet import router as wallet_router
from app.api.system import router as system_router
from app.api.reviews import router as reviews_router
from app.api.favorites import router as favorites_router
from app.api.notifications import router as notifications_router
from app.api.admin import router as admin_router
from app.api.upload import router as upload_router

app.include_router(auth_router)
app.include_router(users_router)
app.include_router(products_router)
app.include_router(orders_router)
app.include_router(messages_router)
app.include_router(services_router)
app.include_router(service_orders_router)
app.include_router(wallet_router)
app.include_router(system_router)
app.include_router(reviews_router)
app.include_router(favorites_router)
app.include_router(notifications_router)
app.include_router(admin_router)
app.include_router(upload_router)

# 静态文件服务
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

from app.websocket.chat import handle_chat


@app.websocket("/ws/chat")
async def websocket_chat(websocket, token: str = Query(...)):
    await handle_chat(websocket, token)


@app.get("/api/health")
async def health():
    return {"status": "ok"}
