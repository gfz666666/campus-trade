// ── Pixel Wall — Frontend App ────────────────────────────────────────

// DOM refs
const canvas = document.getElementById('pixel-canvas');
const ctx = canvas.getContext('2d');
const wrapper = document.getElementById('canvas-wrapper');
const onlineEl = document.getElementById('online-count');
const cooldownEl = document.getElementById('cooldown-indicator');
const colorPicker = document.getElementById('color-picker');
const toastEl = document.getElementById('toast');

// ── Palette ──────────────────────────────────────────────────────────
const PALETTE = [
  '#FFFFFF','#E4E4E4','#888888','#222222',
  '#FFA7D1','#E50000','#E59500','#A06A42',
  '#E5D900','#94E044','#02BE01','#00D3C6',
  '#0083C7','#0000EA','#CF6EE4','#820080',
];

let currentColor = PALETTE[0];

// Build color swatches
PALETTE.forEach((color, i) => {
  const swatch = document.createElement('div');
  swatch.className = 'color-swatch' + (i === 0 ? ' active' : '');
  swatch.style.backgroundColor = color;
  swatch.addEventListener('click', () => {
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('active'));
    swatch.classList.add('active');
    currentColor = color;
  });
  colorPicker.appendChild(swatch);
});

// ── WebSocket ────────────────────────────────────────────────────────
const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
const ws = new WebSocket(`${protocol}//${location.host}`);

let myUserId = null;
let canvasSize = 100;
let pixelSize = 8;
let placeCooldown = 5000;
let remainingCooldown = 0;

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);

  switch (msg.type) {
    case 'init':
      myUserId = msg.userId;
      canvasSize = msg.canvasSize;
      pixelSize = msg.pixelSize;
      placeCooldown = msg.cooldown;
      currentColor = msg.color;

      // Highlight my color swatch
      document.querySelectorAll('.color-swatch').forEach(s => {
        s.classList.remove('active');
        if (s.style.backgroundColor.toLowerCase() === msg.color.toLowerCase()) {
          s.classList.add('active');
          currentColor = msg.color;
        }
      });

      // Load canvas data
      canvasData = msg.canvas;
      onlineCount = msg.online;
      updateOnline();
      drawFull();
      break;

    case 'pixel':
      if (
        msg.x >= 0 && msg.x < canvasSize &&
        msg.y >= 0 && msg.y < canvasSize
      ) {
        canvasData[msg.y * canvasSize + msg.x] = msg.color;
        drawPixel(msg.x, msg.y, msg.color);
      }
      break;

    case 'cursor':
      remoteCursors[msg.userId] = {
        x: msg.x,
        y: msg.y,
        color: msg.color,
        ts: Date.now(),
      };
      drawCursors();
      break;

    case 'cursor_leave':
      delete remoteCursors[msg.userId];
      drawFull();
      break;

    case 'online':
      onlineCount = msg.online;
      updateOnline();
      break;

    case 'cooldown':
      remainingCooldown = msg.remaining;
      updateCooldownUI();
      break;
  }
};

ws.onclose = () => {
  showToast('🔌 连接断开，刷新页面重连');
};

// ── Canvas State ─────────────────────────────────────────────────────
let canvasData = new Array(canvasSize * canvasSize).fill(null);
let onlineCount = 1;
const remoteCursors = {}; // userId -> { x, y, color, ts }

// ── Camera (Zoom & Pan) ──────────────────────────────────────────────
let zoom = 4;            // initial zoom — 100×100 at 8px = 800px; zoom 4 = 200×200 canvas area
let panX = 0, panY = 0;  // offset in canvas-pixel space
let isPanning = false;
let panStartX = 0, panStartY = 0;
let panStartPanX = 0, panStartPanY = 0;

// We render the canvas at CANVAS_PX × CANVAS_PX logical pixels
const CANVAS_PX = canvasSize * pixelSize; // 800

