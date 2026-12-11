// Classic 45° isometric (2.5D) city-map renderer in the spirit of Richman 4.
// Winding road loop, buildings rising on roadside lots, walking chibi characters,
// speech bubbles, touch pan / pinch-zoom and particle effects.
import { getCharImage } from './art.js';
import { COMMERCIAL_TYPES, DEITIES } from './data.js';
import { getBoardLayout } from './layout.js';

const HW = 60; // half tile width (screen px at zoom 1)
const HH = 30; // half tile height
const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei","Heiti TC",sans-serif';

function iso(gx, gy) {
  return { x: (gx - gy) * HW, y: (gx + gy) * HH };
}

function shade(hex, f) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (f < 0) {
    r *= 1 + f; g *= 1 + f; b *= 1 + f;
  } else {
    r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f;
  }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const MAP_LOOK = {
  taiwan: { grass: '#7CC46A', grass2: '#86CC72', sand: '#F1DC9C', tree: '#2E9E4F', tree2: '#5BC46F', lot: '#9ED38A' },
  china: { grass: '#A5C860', grass2: '#AFCF6B', sand: '#EED9A0', tree: '#4F8F2F', tree2: '#7DB24A', lot: '#BFD884' },
  japan: { grass: '#8FCB7C', grass2: '#99D186', sand: '#F3E1B0', tree: '#E77FB0', tree2: '#F6B6D3', lot: '#B5DDA2' },
  usa: { grass: '#B7C96A', grass2: '#C1D175', sand: '#F2D894', tree: '#3F8F3A', tree2: '#76B65A', lot: '#CBDB8D' }
};

export class BoardRenderer {
  constructor(canvas, getState, onTileTap) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.getState = getState;
    this.onTileTap = onTileTap;

    this.camX = 0;
    this.camY = 0;
    this.targetCamX = 0;
    this.targetCamY = 0;
    this.zoom = 0.8;
    this.targetZoom = 0.8;
    this.autoFollow = true;

    this.particles = [];
    this.floatTexts = [];
    this.bubbles = {};
    this.shakeTime = 0;
    this.highlightTiles = new Set();
    this.selectedTile = -1;

    // playerId -> { gx, gy, hop, face, moving }
    this.tokenPos = {};

    this.pointers = new Map();
    this.dragStart = null;
    this.dragMoved = false;
    this.pinchStartDist = 0;
    this.pinchStartZoom = 1;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = 0;
    this.height = 0;
    this.running = false;
    this.time = 0;
    this.layoutKey = '';
    this.layout = null;

