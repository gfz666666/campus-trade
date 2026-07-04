# 校园交易平台 — 产品设计文档

**日期：** 2025-07-22  
**状态：** 已确认  
**作者：** 产品经理 (AI) + 用户

---

## 1. 产品概述

一个面向校园社区的综合交易平台，覆盖**学生、教职工、校友**，支持**二手物品交易**和**技能服务交易**。用户通过学校邮箱验证身份，交易方式灵活（面交/快递/担保支付），平台抽取信息撮合与可选担保支付两种交易模式。

**目标：** 课程作业/毕业设计 + 个人学习练手，功能完整度优先。

---

## 2. 技术选型

| 层 | 技术 | 说明 |
|----|------|------|
| 前端 | React + TypeScript + Tailwind CSS | 现代 SPA，OKX 欧易风格（深色主题） |
| 后端 | Python FastAPI + SQLAlchemy | 异步 REST API，自带 Swagger 文档 |
| 数据库 | PostgreSQL | 主数据存储 |
| 缓存/实时 | Redis | 缓存 + WebSocket 消息通道 |
| 认证 | JWT (access + refresh token) | bcrypt 密码哈希 |
| 部署目标 | Web 优先，后续可扩展小程序 | — |

---

## 3. 功能模块

### 3.1 用户模块 & 身份认证

- **注册：** 学校邮箱注册 → 发送验证链接 → 激活账户 → 完善个人信息
- **登录：** 邮箱 + 密码，返回 JWT token
- **个人信息页：** 头像、昵称、身份标签（学生/教职工/校友）、学校、简介、联系方式（选填，交易时可见）、信用分、在售物品/服务列表、评价列表
- **角色：** 仅分「普通用户」和「管理员」，管理员由数据库指定
- **约束：** 邮箱未验证时不可发布商品/服务，不可发送私信

### 3.2 二手物品交易

- **发布：** 选择分类 → 上传图片（最多 9 张）→ 标题 → 描述 → 价格 → 成色 → 交易方式（校内面交/快递到付/两者），可选走平台担保
- **分类：** 教材、电子产品、生活用品、服饰、运动、其他
- **浏览：** 首页按分类入口，最新/最热排序
- **搜索：** 关键词 + 分类 + 价格区间 + 成色 + 排序（最新/价格/热度）
- **详情页：** 图片轮播、卖家信息、描述、价格（支持原价划线）、成色标签、发布时间、浏览量、「想要」→ 私信
- **状态流转：** 在售 → 已预定 → 已售出（可取消预定回到在售）
- **个人管理：** 我发布的 / 已售出 / 已买到

### 3.3 技能服务交易

- **发布：** 选择类型 → 标题 → 描述 → 定价（一口价/面议）→ 可服务时段 → 交易方式
- **分类：** 学业辅导、跑腿代办、技术帮助、生活服务、其他
- **详情页：** 服务信息 + 定价 + 可服务时段 + 卖家信息、「联系TA」→ 私信
- **订单流程：** 买家发起预定 → 卖家确认 → 服务进行中 → 买家确认完成 → 互评（支持中途取消、7 天自动完成）
- **个人管理：** 我提供的服务 / 我预约的服务 / 已完成

### 3.4 平台担保支付（模拟）

- **钱包：** 每用户一个虚拟钱包，初始余额 0，支持「充值」模拟操作
- **交易流程：** 下单 → 冻结买方余额 → 卖家履约 → 买方确认 → 解冻并划转卖方
- **自动确认：** N 天后未确认则自动划转（N 可配置，默认 7 天）
- **退款：** 订单取消时解冻退回买方
- **交易流水：** 每笔冻结/解冻/划转/退款均有明细记录

### 3.5 评价体系

- **触发：** 物品交易完成后可评价卖家，卖家可回评；服务交易完成后双方互评
- **维度：** 1-5 星综合评分 + 快速标签（沟通顺畅、发货快、物超所值等）+ 文字（选填）
- **信用分：** 基础 100 分，好评 +2，差评 -5，交易完成 +1，恶意取消 -10
- **展示：** 用户主页评价列表，商品/服务详情页卖家评价摘要，双方互评后同时公开

### 3.6 站内私信

- **入口：** 商品/服务详情页「想要/联系TA」→ 自动创建/打开对话，附带上下文消息
- **实时：** WebSocket 推送，双方在线时即时送达
- **离线：** 消息持久化，上线可查
- **列表：** 按最近消息排序，未读红点，系统消息（订单状态变更自动推送）
- **内容：** 第一版纯文本，后续可扩展图片

### 3.7 辅助模块

