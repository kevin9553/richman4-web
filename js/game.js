// 大富翁4・環球大亨 — Complete Game State Machine, Turn Engine, AI & Mobile UI
import { COVER_SVG, getCharDataUri, preloadArt } from './art.js';
import { sound } from './audio.js';
import {
  CARD_MAP, CARDS, CHANCE_EVENTS, CHAR_LINES, CHARACTERS, COMMERCIAL_TYPES,
  DEITIES, MAPS, NEWS_EVENTS, PLAYER_COLORS, RESIDENTIAL_LEVELS,
  STOCKS_TEMPLATE, VEHICLES
} from './data.js';
import { launchMiniGame } from './minigames.js';
import { BoardRenderer } from './renderer.js';

const AUTOSAVE_KEY = 'richman4_web_autosave_v1';
const SLOT_PREFIX = 'richman4_web_slot_v1_';
const DICE_GLYPHS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

const $ = (id) => document.getElementById(id);

function fmtMoney(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

function fmtShortMoney(n) {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 100000) return `${sign}$${(abs / 10000).toFixed(1)}萬`;
  if (abs >= 10000) return `${sign}$${(abs / 10000).toFixed(2)}萬`;
  return `${sign}$${Math.round(abs).toLocaleString('en-US')}`;
}

function randItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ===== CALENDAR (day 1 = 1月1日 星期一, non-leap year) =====
const WEEKDAY_TXT = ['日', '一', '二', '三', '四', '五', '六'];
function gameDate(day) {
  const d = new Date(Date.UTC(2018, 0, day));
  return { month: d.getUTCMonth() + 1, date: d.getUTCDate(), wd: d.getUTCDay() };
}
function isWeekend(day) {
  const wd = gameDate(day).wd;
  return wd === 0 || wd === 6;
}
function daysToMonthEnd(day) {
  let n = 0;
  while (gameDate(day + n + 1).date !== 1) n++;
  return n;
}

function speak(p, kind, text = null) {
  if (!renderer || !p || p.bankrupt) return;
  const lines = CHAR_LINES[p.charId] && CHAR_LINES[p.charId][kind];
  const msg = text || (lines && lines.length ? randItem(lines) : '');
  if (msg) renderer.say(p.id, msg, 2300 / Math.max(1, gameSpeed * 0.8));
}

function sleep(ms) {
  return new Promise(res => setTimeout(res, ms));
}

// ===== GLOBAL APP STATE =====
let state = null;
let renderer = null;
let busy = false;
let gameSpeed = 1; // 1 or 2
let chosenDiceCount = 1;
let toastTimer = null;
let modalCloseCallback = null;

// Setup screen defaults
const setupCfg = {
  mapId: 'taiwan',
  charId: 'atu',
  playerCount: 3,
  mode: 'ai', // 'ai' or 'hotseat'
  startCash: 50000,
  goal: 'bankrupt' // 'bankrupt' | 'wealth' | 'days60'
};

// ===== INITIALIZATION =====
function init() {
  preloadArt();
  $('coverArt').innerHTML = COVER_SVG;
  bindStaticUI();
  renderSetupScreen();
  refreshTitleContinue();

  // Unlock Web Audio on first user interaction (essential for iOS Safari)
  const unlockOnce = () => {
    sound.unlock();
    window.removeEventListener('pointerdown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
}

function bindStaticUI() {
  // Title buttons
  $('btnNewGame').addEventListener('click', () => {
    sound.play('click');
    showScreen('setupScreen');
  });

  $('btnContinueAuto').addEventListener('click', () => {
    sound.play('click');
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (raw) {
      loadSerializedState(JSON.parse(raw));
    }
  });

  $('btnLoadFromTitle').addEventListener('click', () => {
    sound.play('click');
    openSaveModal(true);
  });

  // Setup screen
  $('btnBackTitle').addEventListener('click', () => {
    sound.play('click');
    showScreen('titleScreen');
    refreshTitleContinue();
  });

  bindPillGroup('setupPlayersRow', (v) => { setupCfg.playerCount = parseInt(v, 10); });
  bindPillGroup('setupModeRow', (v) => { setupCfg.mode = v; });
  bindPillGroup('setupCashRow', (v) => { setupCfg.startCash = parseInt(v, 10); });
  bindPillGroup('setupGoalRow', (v) => { setupCfg.goal = v; });

  $('btnStartMatch').addEventListener('click', () => {
    sound.play('buy');
    startNewMatch();
  });

  // Top HUD controls
  $('btnSpeed').addEventListener('click', () => {
    sound.play('click');
    gameSpeed = gameSpeed === 1 ? 2 : 1;
    $('btnSpeed').textContent = `${gameSpeed}x`;
    $('btnSpeed').classList.toggle('active', gameSpeed === 2);
    showToast(gameSpeed === 2 ? '⚡ 已切換為 2 倍速' : '▶️ 已切換為正常速度');
  });

  $('btnBgm').addEventListener('click', () => {
    const on = sound.toggleBgm();
    $('btnBgm').classList.toggle('active', on);
    showToast(on ? '🎵 背景音樂已開啟' : '🔇 背景音樂已關閉');
  });

  $('btnSfx').addEventListener('click', () => {
    sound.sfxEnabled = !sound.sfxEnabled;
    $('btnSfx').classList.toggle('active', sound.sfxEnabled);
    $('btnSfx').textContent = sound.sfxEnabled ? '🔊' : '🔇';
  });

  $('btnSaveMenu').addEventListener('click', () => {
    sound.play('click');
    openSaveModal(false);
  });

  // Map camera controls
  $('btnZoomIn').addEventListener('click', () => renderer && renderer.zoomBy(1.22));
  $('btnZoomOut').addEventListener('click', () => renderer && renderer.zoomBy(0.82));
  $('btnFollow').addEventListener('click', () => {
    if (renderer && state) {
      renderer.enableFollow(currentPlayer());
      showToast('🎯 已鎖定追蹤目前角色');
    }
  });
  $('btnOverview').addEventListener('click', () => {
    if (renderer) {
      renderer.fitWholeBoard();
      showToast('🗺️ 全景地圖模式（雙指可縮放、單指可拖曳）');
    }
  });

  // Bottom dock controls
  $('btnOpenCards').addEventListener('click', () => {
    if (!canHumanAct()) return;
    sound.play('click');
    openCardsModal();
  });
  $('btnOpenStock').addEventListener('click', () => {
    if (!canHumanAct()) return;
    sound.play('click');
    openStockModal();
  });
  $('btnOpenBank').addEventListener('click', () => {
    if (!canHumanAct()) return;
    sound.play('click');
    openBankModal(false);
  });
  $('btnOpenRank').addEventListener('click', () => {
    sound.play('click');
    openRankModal();
  });
  $('rollBtn').addEventListener('click', () => {
    if (!canHumanAct()) return;
    executeTurnRoll();
  });

  // Modal close
  $('modalCloseBtn').addEventListener('click', () => closeModal());
  $('modalBackdrop').addEventListener('click', (e) => {
    if (e.target === $('modalBackdrop') && !$('modalCloseBtn').classList.contains('hidden')) {
      closeModal();
    }
  });
}

function bindPillGroup(containerId, onChange) {
  const row = $(containerId);
  row.querySelectorAll('.pill-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      sound.play('click');
      row.querySelectorAll('.pill-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onChange(btn.dataset.val);
    });
  });
}

function showScreen(id) {
  ['titleScreen', 'setupScreen', 'gameScreen'].forEach(s => {
    $(s).classList.toggle('hidden', s !== id);
  });
  if (id === 'gameScreen' && renderer) {
    setTimeout(() => renderer.resize(), 40);
  }
}

function refreshTitleContinue() {
  const raw = localStorage.getItem(AUTOSAVE_KEY);
  const btn = $('btnContinueAuto');
  if (raw) {
    try {
      const saved = JSON.parse(raw);
      const mapName = MAPS[saved.mapId]?.name || '台灣';
      btn.textContent = `▶️ 繼續上次進度（${mapName}・第${saved.day}天）`;
      btn.classList.remove('hidden');
    } catch {
      btn.classList.add('hidden');
    }
  } else {
    btn.classList.add('hidden');
  }
}

function renderSetupScreen() {
  // Maps
  const mapGrid = $('setupMapGrid');
  mapGrid.innerHTML = Object.values(MAPS).map(m => `
    <button class="map-opt ${m.id === setupCfg.mapId ? 'active' : ''}" data-map="${m.id}">
      <div class="map-badge">${m.badge}</div>
      <div class="map-name">${m.name}</div>
      <div class="map-sub">${m.subtitle}</div>
    </button>
  `).join('');
  mapGrid.querySelectorAll('.map-opt').forEach(b => {
    b.addEventListener('click', () => {
      sound.play('click');
      setupCfg.mapId = b.dataset.map;
      mapGrid.querySelectorAll('.map-opt').forEach(x => x.classList.toggle('active', x === b));
    });
  });

  // Characters
  const charGrid = $('setupCharGrid');
  charGrid.innerHTML = CHARACTERS.map(c => `
    <button class="char-card ${c.id === setupCfg.charId ? 'active' : ''}" data-char="${c.id}">
      <img src="${getCharDataUri(c.id)}" alt="${c.name}" />
      <div class="c-name">${c.name}</div>
      <div class="c-trait">${c.traitName}</div>
    </button>
  `).join('');

  const updateCharDetail = () => {
    const ch = CHARACTERS.find(x => x.id === setupCfg.charId) || CHARACTERS[0];
    $('setupCharName').textContent = `${ch.name}（${ch.title}）`;
    $('setupCharDetail').innerHTML = `
      <strong>${ch.name}</strong> ${ch.quote}<br/>
      ✨ 專屬天賦【${ch.traitName}】：${ch.traitDesc}
    `;
  };
  updateCharDetail();

  charGrid.querySelectorAll('.char-card').forEach(b => {
    b.addEventListener('click', () => {
      sound.play('click');
      setupCfg.charId = b.dataset.char;
      charGrid.querySelectorAll('.char-card').forEach(x => x.classList.toggle('active', x === b));
      updateCharDetail();
    });
  });
}

// ===== MATCH CREATION & STATE HELPERS =====
function startNewMatch() {
  const mapDef = MAPS[setupCfg.mapId] || MAPS.taiwan;

  // Build chosen character first + unique opponents
  const chosenChar = CHARACTERS.find(c => c.id === setupCfg.charId) || CHARACTERS[0];
  const others = CHARACTERS.filter(c => c.id !== chosenChar.id).sort(() => Math.random() - 0.5);
  const roster = [chosenChar, ...others.slice(0, setupCfg.playerCount - 1)];

  const players = roster.map((ch, idx) => {
    const isHuman = setupCfg.mode === 'hotseat' ? true : idx === 0;
    const starterCards = ['remote_dice', 'roadblock', ...(ch.bonusCards || [])];
    return {
      id: idx,
      charId: ch.id,
      name: ch.name,
      color: PLAYER_COLORS[idx],
      isHuman,
      pos: 0,
      dir: 1,
      cash: Math.round(setupCfg.startCash * 0.6) + (ch.startCashBonus || 0),
      bank: Math.round(setupCfg.startCash * 0.4),
      tickets: ch.startTickets || 40,
      vehicle: ch.startVehicle || 'walk',
      cards: starterCards,
      stocks: {}, // stockId -> lots (1 lot = 100 shares)
      deity: null, // { id, turns }
      hospitalTurns: 0,
      prisonTurns: 0,
      sleepTurns: 0,
      turtleTurns: 0,
      bombSteps: 0,
      turnsPlayed: 0,
      bankrupt: false
    };
  });

  const tiles = mapDef.tiles.map(t => ({
    ...t,
    ownerId: null,
    level: 0,
    commercialType: null,
    trap: null // 'roadblock' | 'mine'
  }));

  const stocks = STOCKS_TEMPLATE.map(s => ({
    ...s,
    prevPrice: s.price,
    history: [s.price, s.price, s.price, s.price]
  }));

  state = {
    mapId: mapDef.id,
    map: mapDef,
    goal: setupCfg.goal,
    day: 1,
    priceIndex: 1.0,
    turnIndex: 0,
    players,
    tiles,
    stocks,
    mapDeities: [],
    winnerId: null,
    calcToll: (tile, visitor = null) => calcTileToll(tile, visitor)
  };

  spawnMapDeities(3);
  enterGameScreen();
  showToast(`🎉 歡迎來到【${mapDef.name}】！輪到 ${players[0].name} 擲骰出發！`, 3400);
  autoSave();
}