    this.bindEvents();
    this.resize();
  }

  // ===== Layout helpers =====
  getLayout(state) {
    if (!state) return null;
    const key = `${state.mapId}_${state.tiles.length}`;
    if (key !== this.layoutKey) {
      this.layout = getBoardLayout(state.mapId, state.tiles.length);
      this.layoutKey = key;
      const L = this.layout;
      const pts = [iso(L.minX, L.minY), iso(L.maxX, L.minY), iso(L.maxX, L.maxY), iso(L.minX, L.maxY)];
      this.bounds = {
        minX: Math.min(...pts.map(p => p.x)),
        maxX: Math.max(...pts.map(p => p.x)),
        minY: Math.min(...pts.map(p => p.y)) - 80,
        maxY: Math.max(...pts.map(p => p.y))
      };
    }
    return this.layout;
  }

  roadCell(index) {
    const L = this.layout || this.getLayout(this.getState());
    return L ? L.road[index] : [0, 0];
  }

  tileCenter(tile) {
    const c = this.roadCell(typeof tile === 'number' ? tile : tile.index);
    return iso(c[0], c[1]);
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.width = Math.max(300, rect.width);
    this.height = Math.max(240, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = (ts) => {
      if (!this.running) return;
      this.time = ts * 0.001;
      this.update();
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
  }

  fitWholeBoard() {
    const state = this.getState();
    if (!this.getLayout(state)) return;
    this.autoFollow = false;
    const b = this.bounds;
    this.targetCamX = (b.minX + b.maxX) / 2;
    this.targetCamY = (b.minY + b.maxY) / 2;
    const zx = (this.width - 20) / (b.maxX - b.minX);
    const zy = (this.height - 20) / (b.maxY - b.minY);
    this.targetZoom = Math.max(0.22, Math.min(1.1, Math.min(zx, zy)));
  }

  focusTile(tileIndex, zoomLevel = null) {
    const state = this.getState();
    if (!state || !state.tiles[tileIndex]) return;
    this.getLayout(state);
    const c = this.tileCenter(tileIndex);
    this.targetCamX = c.x;
    this.targetCamY = c.y - 30;
    if (zoomLevel !== null) this.targetZoom = zoomLevel;
    else if (this.targetZoom < 0.7) this.targetZoom = 0.85;
  }

  enableFollow(player) {
    this.autoFollow = true;
    if (player) {
      const preferred = this.width < 520 ? 0.82 : 0.9;
      this.focusTile(player.pos, Math.max(this.targetZoom, preferred));
    }
  }

  zoomBy(factor) {
    this.targetZoom = Math.max(0.22, Math.min(1.8, this.targetZoom * factor));
  }

  setHighlights(tileIndices = []) {
    this.highlightTiles = new Set(tileIndices);
  }

  say(playerId, text, ms = 2200) {
    if (!text) return;
    this.bubbles[playerId] = { text, until: performance.now() + ms };
  }

  spawnBurst(tileIndex, color = '#F59E0B', count = 18) {
    const state = this.getState();
    if (!state || !state.tiles[tileIndex]) return;
    const c = this.tileCenter(tileIndex);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 4.2;
      this.particles.push({
        x: c.x, y: c.y - 30,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 2.2,
        r: 3 + Math.random() * 4, color, life: 1, star: Math.random() < 0.35
      });
    }
  }

  spawnFloatText(tileIndex, text, color = '#16A34A') {
    const state = this.getState();
    if (!state || !state.tiles[tileIndex]) return;
    const c = this.tileCenter(tileIndex);
    this.floatTexts.push({ x: c.x, y: c.y - 78, text, color, life: 1 });
  }

  triggerShake(duration = 0.45) {
    this.shakeTime = duration;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.width / 2) / this.zoom + this.camX,
      y: (sy - this.height / 2) / this.zoom + this.camY
    };
  }

  hitTestTile(clientX, clientY) {
    const state = this.getState();
    const L = this.getLayout(state);
    if (!L) return -1;
    const w = this.screenToWorld(clientX, clientY);
    const tryAt = (wx, wy) => {
      const fx = (wx / HW + wy / HH) / 2;
      const fy = (wy / HH - wx / HW) / 2;
      const k = `${Math.round(fx)},${Math.round(fy)}`;
      if (L.roadSet.has(k)) return L.roadSet.get(k);
      if (L.lotSet.has(k)) return L.lotSet.get(k);
      return -1;
    };
    let hit = tryAt(w.x, w.y);
    // Tapping a tall building's upper part: probe slightly lower on screen
    if (hit < 0) hit = tryAt(w.x, w.y + 34);
    if (hit < 0) hit = tryAt(w.x, w.y + 68);
    return hit;
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1) {
        this.dragStart = { x: e.clientX, y: e.clientY, camX: this.targetCamX, camY: this.targetCamY };
        this.dragMoved = false;
      } else if (this.pointers.size === 2) {
        const pts = Array.from(this.pointers.values());
        this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.pinchStartZoom = this.targetZoom;
        this.dragMoved = true;
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 1 && this.dragStart) {
        const dx = e.clientX - this.dragStart.x;
        const dy = e.clientY - this.dragStart.y;
        if (Math.hypot(dx, dy) > 8) {
          this.dragMoved = true;
          this.autoFollow = false;
        }
        if (this.dragMoved) {
          this.targetCamX = this.dragStart.camX - dx / this.zoom;
          this.targetCamY = this.dragStart.camY - dy / this.zoom;
          this.clampCamera();
        }
      } else if (this.pointers.size === 2 && this.pinchStartDist > 0) {
        const pts = Array.from(this.pointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.targetZoom = Math.max(0.22, Math.min(1.8, this.pinchStartZoom * (dist / this.pinchStartDist)));
      }
    });

    const endPtr = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const wasTap = this.pointers.size === 1 && !this.dragMoved;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size === 0) this.dragStart = null;
      if (wasTap) {
        const hit = this.hitTestTile(e.clientX, e.clientY);
        if (hit >= 0 && this.onTileTap) {
          this.selectedTile = hit;
          this.onTileTap(hit);
        }
      }
    };
    this.canvas.addEventListener('pointerup', endPtr);
    this.canvas.addEventListener('pointercancel', endPtr);

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoomBy(e.deltaY < 0 ? 1.12 : 0.89);
    }, { passive: false });
  }

  clampCamera() {
    if (!this.bounds) return;
    const b = this.bounds;
    this.targetCamX = Math.max(b.minX, Math.min(b.maxX, this.targetCamX));
    this.targetCamY = Math.max(b.minY, Math.min(b.maxY, this.targetCamY));
  }

  // ===== Update =====
  update() {
    const state = this.getState();
    if (!state) return;
    this.getLayout(state);

    for (const p of state.players) {
      if (p.bankrupt) continue;
      const [dgx, dgy] = this.roadCell(p.pos);
      let tp = this.tokenPos[p.id];
      if (!tp) {
        tp = this.tokenPos[p.id] = { gx: dgx, gy: dgy, hop: 0, face: 1, moving: false, walkT: 0 };
        continue;
      }
      const dx = dgx - tp.gx;
      const dy = dgy - tp.gy;
      const dist = Math.hypot(dx, dy);
      if (dist > 3.2) {
        // Teleport (hospital, prison, cards): poof instead of walking through houses
        const from = iso(tp.gx, tp.gy);
        for (let i = 0; i < 10; i++) {
          this.particles.push({ x: from.x, y: from.y - 26, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, r: 6 + Math.random() * 6, color: 'rgba(255,255,255,0.9)', life: 0.8 });
        }
        tp.gx = dgx; tp.gy = dgy; tp.hop = 0; tp.moving = false;
      } else if (dist > 0.02) {
        const k = 0.24;
        tp.gx += dx * k;
        tp.gy += dy * k;
        const sx = (dx - dy); // screen-x direction of travel
        if (Math.abs(sx) > 0.05) tp.face = sx > 0 ? 1 : -1;
        tp.moving = true;
        tp.walkT += 0.35;
        tp.hop = Math.abs(Math.sin(tp.walkT)) * 7;
      } else {
        tp.gx = dgx; tp.gy = dgy;
        tp.moving = false;
        tp.hop *= 0.6;
      }
    }

    if (this.autoFollow && state.players[state.turnIndex]) {
      const tp = this.tokenPos[state.players[state.turnIndex].id];
      if (tp) {
        const w = iso(tp.gx, tp.gy);
        this.targetCamX = w.x;
        this.targetCamY = w.y - 30;
      }
    }

    this.camX += (this.targetCamX - this.camX) * 0.14;
    this.camY += (this.targetCamY - this.camY) * 0.14;
    this.zoom += (this.targetZoom - this.zoom) * 0.14;
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - 0.016);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.14; pt.life -= 0.022;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.y -= 0.8; ft.life -= 0.013;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  // ===== Draw =====
  draw() {
    const ctx = this.ctx;
    const state = this.getState();
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#3D8FD8');
    grad.addColorStop(1, '#1B5FA8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    if (!state) { ctx.restore(); return; }
    const L = this.getLayout(state);
    const look = MAP_LOOK[state.mapId] || MAP_LOOK.taiwan;

    const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * 14 : 0;
    const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * 14 : 0;
    ctx.translate(this.width / 2 + shakeX, this.height / 2 + shakeY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    this.drawWater(ctx, L);
    this.drawGround(ctx, L, look);
    this.drawRoads(ctx, L, state);
    this.drawLotGrounds(ctx, L, state, look);

    // Depth-sorted standing objects
    const objs = [];
    for (const d of L.decor) {
      objs.push({ depth: d.gx + d.gy, fn: () => this.drawDecor(ctx, d, look, state.mapId) });
    }
    objs.push({ depth: L.landmark.gx + L.landmark.gy + 0.4, fn: () => this.drawLandmark(ctx, L.landmark, state.map) });
    for (const tile of state.tiles) {
      const [lx, ly] = L.lots[tile.index];
      objs.push({ depth: lx + ly + 0.1, fn: () => this.drawLotBuilding(ctx, tile, state, lx, ly) });
      const [rx, ry] = L.road[tile.index];
      if (tile.type === 'start') objs.push({ depth: rx + ry + 0.45, fn: () => this.drawStartGate(ctx, rx, ry) });
      if (tile.trap) objs.push({ depth: rx + ry + 0.2, fn: () => this.drawTrap(ctx, tile.trap, rx, ry) });
    }
    if (state.mapDeities) {
      for (const md of state.mapDeities) {
        const c = L.road[md.pos];
        if (c) objs.push({ depth: c[0] + c[1] + 0.3, fn: () => this.drawMapDeity(ctx, c, md.deityId, md.pos) });
      }
    }
    const groups = {};
    for (const p of state.players) {
      if (p.bankrupt) continue;
      (groups[p.pos] = groups[p.pos] || []).push(p);
    }
    for (const p of state.players) {
      if (p.bankrupt || !this.tokenPos[p.id]) continue;
      const tp = this.tokenPos[p.id];
      const g = groups[p.pos] || [p];
      const idx = g.indexOf(p);
      const offs = g.length === 1 ? [[0, 0]] : [[-0.2, -0.05], [0.15, 0.2], [-0.05, 0.25], [0.25, -0.1]];
      const o = offs[idx % offs.length];
      objs.push({ depth: tp.gx + tp.gy + 0.5 + o[0] + o[1], fn: () => this.drawPlayer(ctx, p, tp, o, state) });
    }
    objs.sort((a, b) => a.depth - b.depth);
    for (const o of objs) o.fn();

    this.drawOverlays(ctx, state, L);
    this.drawEffects(ctx);
    ctx.restore();
  }

  drawWater(ctx, L) {
    const b = this.bounds;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const shift = Math.sin(this.time * 1.3) * 12;
    for (let y = b.minY - 400; y <= b.maxY + 400; y += 70) {
      for (let x = b.minX - 500; x <= b.maxX + 500; x += 180) {
        const ox = x + (((y / 70) | 0) % 2 === 0 ? shift : -shift) + ((y / 70) % 2) * 90;
        ctx.beginPath();
        ctx.moveTo(ox, y);
        ctx.quadraticCurveTo(ox + 18, y - 6, ox + 36, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  diamond(ctx, gx, gy, s = 1) {
    const c = iso(gx, gy);
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - HH * s);
    ctx.lineTo(c.x + HW * s, c.y);
    ctx.lineTo(c.x, c.y + HH * s);
    ctx.lineTo(c.x - HW * s, c.y);
    ctx.closePath();
    return c;
  }

  drawGround(ctx, L, look) {
    const pad = 0.5;
    const A = iso(L.minX - pad, L.minY - pad);
    const B = iso(L.maxX + pad, L.minY - pad);
    const C = iso(L.maxX + pad, L.maxY + pad);
    const D = iso(L.minX - pad, L.maxY + pad);
    const T = 26;
    ctx.save();
    // Shadow in water
    ctx.fillStyle = 'rgba(8,30,70,0.3)';
    ctx.beginPath();
    ctx.moveTo(A.x + 18, A.y + 40); ctx.lineTo(B.x + 18, B.y + 40); ctx.lineTo(C.x + 18, C.y + 40); ctx.lineTo(D.x + 18, D.y + 40);
    ctx.closePath(); ctx.fill();
    // Cliff sides
    ctx.fillStyle = '#B5824A';
    ctx.beginPath();
    ctx.moveTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.lineTo(C.x, C.y + T); ctx.lineTo(B.x, B.y + T); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8E6234';
    ctx.beginPath();
    ctx.moveTo(D.x, D.y); ctx.lineTo(C.x, C.y); ctx.lineTo(C.x, C.y + T); ctx.lineTo(D.x, D.y + T); ctx.closePath(); ctx.fill();
    // Sand rim
    ctx.fillStyle = look.sand;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.lineTo(D.x, D.y); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Grass checker cells
    for (let gy = L.minY; gy <= L.maxY; gy++) {
      for (let gx = L.minX; gx <= L.maxX; gx++) {
        const edge = gx === L.minX || gx === L.maxX || gy === L.minY || gy === L.maxY;
        if (edge) continue;
        this.diamond(ctx, gx, gy, 1.01);
        ctx.fillStyle = (gx + gy) % 2 === 0 ? look.grass : look.grass2;
        ctx.fill();
      }
    }
  }

  drawRoads(ctx, L, state) {
    const n = L.road.length;
    // Paved tiles
    for (let i = 0; i < n; i++) {
      const [gx, gy] = L.road[i];
      this.diamond(ctx, gx, gy, 1);
      ctx.fillStyle = '#CDBB94';
      ctx.fill();
      this.diamond(ctx, gx, gy, 0.86);
      ctx.fillStyle = '#E3D4AE';
      ctx.fill();
    }
    // Centre dashes following the route
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const c = iso(L.road[i % n][0], L.road[i % n][1]);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    }
    ctx.stroke();
    ctx.restore();

    // Tile markers on the road (owner colour / group colour / special icon)
    for (const tile of state.tiles) {
      const [gx, gy] = L.road[tile.index];
      const owner = tile.ownerId !== null && tile.ownerId !== undefined
        ? state.players.find(p => p.id === tile.ownerId && !p.bankrupt) : null;
      if (tile.type === 'land' || tile.type === 'commercial') {
        const c = this.diamond(ctx, gx, gy, 0.42);
        ctx.fillStyle = owner ? owner.color : 'rgba(255,255,255,0.75)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = tile.color || '#999';
        ctx.stroke();
        if (tile.type === 'commercial') {
          ctx.fillStyle = owner ? '#FFF' : (tile.color || '#999');
          ctx.font = `900 13px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★', c.x, c.y + 1);
        }
      } else if (tile.type !== 'start') {
        const meta = {
          bank: ['#2563EB', '$'], hospital: ['#DC2626', '✚'], prison: ['#475569', '#'],
          shop: ['#DB2777', '卡'], news: ['#EA580C', '報'], chance: ['#7C3AED', '?'],
          ticket: ['#16A34A', '券'], minigame: ['#CA8A04', '遊']
        }[tile.type] || ['#64748B', '•'];
        const c = this.diamond(ctx, gx, gy, 0.46);
        ctx.fillStyle = meta[0];
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFF';
        ctx.stroke();
        ctx.fillStyle = '#FFF';
        ctx.font = `900 15px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta[1], c.x, c.y + 1);
      }
    }
  }

  drawLotGrounds(ctx, L, state, look) {
    for (const tile of state.tiles) {
      const [gx, gy] = L.lots[tile.index];
      const owner = tile.ownerId !== null && tile.ownerId !== undefined
        ? state.players.find(p => p.id === tile.ownerId && !p.bankrupt) : null;
      const isProp = tile.type === 'land' || tile.type === 'commercial';
      this.diamond(ctx, gx, gy, 0.96);
      if (isProp) {
        ctx.fillStyle = owner ? shade(owner.color, 0.55) : look.lot;
        ctx.fill();
        ctx.lineWidth = owner ? 3 : 2;
        ctx.strokeStyle = owner ? owner.color : 'rgba(110,80,40,0.45)';
        ctx.stroke();
      } else {
        ctx.fillStyle = '#D9D2C3';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(90,80,60,0.35)';
        ctx.stroke();
      }
    }
  }

  // ===== Isometric primitives =====
  P(cx, cy, u, v, z) {
    return [cx + (u - v) * HW, cy + (u + v) * HH - z];
  }

  poly(ctx, pts, fill, stroke = 'rgba(40,25,10,0.55)', lw = 1.2) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  box(ctx, cx, cy, w, d, h, color, z0 = 0, topColor = null) {
    const u = w / 2;
    const v = d / 2;
    const P = (a, b, z) => this.P(cx, cy, a, b, z);
    // left face (+v)
    this.poly(ctx, [P(-u, v, z0), P(u, v, z0), P(u, v, z0 + h), P(-u, v, z0 + h)], shade(color, -0.22));
    // right face (+u)
    this.poly(ctx, [P(u, -v, z0), P(u, v, z0), P(u, v, z0 + h), P(u, -v, z0 + h)], shade(color, -0.05));
    // top
    this.poly(ctx, [P(-u, -v, z0 + h), P(u, -v, z0 + h), P(u, v, z0 + h), P(-u, v, z0 + h)], topColor || shade(color, 0.18));
  }

  windows(ctx, cx, cy, w, d, z0, h, rows, cols, color = '#9BD3F5') {
    const u = w / 2;
    const v = d / 2;
    const P = (a, b, z) => this.P(cx, cy, a, b, z);
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const zb = z0 + r * rh + rh * 0.28;
      const zt = z0 + r * rh + rh * 0.78;
      for (let c = 0; c < cols; c++) {
        const t0 = -u + (w / cols) * (c + 0.25);
        const t1 = -u + (w / cols) * (c + 0.75);
        this.poly(ctx, [P(t0, v, zb), P(t1, v, zb), P(t1, v, zt), P(t0, v, zt)], shade(color, -0.15), null);
        const s0 = -v + (d / cols) * (c + 0.25);
        const s1 = -v + (d / cols) * (c + 0.75);
        this.poly(ctx, [P(u, s0, zb), P(u, s1, zb), P(u, s1, zt), P(u, s0, zt)], color, null);
      }
    }
  }

  gableRoof(ctx, cx, cy, w, d, zb, rh, color) {
    const u = w / 2 + 0.04;
    const v = d / 2 + 0.04;
    const P = (a, b, z) => this.P(cx, cy, a, b, z);
    this.poly(ctx, [P(-u, -v, zb), P(u, -v, zb), P(u, 0, zb + rh), P(-u, 0, zb + rh)], shade(color, -0.3));
    this.poly(ctx, [P(u, -v, zb), P(u, v, zb), P(u, 0, zb + rh)], shade(color, -0.12));
    this.poly(ctx, [P(-u, v, zb), P(u, v, zb), P(u, 0, zb + rh), P(-u, 0, zb + rh)], color);
  }

  pyramidRoof(ctx, cx, cy, w, d, zb, rh, color) {
    const u = w / 2 + 0.04;
    const v = d / 2 + 0.04;
    const P = (a, b, z) => this.P(cx, cy, a, b, z);
    const apex = P(0, 0, zb + rh);
    this.poly(ctx, [P(-u, v, zb), P(u, v, zb), apex], color);
    this.poly(ctx, [P(u, -v, zb), P(u, v, zb), apex], shade(color, -0.15));
  }

  sign(ctx, x, y, text, bg = '#FFF8E1', fg = '#3B2314', size = 12, border = '#7A4B1E') {
    ctx.save();
    ctx.font = `900 ${size}px ${FONT}`;
    const tw = ctx.measureText(text).width;
    const w = tw + 12;
    const h = size + 8;
    ctx.fillStyle = border;
    ctx.fillRect(x - 1.5, y, 3, 10);
    roundRect(ctx, x - w / 2, y - h, w, h, 4);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y - h / 2 + 0.5);
    ctx.restore();
  }

  // ===== Scenery =====
  drawDecor(ctx, d, look, mapId) {
    const c = iso(d.gx, d.gy);
    const jx = (d.v - 0.5) * 30;
    const jy = (d.v - 0.5) * 10;
    const x = c.x + jx;
    const y = c.y + jy;
    if (d.kind === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(x, y + 2, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
      if (mapId === 'taiwan' && d.v > 0.6) {
        // palm tree
        ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6, y - 22, x + 2, y - 44); ctx.stroke();
        ctx.fillStyle = '#2E9E4F';
        for (let k = 0; k < 5; k++) {
          const a = -Math.PI / 2 + (k - 2) * 0.75;
          ctx.beginPath();
          ctx.ellipse(x + 2 + Math.cos(a) * 14, y - 44 + Math.sin(a) * 8 + 6, 15, 5, a, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }
      const s = 0.8 + d.v * 0.5;
      ctx.fillStyle = '#7A4A22';
      ctx.fillRect(x - 3, y - 14 * s, 6, 14 * s);
      ctx.fillStyle = look.tree;
      ctx.beginPath(); ctx.arc(x, y - 26 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 9 * s, y - 18 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 9 * s, y - 19 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = look.tree2;
      ctx.beginPath(); ctx.arc(x - 4 * s, y - 31 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'bush') {
      ctx.fillStyle = look.tree;
      ctx.beginPath(); ctx.ellipse(x, y - 5, 16, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = look.tree2;
      ctx.beginPath(); ctx.ellipse(x - 4, y - 8, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (d.kind === 'flower') {
      this.diamond(ctx, d.gx, d.gy, 0.45);
      ctx.fillStyle = '#6B8E3A'; ctx.fill();
      const cols = ['#F43F5E', '#FACC15', '#F8FAFC', '#A855F7'];
      for (let k = 0; k < 9; k++) {
        ctx.fillStyle = cols[k % 4];
        ctx.beginPath();
        ctx.arc(c.x + ((k * 13) % 34) - 17, c.y + ((k * 7) % 14) - 7, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (d.kind === 'pond') {
      ctx.fillStyle = '#5DB7E8';
      ctx.beginPath(); ctx.ellipse(c.x, c.y, 40, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(c.x - 8, c.y - 3, 14 + Math.sin(this.time * 2) * 2, 5, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (d.kind === 'npchouse') {
      const roof = ['#B45309', '#475569', '#9F1239', '#1D4ED8'][Math.floor(d.v * 4) % 4];
      this.box(ctx, c.x, c.y, 0.48, 0.42, 16, '#F5EBDD');
      this.gableRoof(ctx, c.x, c.y, 0.48, 0.42, 16, 14, roof);
    }
  }

  drawLandmark(ctx, lm, map) {
    const c = iso(lm.gx, lm.gy);
    const x = c.x;
    const y = c.y;
    ctx.save();
    this.diamond(ctx, lm.gx, lm.gy, 1.6);
    ctx.fillStyle = 'rgba(255,248,225,0.85)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(160,120,60,0.6)';
    ctx.stroke();

    if (map.id === 'taiwan') {
      // stepped bamboo-style skyscraper
      let z = 0;
      this.box(ctx, x, y, 0.7, 0.7, 26, '#5FA8A0');
      z = 26;
      for (let k = 0; k < 7; k++) {
        const w = 0.46 + k * 0.012;
        this.box(ctx, x, y, w, w, 20, k % 2 ? '#3E8E86' : '#56A79E', z);
        this.windows(ctx, x, y, w, w, z, 20, 1, 3, '#BDEBF2');
        z += 20;
      }
      this.box(ctx, x, y, 0.22, 0.22, 26, '#2F7A73', z);
      ctx.strokeStyle = '#2F7A73'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y - z - 26); ctx.lineTo(x, y - z - 58); ctx.stroke();
    } else if (map.id === 'china') {
      // multi-tier pagoda
      let z = 0;
      for (let k = 0; k < 5; k++) {
        const w = 0.8 - k * 0.11;
        this.box(ctx, x, y, w, w, 24, '#F3E3C3', z);
        this.pyramidRoof(ctx, x, y, w + 0.22, w + 0.22, z + 24, 12, '#C62828');
        z += 34;
      }
      ctx.fillStyle = '#F2C230';
      ctx.beginPath(); ctx.arc(x, y - z - 6, 6, 0, Math.PI * 2); ctx.fill();
    } else if (map.id === 'japan') {
      // snow-capped mountain + torii
      ctx.fillStyle = '#5B7FBF';
      ctx.save(); ctx.translate(x, y); ctx.scale(0.75, 0.75); ctx.translate(-x, -y);
      ctx.beginPath(); ctx.moveTo(x - 110, y + 20); ctx.lineTo(x - 20, y - 130); ctx.lineTo(x + 20, y - 130); ctx.lineTo(x + 110, y + 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7898D0';
      ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.lineTo(x + 20, y - 130); ctx.lineTo(x + 110, y + 20); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 130); ctx.lineTo(x + 20, y - 130); ctx.lineTo(x + 46, y - 92); ctx.lineTo(x + 26, y - 100);
      ctx.lineTo(x + 10, y - 86); ctx.lineTo(x - 6, y - 102); ctx.lineTo(x - 26, y - 90); ctx.lineTo(x - 46, y - 92); ctx.closePath(); ctx.fill();
      ctx.restore();
      // torii in front
      const tx = x + 40;
      const ty = y + 30;
      ctx.fillStyle = '#D32F2F';
      ctx.fillRect(tx - 26, ty - 46, 6, 46);
      ctx.fillRect(tx + 20, ty - 46, 6, 46);
      ctx.fillRect(tx - 34, ty - 54, 68, 7);
      ctx.fillRect(tx - 28, ty - 42, 56, 5);
    } else {
      // domed capitol hall
      this.box(ctx, x, y, 1.1, 0.6, 30, '#F1F1EC');
      this.windows(ctx, x, y, 1.1, 0.6, 0, 30, 2, 5, '#A9C5E8');
      this.box(ctx, x, y, 0.5, 0.5, 18, '#ECECE4', 30);
      ctx.fillStyle = '#F8F8F2';
      ctx.beginPath(); ctx.ellipse(x, y - 48, 34, 34, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#E2C26C';
      ctx.fillRect(x - 3, y - 98, 6, 18);
      // flag
      ctx.fillStyle = '#B91C1C'; ctx.fillRect(x + 3, y - 98, 20, 10);
      ctx.fillStyle = '#1E3A8A'; ctx.fillRect(x + 3, y - 98, 8, 5);
    }
    this.sign(ctx, x, y + 46, `大富翁4・${map.name}`, '#FFF3C4', '#7A2E0E', 15, '#B45309');
    ctx.restore();
  }

  // ===== Buildings =====
  drawLotBuilding(ctx, tile, state, gx, gy) {
    const c = iso(gx, gy);
    const x = c.x;
    const y = c.y;
    const owner = tile.ownerId !== null && tile.ownerId !== undefined
      ? state.players.find(p => p.id === tile.ownerId && !p.bankrupt) : null;

    if (tile.type === 'land' || tile.type === 'commercial') {
      if (!owner) {
        // For-sale signboard
        this.sign(ctx, x, y - 6, `$${Math.round(tile.price * (state.priceIndex || 1)).toLocaleString('en-US')}`, '#FFFFFF', '#B45309', 11, tile.color || '#7A4B1E');
        if (this.zoom > 0.6) {
          ctx.save();
          ctx.font = `800 10px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.strokeText(tile.name, x, y + 16);
          ctx.fillStyle = '#3B2314';
          ctx.fillText(tile.name, x, y + 16);
          ctx.restore();
        }
        return;
      }
      if (tile.type === 'commercial' && tile.commercialType) {
        this.drawCommercial(ctx, x, y, tile, owner);
      } else {
        this.drawHouse(ctx, x, y, tile.level || 0, owner, tile.type === 'commercial');
      }
      return;
    }
    this.drawSpecialBuilding(ctx, x, y, tile);
  }

  drawFlag(ctx, x, y, color, h = 40) {
    ctx.fillStyle = '#5B3A1E';
    ctx.fillRect(x - 1.5, y - h, 3, h);
    const wave = Math.sin(this.time * 5 + x) * 3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y - h);
    ctx.quadraticCurveTo(x + 12, y - h + 3 + wave, x + 24, y - h + 1);
    ctx.lineTo(x + 24, y - h + 15);
    ctx.quadraticCurveTo(x + 12, y - h + 17 + wave, x + 1.5, y - h + 14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  drawHouse(ctx, x, y, lv, owner, isBigLot) {
    const roof = owner.color;
    if (lv === 0) {
      this.drawFlag(ctx, x - 4, y + 4, owner.color, isBigLot ? 48 : 38);
      return;
    }
    if (lv === 1) {
      this.box(ctx, x, y, 0.46, 0.42, 18, '#FFF6E6');
      this.windows(ctx, x, y, 0.46, 0.42, 0, 18, 1, 2, '#8FCBEA');
      this.gableRoof(ctx, x, y, 0.46, 0.42, 18, 16, roof);
    } else if (lv === 2) {
      this.box(ctx, x, y, 0.56, 0.5, 30, '#FFF1DA');
      this.windows(ctx, x, y, 0.56, 0.5, 0, 30, 2, 2, '#8FCBEA');
      this.gableRoof(ctx, x, y, 0.56, 0.5, 30, 18, roof);
    } else if (lv === 3) {
      this.box(ctx, x + 14, y - 6, 0.4, 0.36, 22, '#FDE9CF');
      this.gableRoof(ctx, x + 14, y - 6, 0.4, 0.36, 22, 13, shade(roof, -0.1));
      this.box(ctx, x - 6, y + 6, 0.5, 0.48, 36, '#FFF4E2');
      this.windows(ctx, x - 6, y + 6, 0.5, 0.48, 0, 36, 2, 2, '#8FCBEA');
      this.pyramidRoof(ctx, x - 6, y + 6, 0.5, 0.48, 36, 20, roof);
    } else if (lv === 4) {
      this.box(ctx, x, y, 0.6, 0.56, 68, '#E9EEF5', 0, shade(roof, 0.2));
      this.windows(ctx, x, y, 0.6, 0.56, 4, 62, 5, 3, '#7FC4EE');
      this.box(ctx, x, y, 0.3, 0.3, 8, roof, 68);
    } else {
      this.box(ctx, x, y, 0.66, 0.62, 18, '#F7E7B0');
      this.box(ctx, x, y, 0.52, 0.5, 82, '#FCD34D', 18);
      this.windows(ctx, x, y, 0.52, 0.5, 22, 74, 6, 3, '#FFF7D6');
      this.pyramidRoof(ctx, x, y, 0.52, 0.5, 100, 26, roof);
      ctx.strokeStyle = '#B45309'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, y - 126); ctx.lineTo(x, y - 146); ctx.stroke();
      const glow = 0.5 + Math.sin(this.time * 4) * 0.5;
      ctx.fillStyle = `rgba(255,59,48,${0.5 + glow * 0.5})`;
      ctx.beginPath(); ctx.arc(x, y - 147, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    // Small owner pennant on every house
    this.drawFlag(ctx, x + 30, y + 6, owner.color, 26);
  }

  drawCommercial(ctx, x, y, tile, owner) {
    const ct = COMMERCIAL_TYPES[tile.commercialType];
    const lv = Math.max(1, tile.level || 1);
    const roof = owner.color;
    let topZ = 40;
    switch (tile.commercialType) {
      case 'hotel': {
        const h = 54 + lv * 12;
        this.box(ctx, x, y, 0.7, 0.6, h, '#F3E8F0', 0, shade(roof, 0.25));
        this.windows(ctx, x, y, 0.7, 0.6, 6, h - 10, Math.min(8, 3 + lv), 3, '#F9C9DB');
        topZ = h;
        break;
      }
      case 'mall': {
        const h = 30 + lv * 6;
        this.box(ctx, x, y, 0.86, 0.78, h, '#FFF1D6', 0, shade(roof, 0.25));
        this.windows(ctx, x, y, 0.86, 0.78, 4, h - 8, 2, 4, '#9FE0F2');
        topZ = h;
        break;
      }
      case 'gas': {
        // canopy on pillars + kiosk
        const P = (a, b, z) => this.P(x, y, a, b, z);
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 3;
        for (const [a, b] of [[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3]]) {
          const p0 = P(a, b, 0); const p1 = P(a, b, 34);
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        }
        this.box(ctx, x, y, 0.22, 0.12, 14, '#EF4444');
        this.box(ctx, x, y, 0.8, 0.8, 7, roof, 34, '#FFFFFF');
        topZ = 41;
        break;
      }
      case 'lab': {
        this.box(ctx, x, y, 0.74, 0.66, 30, '#E6F4F1', 0, '#CDE8E2');
        this.windows(ctx, x, y, 0.74, 0.66, 4, 24, 2, 4, '#7DD3C0');
        const top = this.P(x, y, 0, 0, 30);
        ctx.fillStyle = '#E8F1F5';
        ctx.beginPath(); ctx.ellipse(top[0], top[1], 26, 26, 0, Math.PI, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = '#334155'; ctx.fillRect(top[0] - 3, top[1] - 26, 6, 26);
        topZ = 56;
        break;
      }
      case 'park': {
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath(); ctx.ellipse(x, y, 52, 24, 0, 0, Math.PI * 2); ctx.fill();
        // ferris wheel
        const cx = x + 4;
        const cy = y - 48;
        ctx.strokeStyle = '#64748B'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 18, y - 2); ctx.lineTo(cx, cy); ctx.lineTo(cx + 18, y - 2); ctx.stroke();
        ctx.strokeStyle = roof; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.stroke();
        const rot = this.time * 0.6;
        for (let k = 0; k < 8; k++) {
          const a = rot + (k * Math.PI) / 4;
          ctx.strokeStyle = 'rgba(100,116,139,0.8)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); ctx.stroke();
          ctx.fillStyle = ['#F43F5E', '#FACC15', '#38BDF8', '#A855F7'][k % 4];
          ctx.fillRect(cx + Math.cos(a) * 34 - 4, cy + Math.sin(a) * 34 - 2, 8, 8);
        }
        topZ = 84;
        break;
      }
      default:
        this.box(ctx, x, y, 0.7, 0.6, 40, '#EEE');
    }
    this.sign(ctx, x, y - topZ - 8, `${ct.name}${tile.commercialType !== 'park' ? ' ' + '★'.repeat(Math.min(5, lv)) : ''}`, shade(ct.color, 0.85), shade(ct.color, -0.35), 11, ct.color);
    this.drawFlag(ctx, x + 40, y + 4, owner.color, 26);
  }

  drawSpecialBuilding(ctx, x, y, tile) {
    switch (tile.type) {
      case 'bank': {
        this.box(ctx, x, y, 0.78, 0.66, 8, '#E5E7EB');
        this.box(ctx, x, y, 0.68, 0.56, 34, '#F8FAFC', 8);
        const P = (a, b, z) => this.P(x, y, a, b, z);
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 4;
        for (let k = 0; k < 4; k++) {
          const a = -0.28 + k * 0.19;
          const p0 = P(a, 0.29, 8); const p1 = P(a, 0.29, 42);
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        }
        this.gableRoof(ctx, x, y, 0.72, 0.6, 42, 14, '#94A3B8');
        this.sign(ctx, x, y - 66, `🏦 ${tile.name}`, '#DBEAFE', '#1E3A8A', 11, '#2563EB');
        break;
      }
      case 'hospital': {
        this.box(ctx, x, y, 0.72, 0.6, 46, '#FFFFFF', 0, '#F1F5F9');
        this.windows(ctx, x, y, 0.72, 0.6, 4, 40, 3, 3, '#BAE6FD');
        const t = this.P(x, y, 0, 0, 46);
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(t[0] - 4, t[1] - 13, 8, 26);
        ctx.fillRect(t[0] - 13, t[1] - 4, 26, 8);
        this.sign(ctx, x, y - 70, `🏥 ${tile.name}`, '#FEE2E2', '#991B1B', 11, '#DC2626');
        break;
      }
      case 'prison': {
        this.box(ctx, x, y, 0.8, 0.72, 16, '#94A3B8');
        this.box(ctx, x, y, 0.5, 0.44, 30, '#64748B', 0);
        const P = (a, b, z) => this.P(x, y, a, b, z);
        ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          const a = -0.2 + k * 0.1;
          const p0 = P(a, 0.22, 6); const p1 = P(a, 0.22, 26);
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        }
        this.box(ctx, x + 30, y - 10, 0.16, 0.16, 50, '#475569');
        this.pyramidRoof(ctx, x + 30, y - 10, 0.2, 0.2, 50, 10, '#1E293B');
        this.sign(ctx, x, y - 52, `🚔 ${tile.name}`, '#E2E8F0', '#1E293B', 11, '#475569');
        break;
      }
      case 'shop': {
        this.box(ctx, x, y, 0.6, 0.52, 26, '#FDF2F8');
        const P = (a, b, z) => this.P(x, y, a, b, z);
        for (let k = 0; k < 6; k++) {
          const a0 = -0.33 + k * 0.11;
          const a1 = a0 + 0.11;
          this.poly(ctx, [P(a0, 0.28, 24), P(a1, 0.28, 24), P(a1, 0.44, 14), P(a0, 0.44, 14)], k % 2 ? '#FFFFFF' : '#EC4899', 'rgba(0,0,0,0.2)', 0.8);
        }
        this.gableRoof(ctx, x, y, 0.6, 0.52, 26, 12, '#BE185D');
        this.sign(ctx, x, y - 50, `🃏 ${tile.name}`, '#FCE7F3', '#9D174D', 11, '#DB2777');
        break;
      }
      case 'news': {
        this.box(ctx, x, y, 0.42, 0.36, 26, '#FFEDD5');
        this.windows(ctx, x, y, 0.42, 0.36, 4, 18, 1, 2, '#FFFFFF');
        this.gableRoof(ctx, x, y, 0.42, 0.36, 26, 10, '#EA580C');
        this.sign(ctx, x, y - 46, `📰 ${tile.name}`, '#FFF7ED', '#9A3412', 11, '#EA580C');
        break;
      }
      case 'chance': {
        this.box(ctx, x, y, 0.38, 0.38, 30, '#EDE9FE');
        this.pyramidRoof(ctx, x, y, 0.38, 0.38, 30, 18, '#7C3AED');
        const bob = Math.sin(this.time * 4) * 3;
        ctx.save();
        ctx.font = `900 26px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#FFF';
        ctx.strokeText('?', x, y - 60 + bob);
        ctx.fillStyle = '#7C3AED';
        ctx.fillText('?', x, y - 60 + bob);
        ctx.restore();
        break;
      }
      case 'ticket': {
        this.box(ctx, x, y, 0.4, 0.34, 24, '#DCFCE7');
        this.windows(ctx, x, y, 0.4, 0.34, 4, 16, 1, 1, '#FFFFFF');
        this.pyramidRoof(ctx, x, y, 0.4, 0.34, 24, 12, '#16A34A');
        this.sign(ctx, x, y - 46, `🎟️ ${tile.name}`, '#F0FDF4', '#166534', 11, '#16A34A');
        break;
      }
      case 'minigame': {
        // circus tent
        const stripes = 8;
        for (let k = 0; k < stripes; k++) {
          const a0 = Math.PI * (k / stripes);
          const a1 = Math.PI * ((k + 1) / stripes);
          ctx.fillStyle = k % 2 ? '#FFFFFF' : '#EAB308';
          ctx.beginPath();
          ctx.moveTo(x, y - 58);
          ctx.lineTo(x + Math.cos(a0) * 40, y + Math.sin(a0) * 14 - 14);
          ctx.lineTo(x + Math.cos(a1) * 40, y + Math.sin(a1) * 14 - 14);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#DC2626';
        ctx.beginPath(); ctx.moveTo(x, y - 74); ctx.lineTo(x + 14, y - 68); ctx.lineTo(x, y - 62); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5B3A1E'; ctx.fillRect(x - 1, y - 74, 2, 16);
        this.sign(ctx, x, y + 26, `🎮 ${tile.name}`, '#FEF9C3', '#854D0E', 10, '#CA8A04');
        break;
      }
      case 'start': {
        // little fountain plaza beside the start gate
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath(); ctx.ellipse(x, y, 30, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#60A5FA';
        ctx.beginPath(); ctx.ellipse(x, y - 2, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#CBD5E1'; ctx.fillRect(x - 3, y - 22, 6, 20);
        const sp = Math.sin(this.time * 6) * 2;
        ctx.fillStyle = 'rgba(191,219,254,0.9)';
        for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.arc(x + dx, y - 24 - Math.abs(dx) * -0.3 + sp, 3, 0, Math.PI * 2); ctx.fill(); }
        break;
      }
      default:
        break;
    }
  }

  drawStartGate(ctx, gx, gy) {
    const c = iso(gx, gy);
    const P = (a, b, z) => this.P(c.x, c.y, a, b, z);
    const L1 = P(-0.42, 0.42, 0); const L2 = P(-0.42, 0.42, 64);
    const R1 = P(0.42, -0.42, 0); const R2 = P(0.42, -0.42, 64);
    ctx.strokeStyle = '#B91C1C'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(L1[0], L1[1]); ctx.lineTo(L2[0], L2[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(R1[0], R1[1]); ctx.lineTo(R2[0], R2[1]); ctx.stroke();
    this.poly(ctx, [P(-0.5, 0.5, 60), P(0.5, -0.5, 60), P(0.5, -0.5, 76), P(-0.5, 0.5, 76)], '#DC2626', '#7F1D1D', 2);
    const m = P(0, 0, 68);
    ctx.save();
    ctx.font = `900 13px ${FONT}`;
    ctx.fillStyle = '#FFF7D6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('START', m[0], m[1]);
    ctx.restore();
  }

  drawTrap(ctx, trap, gx, gy) {
    const c = iso(gx, gy);
    if (trap === 'roadblock') {
      const P = (a, b, z) => this.P(c.x, c.y, a, b, z);
      this.poly(ctx, [P(-0.3, 0.3, 10), P(0.3, -0.3, 10), P(0.3, -0.3, 22), P(-0.3, 0.3, 22)], '#F97316', '#7C2D12', 1.5);
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const a = P(-0.2 + k * 0.2, 0.2 - k * 0.2, 10); const b = P(-0.1 + k * 0.2, 0.1 - k * 0.2, 22);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
      for (const t of [-0.25, 0.25]) {
        const a = P(t, -t, 0); const b = P(t, -t, 10);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#1F2937';
      ctx.beginPath(); ctx.ellipse(c.x, c.y - 4, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#374151';
      ctx.beginPath(); ctx.ellipse(c.x, c.y - 8, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
      const blink = Math.sin(this.time * 8) > 0;
      ctx.fillStyle = blink ? '#EF4444' : '#7F1D1D';
      ctx.beginPath(); ctx.arc(c.x, c.y - 11, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawMapDeity(ctx, cell, deityId, pos) {
    const d = DEITIES[deityId];
    if (!d) return;
    const c = iso(cell[0], cell[1]);
    const bob = Math.sin(this.time * 3.5 + pos) * 6;
    const y = c.y - 50 + bob;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
    // cloud
    ctx.fillStyle = d.good ? 'rgba(255,250,220,0.95)' : 'rgba(200,205,215,0.95)';
    for (const [dx, dy, r] of [[-14, 16, 10], [0, 18, 12], [14, 16, 10]]) {
      ctx.beginPath(); ctx.arc(c.x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(c.x, y, 19, 0, Math.PI * 2);
    ctx.fillStyle = d.good ? '#FEF08A' : '#CBD5E1';
    ctx.fill();
    ctx.strokeStyle = d.color; ctx.lineWidth = 3; ctx.stroke();
    ctx.font = '21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.icon, c.x, y + 1);
    ctx.restore();
  }

  // ===== Characters =====
  playerScreenPos(tp, o) {
    const w = iso(tp.gx + o[0], tp.gy + o[1]);
    return { x: w.x, y: w.y };
  }

  drawPlayer(ctx, p, tp, o, state) {
    const { x, y } = this.playerScreenPos(tp, o);
    const isTurn = state.players[state.turnIndex] && state.players[state.turnIndex].id === p.id;
    const idle = !tp.moving ? Math.sin(this.time * 3 + p.id) * 1.2 : 0;
    const lift = tp.hop + idle;
    const face = tp.face || 1;
    const swing = tp.moving ? Math.sin(tp.walkT * 2) : 0;
    const img = getCharImage(p.charId);
    const vehicle = p.vehicle || 'walk';

    ctx.save();
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath(); ctx.ellipse(x, y, vehicle === 'car' ? 26 : 15, vehicle === 'car' ? 10 : 6, 0, 0, Math.PI * 2); ctx.fill();

    if (isTurn) {
      ctx.strokeStyle = `rgba(250,204,21,${0.6 + Math.sin(this.time * 6) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y, 24, 11, 0, 0, Math.PI * 2); ctx.stroke();
    }

    let headY;
    if (vehicle === 'car') {
      const by = y - 6 - lift * 0.3;
      ctx.save();
      ctx.translate(x, by);
      ctx.scale(face, 1);
      // body
      roundRect(ctx, -26, -18, 52, 18, 7);
      ctx.fillStyle = p.color; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
      roundRect(ctx, -14, -30, 26, 14, 6);
      ctx.fillStyle = '#BFE6FA'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF7AE'; ctx.fillRect(20, -14, 6, 5);
      ctx.fillStyle = '#1F2937';
      for (const wx of [-16, 16]) { ctx.beginPath(); ctx.arc(wx, 0, 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      headY = by - 34;
      this.drawHead(ctx, img, x - face * 2, headY, 15, p.color);
    } else {
      const baseY = y - lift;
      if (vehicle === 'scooter') {
        ctx.save();
        ctx.translate(x, baseY);
        ctx.scale(face, 1);
        ctx.fillStyle = '#1F2937';
        ctx.beginPath(); ctx.arc(-13, -4, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(14, -4, 5, 0, Math.PI * 2); ctx.fill();
        roundRect(ctx, -18, -16, 30, 9, 4);
        ctx.fillStyle = p.color; ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(12, -12); ctx.lineTo(16, -30); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, -30); ctx.lineTo(20, -30); ctx.stroke();
        // seated body
        roundRect(ctx, -8, -30, 15, 15, 5);
        ctx.fillStyle = shade(p.color, 0.35); ctx.fill();
        ctx.stroke();
        ctx.restore();
        headY = baseY - 44;
      } else {
        ctx.save();
        ctx.translate(x, baseY);
        ctx.scale(face, 1);
        // legs
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-3, -12); ctx.lineTo(-3 - swing * 5, -1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(4, -12); ctx.lineTo(4 + swing * 5, -1); ctx.stroke();
        // body
        roundRect(ctx, -9, -26, 18, 16, 6);
        ctx.fillStyle = shade(p.color, 0.3); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
        // arms
        ctx.strokeStyle = shade(p.color, 0.1); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(-12 + swing * 4, -13); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8, -22); ctx.lineTo(12 - swing * 4, -13); ctx.stroke();
        ctx.restore();
        headY = baseY - 40;
      }
      this.drawHead(ctx, img, x, headY, 16, p.color);
    }
    tp.headY = headY;
    tp.sx = x;

    // Deity riding on shoulder
    if (p.deity) {
      const d = DEITIES[p.deity.id];
      if (d) {
        const db = Math.sin(this.time * 5) * 3;
        ctx.beginPath();
        ctx.arc(x + 20, headY - 14 + db, 11, 0, Math.PI * 2);
        ctx.fillStyle = d.good ? '#FEF08A' : '#E2E8F0';
        ctx.fill();
        ctx.strokeStyle = d.color; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(d.icon, x + 20, headY - 13 + db);
      }
    }

    let badge = '';
    if (p.hospitalTurns > 0) badge = `🏥${p.hospitalTurns}`;
    else if (p.prisonTurns > 0) badge = `🚔${p.prisonTurns}`;
    else if (p.sleepTurns > 0) badge = `💤${p.sleepTurns}`;
    else if (p.bombSteps > 0) badge = `💣${p.bombSteps}`;
    else if (p.turtleTurns > 0) badge = `🐢${p.turtleTurns}`;
    if (badge) {
      ctx.fillStyle = 'rgba(15,23,42,0.86)';
      roundRect(ctx, x - 20, headY + 14, 40, 16, 7);
      ctx.fill();
      ctx.fillStyle = '#FFF';
      ctx.font = `800 10px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(badge, x, headY + 22);
    }
    ctx.restore();
  }

  drawHead(ctx, img, x, y, r, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.clip();
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  // ===== Overlays (always on top) =====
  drawOverlays(ctx, state, L) {
    // Highlighted / selected road cells
    for (const idx of this.highlightTiles) {
      const c = L.road[idx];
      if (!c) continue;
      this.diamond(ctx, c[0], c[1], 0.95);
      ctx.fillStyle = `rgba(251,191,36,${0.3 + Math.sin(this.time * 7) * 0.15})`;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#F59E0B';
      ctx.stroke();
    }
    if (this.selectedTile >= 0 && L.road[this.selectedTile]) {
      for (const c of [L.road[this.selectedTile], L.lots[this.selectedTile]]) {
        this.diamond(ctx, c[0], c[1], 0.98);
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = '#2563EB';
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Active-player arrow and speech bubbles
    const now = performance.now();
    for (const p of state.players) {
      if (p.bankrupt) continue;
      const tp = this.tokenPos[p.id];
      if (!tp || tp.headY === undefined) continue;
      const isTurn = state.players[state.turnIndex] && state.players[state.turnIndex].id === p.id;
      if (isTurn) {
        const ay = tp.headY - 30 - Math.abs(Math.sin(this.time * 4)) * 8;
        ctx.beginPath();
        ctx.moveTo(tp.sx - 10, ay - 12);
        ctx.lineTo(tp.sx + 10, ay - 12);
        ctx.lineTo(tp.sx, ay);
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFF';
        ctx.stroke();
      }
      const b = this.bubbles[p.id];
      if (b && b.until > now) {
        this.drawBubble(ctx, tp.sx, tp.headY - (isTurn ? 50 : 24), b.text);
      } else if (b) {
        delete this.bubbles[p.id];
      }
    }
  }

  drawBubble(ctx, x, y, text) {
    ctx.save();
    ctx.font = `800 12px ${FONT}`;
    const maxW = 132;
    const lines = [];
    let line = '';
    for (const ch of text) {
      if (ctx.measureText(line + ch).width > maxW) { lines.push(line); line = ch; } else line += ch;
    }
    if (line) lines.push(line);
    const w = Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width))) + 16;
    const h = lines.length * 16 + 10;
    const bx = x - w / 2;
    const by = y - h - 10;
    roundRect(ctx, bx, by, w, h, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1F2937';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 6, by + h - 1);
    ctx.lineTo(x, by + h + 9);
    ctx.lineTo(x + 6, by + h - 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 6, by + h);
    ctx.lineTo(x, by + h + 9);
    ctx.lineTo(x + 6, by + h);
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, x, by + 13 + i * 16));
    ctx.restore();
  }

  drawEffects(ctx) {
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      if (pt.star) {
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.life * 6);
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = (k * 4 * Math.PI) / 5 - Math.PI / 2;
          ctx.lineTo(Math.cos(a) * pt.r * 1.5, Math.sin(a) * pt.r * 1.5);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const ft of this.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.6));
      ctx.font = `900 19px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
