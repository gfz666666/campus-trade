# 校园交易平台 🎓

一个面向校园社区的综合交易平台，支持二手物品交易和技能服务交易。

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | React 18 + TypeScript + Tailwind CSS v4 + Vite |
| 后端 | Python + FastAPI + SQLAlchemy 2.0 (async) |
| 数据库 | SQLite (开发) / PostgreSQL (生产) |
| 实时通信 | WebSocket (FastAPI) |
| 认证 | JWT (access + refresh token) + bcrypt |
| UI 风格 | OKX 欧易深色主题 |

## 功能模块

- 🔐 **用户系统**: 注册/登录（.edu.cn 邮箱）、邮箱验证、JWT 认证、个人主页
- 📦 **二手物品**: 发布/浏览/搜索/筛选/排序/详情、6 大分类、多图上传
- 🛠️ **技能服务**: 发布/浏览/一口价或面议、可服务时间、订单流转
- 💬 **实时私信**: WebSocket 即时通讯、对话列表、未读提醒、系统消息
- 💰 **担保支付**: 模拟钱包、充值/冻结/划转/退款、交易流水
- ⭐ **评价体系**: 1-5 星评分 + 标签 + 信用分计算
- 🔖 **收藏**: 商品/服务收藏、分类查看
- 🔔 **通知中心**: WebSocket 实时推送、已读管理
- 🛡️ **管理员后台**: 数据看板、用户管理（冻结/解冻）、内容管理（下架）

## 快速启动

### 1. 启动后端

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
# API 文档: http://localhost:8000/docs
```

### 2. 启动前端

```bash
cd frontend
npm install
npm run dev
# 访问: http://localhost:5173
```

### 3. 创建管理员

```bash
cd backend
python -c "
import asyncio
from app.database import async_session
from app.models.user import User
from sqlalchemy import select

async def make_admin():
    async with async_session() as db:
        user = (await db.execute(select(User).limit(1))).scalar_one()
        user.is_admin = True
        await db.commit()
        print(f'Admin: {user.email}')

asyncio.run(make_admin())
"
```

## 项目结构

```
campus-trade/
├── backend/               # Python FastAPI 后端
│   ├── app/
│   │   ├── api/           # 14 个路由模块
│   │   ├── models/        # 10 个数据模型
│   │   ├── services/      # 业务逻辑层
│   │   ├── schemas/       # Pydantic 校验
│   │   └── websocket/     # WebSocket 处理
│   └── alembic/           # 数据库迁移
├── frontend/              # React 前端
│   └── src/
│       ├── api/           # API 客户端
│       ├── components/    # UI 组件
│       ├── pages/         # 16 个页面
│       ├── store/         # Zustand 状态管理
│       └── hooks/         # 自定义 Hooks
└── docs/                  # 设计文档
```

## API 端点一览

| 模块 | 端点 |
|------|------|
| 认证 | `/api/auth/register` `/login` `/refresh` `/verify-email` |
| 用户 | `/api/users/me` `/api/users/{id}` |
| 商品 | `/api/products` CRUD + 搜索/筛选 |
| 服务 | `/api/services` CRUD + 搜索/筛选 |
| 订单 | `/api/orders` 商品订单流转 |
| 服务订单 | `/api/service-orders` 服务订单流转 |
| 钱包 | `/api/wallet` 余额/充值/流水 |
| 私信 | `/api/messages/conversations` + WebSocket |
| 评价 | `/api/reviews` 创建/查看 |
| 收藏 | `/api/favorites` 切换/列表 |
| 通知 | `/api/notifications` 列表/已读 |
| 管理员 | `/api/admin` 看板/用户/内容 |
| 上传 | `/api/upload/image` |

## License

MIT