function enterGameScreen() {
  showScreen('gameScreen');
  if (!renderer) {
    renderer = new BoardRenderer($('boardCanvas'), () => state, onBoardTileTap);
    renderer.start();
  } else {
    renderer.tokenPos = {};
    renderer.resize();
  }
  const active = currentPlayer();
  renderer.enableFollow(active);
  chosenDiceCount = 1;
  busy = false;
  updateHUD();

  if (active && !active.isHuman && state.winnerId === null) {
    setTimeout(() => runAITurn(), 650);
  }
}

function currentPlayer() {
  return state ? state.players[state.turnIndex] : null;
}

function canHumanAct() {
  const p = currentPlayer();
  return state && !busy && p && p.isHuman && !p.bankrupt && state.winnerId === null;
}

function getDistrictCount(ownerId, group) {
  if (group === undefined) return 1;
  return state.tiles.filter(t => t.type === 'land' && t.group === group && t.ownerId === ownerId).length;
}

function getOwnedPropertyCount(ownerId) {
  return state.tiles.filter(t => t.ownerId === ownerId).length;
}

function calcTileToll(tile, visitor = null) {
  if (!state || tile.ownerId === null || tile.ownerId === undefined) return 0;
  const owner = state.players.find(p => p.id === tile.ownerId);
  if (!owner || owner.bankrupt) return 0;

  if (tile.type === 'commercial') {
    if (!tile.commercialType || tile.commercialType === 'park') return 0;
    const lv = Math.max(1, tile.level || 1);
    if (tile.commercialType === 'hotel') {
      return Math.round(tile.price * 0.42 * lv * state.priceIndex);
    }
    if (tile.commercialType === 'mall') {
      const cnt = getOwnedPropertyCount(owner.id);
      return Math.round(tile.price * 0.25 * lv * (1 + cnt * 0.18) * state.priceIndex);
    }
    if (tile.commercialType === 'gas') {
      const mult = visitor
        ? (visitor.vehicle === 'car' ? 3.5 : (visitor.vehicle === 'scooter' ? 2.2 : 1.0))
        : 1.8;
      return Math.round(650 * lv * mult * state.priceIndex);
    }
    if (tile.commercialType === 'lab') {
      return Math.round(tile.price * 0.14 * lv * state.priceIndex);
    }
  }

  // Residential land: like the classic game, every connected lot of the same owner
  // on the same road segment is charged together.
  return getConnectedSegment(tile, owner.id)
    .reduce((sum, t) => sum + baseResidentialToll(t), 0);
}

function baseResidentialToll(t) {
  const lvMult = [0.22, 0.45, 0.85, 1.35, 2.0, 2.9][Math.min(5, t.level || 0)];
  return Math.round(t.price * lvMult * state.priceIndex);
}

function getConnectedSegment(tile, ownerId) {
  const n = state.tiles.length;
  const seg = [tile];
  const same = (t) => t && t.type === 'land' && t.group === tile.group && t.ownerId === ownerId;
  for (const dir of [1, -1]) {
    let i = tile.index;
    for (let k = 0; k < n; k++) {
      i = (i + dir + n) % n;
      const t = state.tiles[i];
      if (t.type === 'land' && t.group === tile.group) {
        if (!same(t)) break;
        if (!seg.includes(t)) seg.push(t);
      } else if (t.type !== 'land' && t.type !== 'commercial') {
        continue; // special tiles inside a street don't break it
      } else {
        break;
      }
    }
  }
  return seg;
}

function calcUpgradeCost(tile, player) {
  const base = tile.type === 'commercial' ? Math.round(tile.price * 0.48) : Math.round(tile.price * 0.55);
  const discount = player && player.charId === 'atu' ? 0.85 : 1.0;
  return Math.round(base * discount);
}

function calcStockValue(player) {
  let total = 0;
  for (const s of state.stocks) {
    const lots = player.stocks[s.id] || 0;
    total += lots * 100 * s.price;
  }
  return Math.round(total);
}

function calcRealEstateValue(player) {
  let total = 0;
  for (const t of state.tiles) {
    if (t.ownerId === player.id) {
      total += t.price + (t.level || 0) * Math.round(t.price * 0.55);
    }
  }
  return Math.round(total);
}

function calcNetWorth(player) {
  return Math.round(player.cash + player.bank + calcStockValue(player) + calcRealEstateValue(player));
}

function spawnMapDeities(targetCount = 3) {
  const occupied = new Set(state.mapDeities.map(d => d.pos));
  state.players.forEach(p => { if (!p.bankrupt) occupied.add(p.pos); });
  const candidates = state.tiles
    .filter(t => (t.type === 'land' || t.type === 'ticket' || t.type === 'chance') && !occupied.has(t.index) && !t.trap)
    .map(t => t.index);

  const goodIds = ['wealth', 'fortune', 'earth', 'angel'];
  const badIds = ['poor', 'badluck', 'devil'];

  while (state.mapDeities.length < targetCount && candidates.length > 0) {
    const pickIdx = Math.floor(Math.random() * candidates.length);
    const pos = candidates.splice(pickIdx, 1)[0];
    const deityId = Math.random() < 0.62 ? randItem(goodIds) : randItem(badIds);
    state.mapDeities.push({ pos, deityId });
  }
}

// ===== HUD & TOAST =====
function showToast(msg, duration = 2600) {
  const el = $('toastBanner');
  el.textContent = msg;
  el.classList.remove('empty');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('empty');
  }, duration);
}

function updateHUD() {
  if (!state) return;
  const gd = gameDate(state.day);
  const goalTxt = state.goal === 'wealth' ? '目標30萬' : (state.goal === 'days60' ? `${state.day}/60天` : `第${state.day}天`);
  $('hudDatePill').textContent = `${gd.month}月${gd.date}日(${WEEKDAY_TXT[gd.wd]}) ${goalTxt} · 物價${state.priceIndex.toFixed(1)}x`;
  $('hudDatePill').classList.toggle('weekend', isWeekend(state.day));

  const active = currentPlayer();

  // Players strip
  $('playersStrip').innerHTML = state.players.map((p, idx) => {
    const isTurn = idx === state.turnIndex;
    const statusIco = p.bankrupt ? '💀'
      : (p.hospitalTurns > 0 ? '🏥'
        : (p.prisonTurns > 0 ? '🚔'
          : (p.sleepTurns > 0 ? '💤'
            : (p.deity ? DEITIES[p.deity.id].icon : ''))));
    return `
      <div class="p-chip ${isTurn ? 'active-turn' : ''} ${p.bankrupt ? 'bankrupt' : ''}" data-pid="${p.id}">
        <img src="${getCharDataUri(p.charId)}" alt="${p.name}" style="border-color:${p.color}" />
        <div class="p-chip-info">
          <div class="p-chip-name">${p.name} ${statusIco}</div>
          <div class="p-chip-cash">${p.bankrupt ? '破產' : fmtShortMoney(p.cash)}</div>
          <div class="p-chip-sub">總${fmtShortMoney(calcNetWorth(p))}</div>
        </div>
      </div>
    `;
  }).join('');

  $('playersStrip').querySelectorAll('.p-chip').forEach(el => {
    el.addEventListener('click', () => {
      const pid = parseInt(el.dataset.pid, 10);
      const pl = state.players[pid];
      if (pl && !pl.bankrupt && renderer) {
        renderer.autoFollow = false;
        renderer.focusTile(pl.pos, 0.92);
        showToast(`👀 查看 ${pl.name}（現金 ${fmtMoney(pl.cash)}・存款 ${fmtMoney(pl.bank)}・點券 ${pl.tickets}）`);
      }
    });
  });

  // Bottom bar
  if (active) {
    const roleTag = active.isHuman ? '' : ' (AI)';
    const dirTag = active.dir === 1 ? '順時針' : '逆時針';
    const deityTag = active.deity ? ` · ${DEITIES[active.deity.id].icon}${DEITIES[active.deity.id].name}(${active.deity.turns})` : '';
    $('turnOwnerLabel').textContent = `輪到：${active.name}${roleTag} [${dirTag}]${deityTag}`;
    $('activeWallet').innerHTML = `
      <span class="wallet-tag">💵 ${fmtMoney(active.cash)}</span>
      <span class="wallet-tag">🏦 ${fmtShortMoney(active.bank)}</span>
      <span class="wallet-tag">🎟️ ${active.tickets}券</span>
    `;
    $('lblCardCount').textContent = `卡片(${active.cards.length})`;

    const canAct = canHumanAct();
    $('btnOpenCards').disabled = !canAct;
    $('btnOpenStock').disabled = !canAct;
    $('btnOpenBank').disabled = !canAct;
    $('rollBtn').disabled = !canAct;

    if (!active.isHuman) {
      $('rollBtn').textContent = '🤖 AI思考中';
    } else if (active.turtleTurns > 0) {
      $('rollBtn').textContent = '🐢 慢走1步';
    } else {
      $('rollBtn').textContent = `🎲 擲 ${Math.min(chosenDiceCount, VEHICLES[active.vehicle].maxDice)} 顆骰`;
    }

    // Vehicle dice selector bar
    const maxDice = active.turtleTurns > 0 ? 1 : VEHICLES[active.vehicle].maxDice;
    if (chosenDiceCount > maxDice) chosenDiceCount = maxDice;
    const dbar = $('diceCountBar');
    if (active.isHuman && maxDice > 1) {
      dbar.classList.remove('hidden');
      dbar.innerHTML = Array.from({ length: maxDice }, (_, i) => i + 1).map(n => `
        <button class="dc-btn ${chosenDiceCount === n ? 'active' : ''}" data-dc="${n}">${n}🎲</button>
      `).join('');
      dbar.querySelectorAll('.dc-btn').forEach(b => {
        b.addEventListener('click', () => {
          sound.play('click');
          chosenDiceCount = parseInt(b.dataset.dc, 10);
          updateHUD();
        });
      });
    } else {
      dbar.classList.add('hidden');
    }
  }
}

// ===== MODAL SYSTEM =====
function openModal(title, bodyHtml, { dismissible = true, onClose = null } = {}) {
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = bodyHtml;
  $('modalCloseBtn').classList.toggle('hidden', !dismissible);
  $('modalBackdrop').classList.remove('hidden');
  modalCloseCallback = onClose;
}

function closeModal(runCallback = true) {
  $('modalBackdrop').classList.add('hidden');
  if (renderer) renderer.setHighlights([]);
  const cb = modalCloseCallback;
  modalCloseCallback = null;
  if (runCallback && cb) cb();
}

function promptChoiceModal(title, heroIcon, heading, desc, buttons) {
  return new Promise(resolve => {
    const html = `
      <div class="event-hero">
        <div class="big-ico">${heroIcon}</div>
        <h4>${heading}</h4>
        <p>${desc}</p>
      </div>
      <div class="modal-btn-row">
        ${buttons.map((b, i) => `
          <button class="${b.cls || 'btn-primary'}" data-idx="${i}" ${b.disabled ? 'disabled' : ''}>${b.label}</button>
        `).join('')}
      </div>
    `;
    openModal(title, html, {
      dismissible: false
    });
    $('modalBody').querySelectorAll('button[data-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx, 10);
        closeModal(false);
        resolve(buttons[idx].value);
      });
    });
  });
}

