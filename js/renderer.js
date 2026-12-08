// Lush 2.5D HTML5 Canvas Board Renderer with mobile touch pan, pinch-zoom & particles
import { getCharImage } from './art.js';
import { COMMERCIAL_TYPES, DEITIES, VEHICLES } from './data.js';

const GRID_COLS = 11;
const GRID_ROWS = 9;
const TILE_W = 104;
const TILE_H = 88;
const GAP = 10;
const STEP_X = TILE_W + GAP;
const STEP_Y = TILE_H + GAP;
const BOARD_W = GRID_COLS * STEP_X - GAP;
const BOARD_H = GRID_ROWS * STEP_Y - GAP;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class BoardRenderer {
  constructor(canvas, getState, onTileTap) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.getState = getState;
    this.onTileTap = onTileTap;

    // Camera in world coordinates (center of view)
    this.camX = BOARD_W / 2;
    this.camY = BOARD_H / 2;
    this.targetCamX = this.camX;
    this.targetCamY = this.camY;
    this.zoom = 0.85;
    this.targetZoom = 0.85;
    this.autoFollow = true;

    // Effects
    this.particles = [];
    this.floatTexts = [];
    this.shakeTime = 0;
    this.highlightTiles = new Set();
    this.selectedTile = -1;

    // Visual token interpolation: playerId -> { x, y, hop }
    this.tokenPos = {};

    // Pointer / touch tracking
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

    this.bindEvents();
    this.resize();
  }

  tileCenter(tile) {
    return {
      x: tile.gx * STEP_X + TILE_W / 2,
      y: tile.gy * STEP_Y + TILE_H / 2
    };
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
    this.autoFollow = false;
    this.targetCamX = BOARD_W / 2;
    this.targetCamY = BOARD_H / 2;
    const padX = 56;
    const padY = 56;
    const zx = (this.width - padX) / BOARD_W;
    const zy = (this.height - padY) / BOARD_H;
    this.targetZoom = Math.max(0.32, Math.min(1.05, Math.min(zx, zy)));
  }

  focusTile(tileIndex, zoomLevel = null) {
    const state = this.getState();
    if (!state || !state.tiles[tileIndex]) return;
    const c = this.tileCenter(state.tiles[tileIndex]);
    this.targetCamX = c.x;
    this.targetCamY = c.y;
    if (zoomLevel !== null) {
      this.targetZoom = zoomLevel;
    } else if (this.targetZoom < 0.72) {
      this.targetZoom = this.width < 520 ? 0.88 : 0.85;
    }
  }

  enableFollow(player) {
    this.autoFollow = true;
    if (player) {
      const preferred = this.width < 520 ? 0.78 : 0.84;
      this.focusTile(player.pos, Math.max(this.targetZoom, preferred));
    }
  }

  zoomBy(factor) {
    this.targetZoom = Math.max(0.34, Math.min(1.5, this.targetZoom * factor));
  }

  setHighlights(tileIndices = []) {
    this.highlightTiles = new Set(tileIndices);
  }

  spawnBurst(tileIndex, color = '#F59E0B', count = 18) {
    const state = this.getState();
    if (!state || !state.tiles[tileIndex]) return;
    const c = this.tileCenter(state.tiles[tileIndex]);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 4.2;
      this.particles.push({
        x: c.x,
        y: c.y - 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        r: 3.5 + Math.random() * 4,
        color,
        life: 1
      });
    }
  }

  spawnFloatText(tileIndex, text, color = '#16A34A') {
    const state = this.getState();
    if (!state || !state.tiles[tileIndex]) return;
    const c = this.tileCenter(state.tiles[tileIndex]);
    this.floatTexts.push({
      x: c.x,
      y: c.y - 28,
      text,
      color,
      life: 1
    });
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
    if (!state) return -1;
    const w = this.screenToWorld(clientX, clientY);
    for (const tile of state.tiles) {
      const x = tile.gx * STEP_X;
      const y = tile.gy * STEP_Y;
      if (w.x >= x && w.x <= x + TILE_W && w.y >= y && w.y <= y + TILE_H) {
        return tile.index;
      }
    }
    return -1;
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
        this.targetZoom = Math.max(0.32, Math.min(1.55, this.pinchStartZoom * (dist / this.pinchStartDist)));
      }
    });

    const endPtr = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const wasTap = this.pointers.size === 1 && !this.dragMoved;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size === 0) {
        this.dragStart = null;
      }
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
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      this.zoomBy(factor);
    }, { passive: false });
  }

  clampCamera() {
    this.targetCamX = Math.max(-80, Math.min(BOARD_W + 80, this.targetCamX));
    this.targetCamY = Math.max(-80, Math.min(BOARD_H + 80, this.targetCamY));
  }

  update() {
    const state = this.getState();
    if (!state) return;

    // Smoothly interpolate token positions
    for (const p of state.players) {
      if (p.bankrupt) continue;
      const tile = state.tiles[p.pos];
      if (!tile) continue;
      const dest = this.tileCenter(tile);
      if (!this.tokenPos[p.id]) {
        this.tokenPos[p.id] = { x: dest.x, y: dest.y, hop: 0 };
      } else {
        const tp = this.tokenPos[p.id];
        const dx = dest.x - tp.x;
        const dy = dest.y - tp.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1) {
          tp.x += dx * 0.28;
          tp.y += dy * 0.28;
          tp.hop = Math.min(18, dist * 0.35);
        } else {
          tp.x = dest.x;
          tp.y = dest.y;
          tp.hop *= 0.6;
        }
      }
    }

    // Auto-follow active player smoothly (gently biased toward board center so scenery & road ahead stay framed)
    if (this.autoFollow && state.players[state.turnIndex]) {
      const active = state.players[state.turnIndex];
      const tp = this.tokenPos[active.id];
      if (tp) {
        this.targetCamX = tp.x * 0.86 + (BOARD_W / 2) * 0.14;
        this.targetCamY = tp.y * 0.74 + (BOARD_H / 2) * 0.26;
      }
    }

    // Smooth camera lerp
    this.camX += (this.targetCamX - this.camX) * 0.14;
    this.camY += (this.targetCamY - this.camY) * 0.14;
    this.zoom += (this.targetZoom - this.zoom) * 0.14;

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - 0.016);

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.14;
      pt.life -= 0.025;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    // Floating texts
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const ft = this.floatTexts[i];
      ft.y -= 0.9;
      ft.life -= 0.015;
      if (ft.life <= 0) this.floatTexts.splice(i, 1);
    }
  }

  draw() {
    const ctx = this.ctx;
    const state = this.getState();
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Ocean background gradient
    const theme = state ? state.map.theme : { ocean: '#4FC3F7', oceanDeep: '#0288D1', land: '#A5D6A7', landInner: '#C8E6C9', accent: '#14B8A6' };
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, theme.ocean);
    grad.addColorStop(1, theme.oceanDeep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    if (!state) {
      ctx.restore();
      return;
    }

    // Apply camera transform + optional screen shake
    const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * 14 : 0;
    const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * 14 : 0;
    ctx.translate(this.width / 2 + shakeX, this.height / 2 + shakeY);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    // Draw ocean ripples
    this.drawOceanWaves(ctx);

    // Draw island platform beneath the board
    this.drawIslandBase(ctx, theme, state.map);

    // Draw road connection underlay
    this.drawRoadUnderlay(ctx);

    // Draw all 36 tiles
    for (const tile of state.tiles) {
      this.drawTile(ctx, tile, state);
    }

    // Draw wandering deities on map
    if (state.mapDeities) {
      for (const md of state.mapDeities) {
        this.drawMapDeity(ctx, state.tiles[md.pos], md.deityId);
      }
    }

    // Draw players grouped by tile for slight offset when sharing a tile
    this.drawPlayers(ctx, state);

    // Draw particles & floating texts
    this.drawEffects(ctx);

    ctx.restore();
  }

  drawOceanWaves(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const shift = Math.sin(this.time * 1.4) * 14;
    for (let y = -160; y <= BOARD_H + 160; y += 110) {
      for (let x = -200; x <= BOARD_W + 200; x += 260) {
        const ox = x + ((y % 220 === 0) ? shift : -shift);
        ctx.beginPath();
        ctx.moveTo(ox, y);
        ctx.quadraticCurveTo(ox + 24, y - 7, ox + 48, y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawIslandBase(ctx, theme, map) {
    // Sand rim + drop shadow
    ctx.save();
    ctx.fillStyle = 'rgba(12, 45, 72, 0.26)';
    roundRect(ctx, -38, -22, BOARD_W + 76, BOARD_H + 74, 48);
    ctx.fill();

    // Sandy beach rim
    ctx.fillStyle = '#FDE68A';
    roundRect(ctx, -34, -34, BOARD_W + 68, BOARD_H + 68, 44);
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Lush island turf
    ctx.fillStyle = theme.land;
    roundRect(ctx, -20, -20, BOARD_W + 40, BOARD_H + 40, 36);
    ctx.fill();

    // Inner scenic plaza (cells 1..9, 1..7)
    const ix = STEP_X + 6;
    const iy = STEP_Y + 6;
    const iw = (GRID_COLS - 2) * STEP_X - GAP - 12;
    const ih = (GRID_ROWS - 2) * STEP_Y - GAP - 12;
    ctx.fillStyle = theme.landInner;
    roundRect(ctx, ix, iy, iw, ih, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw themed scenic landmarks inside the center plaza
    this.drawCenterScenery(ctx, ix, iy, iw, ih, map);
    ctx.restore();
  }

  drawCenterScenery(ctx, x, y, w, h, map) {
    const cx = x + w / 2;
    const cy = y + h / 2;

    // Decorative scenic lake
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - 170, cy + 95, 115, 58, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Decorative park trees
    const trees = [
      [x + 64, y + 66], [x + 110, y + 92], [x + w - 74, y + 72],
      [x + w - 120, y + 104], [x + w - 80, y + h - 76], [x + 76, y + h - 78],
      [cx + 185, cy + 88], [cx - 210, cy - 82]
    ];
    for (const [tx, ty] of trees) {
      ctx.fillStyle = '#78350F';
      ctx.fillRect(tx - 4, ty + 2, 8, 14);
      ctx.fillStyle = map.id === 'japan' ? '#F472B6' : '#22C55E';
      ctx.beginPath();
      ctx.arc(tx, ty - 4, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = map.id === 'japan' ? '#FBCFE8' : '#86EFAC';
      ctx.beginPath();
      ctx.arc(tx - 5, ty - 9, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center Emblem Banner
    ctx.fillStyle = 'rgba(255, 253, 245, 0.9)';
    roundRect(ctx, cx - 195, cy - 95, 390, 175, 24);
    ctx.fill();
    ctx.strokeStyle = map.theme.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Draw signature landmark icon illustration above title
    ctx.save();
    ctx.translate(cx, cy - 42);
    if (map.id === 'taiwan') {
      // Stylized Taipei 101 silhouette
      ctx.fillStyle = '#0D9488';
      ctx.fillRect(-3, -44, 6, 16);
      for (let k = 0; k < 4; k++) {
        const bw = 20 + k * 6;
        ctx.fillStyle = k % 2 === 0 ? '#14B8A6' : '#2DD4BF';
        ctx.beginPath();
        ctx.moveTo(-bw / 2 + 2, -28 + k * 14);
        ctx.lineTo(bw / 2 - 2, -28 + k * 14);
        ctx.lineTo(bw / 2 + 3, -14 + k * 14);
        ctx.lineTo(-bw / 2 - 3, -14 + k * 14);
        ctx.closePath();
        ctx.fill();
      }
    } else if (map.id === 'china') {
      // Red Pagoda
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(0, -40); ctx.lineTo(36, -18); ctx.lineTo(-36, -18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-20, -18, 40, 26);
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(44, -2); ctx.lineTo(-44, -2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-7, 2, 14, 18);
    } else if (map.id === 'japan') {
      // Mt. Fuji + Torii
      ctx.fillStyle = '#3B82F6';
      ctx.beginPath();
      ctx.moveTo(0, -42); ctx.lineTo(46, 18); ctx.lineTo(-46, 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -42); ctx.lineTo(17, -18); ctx.lineTo(6, -24); ctx.lineTo(0, -17); ctx.lineTo(-6, -24); ctx.lineTo(-17, -18); ctx.closePath(); ctx.fill();
    } else {
      // Golden Gate / Liberty Torch Emblem
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(-38, -28, 8, 46);
      ctx.fillRect(30, -28, 8, 46);
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-48, 8); ctx.quadraticCurveTo(0, -28, 48, 8); ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-48, 4, 96, 7);
    }
    ctx.restore();

    // Map Name & Subtitle
    ctx.fillStyle = '#3B2314';
    ctx.font = '900 30px "Noto Sans TC", "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`大富翁4・${map.name}`, cx, cy + 16);

    ctx.fillStyle = '#6B4F3B';
    ctx.font = '600 15px "Noto Sans TC", "PingFang TC", sans-serif';
    ctx.fillText(map.subtitle, cx, cy + 50);

    // Floating cherry petals on Japan map
    if (map.id === 'japan') {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.7)';
      for (let i = 0; i < 10; i++) {
        const px = x + ((i * 97 + this.time * 24) % w);
        const py = y + ((i * 67 + this.time * 18) % h);
        ctx.beginPath();
        ctx.ellipse(px, py, 5, 3, this.time + i, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawRoadUnderlay(ctx) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 22;
    ctx.lineJoin = 'round';
    ctx.strokeRect(TILE_W / 2, TILE_H / 2, BOARD_W - TILE_W, BOARD_H - TILE_H);
    ctx.restore();
  }

  drawTile(ctx, tile, state) {
    const x = tile.gx * STEP_X;
    const y = tile.gy * STEP_Y;
    const owner = tile.ownerId !== undefined && tile.ownerId !== null
      ? state.players.find(p => p.id === tile.ownerId && !p.bankrupt)
      : null;

    const isHighlighted = this.highlightTiles.has(tile.index);
    const isSelected = this.selectedTile === tile.index;

    ctx.save();

    // 2.5D tile extrusion base
    ctx.fillStyle = owner ? owner.color : '#CBD5E1';
    roundRect(ctx, x, y + 6, TILE_W, TILE_H, 12);
    ctx.fill();

    // Main tile face
    let faceBg = '#FFFDF7';
    if (tile.type === 'start') faceBg = '#FEF3C7';
    else if (tile.type === 'bank') faceBg = '#DBEAFE';
    else if (tile.type === 'hospital') faceBg = '#FEE2E2';
    else if (tile.type === 'prison') faceBg = '#E2E8F0';
    else if (tile.type === 'shop') faceBg = '#FCE7F3';
    else if (tile.type === 'news') faceBg = '#FFEDD5';
    else if (tile.type === 'chance') faceBg = '#EDE9FE';
    else if (tile.type === 'ticket') faceBg = '#DCFCE7';
    else if (tile.type === 'minigame') faceBg = '#FEF9C3';
    else if (owner) faceBg = '#FFFDF9';

    ctx.fillStyle = faceBg;
    roundRect(ctx, x, y, TILE_W, TILE_H, 12);
    ctx.fill();

    // Tile border
    ctx.lineWidth = isHighlighted ? 4.5 : (owner ? 3.5 : 2);
    ctx.strokeStyle = isHighlighted
      ? '#F59E0B'
      : (isSelected ? '#2563EB' : (owner ? owner.color : '#94A3B8'));
    ctx.stroke();

    // Pulse glow if highlighted target
    if (isHighlighted) {
      const pulse = 0.25 + Math.sin(this.time * 7) * 0.15;
      ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
      roundRect(ctx, x, y, TILE_W, TILE_H, 12);
      ctx.fill();
    }

    // Top color band for buyable land / commercial
    if (tile.type === 'land' || tile.type === 'commercial') {
      ctx.save();
      roundRect(ctx, x, y, TILE_W, TILE_H, 12);
      ctx.clip();
      ctx.fillStyle = tile.color || '#EF4444';
      ctx.fillRect(x, y, TILE_W, 20);
      ctx.restore();

      // District or commercial label in top strip
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tile.type === 'commercial' ? '★ 商業大建地' : tile.name, x + TILE_W / 2, y + 10.5);
    }

    // Tile Content
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (tile.type === 'land' || tile.type === 'commercial') {
      if (tile.type === 'commercial') {
        ctx.fillStyle = '#3B2314';
        ctx.font = '800 12px "Noto Sans TC", sans-serif';
        ctx.fillText(tile.name, x + TILE_W / 2, y + 32);
      }

      if (owner) {
        // Draw 2.5D building representation
        this.drawBuilding(ctx, x, y, tile, owner);
        // Show toll badge at bottom
        const toll = state.calcToll ? state.calcToll(tile) : 0;
        ctx.fillStyle = owner.color;
        roundRect(ctx, x + 10, y + TILE_H - 21, TILE_W - 20, 17, 6);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 11px "Noto Sans TC", sans-serif';
        ctx.fillText(toll > 0 ? `過路$${toll}` : (tile.commercialType === 'park' ? '免費公園' : '自用'), x + TILE_W / 2, y + TILE_H - 12);
      } else {
        // Unowned land price
        ctx.fillStyle = '#78716C';
        ctx.font = '700 11px "Noto Sans TC", sans-serif';
        ctx.fillText(tile.type === 'commercial' ? '空大建地' : '可購空地', x + TILE_W / 2, y + 48);
        ctx.fillStyle = '#B45309';
        ctx.font = '900 13px "Noto Sans TC", sans-serif';
        ctx.fillText(`$${tile.price}`, x + TILE_W / 2, y + 69);
      }
    } else {
      // Special tile icon + title
      const icons = {
        start: '🚩', bank: '🏦', hospital: '🏥', prison: '🚔',
        shop: '🃏', news: '📰', chance: '🎲', ticket: '🎟️', minigame: '🎮'
      };
      ctx.font = '28px sans-serif';
      ctx.fillText(icons[tile.type] || '⭐', x + TILE_W / 2, y + 34);
      ctx.fillStyle = '#3B2314';
      ctx.font = '800 13px "Noto Sans TC", sans-serif';
      ctx.fillText(tile.name, x + TILE_W / 2, y + 66);
      if (tile.type === 'ticket') {
        ctx.fillStyle = '#15803D';
        ctx.font = '800 10px "Noto Sans TC", sans-serif';
        ctx.fillText(`+${tile.tickets}點券`, x + TILE_W / 2, y + 80);
      } else if (tile.type === 'start') {
        ctx.fillStyle = '#B45309';
        ctx.font = '800 10px "Noto Sans TC", sans-serif';
        ctx.fillText('經過+$2000', x + TILE_W / 2, y + 80);
      }
    }

    // Draw Trap on Tile (Roadblock or Mine)
    if (tile.trap) {
      const bob = Math.sin(this.time * 6) * 2;
      ctx.save();
      ctx.fillStyle = tile.trap === 'roadblock' ? '#F59E0B' : '#DC2626';
      ctx.beginPath();
      ctx.arc(x + TILE_W - 15, y + 18 + bob, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '15px sans-serif';
      ctx.fillText(tile.trap === 'roadblock' ? '🚧' : '💥', x + TILE_W - 15, y + 19 + bob);
      ctx.restore();
    }

    ctx.restore();
  }

  drawBuilding(ctx, x, y, tile, owner) {
    const cx = x + TILE_W / 2;
    const baseY = y + 60;

    if (tile.type === 'commercial' && tile.commercialType) {
      const ct = COMMERCIAL_TYPES[tile.commercialType];
      // Elevated commercial block
      ctx.fillStyle = ct.color;
      roundRect(ctx, cx - 22, baseY - 22, 44, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '18px sans-serif';
      ctx.fillText(ct.icon, cx, baseY - 9);
      // Level badge
      ctx.fillStyle = '#FEF08A';
      ctx.font = '900 10px sans-serif';
      ctx.fillText('★'.repeat(Math.min(5, tile.level || 1)), cx, baseY - 27);
      return;
    }

    const lv = tile.level || 0;
    if (lv === 0) {
      // Flagpole on empty owned land
      ctx.fillStyle = '#78350F';
      ctx.fillRect(cx - 2, baseY - 26, 4, 24);
      ctx.fillStyle = owner.color;
      ctx.beginPath();
      ctx.moveTo(cx + 2, baseY - 26);
      ctx.lineTo(cx + 22, baseY - 19);
      ctx.lineTo(cx + 2, baseY - 12);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // 2.5D progressive building based on level 1..5
    const h = 14 + lv * 5.5;
    const w = 24 + Math.min(lv, 3) * 4;
    // Building shadow
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(cx - w / 2 + 4, baseY - h + 4, w, h);

    // Building body
    ctx.fillStyle = lv === 5 ? '#FACC15' : '#FFFBEB';
    ctx.strokeStyle = owner.color;
    ctx.lineWidth = 2.2;
    roundRect(ctx, cx - w / 2, baseY - h, w, h, 4);
    ctx.fill();
    ctx.stroke();

    // Pitched Roof for Lv1~3 or Crown for Lv4~5
    ctx.fillStyle = owner.color;
    if (lv <= 3) {
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 - 4, baseY - h + 2);
      ctx.lineTo(cx, baseY - h - 11);
      ctx.lineTo(cx + w / 2 + 4, baseY - h + 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(cx - w / 2 + 3, baseY - h - 6, w - 6, 6);
      if (lv === 5) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(cx - 2, baseY - h - 14, 4, 9);
      }
    }

    // Tiny glowing windows
    ctx.fillStyle = lv === 5 ? '#92400E' : '#38BDF8';
    const rows = Math.min(3, lv);
    for (let r = 0; r < rows; r++) {
      ctx.fillRect(cx - 8, baseY - h + 4 + r * 7, 5, 4);
      ctx.fillRect(cx + 3, baseY - h + 4 + r * 7, 5, 4);
    }

    // Level pill
    ctx.fillStyle = '#3B2314';
    ctx.font = '900 10px sans-serif';
    ctx.fillText(`Lv.${lv}`, cx + w / 2 + 12, baseY - 8);
  }

  drawMapDeity(ctx, tile, deityId) {
    if (!tile) return;
    const d = DEITIES[deityId];
    if (!d) return;
    const c = this.tileCenter(tile);
    const bob = Math.sin(this.time * 4.5 + tile.index) * 5;

    ctx.save();
    ctx.beginPath();
    ctx.arc(c.x, c.y - 6 + bob, 20, 0, Math.PI * 2);
    ctx.fillStyle = d.good ? 'rgba(254, 240, 138, 0.92)' : 'rgba(226, 232, 240, 0.92)';
    ctx.fill();
    ctx.strokeStyle = d.color;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(d.icon, c.x, c.y - 5 + bob);
    ctx.restore();
  }

  drawPlayers(ctx, state) {
    // Group active players by tile to offset overlapping tokens
    const byTile = {};
    for (const p of state.players) {
      if (p.bankrupt) continue;
      if (!byTile[p.pos]) byTile[p.pos] = [];
      byTile[p.pos].push(p);
    }

    const activePlayer = state.players[state.turnIndex];

    for (const p of state.players) {
      if (p.bankrupt) continue;
      const tp = this.tokenPos[p.id];
      if (!tp) continue;

      const group = byTile[p.pos] || [p];
      const idxInGroup = group.indexOf(p);
      const offsets = group.length === 1
        ? [{ dx: 0, dy: 0 }]
        : [
            { dx: -18, dy: -12 },
            { dx: 18, dy: -12 },
            { dx: -18, dy: 14 },
            { dx: 18, dy: 14 }
          ];
      const off = offsets[idxInGroup % 4];
      const isTurn = activePlayer && activePlayer.id === p.id;
      const idleBob = isTurn ? Math.abs(Math.sin(this.time * 5.2)) * 5 : 0;

      const px = tp.x + off.dx;
      const py = tp.y + off.dy - tp.hop - idleBob;
      const r = isTurn ? 23 : 19;

      ctx.save();

      // Active turn glowing beacon ring
      if (isTurn) {
        const pulseR = r + 5 + Math.sin(this.time * 6) * 2.5;
        ctx.beginPath();
        ctx.arc(px, py, pulseR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
        ctx.fill();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(tp.x + off.dx, tp.y + off.dy + 16, r * 0.78, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Circular avatar token
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = p.color;
      ctx.stroke();
      ctx.clip();

      const img = getCharImage(p.charId);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, px - r, py - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      }
      ctx.restore();

      // Vehicle badge (bottom-right)
      if (p.vehicle && p.vehicle !== 'walk') {
        const v = VEHICLES[p.vehicle];
        ctx.fillStyle = '#FFFDF5';
        ctx.beginPath();
        ctx.arc(px + r * 0.72, py + r * 0.65, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3B2314';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(v.icon, px + r * 0.72, py + r * 0.68);
      }

      // Attached Deity Floating Mini-Icon (top-right)
      if (p.deity) {
        const d = DEITIES[p.deity.id];
        if (d) {
          const dbob = Math.sin(this.time * 6) * 3;
          ctx.fillStyle = d.good ? '#FEF08A' : '#E2E8F0';
          ctx.beginPath();
          ctx.arc(px + r * 0.85, py - r * 0.8 + dbob, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = d.color;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.font = '13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.icon, px + r * 0.85, py - r * 0.78 + dbob);
        }
      }

      // Status badges (Hospital / Prison / Sleep / Time Bomb / Turtle)
      let statusBadge = '';
      if (p.hospitalTurns > 0) statusBadge = `🏥${p.hospitalTurns}`;
      else if (p.prisonTurns > 0) statusBadge = `🚔${p.prisonTurns}`;
      else if (p.sleepTurns > 0) statusBadge = `💤${p.sleepTurns}`;
      else if (p.bombSteps > 0) statusBadge = `💣${p.bombSteps}`;
      else if (p.turtleTurns > 0) statusBadge = `🐢${p.turtleTurns}`;

      if (statusBadge) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        roundRect(ctx, px - 20, py - r - 20, 40, 17, 8);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(statusBadge, px, py - r - 11);
      }

      ctx.restore();
    }
  }

  drawEffects(ctx) {
    // Particles
    for (const pt of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating texts
    for (const ft of this.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = '900 19px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
