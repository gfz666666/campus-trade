# 🎨 Pixel Wall — 多人实时像素涂鸦墙

> 受 Reddit r/place 启发的多人协作像素画布。打开浏览器，和朋友一起创作！

![License](https://img.shields.io/badge/license-MIT-blue)
![Node](https://img.shields.io/badge/node-%3E%3D18-green)
![Vibe](https://img.shields.io/badge/vibe-immaculate-ff69b4)

---

## ✨ 功能

- 🖌️ **100×100 像素画布** — 每人每次放一个像素，共同创作
- 🌈 **16 色调色板** — 从经典色板中选择颜色
- 👥 **多人实时协作** — 通过 WebSocket 同步所有操作
- 🖱️ **缩放 & 平移** — 滚轮缩放，Shift+拖拽或中键拖拽平移
- ⏱️ **放置冷却** — 5 秒冷却，防止刷屏（致敬 r/place）
- 💾 **自动持久化** — 画布每 30 秒保存到本地 JSON 文件
- 🎯 **实时光标** — 看到其他用户的鼠标位置

## 🚀 快速开始

```bash
# 克隆项目
git clone https://github.com/YOUR_USERNAME/pixel-wall.git
cd pixel-wall

# 安装依赖
npm install

# 启动服务器
npm start
```

打开浏览器访问 `http://localhost:3000`

## 🎮 操作指南

| 操作 | 方式 |
|------|------|
| 放置像素 | 点击画布 |
| 缩放 | 鼠标滚轮 |
| 平移 | Shift + 拖拽 / 中键拖拽 |
| 选颜色 | 点击底部色块 |

## 🛠️ 技术栈

- **后端**: Node.js + Express + ws (WebSocket)
- **前端**: 原生 HTML/CSS/JS + Canvas 2D
- **持久化**: 本地 JSON 文件
- **零外部依赖**（仅 Express + ws）

## 📁 项目结构

```
pixel-wall/
├── server.js          # Express + WebSocket 服务器
├── public/
│   ├── index.html     # 主页面
│   ├── style.css      # 暗色主题样式
│   └── app.js         # Canvas 渲染 + 交互逻辑
├── data/
│   └── canvas.json    # 画布数据（自动生成）
└── package.json
```

## 🔧 配置

在 `server.js` 顶部可调整：

```js
const CANVAS_SIZE = 100;       // 画布尺寸（像素）
const PLACE_COOLDOWN = 5000;   // 放置冷却（毫秒）
const SAVE_INTERVAL = 30_000;  // 保存间隔（毫秒）
```

## 🚢 部署

### Vercel / Railway / Render

项目是一个标准的 Node.js 应用，可以使用任何支持 Node.js 的平台部署。

```bash
# Railway 示例
railway up

# 或直接使用 Node
node server.js
```

### 局域网分享

启动后用 `ngrok` 或类似工具暴露端口：

```bash
npx localtunnel --port 3000
```

## 📝 License

MIT © 2025

---

**Vibe coded with ❤️** — 打开浏览器，叫上朋友，一起创作吧！