// ===== TILE INSPECTOR (TAP ON BOARD) =====
function onBoardTileTap(tileIndex) {
  if (!state || busy) return;
  const tile = state.tiles[tileIndex];
  if (!tile) return;
  sound.play('click');

  const owner = tile.ownerId !== null ? state.players[tile.ownerId] : null;
  const deityOnTile = state.mapDeities.find(d => d.pos === tileIndex);
  let detailHtml = '';

  if (tile.type === 'land' || tile.type === 'commercial') {
    const toll = calcTileToll(tile);
    const lvText = tile.type === 'commercial'
      ? (tile.commercialType ? `${COMMERCIAL_TYPES[tile.commercialType].icon} ${COMMERCIAL_TYPES[tile.commercialType].name} Lv.${tile.level}` : '尚未開發的商業大建地')
      : `${RESIDENTIAL_LEVELS[tile.level].icon} ${RESIDENTIAL_LEVELS[tile.level].name} (Lv.${tile.level}/5)`;
    detailHtml = `
      <div class="bank-box">
        <div><strong>地段名稱：</strong>${tile.name}</div>
        <div><strong>目前狀態：</strong>${owner ? `<span style="color:${owner.color};font-weight:900">${owner.name}</span> 持有` : '無主空地'}</div>
        <div><strong>建築等級：</strong>${lvText}</div>
        <div><strong>土地原價：</strong>${fmtMoney(tile.price)}</div>
        <div><strong>目前過路費：</strong><strong style="color:#DC2626">${owner ? fmtMoney(toll) : '無'}</strong>${owner && tile.type === 'land' && getConnectedSegment(tile, owner.id).length > 1 ? `<span style="font-size:12px;color:#785A46">（同路段 ${getConnectedSegment(tile, owner.id).length} 塊地合併收費）</span>` : ''}</div>
        ${tile.trap ? `<div><strong>路上陷阱：</strong>${tile.trap === 'roadblock' ? '🚧 路障（經過必停）' : '💥 地雷（踩中進醫院）'}</div>` : ''}
        ${deityOnTile ? `<div><strong>駐足神明：</strong>${DEITIES[deityOnTile.deityId].icon} ${DEITIES[deityOnTile.deityId].name}</div>` : ''}
      </div>
    `;
  } else {
    const descMap = {
      start: '每次經過領取 $2,000（小美多領 $1,200），剛好停留領 $3,000！',
      bank: '路過或停留都能存提款（週末休息），停留另領貴賓紅利 $1,500！每月月底享 10% 存款利息！',
      hospital: '被地雷或定時炸彈炸傷會送來這裡住院，住院期間免付且不收過路費。',
      prison: '違規事件被送進監獄反省，服刑期間不收過路費。',
      shop: '使用點券購買遙控骰子、路障、定時炸彈、均富卡等 18 種道具卡片！',
      news: '觸發全體大富翁新聞快報，影響股市、物價或全場玩家！',
      chance: '觸發隨機命運與驚喜事件！',
      ticket: `踩到立刻獲得 +${tile.tickets} 點券（小貝比與福神另有加成）！`,
      minigame: '進入手機觸控小遊戲（天降金幣／幸運轉盤／終極密碼）贏取大量點券！'
    };
    detailHtml = `
      <div class="bank-box">
        <p style="margin:0;line-height:1.55">${descMap[tile.type] || ''}</p>
        ${tile.trap ? `<div style="margin-top:8px"><strong>路上陷阱：</strong>${tile.trap === 'roadblock' ? '🚧 路障' : '💥 地雷'}</div>` : ''}
        ${deityOnTile ? `<div style="margin-top:8px"><strong>駐足神明：</strong>${DEITIES[deityOnTile.deityId].icon} ${DEITIES[deityOnTile.deityId].name}</div>` : ''}
      </div>
    `;
  }

  openModal(`📍 ${tile.name}`, detailHtml + `<button class="btn-secondary btn-block" id="btnCloseInspect">知道了</button>`);
  $('btnCloseInspect').addEventListener('click', () => closeModal());
}

// ===== TURN EXECUTION ENGINE =====
async function executeTurnRoll(forcedSteps = null, skipMove = false) {
  if (!state || busy || state.winnerId !== null) return;
  const p = currentPlayer();
  if (!p || p.bankrupt) {
    advanceTurn();
    return;
  }

  busy = true;
  updateHUD();
  if (renderer) renderer.enableFollow(p);
  if (Math.random() < 0.35 && !p.hospitalTurns && !p.prisonTurns && !p.sleepTurns) speak(p, 'turn');

  // Check Hospital / Prison / Sleep skip turns
  if (p.hospitalTurns > 0) {
    p.hospitalTurns--;
    showToast(`🏥 ${p.name} 正在醫院休養（剩餘 ${p.hospitalTurns} 回合）`);
    await sleep(950 / gameSpeed);
    await finishTurn(p);
    return;
  }
  if (p.prisonTurns > 0) {
    p.prisonTurns--;
    showToast(`🚔 ${p.name} 正在監獄反省（剩餘 ${p.prisonTurns} 回合）`);
    await sleep(950 / gameSpeed);
    await finishTurn(p);
    return;
  }
  if (p.sleepTurns > 0) {
    p.sleepTurns--;
    showToast(`💤 ${p.name} 正在冬眠呼呼大睡（剩餘 ${p.sleepTurns} 回合）`);
    await sleep(950 / gameSpeed);
    await finishTurn(p);
    return;
  }

  // Ninja passive: free random card every 4 turns
  p.turnsPlayed++;
  if (p.charId === 'ninja' && p.turnsPlayed % 4 === 0) {
    const gift = randItem(CARDS);
    p.cards.push(gift.id);
    sound.play('card');
    showToast(`🥷 忍太郎發動天賦，獲得【${gift.icon}${gift.name}】！`);
    await sleep(750 / gameSpeed);
  }

  // Research Lab passive: every 5 turns grants owner a rare card
  const labs = state.tiles.filter(t => t.ownerId === p.id && t.commercialType === 'lab');
  if (labs.length > 0 && p.turnsPlayed % 5 === 0) {
    const rarePool = ['remote_dice', 'monster', 'time_bomb', 'buy_land', 'equal_rich', 'free'];
    const cid = randItem(rarePool);
    p.cards.push(cid);
    sound.play('card');
    showToast(`🔬 ${p.name} 的研究所研發出【${CARD_MAP[cid].icon}${CARD_MAP[cid].name}】！`);
    await sleep(750 / gameSpeed);
  }

  // Poor God start-of-turn cash drain
  if (p.deity && p.deity.id === 'poor') {
    p.cash -= 800;
    sound.play('pay');
    renderer.spawnFloatText(p.pos, '-$800 窮神', '#475569');
    showToast(`😭 窮神作祟！${p.name} 遺失了 $800！`);
    await checkBankruptcy(p);
    if (p.bankrupt) { await finishTurn(p); return; }
    await sleep(650 / gameSpeed);
  }

  // Determine dice roll
  if (!skipMove) {
    let steps = forcedSteps;
    if (steps === null) {
      if (p.turtleTurns > 0) {
        p.turtleTurns--;
        steps = 1;
        await animateDice([1], `🐢 烏龜卡生效！前進 1 步`);
      } else {
        const maxD = VEHICLES[p.vehicle].maxDice;
        const count = p.isHuman ? Math.min(chosenDiceCount, maxD) : maxD;
        const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * 6));
        steps = rolls.reduce((a, b) => a + b, 0);
        await animateDice(rolls, `${p.name} 前進 ${steps} 步！`);
      }
    } else {
      await animateDice([steps], `🎯 遙控骰子！精準前進 ${steps} 步！`);
    }

    // Step-by-step walk
    const totalTiles = state.tiles.length;
    let exploded = false;

    for (let s = 1; s <= steps; s++) {
      p.pos = (p.pos + p.dir + totalTiles) % totalTiles;
      sound.play('step');
      updateHUD();
      await sleep(230 / gameSpeed);

      const tile = state.tiles[p.pos];

      // Carried Time Bomb countdown
      if (p.bombSteps > 0) {
        p.bombSteps--;
        if (p.bombSteps === 0) {
          exploded = true;
          await triggerHospitalExplosion(p, `💣 ${p.name} 身上的定時炸彈爆炸了！直接送進醫院住院 2 回合！`);
          break;
        }
      }

      // Passing Start bonus (only if not final landing, landing gives bigger bonus)
      if (tile.type === 'start' && s < steps) {
        const bonus = p.charId === 'xiaomei' ? 3200 : 2000;
        p.cash += bonus;
        sound.play('coin');
        renderer.spawnBurst(p.pos, '#F59E0B', 16);
        renderer.spawnFloatText(p.pos, `+${fmtMoney(bonus)}`, '#16A34A');
        showToast(`🚩 ${p.name} 經過起點，獲得薪水 ${fmtMoney(bonus)}！`);
        updateHUD();
        await sleep(360 / gameSpeed);
      }

      // Check wandering deity on tile
      const mdIdx = state.mapDeities.findIndex(d => d.pos === p.pos);
      if (mdIdx >= 0) {
        const md = state.mapDeities.splice(mdIdx, 1)[0];
        const deity = DEITIES[md.deityId];
        p.deity = { id: deity.id, turns: deity.duration };
        sound.play(deity.good ? 'good' : 'bad');
        renderer.spawnBurst(p.pos, deity.color, 18);
        renderer.spawnFloatText(p.pos, `${deity.icon}${deity.name}`, deity.color);
        showToast(`${deity.icon} ${deity.name}附身在 ${p.name} 身上！${deity.desc}`, 3000);
        speak(p, deity.good ? 'good' : 'bad');
        updateHUD();
        await sleep(550 / gameSpeed);
      }

      // Check traps on tile
      if (tile.trap === 'roadblock') {
        tile.trap = null;
        sound.play('bad');
        renderer.spawnFloatText(p.pos, '🚧 撞到路障！', '#D97706');
        showToast(`🚧 ${p.name} 撞到路障，被迫停在【${tile.name}】！`);
        await sleep(450 / gameSpeed);
        break;
      }
      if (tile.trap === 'mine') {
        tile.trap = null;
        exploded = true;
        await triggerHospitalExplosion(p, `💥 碰！${p.name} 踩到地雷被炸飛，送進醫院住院 2 回合！`);
        break;
      }

      // Passing Bank (before final step): Richman 4 classic pass-by bank!
      if (tile.type === 'bank' && s < steps && isWeekend(state.day)) {
        showToast(`🏦 【${tile.name}】週末休息，下次再來辦理吧！`);
      } else if (tile.type === 'bank' && s < steps) {
        if (p.isHuman) {
          const wantBank = await promptChoiceModal(
            '🏦 路過銀行',
            '🏦',
            `經過【${tile.name}】`,
            `目前現金 ${fmtMoney(p.cash)}・存款 ${fmtMoney(p.bank)}（月底享 ${p.charId === 'qian' ? '15%' : '10%'} 利息），要順便存取款嗎？`,
            [
              { label: '直接路過', value: false, cls: 'btn-secondary' },
              { label: '🏦 進入存取款', value: true, cls: 'btn-sky' }
            ]
          );
          if (wantBank) {
            await openBankModalAsync(true);
          }
        } else if (p.cash > 16000) {
          const dep = Math.floor((p.cash - 10000) / 1000) * 1000;
          if (dep > 0) {
            p.cash -= dep;
            p.bank += dep;
            showToast(`🏦 ${p.name} 路過銀行順手存入 ${fmtMoney(dep)}`);
          }
        }
      }
    }

    if (exploded) {
      await finishTurn(p);
      return;
    }
  }

  // Handle Landing Tile Effect
  await handleLanding(p, state.tiles[p.pos]);
  await finishTurn(p);
}

async function animateDice(rolls, subtitle) {
  const overlay = $('diceOverlay');
  const faces = $('diceFaces');
  const totalEl = $('diceTotal');
  overlay.classList.remove('hidden');
  sound.play('dice');

  const frames = gameSpeed === 2 ? 4 : 7;
  for (let i = 0; i < frames; i++) {
    faces.textContent = rolls.map(() => DICE_GLYPHS[1 + Math.floor(Math.random() * 6)]).join(' ');
    totalEl.textContent = '擲骰中...';
    await sleep(55);
  }
  faces.textContent = rolls.map(r => DICE_GLYPHS[r] || '🎲').join(' ');
  totalEl.textContent = subtitle;
  await sleep(620 / gameSpeed);
  overlay.classList.add('hidden');
}

async function triggerHospitalExplosion(p, msg) {
  sound.play('boom');
  renderer.triggerShake(0.5);
  renderer.spawnBurst(p.pos, '#EF4444', 26);
  renderer.spawnFloatText(p.pos, '💥 轟隆！', '#DC2626');
  showToast(msg, 3200);
  speak(p, 'boom');
  await sleep(650 / gameSpeed);
  const hosp = state.tiles.find(t => t.type === 'hospital');
  if (hosp) p.pos = hosp.index;
  p.hospitalTurns = 2;
  updateHUD();
}