// Resize canvas element to wrapper
function resizeCanvas() {
  const rect = wrapper.getBoundingClientRect();
  const maxW = Math.min(rect.width || 820, window.innerWidth - 40);
  const maxH = Math.min(window.innerHeight - 220, 600);
  const size = Math.min(maxW, maxH);
  canvas.width = size;
  canvas.height = size;
  canvas.style.width = size + 'px';
  canvas.style.height = size + 'px';
  drawFull();
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ── Drawing ──────────────────────────────────────────────────────────
function drawFull() {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Background grid
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(0, 0, w, h);

  // Draw visible pixels
  const viewLeft = -panX / zoom;
  const viewTop = -panY / zoom;
  const viewWidth = CANVAS_PX / zoom;
  const viewHeight = CANVAS_PX / zoom;

  for (let cy = 0; cy < canvasSize; cy++) {
    for (let cx = 0; cx < canvasSize; cx++) {
      const color = canvasData[cy * canvasSize + cx];
      if (!color) continue;

      const sx = (cx * pixelSize - viewLeft) * zoom;
      const sy = (cy * pixelSize - viewTop) * zoom;
      const sw = pixelSize * zoom;
      const sh = pixelSize * zoom;

      // Cull off-screen
      if (sx + sw < 0 || sy + sh < 0 || sx > w || sy > h) continue;

      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(sx), Math.floor(sy), Math.ceil(sw), Math.ceil(sh));
    }
  }

  // Draw grid lines at high zoom
  if (zoom >= 6) {
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 0.5;

    const startCol = Math.max(0, Math.floor(viewLeft / pixelSize));
    const endCol = Math.min(canvasSize, Math.ceil((viewLeft + viewWidth) / pixelSize));
    const startRow = Math.max(0, Math.floor(viewTop / pixelSize));
    const endRow = Math.min(canvasSize, Math.ceil((viewTop + viewHeight) / pixelSize));

    for (let cx = startCol; cx <= endCol; cx++) {
      const x = Math.floor((cx * pixelSize - viewLeft) * zoom) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let cy = startRow; cy <= endRow; cy++) {
      const y = Math.floor((cy * pixelSize - viewTop) * zoom) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  drawCursors();
}

function drawPixel(x, y, color) {
  const w = canvas.width;
  const h = canvas.height;
  const viewLeft = -panX / zoom;
  const viewTop = -panY / zoom;

  const sx = (x * pixelSize - viewLeft) * zoom;
  const sy = (y * pixelSize - viewTop) * zoom;
  const sw = pixelSize * zoom;
  const sh = pixelSize * zoom;

  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(sx), Math.floor(sy), Math.ceil(sw), Math.ceil(sh));
}

function drawCursors() {
  // We redraw with cursors on top — for perf, we do a full redraw
  // But that's expensive. Instead, overlay cursors on a separate pass.
  // For simplicity: drawFull on cursor updates.
  // Already handled in the main draw loop below.
}

// ── Cursor Overlay ───────────────────────────────────────────────────
function drawCursorOverlay() {
  const w = canvas.width;
  const h = canvas.height;
  const viewLeft = -panX / zoom;
  const viewTop = -panY / zoom;

  const now = Date.now();
  for (const [uid, cur] of Object.entries(remoteCursors)) {
    if (uid === myUserId) continue;
    if (now - cur.ts > 10000) continue; // stale

    const sx = (cur.x * pixelSize - viewLeft) * zoom;
    const sy = (cur.y * pixelSize - viewTop) * zoom;

    if (sx < 0 || sy < 0 || sx > w || sy > h) continue;

    // Crosshair cursor
    const size = Math.max(6, pixelSize * zoom * 0.8);
    ctx.strokeStyle = cur.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - size, sy);
    ctx.lineTo(sx + size, sy);
    ctx.moveTo(sx, sy - size);
    ctx.lineTo(sx, sy + size);
    ctx.stroke();

    // User dot
    ctx.fillStyle = cur.color;
    ctx.beginPath();
    ctx.arc(sx, sy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Reap stale cursors
  for (const uid of Object.keys(remoteCursors)) {
    if (now - remoteCursors[uid].ts > 15000) {
      delete remoteCursors[uid];
    }
  }
}

// ── Render Loop ──────────────────────────────────────────────────────
function render() {
  drawFull();
  drawCursorOverlay();
  requestAnimationFrame(render);
}
requestAnimationFrame(render);

// ── Coordinate Conversion ────────────────────────────────────────────
function screenToCanvas(sx, sy) {
  const rect = canvas.getBoundingClientRect();
  const viewLeft = -panX / zoom;
  const viewTop = -panY / zoom;
  const cx = (sx - rect.left) / zoom + viewLeft;
  const cy = (sy - rect.top) / zoom + viewTop;
  return {
    x: Math.floor(cx / pixelSize),
    y: Math.floor(cy / pixelSize),
  };
}

// ── Pixel Placement ──────────────────────────────────────────────────
canvas.addEventListener('click', (e) => {
  if (isPanning) return; // don't place after a pan drag

  const { x, y } = screenToCanvas(e.clientX, e.clientY);

  if (x < 0 || x >= canvasSize || y < 0 || y >= canvasSize) return;
  if (canvasData[y * canvasSize + x] === currentColor) return; // already this color
  if (remainingCooldown > 0) {
    showToast(`⏳ 请等待 ${Math.ceil(remainingCooldown / 1000)} 秒`);
    return;
  }

  ws.send(JSON.stringify({
    type: 'place',
    x, y,
    color: currentColor,
  }));

  // Optimistic local update
  canvasData[y * canvasSize + x] = currentColor;
  drawPixel(x, y, currentColor);

  // Start local cooldown
  remainingCooldown = placeCooldown;
  updateCooldownUI();
});

// ── Pan & Zoom ───────────────────────────────────────────────────────
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
    // Middle-click or shift+left-click = pan
    isPanning = true;
    panStartX = e.clientX;
    panStartY = e.clientY;
    panStartPanX = panX;
    panStartPanY = panY;
    canvas.style.cursor = 'grabbing';
    e.preventDefault();
  }
});