| 模块 | 功能 |
|------|------|
| 收藏 | 收藏商品/服务，失效标记，分类筛选 |
| 搜索 | 全局搜索 + 分类 Tab + 筛选排序 + 搜索历史 |
| 通知 | 通知中心（铃铛 + 未读角标），类型：订单/消息/评价/公告，WebSocket 推送 |
| 管理员 | 独立后台：用户管理（查看/冻结）、内容管理（下架）、数据看板（用户数/在售数/成交量） |

---

## 4. 数据模型概要

```
User          (id, email, password_hash, nickname, avatar, school, role_tag, bio, contact, credit_score, email_verified, created_at)
Product       (id, seller_id, category, title, description, price, original_price, condition, trade_methods, has_escrow, status, images, view_count, created_at)
Service       (id, provider_id, category, title, description, price_type, price, available_hours, trade_methods, has_escrow, status, created_at)
ServiceOrder  (id, service_id, buyer_id, seller_id, status, created_at, confirmed_at, completed_at)
ProductOrder  (id, product_id, buyer_id, seller_id, status, has_escrow, created_at)
Wallet        (id, user_id, balance)
Transaction   (id, wallet_id, order_type, order_id, type, amount, balance_after, created_at)
Review        (id, reviewer_id, reviewee_id, order_type, order_id, rating, tags, content, created_at)
Conversation  (id, product_id, service_id, created_at)
Message       (id, conversation_id, sender_id, content, is_system, created_at)
Favorite      (id, user_id, target_type, target_id, created_at)
Notification  (id, user_id, type, content, is_read, created_at)
```

---

## 5. API 设计概要

RESTful 风格，主要端点分组：

| 前缀 | 模块 | 典型端点 |
|------|------|----------|
| `/api/auth` | 认证 | register, login, refresh, verify-email |
| `/api/users` | 用户 | profile, update, public-profile |
| `/api/products` | 商品 | CRUD, search, filter, status change |
| `/api/services` | 服务 | CRUD, search, filter, status change |
| `/api/orders` | 订单 | create, confirm, cancel, complete |
| `/api/wallet` | 钱包 | balance, recharge, transactions |
| `/api/reviews` | 评价 | create, list-by-user |
| `/api/messages` | 私信 | list-conversations, get-messages, send |
| `/api/favorites` | 收藏 | toggle, list |
| `/api/notifications` | 通知 | list, mark-read |
| `/api/admin` | 管理 | users, products, services, dashboard |
| `/ws/chat` | WebSocket | 实时消息 |

---

## 6. 前端路由概要

| 路由 | 页面 |
|------|------|
| `/` | 首页（分类入口 + 推荐） |
| `/login` `/register` | 登录/注册 |
| `/products` | 商品列表（搜索+筛选） |
| `/products/:id` | 商品详情 |
| `/services` | 服务列表 |
| `/services/:id` | 服务详情 |
| `/messages` | 私信列表 |
| `/messages/:id` | 聊天对话 |
| `/profile/:id` | 用户主页 |
| `/me` | 个人中心 |
| `/me/products` | 我的商品 |
| `/me/services` | 我的服务 |
| `/me/orders` | 我的订单 |
| `/me/favorites` | 我的收藏 |
| `/me/wallet` | 我的钱包 |
| `/notifications` | 通知中心 |
| `/admin` | 管理员后台 |

---

## 7. UI 风格

- **基准：** OKX 欧易平台风格
- **主题：** 深色主题
- **布局：** 侧边栏导航 + 顶部搜索栏 + 主内容区
- **组件风格：** 卡片式列表，圆角边框，专业交易感
- **配色倾向：** 深色背景 + 亮色强调（参考 OKX 白/绿色系）

---

## 8. 非功能性需求

- 邮箱验证码/链接有时效性（24 小时）
- JWT access token 有效期 30 分钟，refresh token 7 天
- 图片上传限制：单张 ≤ 5MB，格式 jpg/png/webp
- 分页默认每页 20 条
- WebSocket 连接需携带 token 认证

---

## 9. 里程碑划分（建议）

| 阶段 | 内容 | 预计产出 |
|------|------|----------|
| **P1** | 项目初始化 + 用户模块 + 商品发布/浏览 | 可注册、可浏览商品 |
| **P2** | 商品交易流程 + 私信 | 完整的二手交易闭环 |
| **P3** | 服务模块 + 订单流转 | 服务交易闭环 |
| **P4** | 模拟支付 + 钱包 + 流水 | 担保支付闭环 |
| **P5** | 评价 + 收藏 + 搜索 + 通知 | 完整用户体验 |
| **P6** | 管理员后台 + 数据看板 | 管理功能 |
| **P7** | 打磨 + 部署 + 文档 | 可交付版本 |

---

*本文档为产品设计确认稿，后续变更请更新本文档并注明版本。*