// ===== LANDING LOGIC =====
async function handleLanding(p, tile) {
  if (!tile || p.bankrupt) return;

  // Devil deity downgrades non-park building landed on
  if (p.deity && p.deity.id === 'devil' && (tile.type === 'land' || tile.type === 'commercial')) {
    if (tile.ownerId !== null && tile.level > 0 && tile.commercialType !== 'park') {
      tile.level--;
      sound.play('boom');
      renderer.spawnBurst(tile.index, '#991B1B', 16);
      renderer.spawnFloatText(tile.index, '😈 惡魔破壞 -1級', '#991B1B');
      showToast(`😈 小惡魔發威！把【${tile.name}】破壞降低 1 級！`);
      await sleep(650 / gameSpeed);
    }
  }

  switch (tile.type) {
    case 'start': {
      const bonus = p.charId === 'xiaomei' ? 4200 : 3000;
      p.cash += bonus;
      sound.play('buy');
      renderer.spawnBurst(tile.index, '#F59E0B', 20);
      renderer.spawnFloatText(tile.index, `+${fmtMoney(bonus)}`, '#16A34A');
      showToast(`🚩 ${p.name} 剛好停在起點，獲得大紅包 ${fmtMoney(bonus)}！`);
      break;
    }

    case 'land':
    case 'commercial':
      await handlePropertyTile(p, tile);
      break;

    case 'bank': {
      p.cash += 1500;
      sound.play('coin');
      renderer.spawnFloatText(tile.index, '+$1,500 銀行禮', '#0284C7');
      showToast(`🏦 ${p.name} 蒞臨【${tile.name}】，獲得貴賓禮金 $1,500！`);
      updateHUD();
      if (isWeekend(state.day)) {
        showToast(`🏦 ${p.name} 領到禮金 $1,500，但今天是週末，櫃檯沒開！`);
      } else if (p.isHuman) {
        await sleep(350);
        await openBankModalAsync(true);
      } else if (p.cash > 12000) {
        const dep = Math.floor((p.cash - 8000) / 1000) * 1000;
        if (dep > 0) { p.cash -= dep; p.bank += dep; }
      }
      break;
    }

    case 'ticket': {
      let gain = tile.tickets || 30;
      if (p.charId === 'baby') gain = Math.round(gain * 1.5);
      if (p.deity && p.deity.id === 'fortune') gain *= 2;
      p.tickets += gain;
      sound.play('coin');
      renderer.spawnBurst(tile.index, '#16A34A', 16);
      renderer.spawnFloatText(tile.index, `+${gain}點券`, '#16A34A');
      showToast(`🎟️ ${p.name} 獲得 ${gain} 點券！`);
      break;
    }

    case 'shop':
      if (p.isHuman) {
        await openCardShopModalAsync(p);
      } else {
        aiShopDecision(p);
      }
      break;

    case 'news':
      await triggerNewsEvent();
      break;

    case 'chance':
      await triggerChanceEvent(p);
      break;

    case 'minigame':
      if (p.isHuman) {
        await runHumanMiniGame(p);
      } else {
        const aiGain = 20 + Math.floor(Math.random() * 35);
        p.tickets += aiGain;
        showToast(`🎮 ${p.name} 玩小遊戲贏得 ${aiGain} 點券！`);
      }
      break;

    case 'hospital':
      showToast(`🏥 ${p.name} 路過醫院探病，身體健康平安無事！`);
      break;

    case 'prison':
      showToast(`🚔 ${p.name} 經過監獄參觀，奉公守法沒事！`);
      break;
  }

  updateHUD();
  await sleep(420 / gameSpeed);
}

async function handlePropertyTile(p, tile) {
  // 1. Unowned Land / Commercial Lot
  if (tile.ownerId === null) {
    const discount = (p.deity && p.deity.id === 'wealth') ? 0.8 : 1.0;
    const buyPrice = Math.round(tile.price * discount);
    const canAfford = p.cash >= buyPrice;

    if (p.isHuman) {
      const desc = tile.type === 'commercial'
        ? `這是一塊黃金商業大建地！購買後可建造 飯店／購物中心／加油站／研究所／公園！${discount < 1 ? '（財神享 8 折！）' : ''}`
        : `地段原價 ${fmtMoney(buyPrice)}${discount < 1 ? '（大財神 8 折優惠！）' : ''}，購買後下次經過即可蓋屋升級收高額過路費！`;

      const buy = await promptChoiceModal(
        tile.type === 'commercial' ? '★ 購買商業大建地' : '🏠 購買空地',
        tile.type === 'commercial' ? '🏗️' : '🏡',
        tile.name,
        desc,
        [
          { label: '先不買', value: false, cls: 'btn-secondary' },
          { label: canAfford ? `💰 買下 (${fmtMoney(buyPrice)})` : `現金不足 (${fmtMoney(buyPrice)})`, value: true, cls: 'btn-primary', disabled: !canAfford }
        ]
      );

      if (buy && p.cash >= buyPrice) {
        p.cash -= buyPrice;
        tile.ownerId = p.id;
        tile.level = 0;
        sound.play('buy');
        renderer.spawnBurst(tile.index, p.color, 20);
        renderer.spawnFloatText(tile.index, `買下 ${tile.name}!`, p.color);
        speak(p, 'buy');
        showToast(`🎉 ${p.name} 買下了【${tile.name}】！`);
        updateHUD();

        if (tile.type === 'commercial') {
          await chooseCommercialTypeAsync(p, tile);
        }
      }
    } else {
      // AI decision to buy
      if (p.cash >= buyPrice + 2500) {
        p.cash -= buyPrice;
        tile.ownerId = p.id;
        tile.level = 0;
        sound.play('buy');
        renderer.spawnBurst(tile.index, p.color, 16);
        renderer.spawnFloatText(tile.index, `買下 ${tile.name}!`, p.color);
        speak(p, 'buy');
        showToast(`🏠 ${p.name} 買下了【${tile.name}】！`);
        if (tile.type === 'commercial') {
          const choices = ['hotel', 'mall', 'gas', 'lab'];
          const pick = COMMERCIAL_TYPES[randItem(choices)];
          if (p.cash >= pick.buildCost) {
            p.cash -= pick.buildCost;
            tile.commercialType = pick.id;
            tile.level = 1;
            showToast(`🏗️ ${p.name} 在【${tile.name}】興建了${pick.icon}${pick.name}！`);
          }
        }
      }
    }
    return;
  }

  // 2. Own Land -> Upgrade or Build Commercial!
  if (tile.ownerId === p.id) {
    if (p.deity && p.deity.id === 'badluck') {
      showToast(`💀 衰神附身！${p.name} 今天無法在【${tile.name}】施工升級！`);
      return;
    }

    if (tile.type === 'commercial' && !tile.commercialType) {
      if (p.isHuman) {
        await chooseCommercialTypeAsync(p, tile);
      } else {
        const pick = COMMERCIAL_TYPES.hotel;
        if (p.cash >= pick.buildCost) {
          p.cash -= pick.buildCost;
          tile.commercialType = pick.id;
          tile.level = 1;
        }
      }
      return;
    }

    if (tile.commercialType === 'park') {
      p.tickets += 15;
      sound.play('coin');
      renderer.spawnFloatText(tile.index, '+15點券 公園', '#16A34A');
      showToast(`🌳 ${p.name} 在自家主題公園散步，獲得 +15 點券！`);
      return;
    }

    if (tile.level >= 5) {
      showToast(`🏰 【${tile.name}】已達最高等級 Lv.5 黃金地標！`);
      return;
    }

    // Fortune God -> Free Upgrade!
    if (p.deity && p.deity.id === 'fortune') {
      tile.level++;
      sound.play('build');
      renderer.spawnBurst(tile.index, '#16A34A', 22);
      renderer.spawnFloatText(tile.index, `🍀 福神免費升 Lv.${tile.level}!`, '#16A34A');
      showToast(`🍀 福神保佑！【${tile.name}】免費升級至 Lv.${tile.level}！`);
      return;
    }

    const upCost = calcUpgradeCost(tile, p);
    const canUp = p.cash >= upCost;
    const nextName = tile.type === 'commercial'
      ? `${COMMERCIAL_TYPES[tile.commercialType].name} Lv.${tile.level + 1}`
      : `${RESIDENTIAL_LEVELS[tile.level + 1].icon} ${RESIDENTIAL_LEVELS[tile.level + 1].name} (Lv.${tile.level + 1})`;

    if (p.isHuman) {
      const ok = await promptChoiceModal(
        '🏗️ 建築加蓋升級',
        '🏗️',
        `升級【${tile.name}】`,
        `升級為 ${nextName}，花費 ${fmtMoney(upCost)}${p.charId === 'atu' ? '（阿土叔 -15% 優惠）' : ''}，過路費將大幅提升！`,
        [
          { label: '暫不升級', value: false, cls: 'btn-secondary' },
          { label: canUp ? `🔨 升級 (${fmtMoney(upCost)})` : `現金不足`, value: true, cls: 'btn-jade', disabled: !canUp }
        ]
      );
      if (ok && p.cash >= upCost) {
        p.cash -= upCost;
        tile.level++;
        sound.play('build');
        renderer.spawnBurst(tile.index, '#F59E0B', 20);
        renderer.spawnFloatText(tile.index, `升級 Lv.${tile.level}!`, '#16A34A');
        speak(p, 'build');
        showToast(`🏗️ ${p.name} 將【${tile.name}】升級為 Lv.${tile.level}！`);
      }
    } else if (p.cash >= upCost + 3000) {
      p.cash -= upCost;
      tile.level++;
      sound.play('build');
      renderer.spawnBurst(tile.index, '#F59E0B', 15);
      renderer.spawnFloatText(tile.index, `Lv.${tile.level}!`, p.color);
      speak(p, 'build');
      showToast(`🏗️ ${p.name} 將【${tile.name}】升級至 Lv.${tile.level}！`);
    }
    return;
  }

  // 3. Opponent's Land -> Toll / Special Deity / Free Card!
  const owner = state.players[tile.ownerId];
  if (!owner || owner.bankrupt) return;

  // Park gives tickets, zero toll
  if (tile.commercialType === 'park') {
    p.tickets += 15;
    sound.play('coin');
    renderer.spawnFloatText(tile.index, '+15點券 免費入園', '#16A34A');
    showToast(`🌳 路過 ${owner.name} 的主題公園，免費入園還賺 +15 點券！`);
    return;
  }

  // Earth God -> Free Takeover on residential land!
  if (p.deity && p.deity.id === 'earth' && tile.type === 'land') {
    tile.ownerId = p.id;
    sound.play('good');
    renderer.spawnBurst(tile.index, '#D97706', 24);
    renderer.spawnFloatText(tile.index, '👴 土地公強佔！', '#D97706');
    showToast(`👴 土地公顯靈！${p.name} 直接把 ${owner.name} 的【${tile.name}】佔為己有！`, 3400);
    return;
  }

  // Owner in hospital / prison / sleep -> NO TOLL!
  if (owner.hospitalTurns > 0 || owner.prisonTurns > 0 || owner.sleepTurns > 0) {
    const reason = owner.hospitalTurns > 0 ? '住院中' : (owner.prisonTurns > 0 ? '坐牢中' : '冬眠中');
    sound.play('good');
    renderer.spawnFloatText(tile.index, '免收過路費！', '#16A34A');
    showToast(`😎 ${owner.name} 目前${reason}無法收租，${p.name} 免費通過【${tile.name}】！`);
    return;
  }

  // Wealth God -> NO TOLL!
  if (p.deity && p.deity.id === 'wealth') {
    sound.play('good');
    renderer.spawnFloatText(tile.index, '🧧 財神免付！', '#DC2626');
    showToast(`🧧 大財神保佑！${p.name} 免付 ${owner.name} 的過路費！`);
    return;
  }

  let toll = calcTileToll(tile, p);
  if (p.deity && p.deity.id === 'poor') toll *= 2;
  if (toll <= 0) return;

  // Check if visitor holds a Free Card or Buy Land Card
  const hasFree = p.cards.includes('free');
  const hasBuyCard = p.cards.includes('buy_land') && p.cash >= tile.price;

  if (p.isHuman && (hasFree || hasBuyCard)) {
    const btns = [{ label: `💸 乖乖付費 (${fmtMoney(toll)})`, value: 'pay', cls: 'btn-secondary' }];
    if (hasFree) btns.push({ label: '🎫 用免費卡免付！', value: 'free', cls: 'btn-jade' });
    if (hasBuyCard) btns.push({ label: `🏷️ 購地卡搶買 (${fmtMoney(tile.price)})`, value: 'buy', cls: 'btn-gold' });

    const choice = await promptChoiceModal(
      '💸 過路費帳單',
      '💸',
      `來到 ${owner.name} 的【${tile.name}】`,
      `應付過路費 ${fmtMoney(toll)}${p.deity?.id === 'poor' ? '（窮神加倍！）' : ''}，你手上有對應卡片可以使用！`,
      btns
    );

    if (choice === 'free') {
      removeOneCard(p, 'free');
      sound.play('card');
      renderer.spawnFloatText(tile.index, '🎫 免費卡！', '#16A34A');
      showToast(`🎫 ${p.name} 使出免費卡，省下 ${fmtMoney(toll)} 過路費！`);
      return;
    }
    if (choice === 'buy') {
      removeOneCard(p, 'buy_land');
      p.cash -= tile.price;
      owner.cash += tile.price;
      tile.ownerId = p.id;
      sound.play('buy');
      renderer.spawnBurst(tile.index, p.color, 24);
      renderer.spawnFloatText(tile.index, '🏷️ 強制購地！', p.color);
      showToast(`🏷️ ${p.name} 使用購地卡，以原價 ${fmtMoney(tile.price)} 買走【${tile.name}】！`);
      return;
    }
  } else if (!p.isHuman && hasFree && toll >= 1400) {
    removeOneCard(p, 'free');
    sound.play('card');
    renderer.spawnFloatText(tile.index, '🎫 免費卡', '#16A34A');
    showToast(`🎫 ${p.name} 使用免費卡免付 ${fmtMoney(toll)} 過路費！`);
    return;
  }

  // Pay toll
  p.cash -= toll;
  owner.cash += toll;
  sound.play('pay');
  renderer.spawnFloatText(tile.index, `-${fmtMoney(toll)}`, '#DC2626');
  showToast(`💸 ${p.name} 支付 ${owner.name} 過路費 ${fmtMoney(toll)}！`);
  speak(p, 'pay');
  setTimeout(() => speak(owner, 'earn'), 900 / gameSpeed);

  // Hotel Lv.3+ makes visitor rest 1 turn
  if (tile.commercialType === 'hotel' && tile.level >= 3 && !p.bankrupt) {
    p.sleepTurns = Math.max(p.sleepTurns, 1);
    showToast(`🏨 【${tile.name}】五星飯店太舒適！${p.name} 付了 ${fmtMoney(toll)} 並多住 1 晚！`, 3200);
  }

  await checkBankruptcy(p);
}

