const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const fs = require('fs');
const path = require('path');

// ── Config ──────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
const CANVAS_SIZE = 100;          // 100×100 pixels
const PIXEL_SIZE = 8;             // each pixel is 8×8 on screen
const PLACE_COOLDOWN = 5000;      // 5 seconds between placements
const SAVE_INTERVAL = 30_000;     // save to disk every 30s
const DATA_FILE = path.join(__dirname, 'data', 'canvas.json');

// ── Canvas State ────────────────────────────────────────────────────
// Stored as flat array: canvas[y * CANVAS_SIZE + x] = color or null
let canvas = new Array(CANVAS_SIZE * CANVAS_SIZE).fill(null);
let onlineCount = 0;

// Load persisted canvas if exists
if (fs.existsSync(DATA_FILE)) {
  try {
    const saved = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
    if (Array.isArray(saved) && saved.length === CANVAS_SIZE * CANVAS_SIZE) {
      canvas = saved;
      console.log('✅ Loaded saved canvas');
    }
  } catch (e) {
    console.warn('⚠️  Could not load canvas, starting fresh');
  }
}

// Periodic save
setInterval(() => {
  fs.writeFileSync(DATA_FILE, JSON.stringify(canvas), 'utf-8');
}, SAVE_INTERVAL);

// ── Express + HTTP Server ───────────────────────────────────────────
const app = express();
app.use(express.static(path.join(__dirname, 'public')));
const server = http.createServer(app);

// ── WebSocket Server ────────────────────────────────────────────────
const wss = new WebSocketServer({ server });

// Track per-connection cooldowns
const cooldowns = new WeakMap();

function broadcast(message, exclude) {
  const data = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === 1 && client !== exclude) {
      client.send(data);
    }
  }
}

function broadcastAll(message) {
  const data = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(data);
    }
  }
}

wss.on('connection', (ws) => {
  onlineCount++;
  const userId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  ws._userId = userId;
  ws._color = getRandomColor();

  // Send initial state to new client
  ws.send(JSON.stringify({
    type: 'init',
    canvas,
    canvasSize: CANVAS_SIZE,
    pixelSize: PIXEL_SIZE,
    cooldown: PLACE_COOLDOWN,
    userId,
    color: ws._color,
    online: onlineCount,
  }));

  // Broadcast join
  broadcast({
    type: 'online',
    online: onlineCount,
  }, ws);

  // Handle messages
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }

    switch (msg.type) {
      case 'place': {
        // Validate
        const x = Math.floor(msg.x);
        const y = Math.floor(msg.y);
        const color = String(msg.color || '').trim();

        if (x < 0 || x >= CANVAS_SIZE || y < 0 || y >= CANVAS_SIZE) return;
        if (!/^#[0-9a-fA-F]{6}$/.test(color)) return;

        // Cooldown check
        const lastPlace = cooldowns.get(ws) || 0;
        const now = Date.now();
        if (now - lastPlace < PLACE_COOLDOWN) {
          ws.send(JSON.stringify({
            type: 'cooldown',
            remaining: PLACE_COOLDOWN - (now - lastPlace),
          }));
          return;
        }
        cooldowns.set(ws, now);

        // Place pixel
        canvas[y * CANVAS_SIZE + x] = color;

        // Broadcast to everyone (including sender for confirmation)
        broadcastAll({
          type: 'pixel',
          x, y, color,
        });
        break;
      }

      case 'cursor': {
        // Broadcast cursor position
        broadcast({
          type: 'cursor',
          userId,
          x: msg.x,
          y: msg.y,
          color: ws._color,
        }, ws);
        break;
      }
    }
  });

  ws.on('close', () => {
    onlineCount = Math.max(0, onlineCount - 1);
    broadcastAll({
      type: 'cursor_leave',
      userId,
    });
    broadcastAll({
      type: 'online',
      online: onlineCount,
    });

    // Save on disconnect
    fs.writeFileSync(DATA_FILE, JSON.stringify(canvas), 'utf-8');
  });

  ws.on('error', () => {});
});

// ── Color Palette ───────────────────────────────────────────────────
const PALETTE = [
  '#FFFFFF', '#E4E4E4', '#888888', '#222222', // grayscale
  '#FFA7D1', '#E50000', '#E59500', '#A06A42', // warm
  '#E5D900', '#94E044', '#02BE01', '#00D3C6', // nature
  '#0083C7', '#0000EA', '#CF6EE4', '#820080', // cool
];

function getRandomColor() {
  return PALETTE[Math.floor(Math.random() * PALETTE.length)];
}

// ── Start ───────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`🎨 Pixel Wall running at http://localhost:${PORT}`);
  console.log(`   Canvas: ${CANVAS_SIZE}×${CANVAS_SIZE}  |  Cooldown: ${PLACE_COOLDOWN / 1000}s`);
});