window.addEventListener('mousemove', (e) => {
  if (isPanning) {
    panX = panStartPanX + (e.clientX - panStartX);
    panY = panStartPanY + (e.clientY - panStartY);
  }

  // Send cursor position
  const { x, y } = screenToCanvas(e.clientX, e.clientY);
  if (x >= 0 && x < canvasSize && y >= 0 && y < canvasSize) {
    ws.send(JSON.stringify({ type: 'cursor', x, y }));
  }
});

window.addEventListener('mouseup', () => {
  if (isPanning) {
    isPanning = false;
    canvas.style.cursor = 'crosshair';
  }
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const oldZoom = zoom;

  // Zoom
  const delta = -Math.sign(e.deltaY) * 0.15;
  zoom = Math.max(1, Math.min(20, zoom * (1 + delta)));

  // Zoom toward cursor
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  panX = mx + (panX - mx) * (zoom / oldZoom);
  panY = my + (panY - my) * (zoom / oldZoom);
});

// Prevent default middle-click scroll
canvas.addEventListener('auxclick', (e) => e.preventDefault());

// ── Cooldown Timer ───────────────────────────────────────────────────
function updateCooldownUI() {
  if (remainingCooldown > 0) {
    cooldownEl.classList.remove('hidden');
    cooldownEl.textContent = `⏳ 冷却 ${Math.ceil(remainingCooldown / 1000)}s`;
  } else {
    cooldownEl.classList.add('hidden');
  }
}

setInterval(() => {
  if (remainingCooldown > 0) {
    remainingCooldown = Math.max(0, remainingCooldown - 250);
    updateCooldownUI();
  }
}, 250);

// ── Online Count ─────────────────────────────────────────────────────
function updateOnline() {
  onlineEl.textContent = `🟢 ${onlineCount} 人在线`;
}

// ── Toast ────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2000);
}