async function chooseCommercialTypeAsync(p, tile) {
  return new Promise(resolve => {
    const html = `
      <p style="margin:0 0 8px;font-size:13.5px;color:#785A46">
        選擇要在【${tile.name}】興建的大型商業設施（目前現金 ${fmtMoney(p.cash)}）：
      </p>
      <div class="comm-grid">
        ${Object.values(COMMERCIAL_TYPES).map(ct => {
          const cost = p.charId === 'atu' ? Math.round(ct.buildCost * 0.85) : ct.buildCost;
          const ok = p.cash >= cost;
          return `
            <button class="comm-opt" data-cid="${ct.id}" ${ok ? '' : 'disabled'}>
              <div class="card-ico">${ct.icon}</div>
              <div class="card-info">
                <div class="card-title">${ct.name} <span style="color:#B45309">${fmtMoney(cost)}</span></div>
                <div class="card-desc">${ct.desc}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
      <button id="btnSkipComm" class="btn-secondary btn-block" style="margin-top:10px">先保留空地，下次再蓋</button>
    `;

    openModal('🏗️ 選擇商業建築', html, { dismissible: false });
    $('modalBody').querySelectorAll('.comm-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const ct = COMMERCIAL_TYPES[btn.dataset.cid];
        const cost = p.charId === 'atu' ? Math.round(ct.buildCost * 0.85) : ct.buildCost;
        if (p.cash >= cost) {
          p.cash -= cost;
          tile.commercialType = ct.id;
          tile.level = 1;
          sound.play('build');
          renderer.spawnBurst(tile.index, ct.color, 22);
          renderer.spawnFloatText(tile.index, `${ct.icon}${ct.name}!`, ct.color);
          showToast(`🏗️ ${p.name} 在【${tile.name}】蓋了${ct.icon}${ct.name}！`);
          updateHUD();
        }
        closeModal(false);
        resolve();
      });
    });
    $('btnSkipComm').addEventListener('click', () => {
      closeModal(false);
      resolve();
    });
  });
}

// ===== BANKRUPTCY & LIQUIDATION =====
async function checkBankruptcy(p) {
  if (p.cash >= 0 || p.bankrupt) return;

  // 1. Auto withdraw from bank
  if (p.bank > 0) {
    const need = Math.min(p.bank, Math.abs(p.cash));
    p.bank -= need;
    p.cash += need;
    showToast(`🏦 ${p.name} 現金不足，自動從銀行提領 ${fmtMoney(need)} 應急！`);
  }

  // 2. Auto sell stocks
  if (p.cash < 0) {
    for (const s of state.stocks) {
      const lots = p.stocks[s.id] || 0;
      if (lots > 0 && p.cash < 0) {
        const gain = lots * 100 * s.price;
        p.stocks[s.id] = 0;
        p.cash += gain;
        showToast(`📈 ${p.name} 緊急拋售【${s.name}】套現 ${fmtMoney(gain)}！`);
      }
    }
  }

  // 3. Auto sell properties at 70% value
  if (p.cash < 0) {
    const owned = state.tiles
      .filter(t => t.ownerId === p.id)
      .sort((a, b) => (a.price + a.level * 500) - (b.price + b.level * 500));
    for (const t of owned) {
      if (p.cash >= 0) break;
      const val = Math.round((t.price + (t.level || 0) * t.price * 0.5) * 0.7);
      t.ownerId = null;
      t.level = 0;
      t.commercialType = null;
      p.cash += val;
      showToast(`🏚️ ${p.name} 被迫拍賣【${t.name}】換得 ${fmtMoney(val)}！`);
    }
  }

  // 4. Still negative -> Bankrupt!
  if (p.cash < 0) {
    p.bankrupt = true;
    p.cash = 0;
    p.bank = 0;
    p.cards = [];
    sound.play('bad');
    showToast(`💔 ${p.name} 資金周轉不靈，宣告破產出局！`, 4000);
    await sleep(900);
  }
  updateHUD();
}

// ===== NEWS, CHANCE & MINI-GAME =====
async function triggerNewsEvent() {
  const ev = randItem(NEWS_EVENTS);
  sound.play('news');

  switch (ev.effect) {
    case 'all_cash':
      state.players.forEach(pl => { if (!pl.bankrupt) pl.cash += ev.amount; });
      break;
    case 'most_land_tax': {
      const alive = state.players.filter(pl => !pl.bankrupt);
      alive.sort((a, b) => getOwnedPropertyCount(b.id) - getOwnedPropertyCount(a.id));
      if (alive[0]) {
        alive[0].cash -= ev.amount;
        await checkBankruptcy(alive[0]);
      }
      break;
    }
    case 'poorest_bonus': {
      const alive = state.players.filter(pl => !pl.bankrupt).sort((a, b) => a.cash - b.cash);
      if (alive[0]) alive[0].cash += ev.amount;
      break;
    }
    case 'all_stocks':
      state.stocks.forEach(s => {
        s.prevPrice = s.price;
        s.price = Math.max(5, Math.min(260, Math.round(s.price * (1 + ev.delta) * 10) / 10));
        s.history.push(s.price);
        if (s.history.length > 14) s.history.shift();
      });
      break;
    case 'bank_dividend':
      state.players.forEach(pl => {
        if (!pl.bankrupt && pl.bank > 0) pl.bank += Math.round(pl.bank * ev.rate);
      });
      break;
    case 'all_tickets':
      state.players.forEach(pl => { if (!pl.bankrupt) pl.tickets += ev.amount; });
      break;
    case 'price_index':
      state.priceIndex = Math.min(5.0, Math.round((state.priceIndex + ev.delta) * 10) / 10);
      break;
    case 'random_downgrade': {
      const targets = state.tiles.filter(t => t.ownerId !== null && t.level > 0 && t.commercialType !== 'park');
      if (targets.length > 0) {
        const hit = randItem(targets);
        hit.level--;
        renderer.spawnBurst(hit.index, '#64748B', 18);
      }
      break;
    }
    case 'random_upgrade': {
      const targets = state.tiles.filter(t => t.ownerId !== null && t.level < 5 && t.commercialType !== 'park');
      if (targets.length > 0) {
        const hit = randItem(targets);
        hit.level++;
        renderer.spawnBurst(hit.index, '#22C55E', 18);
      }
      break;
    }
    case 'per_land_bonus':
      state.players.forEach(pl => {
        if (!pl.bankrupt) pl.cash += getOwnedPropertyCount(pl.id) * ev.amount;
      });
      break;
    case 'all_card':
      state.players.forEach(pl => {
        if (!pl.bankrupt) pl.cards.push(randItem(CARDS).id);
      });
      break;
  }

  updateHUD();
  const active = currentPlayer();
  if (active && active.isHuman) {
    await promptChoiceModal('📰 大富翁新聞快報', ev.icon, ev.title, ev.desc, [
      { label: '收到！', value: true, cls: 'btn-primary' }
    ]);
  } else {
    showToast(`📰 新聞快報：${ev.title} ${ev.desc}`, 3400);
    await sleep(1000 / gameSpeed);
  }
}

async function triggerChanceEvent(p) {
  const ev = randItem(CHANCE_EVENTS);
  let extraMsg = ev.desc;

  switch (ev.effect) {
    case 'cash':
      p.cash += ev.amount;
      sound.play(ev.amount >= 0 ? 'good' : 'bad');
      if (ev.amount < 0) await checkBankruptcy(p);
      break;
    case 'cash_ticket':
      p.cash += ev.amount;
      p.tickets += ev.tickets;
      sound.play('good');
      break;
    case 'cards': {
      const gained = [];
      for (let i = 0; i < ev.count; i++) {
        const c = randItem(CARDS);
        p.cards.push(c.id);
        gained.push(`${c.icon}${c.name}`);
      }
      extraMsg = `獲得卡片：${gained.join('、')}！`;
      sound.play('card');
      break;
    }
    case 'deity':
      p.deity = { id: ev.deityId, turns: DEITIES[ev.deityId].duration };
      sound.play('good');
      break;
    case 'hospital': {
      const hosp = state.tiles.find(t => t.type === 'hospital');
      if (hosp) p.pos = hosp.index;
      p.hospitalTurns = ev.turns;
      sound.play('bad');
      break;
    }
    case 'prison': {
      const pris = state.tiles.find(t => t.type === 'prison');
      if (pris) p.pos = pris.index;
      p.prisonTurns = ev.turns;
      sound.play('bad');
      break;
    }
    case 'upgrade_vehicle':
      p.vehicle = p.vehicle === 'walk' ? 'scooter' : 'car';
      extraMsg = `現在擁有【${VEHICLES[p.vehicle].icon} ${VEHICLES[p.vehicle].name}】，最多可擲 ${VEHICLES[p.vehicle].maxDice} 顆骰子！`;
      sound.play('buy');
      break;
    case 'free_stock': {
      const s = randItem(state.stocks);
      p.stocks[s.id] = (p.stocks[s.id] || 0) + ev.lots;
      extraMsg = `免費獲得 ${ev.lots} 張【${s.name}】股票！`;
      sound.play('good');
      break;
    }
    case 'tickets':
      p.tickets += ev.amount;
      sound.play('coin');
      break;
  }

  updateHUD();
  if (p.isHuman) {
    await promptChoiceModal('🎲 命運與機會', ev.icon, ev.title, extraMsg, [
      { label: '太棒了！', value: true, cls: 'btn-gold' }
    ]);
  } else {
    showToast(`🎲 ${p.name} 觸發【${ev.title}】：${extraMsg}`, 3000);
    await sleep(900 / gameSpeed);
  }
}

function runHumanMiniGame(p) {
  return new Promise(resolve => {
    openModal('🎮 大富翁遊樂場', `<div id="mgMount"></div>`, { dismissible: false });
    launchMiniGame($('mgMount'), async (res) => {
      closeModal(false);
      if (res.tickets) p.tickets += res.tickets;
      if (res.cash) p.cash += res.cash;
      let extra = '';
      if (res.randomCard) {
        const c = randItem(CARDS);
        p.cards.push(c.id);
        extra = `（附贈卡片：${c.icon}${c.name}）`;
      }
      updateHUD();
      await promptChoiceModal('🎉 小遊戲結算', '🏆', res.title, `${res.message}${extra}`, [
        { label: '收下獎勵', value: true, cls: 'btn-primary' }
      ]);
      resolve();
    });
  });
}

// ===== END OF TURN, CALENDAR, INTEREST & STOCK UPDATES =====
async function finishTurn(p) {
  if (!state) return;

  // Angel Deity end-of-turn free upgrade
  if (!p.bankrupt && p.deity && p.deity.id === 'angel') {
    const mine = state.tiles.filter(t => t.ownerId === p.id && t.level < 5 && t.commercialType !== 'park');
    if (mine.length > 0) {
      const hit = randItem(mine);
      hit.level++;
      sound.play('build');
      renderer.spawnBurst(hit.index, '#38BDF8', 18);
      renderer.spawnFloatText(hit.index, '🪽 天使升級!', '#0284C7');
      showToast(`🪽 小天使幫 ${p.name} 的【${hit.name}】免費升級至 Lv.${hit.level}！`);
    }
  }

  // Decrement deity duration
  if (p.deity) {
    p.deity.turns--;
    if (p.deity.turns <= 0) {
      const d = DEITIES[p.deity.id];
      p.deity = null;
      showToast(`✨ ${d.icon}${d.name}離開了 ${p.name}！`);
    }
  }

  // Check Victory Conditions
  if (checkVictory()) return;

  advanceTurn();
}

function advanceTurn() {
  let wrapped = false;
  let guard = 0;
  do {
    state.turnIndex = (state.turnIndex + 1) % state.players.length;
    if (state.turnIndex === 0) wrapped = true;
    guard++;
  } while (state.players[state.turnIndex].bankrupt && guard <= state.players.length);

  if (wrapped) {
    onNewDay();
    if (checkVictory()) return;
  }

  busy = false;
  chosenDiceCount = 1;
  const next = currentPlayer();
  if (renderer && next) renderer.enableFollow(next);
  updateHUD();
  autoSave();

  if (next && !next.isHuman && state.winnerId === null) {
    setTimeout(() => runAITurn(), 550 / gameSpeed);
  }
}

function onNewDay() {
  state.day++;

  // Stock market only trades on weekdays (closed Sat/Sun like the classic game)
  const marketOpen = !isWeekend(state.day);
  for (const s of (marketOpen ? state.stocks : [])) {
    s.prevPrice = s.price;
    const pct = (Math.random() * 2 - 0.97) * s.vol; // slight long-term upward drift
    const clamped = Math.max(-0.10, Math.min(0.10, pct));
    s.price = Math.max(5, Math.min(260, Math.round(s.price * (1 + clamped) * 10) / 10));
    s.history.push(s.price);
    if (s.history.length > 14) s.history.shift();
  }

  // Periodically respawn wandering deities
  if (state.day % 4 === 0) {
    spawnMapDeities(3);
  }

  // Calendar month end: bank interest & price index rise
  if (gameDate(state.day).date === 1 && state.day > 1) {
    state.priceIndex = Math.min(5.0, Math.round((state.priceIndex + 0.2) * 10) / 10);
    for (const pl of state.players) {
      if (!pl.bankrupt && pl.bank > 0) {
        const rate = pl.charId === 'qian' ? 0.15 : 0.10;
        pl.bank += Math.round(pl.bank * rate);
      }
    }
    sound.play('coin');
    showToast(`📅 月底結算！銀行已發放存款利息，物價指數上升至 ${state.priceIndex.toFixed(1)}x！`, 3600);
  } else if (isWeekend(state.day) && gameDate(state.day).wd === 6) {
    showToast('📅 週末到了！股市與銀行休息兩天。', 2600);
  }
}

function checkVictory() {
  const alive = state.players.filter(p => !p.bankrupt);
  let winner = null;
  let reason = '';

  if (alive.length <= 1) {
    winner = alive[0] || state.players[0];
    reason = '淘汰所有競爭對手，獨霸環球地產！';
  } else if (state.goal === 'wealth') {
    const rich = alive.find(p => calcNetWorth(p) >= 300000);
    if (rich) {
      winner = rich;
      reason = '率先達成總資產 $300,000 大關！';
    }
  } else if (state.goal === 'days60' && state.day > 60) {
    winner = [...alive].sort((a, b) => calcNetWorth(b) - calcNetWorth(a))[0];
    reason = '60 天賽期結束，總資產稱霸全場！';
  }

  if (!winner) return false;
  state.winnerId = winner.id;
  busy = true;
  sound.play('win');
  updateHUD();

  const sorted = [...state.players].sort((a, b) => calcNetWorth(b) - calcNetWorth(a));
  const html = `
    <div class="event-hero">
      <div class="big-ico">🏆</div>
      <h4>恭喜 ${winner.name} 成為環球大富翁！</h4>
      <p>${reason}</p>
    </div>
    ${sorted.map((pl, idx) => `
      <div class="rank-row">
        <div class="rank-num">${idx + 1}</div>
        <img src="${getCharDataUri(pl.charId)}" alt="${pl.name}" />
        <div class="rank-info">
          <div style="font-weight:900">${pl.name} ${pl.bankrupt ? '(破產)' : ''}</div>
          <div class="rank-total">${fmtMoney(calcNetWorth(pl))}</div>
        </div>
      </div>
    `).join('')}
    <div class="modal-btn-row">
      <button id="btnWinTitle" class="btn-secondary">回主畫面</button>
      <button id="btnWinReplay" class="btn-primary">🎲 再來一局</button>
    </div>
  `;
  openModal('🏆 遊戲結算', html, { dismissible: false });
  $('btnWinTitle').addEventListener('click', () => {
    closeModal(false);
    showScreen('titleScreen');
    refreshTitleContinue();
  });
  $('btnWinReplay').addEventListener('click', () => {
    closeModal(false);
    startNewMatch();
  });
  return true;
}

// ===== AI DECISION ENGINE =====
async function runAITurn() {
  if (!state || busy || state.winnerId !== null) return;
  const p = currentPlayer();
  if (!p || p.isHuman || p.bankrupt) return;

  // Smart pre-roll AI card usage
  if (p.hospitalTurns === 0 && p.prisonTurns === 0 && p.sleepTurns === 0) {
    // Banish bad deity
    if (p.deity && !DEITIES[p.deity.id].good && p.cards.includes('banish')) {
      removeOneCard(p, 'banish');
      p.deity = null;
      sound.play('card');
      showToast(`🙏 ${p.name} 使用送神卡送走壞神明！`);
      await sleep(600 / gameSpeed);
    }
    // Upgrade car
    if (p.cards.includes('car_upgrade') && p.vehicle !== 'car') {
      removeOneCard(p, 'car_upgrade');
      p.vehicle = 'car';
      sound.play('card');
      showToast(`🚗 ${p.name} 使用跑車卡升級三骰跑車！`);
      await sleep(600 / gameSpeed);
    }
    // Occasionally drop a roadblock ahead
    if (p.cards.includes('roadblock') && Math.random() < 0.3) {
      const targetPos = (p.pos + p.dir * 3 + state.tiles.length) % state.tiles.length;
      if (!state.tiles[targetPos].trap) {
        removeOneCard(p, 'roadblock');
        state.tiles[targetPos].trap = 'roadblock';
        sound.play('card');
        showToast(`🚧 ${p.name} 在【${state.tiles[targetPos].name}】放了路障！`);
        await sleep(550 / gameSpeed);
      }
    }
    // AI light stock investing
    if (!isWeekend(state.day) && p.bank > 15000 && Math.random() < 0.35) {
      const cheap = state.stocks.filter(s => s.price < 45);
      const pick = randItem(cheap.length ? cheap : state.stocks);
      const lotCost = pick.price * 100;
      if (p.bank >= lotCost * 2) {
        p.bank -= lotCost * 2;
        p.stocks[pick.id] = (p.stocks[pick.id] || 0) + 2;
      }
    }
  }

  executeTurnRoll();
}

function aiShopDecision(p) {
  const wish = ['remote_dice', 'free', 'banish', 'roadblock', 'car_upgrade'];
  for (const cid of wish) {
    const c = CARD_MAP[cid];
    if (p.tickets >= c.cost && p.cards.length < 8) {
      p.tickets -= c.cost;
      p.cards.push(c.id);
      showToast(`🃏 ${p.name} 在道具店買了一張【${c.icon}${c.name}】！`);
      return;
    }
  }
}

// ===== CARDS UI & EXECUTION =====
function removeOneCard(p, cardId) {
  const idx = p.cards.indexOf(cardId);
  if (idx >= 0) p.cards.splice(idx, 1);
}

function openCardsModal() {
  const p = currentPlayer();
  if (!p) return;

  if (p.cards.length === 0) {
    openModal('🃏 我的卡片背包', `
      <div class="event-hero">
        <div class="big-ico">🃏</div>
        <h4>目前沒有卡片</h4>
        <p>踩到「道具屋」可以用點券購買各種神卡，或玩小遊戲賺取更多點券！</p>
      </div>
      <button id="btnEmptyCardClose" class="btn-secondary btn-block">關閉</button>
    `);
    $('btnEmptyCardClose').addEventListener('click', () => closeModal());
    return;
  }

  // Group duplicate cards
  const counts = {};
  p.cards.forEach(id => { counts[id] = (counts[id] || 0) + 1; });

  const html = `
    <div class="card-list">
      ${Object.entries(counts).map(([cid, cnt]) => {
        const c = CARD_MAP[cid];
        const isPassive = c.target === 'passive';
        return `
          <div class="card-row">
            <div class="card-ico">${c.icon}</div>
            <div class="card-info">
              <div class="card-title">${c.name} <span style="color:#DC3D24">×${cnt}</span></div>
              <div class="card-desc">${c.desc}</div>
            </div>
            <button class="btn-primary btn-sm" data-use="${cid}" ${isPassive ? 'disabled' : ''}>
              ${isPassive ? '自動' : '使用'}
            </button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  openModal(`🃏 ${p.name} 的卡片 (${p.cards.length})`, html);
  $('modalBody').querySelectorAll('button[data-use]').forEach(btn => {
    btn.addEventListener('click', () => {
      useCardFlow(p, btn.dataset.use);
    });
  });
}

function useCardFlow(p, cardId) {
  const card = CARD_MAP[cardId];
  if (!card) return;
  sound.play('click');

  // 1. Remote Dice -> choose 1..6
  if (card.target === 'dice') {
    const html = `
      <p style="margin:0 0 8px">選擇本次要精準前進的步數：</p>
      <div class="target-grid">
        ${[1, 2, 3, 4, 5, 6].map(n => {
          const destIdx = (p.pos + p.dir * n + state.tiles.length) % state.tiles.length;
          return `<button class="target-btn" data-step="${n}">${DICE_GLYPHS[n]} ${n}步<div style="font-size:11px;font-weight:700;color:#785A46;margin-top:3px">${state.tiles[destIdx].name}</div></button>`;
        }).join('')}
      </div>
    `;
    openModal('🎯 遙控骰子', html);
    $('modalBody').querySelectorAll('button[data-step]').forEach(b => {
      b.addEventListener('click', () => {
        const step = parseInt(b.dataset.step, 10);
        removeOneCard(p, cardId);
        closeModal(false);
        updateHUD();
        executeTurnRoll(step, false);
      });
    });
    return;
  }

  // 2. Road Trap (roadblock / mine) -> choose 1..8 steps ahead
  if (card.target === 'road') {
    const aheadIndices = [];
    for (let k = 1; k <= 8; k++) {
      aheadIndices.push((p.pos + p.dir * k + state.tiles.length) % state.tiles.length);
    }
    renderer.setHighlights(aheadIndices);
    const html = `
      <p style="margin:0 0 8px">選擇要在前方哪一格放置【${card.icon}${card.name}】：</p>
      <div class="card-list">
        ${aheadIndices.map((tIdx, i) => {
          const t = state.tiles[tIdx];
          return `
            <button class="comm-opt" data-tidx="${tIdx}">
              <div class="card-ico">${i + 1}步</div>
              <div class="card-info">
                <div class="card-title">${t.name}</div>
                <div class="card-desc">${t.trap ? '⚠️ 此格已有陷阱（將覆蓋）' : '可安全放置'}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
    openModal(`${card.icon} 選擇放置位置`, html);
    $('modalBody').querySelectorAll('button[data-tidx]').forEach(b => {
      b.addEventListener('click', () => {
        const tIdx = parseInt(b.dataset.tidx, 10);
        removeOneCard(p, cardId);
        state.tiles[tIdx].trap = cardId === 'roadblock' ? 'roadblock' : 'mine';
        sound.play('card');
        renderer.spawnBurst(tIdx, '#F59E0B', 14);
        closeModal(false);
        showToast(`${card.icon} 已在【${state.tiles[tIdx].name}】放置${card.name}！`);
        updateHUD();
      });
    });
    return;
  }

  // 3. Player / Opponent target (turtle, time_bomb, sleep)
  if (card.target === 'player' || card.target === 'opponent') {
    const targets = state.players.filter(pl => !pl.bankrupt && (card.target === 'player' || pl.id !== p.id));
    const html = `
      <p style="margin:0 0 8px">選擇【${card.icon}${card.name}】的使用目標：</p>
      <div class="card-list">
        ${targets.map(pl => `
          <button class="comm-opt" data-pid="${pl.id}">
            <img src="${getCharDataUri(pl.charId)}" style="width:44px;height:44px;border-radius:50%" />
            <div class="card-info">
              <div class="card-title">${pl.name} ${pl.id === p.id ? '(自己)' : ''}</div>
              <div class="card-desc">位置：${state.tiles[pl.pos].name}・現金 ${fmtMoney(pl.cash)}</div>
            </div>
          </button>
        `).join('')}
      </div>
    `;
    openModal(`${card.icon} 選擇目標角色`, html);
    $('modalBody').querySelectorAll('button[data-pid]').forEach(b => {
      b.addEventListener('click', () => {
        const target = state.players[parseInt(b.dataset.pid, 10)];
        removeOneCard(p, cardId);
        sound.play('card');
        if (cardId === 'turtle') {
          target.turtleTurns = 3;
          showToast(`🐢 對 ${target.name} 使用烏龜卡！接下來 3 回合只能走 1 步！`);
        } else if (cardId === 'time_bomb') {
          target.bombSteps = 4;
          showToast(`💣 在 ${target.name} 身上裝了定時炸彈（4 步後爆炸）！`);
        } else if (cardId === 'sleep') {
          target.sleepTurns = 2;
          showToast(`❄️ ${target.name} 被冬眠卡催眠 2 回合（期間無法收租）！`);
        }
        renderer.spawnBurst(target.pos, '#38BDF8', 16);
        closeModal(false);
        updateHUD();
      });
    });
    return;
  }

  // 4. Enemy building target (monster)
  if (card.target === 'enemy_building') {
    const targets = state.tiles.filter(t => t.ownerId !== null && t.ownerId !== p.id && t.level > 0 && t.commercialType !== 'park');
    if (targets.length === 0) {
      showToast('🦖 目前場上沒有可破壞的對手建築！');
      return;
    }
    const html = `
      <p style="margin:0 0 8px">選擇要召喚小怪獸夷為平地的建築：</p>
      <div class="card-list">
        ${targets.map(t => {
          const own = state.players[t.ownerId];
          return `
            <button class="comm-opt" data-tidx="${t.index}">
              <div class="card-ico">🦖</div>
              <div class="card-info">
                <div class="card-title">${t.name} (Lv.${t.level})</div>
                <div class="card-desc">屋主：${own.name}・過路費 ${fmtMoney(calcTileToll(t))}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
    openModal('🦖 怪獸卡目標', html);
    $('modalBody').querySelectorAll('button[data-tidx]').forEach(b => {
      b.addEventListener('click', () => {
        const t = state.tiles[parseInt(b.dataset.tidx, 10)];
        removeOneCard(p, cardId);
        t.level = 0;
        if (t.type === 'commercial') t.commercialType = null;
        sound.play('boom');
        renderer.triggerShake(0.4);
        renderer.spawnBurst(t.index, '#EF4444', 24);
        renderer.spawnFloatText(t.index, '🦖 建築全毀！', '#DC2626');
        closeModal(false);
        showToast(`🦖 小怪獸出動！把【${t.name}】的建築徹底夷為平地！`);
        updateHUD();
      });
    });
    return;
  }

  // 5. Stock manipulation (red/black card)
  if (card.target === 'stock') {
    const isUp = cardId === 'stock_up';
    const html = `
      <p style="margin:0 0 8px">選擇要讓哪一檔股票立刻${isUp ? '漲停 +10%' : '跌停 -10%'}：</p>
      <div class="card-list">
        ${state.stocks.map(s => `
          <button class="comm-opt" data-sid="${s.id}">
            <div class="card-ico">${isUp ? '📈' : '📉'}</div>
            <div class="card-info">
              <div class="card-title">${s.name} ($${s.price.toFixed(1)})</div>
              <div class="card-desc">你持有：${p.stocks[s.id] || 0} 張</div>
            </div>
          </button>
        `).join('')}
      </div>
    `;
    openModal(isUp ? '📈 紅卡操盤' : '📉 黑卡放空', html);
    $('modalBody').querySelectorAll('button[data-sid]').forEach(b => {
      b.addEventListener('click', () => {
        const s = state.stocks.find(x => x.id === b.dataset.sid);
        removeOneCard(p, cardId);
        s.prevPrice = s.price;
        s.price = Math.max(5, Math.min(260, Math.round(s.price * (isUp ? 1.10 : 0.90) * 10) / 10));
        s.history.push(s.price);
        if (s.history.length > 14) s.history.shift();
        sound.play(isUp ? 'good' : 'bad');
        closeModal(false);
        showToast(`${isUp ? '📈 紅卡生效' : '📉 黑卡生效'}！【${s.name}】股價來到 $${s.price.toFixed(1)}！`);
        updateHUD();
      });
    });
    return;
  }

  // 6. Self / Instant cards
  if (cardId === 'stay') {
    removeOneCard(p, cardId);
    closeModal(false);
    sound.play('card');
    showToast(`🛑 ${p.name} 使用停留卡，停在原地再觸發一次！`);
    executeTurnRoll(0, true);
    return;
  }
  if (cardId === 'turn_around') {
    removeOneCard(p, cardId);
    p.dir *= -1;
    sound.play('card');
    closeModal(false);
    showToast(`🔁 ${p.name} 立刻掉頭，改往${p.dir === 1 ? '順時針' : '逆時針'}前進！`);
    updateHUD();
    return;
  }
  if (cardId === 'banish') {
    if (!p.deity) {
      showToast('🙏 你身上目前沒有附身的神明喔！');
      return;
    }
    const oldName = DEITIES[p.deity.id].name;
    removeOneCard(p, cardId);
    p.deity = null;
    sound.play('good');
    closeModal(false);
    showToast(`🙏 成功請走了【${oldName}】！`);
    updateHUD();
    return;
  }
  if (cardId === 'robot') {
    removeOneCard(p, cardId);
    let cleared = 0;
    for (let k = 1; k <= 10; k++) {
      const idx = (p.pos + p.dir * k + state.tiles.length) % state.tiles.length;
      if (state.tiles[idx].trap) {
        state.tiles[idx].trap = null;
        renderer.spawnBurst(idx, '#38BDF8', 12);
        cleared++;
      }
    }
    sound.play('good');
    closeModal(false);
    showToast(`🤖 機器娃娃巡邏前方 10 格，共清除了 ${cleared} 個路障與地雷！`);
    updateHUD();
    return;
  }
  if (cardId === 'equal_rich') {
    removeOneCard(p, cardId);
    const alive = state.players.filter(pl => !pl.bankrupt);
    const avg = Math.floor(alive.reduce((s, pl) => s + pl.cash, 0) / alive.length);
    alive.forEach(pl => { pl.cash = avg; });
    sound.play('win');
    closeModal(false);
    showToast(`⚖️ 均富卡發動！全體玩家現金平分為每人 ${fmtMoney(avg)}！`, 3400);
    updateHUD();
    return;
  }
  if (cardId === 'equal_poor') {
    removeOneCard(p, cardId);
    const alive = state.players.filter(pl => !pl.bankrupt).sort((a, b) => b.cash - a.cash);
    if (alive.length > 1) {
      const richest = alive[0];
      const taken = Math.floor(richest.cash * 0.5);
      richest.cash -= taken;
      const share = Math.floor(taken / (alive.length - 1));
      alive.slice(1).forEach(pl => { pl.cash += share; });
      sound.play('good');
      closeModal(false);
      showToast(`💸 劫富卡！從首富 ${richest.name} 分出 ${fmtMoney(taken)}，其餘每人 +${fmtMoney(share)}！`, 3400);
      updateHUD();
    }
    return;
  }
  if (cardId === 'car_upgrade') {
    removeOneCard(p, cardId);
    p.vehicle = 'car';
    sound.play('buy');
    closeModal(false);
    showToast(`🚗 升級豪華跑車成功！現在每回合可任選 1～3 顆骰子！`);
    updateHUD();
    return;
  }
  if (cardId === 'buy_land') {
    const tile = state.tiles[p.pos];
    if (!tile || tile.ownerId === null || tile.ownerId === p.id) {
      showToast('🏷️ 必須站在對手的地產上才能使用購地卡！');
      return;
    }
    if (p.cash < tile.price) {
      showToast(`🏷️ 現金不足！需要 ${fmtMoney(tile.price)} 才能強制購地！`);
      return;
    }
    const prevOwner = state.players[tile.ownerId];
    removeOneCard(p, cardId);
    p.cash -= tile.price;
    if (prevOwner) prevOwner.cash += tile.price;
    tile.ownerId = p.id;
    sound.play('buy');
    renderer.spawnBurst(tile.index, p.color, 22);
    closeModal(false);
    showToast(`🏷️ 購地卡成功！強制以 ${fmtMoney(tile.price)} 收購【${tile.name}】！`);
    updateHUD();
  }
}

// ===== CARD SHOP MODAL =====
function openCardShopModalAsync(p) {
  return new Promise(resolve => {
    const stock = [...CARDS].sort(() => Math.random() - 0.5).slice(0, 7);
    const renderShop = () => {
      const html = `
        <div class="stock-summary">
          <span>🎟️ 我的點券：<strong style="color:#DC3D24">${p.tickets} 券</strong></span>
          <span>🃏 背包：${p.cards.length} 張</span>
        </div>
        <div class="card-list">
          ${stock.map(c => {
            const ok = p.tickets >= c.cost;
            return `
              <div class="card-row">
                <div class="card-ico">${c.icon}</div>
                <div class="card-info">
                  <div class="card-title">${c.name} <span style="color:#16A34A">${c.cost}券</span></div>
                  <div class="card-desc">${c.desc}</div>
                </div>
                <button class="btn-gold btn-sm" data-buyc="${c.id}" ${ok ? '' : 'disabled'}>購買</button>
              </div>
            `;
          }).join('')}
        </div>
        <button id="btnLeaveShop" class="btn-secondary btn-block" style="margin-top:12px">離開道具屋</button>
      `;
      openModal('🃏 大富翁道具屋', html, { dismissible: false });
      $('modalBody').querySelectorAll('button[data-buyc]').forEach(btn => {
        btn.addEventListener('click', () => {
          const c = CARD_MAP[btn.dataset.buyc];
          if (p.tickets >= c.cost) {
            p.tickets -= c.cost;
            p.cards.push(c.id);
            sound.play('buy');
            updateHUD();
            renderShop();
          }
        });
      });
      $('btnLeaveShop').addEventListener('click', () => {
        closeModal(false);
        resolve();
      });
    };
    renderShop();
  });
}

// ===== STOCK MARKET MODAL =====
function buildSparkline(history, isUp) {
  const min = Math.min(...history);
  const max = Math.max(...history);
  const span = Math.max(1, max - min);
  const pts = history.map((v, i) => {
    const x = (i / Math.max(1, history.length - 1)) * 104 + 3;
    const y = 25 - ((v - min) / span) * 20;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const stroke = isUp ? '#DC2626' : '#16A34A';
  return `<svg class="stock-spark" viewBox="0 0 110 28"><polyline fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/></svg>`;
}

function openStockModal() {
  const p = currentPlayer();
  if (!p) return;

  const marketClosed = isWeekend(state.day);
  const renderStocks = () => {
    const totalFunds = p.bank + p.cash;
    const html = `
      <div class="stock-summary">
        <span>💰 可用資金：${fmtMoney(totalFunds)}</span>
        <span>📊 持股總值：${fmtMoney(calcStockValue(p))}</span>
      </div>
      <p style="margin:0 0 8px;font-size:12px;color:#785A46">每張 = 100 股（優先扣銀行存款，紅漲綠跌，平日開盤變動）</p>
      ${marketClosed ? '<p class="bank-closed-note">🔒 週末休市，星期一開盤後才能買賣。</p>' : ''}
      ${state.stocks.map(s => {
        const diff = s.price - s.prevPrice;
        const pct = s.prevPrice ? ((diff / s.prevPrice) * 100).toFixed(1) : '0.0';
        const cls = diff > 0 ? 'stock-up' : (diff < 0 ? 'stock-down' : 'stock-flat');
        const arrow = diff > 0 ? '▲' : (diff < 0 ? '▼' : '▬');
        const lots = p.stocks[s.id] || 0;
        const lotCost = Math.round(s.price * 100);
        return `
          <div class="stock-row">
            <div class="stock-top">
              <div><span class="stock-name">${s.name}</span><span class="stock-sector">${s.sector}</span></div>
              <div class="stock-price-box ${cls}">
                <span class="stock-price">$${s.price.toFixed(1)}</span>
                <span style="font-size:12px;font-weight:800"> ${arrow}${Math.abs(pct)}%</span>
              </div>
            </div>
            <div class="stock-mid">
              ${buildSparkline(s.history, diff >= 0)}
              <div class="stock-hold">持有 <strong>${lots}</strong> 張（1張 ${fmtMoney(lotCost)}）</div>
            </div>
            <div class="stock-btns">
              <button class="btn-primary btn-sm" data-act="buy1" data-sid="${s.id}" ${totalFunds < lotCost || marketClosed ? 'disabled' : ''}>買1張</button>
              <button class="btn-gold btn-sm" data-act="buy5" data-sid="${s.id}" ${totalFunds < lotCost * 5 || marketClosed ? 'disabled' : ''}>買5張</button>
              <button class="btn-jade btn-sm" data-act="sell1" data-sid="${s.id}" ${lots < 1 || marketClosed ? 'disabled' : ''}>賣1張</button>
              <button class="btn-secondary btn-sm" data-act="sellall" data-sid="${s.id}" ${lots < 1 || marketClosed ? 'disabled' : ''}>全賣</button>
            </div>
          </div>
        `;
      }).join('')}
    `;
    openModal('📈 大富翁證券交易所', html);

    $('modalBody').querySelectorAll('button[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (marketClosed) return;
        const s = state.stocks.find(x => x.id === btn.dataset.sid);
        const act = btn.dataset.act;
        const lotCost = Math.round(s.price * 100);
        const curLots = p.stocks[s.id] || 0;

        const spendFunds = (amt) => {
          const fromBank = Math.min(p.bank, amt);
          p.bank -= fromBank;
          p.cash -= (amt - fromBank);
        };

        if (act === 'buy1' && (p.bank + p.cash) >= lotCost) {
          spendFunds(lotCost);
          p.stocks[s.id] = curLots + 1;
          sound.play('coin');
        } else if (act === 'buy5' && (p.bank + p.cash) >= lotCost * 5) {
          spendFunds(lotCost * 5);
          p.stocks[s.id] = curLots + 5;
          sound.play('buy');
        } else if (act === 'sell1' && curLots >= 1) {
          p.stocks[s.id] = curLots - 1;
          p.cash += lotCost;
          sound.play('coin');
        } else if (act === 'sellall' && curLots >= 1) {
          p.stocks[s.id] = 0;
          p.cash += lotCost * curLots;
          sound.play('buy');
        }
        updateHUD();
        renderStocks();
      });
    });
  };
  renderStocks();
}

// ===== BANK MODAL =====
function openBankModalAsync(atBank = true) {
  return new Promise(resolve => openBankModal(true, resolve, atBank));
}

function openBankModal(blocking = false, onDone = null, atBank = false) {
  const p = currentPlayer();
  if (!p) return;
  const closed = isWeekend(state.day);
  const canTrade = atBank && !closed;

  const renderBank = () => {
    const ratePct = p.charId === 'qian' ? '15%' : '10%';
    const daysToInterest = daysToMonthEnd(state.day) + 1;
    const lock = canTrade ? '' : 'disabled';
    const html = `
      <div class="bank-box">
        <div class="bank-stat-grid">
          <div class="bank-stat">
            <div class="lbl">💵 手上現金</div>
            <div class="val" style="color:#B45309">${fmtMoney(p.cash)}</div>
          </div>
          <div class="bank-stat">
            <div class="lbl">🏦 銀行存款</div>
            <div class="val" style="color:#0284C7">${fmtMoney(p.bank)}</div>
          </div>
        </div>
        <p style="margin:0 0 12px;font-size:12.5px;color:#785A46;text-align:center">
          距離下次月底領息（利率 <strong>${ratePct}</strong>）還有 <strong>${daysToInterest}</strong> 天！
        </p>
        ${canTrade ? '' : `<p class="bank-closed-note">${closed ? '🔒 今天是週末，銀行休息不營業。' : '🔒 存款與提款要到地圖上的銀行辦理（路過或停留都可以）。'}</p>`}
        <div class="bank-actions">
          <button class="btn-sky btn-sm" data-bact="dep2k" ${p.cash < 2000 ? 'disabled' : ''} ${lock}>存入 $2,000</button>
          <button class="btn-jade btn-sm" data-bact="wdr2k" ${p.bank < 2000 ? 'disabled' : ''} ${lock}>領出 $2,000</button>
          <button class="btn-sky btn-sm" data-bact="dep5k" ${p.cash < 5000 ? 'disabled' : ''} ${lock}>存入 $5,000</button>
          <button class="btn-jade btn-sm" data-bact="wdr5k" ${p.bank < 5000 ? 'disabled' : ''} ${lock}>領出 $5,000</button>
          <button class="btn-primary btn-sm" data-bact="depHalf" ${p.cash < 1000 ? 'disabled' : ''} ${lock}>存一半現金</button>
          <button class="btn-gold btn-sm" data-bact="wdrAll" ${p.bank <= 0 ? 'disabled' : ''} ${lock}>全部領出</button>
        </div>
      </div>
      <button id="btnBankDone" class="btn-secondary btn-block">完成離開</button>
    `;
    openModal('🏦 環球行動銀行', html, {
      dismissible: !blocking,
      onClose: onDone
    });
    $('modalBody').querySelectorAll('button[data-bact]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.bact;
        if (!canTrade) return;
        if (act === 'dep2k' && p.cash >= 2000) { p.cash -= 2000; p.bank += 2000; }
        else if (act === 'wdr2k' && p.bank >= 2000) { p.bank -= 2000; p.cash += 2000; }
        else if (act === 'dep5k' && p.cash >= 5000) { p.cash -= 5000; p.bank += 5000; }
        else if (act === 'wdr5k' && p.bank >= 5000) { p.bank -= 5000; p.cash += 5000; }
        else if (act === 'depHalf' && p.cash >= 1000) {
          const half = Math.floor(p.cash / 2000) * 1000;
          p.cash -= half; p.bank += half;
        } else if (act === 'wdrAll' && p.bank > 0) {
          p.cash += p.bank; p.bank = 0;
        }
        sound.play('coin');
        updateHUD();
        renderBank();
      });
    });
    $('btnBankDone').addEventListener('click', () => closeModal(true));
  };
  renderBank();
}

// ===== ASSET RANKING MODAL =====
function openRankModal() {
  if (!state) return;
  const sorted = [...state.players].sort((a, b) => calcNetWorth(b) - calcNetWorth(a));
  const html = sorted.map((pl, idx) => {
    const landCnt = getOwnedPropertyCount(pl.id);
    const landVal = calcRealEstateValue(pl);
    const stkVal = calcStockValue(pl);
    return `
      <div class="rank-row">
        <div class="rank-num">${idx + 1}</div>
        <img src="${getCharDataUri(pl.charId)}" alt="${pl.name}" style="border-color:${pl.color}" />
        <div class="rank-info">
          <div style="font-weight:900">${pl.name} ${pl.bankrupt ? '💀破產' : VEHICLES[pl.vehicle].icon}</div>
          <div class="rank-total">總資產 ${fmtMoney(calcNetWorth(pl))}</div>
          <div class="rank-breakdown">現金 ${fmtShortMoney(pl.cash)} · 存款 ${fmtShortMoney(pl.bank)} · 股市 ${fmtShortMoney(stkVal)} · 地產(${landCnt}塊) ${fmtShortMoney(landVal)}</div>
        </div>
      </div>
    `;
  }).join('');
  openModal('📊 即時總資產排行榜', html);
}

// ===== SAVE / LOAD & MENU MODAL =====
function serializeState() {
  if (!state) return null;
  const { map, calcToll, ...plain } = state;
  return {
    ...plain,
    savedAt: new Date().toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  };
}

function autoSave() {
  const data = serializeState();
  if (data) {
    try { localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data)); } catch {}
  }
}

function loadSerializedState(saved) {
  const mapDef = MAPS[saved.mapId] || MAPS.taiwan;
  state = {
    ...saved,
    map: mapDef,
    calcToll: (tile, visitor = null) => calcTileToll(tile, visitor)
  };
  enterGameScreen();
  showToast(`💾 讀取成功！歡迎回到【${mapDef.name}】第 ${state.day} 天！`);
}

function openSaveModal(fromTitle = false) {
  const renderSlots = () => {
    const slotsHtml = [0, 1, 2].map(i => {
      const raw = localStorage.getItem(SLOT_PREFIX + i);
      let meta = '尚無存檔';
      let hasData = false;
      if (raw) {
        try {
          const d = JSON.parse(raw);
          const mName = MAPS[d.mapId]?.name || '台灣';
          meta = `${mName} · 第${d.day}天 · ${d.savedAt || ''}`;
          hasData = true;
        } catch {}
      }
      return `
        <div class="save-slot">
          <div>
            <strong>SAVE ${i}</strong>
            <div class="save-meta">${meta}</div>
          </div>
          <div style="display:flex;gap:6px">
            ${!fromTitle ? `<button class="btn-primary btn-sm" data-save="${i}">儲存</button>` : ''}
            <button class="btn-jade btn-sm" data-load="${i}" ${hasData ? '' : 'disabled'}>讀取</button>
          </div>
        </div>
      `;
    }).join('');

    const footerHtml = !fromTitle ? `
      <div class="modal-btn-row" style="margin-top:12px">
        <button id="btnQuitTitle" class="btn-secondary">🏠 返回主畫面</button>
        <button id="btnResumeGame" class="btn-gold">繼續遊戲</button>
      </div>
    ` : '';

    openModal(fromTitle ? '💾 讀取存檔' : '💾 存檔與選單', slotsHtml + footerHtml);

    $('modalBody').querySelectorAll('button[data-save]').forEach(btn => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.save;
        localStorage.setItem(SLOT_PREFIX + slot, JSON.stringify(serializeState()));
        sound.play('buy');
        showToast(`💾 已儲存到 SAVE ${slot}！`);
        renderSlots();
      });
    });

    $('modalBody').querySelectorAll('button[data-load]').forEach(btn => {
      btn.addEventListener('click', () => {
        const raw = localStorage.getItem(SLOT_PREFIX + btn.dataset.load);
        if (raw) {
          sound.play('good');
          closeModal(false);
          loadSerializedState(JSON.parse(raw));
        }
      });
    });

    const quitBtn = $('btnQuitTitle');
    if (quitBtn) {
      quitBtn.addEventListener('click', () => {
        autoSave();
        closeModal(false);
        showScreen('titleScreen');
        refreshTitleContinue();
      });
    }
    const resBtn = $('btnResumeGame');
    if (resBtn) resBtn.addEventListener('click', () => closeModal());
  };

  renderSlots();
}

// Start app
window.addEventListener('DOMContentLoaded', init);
