// Touch-friendly Richman 4 Mini-Games to win Tickets & Prizes
import { sound } from './audio.js';

export function launchMiniGame(containerEl, onComplete) {
  const games = ['coin_catcher', 'lucky_wheel', 'guess_number'];
  const pick = games[Math.floor(Math.random() * games.length)];
  if (pick === 'coin_catcher') runCoinCatcher(containerEl, onComplete);
  else if (pick === 'lucky_wheel') runLuckyWheel(containerEl, onComplete);
  else runGuessNumber(containerEl, onComplete);
}

// 1. 天降金幣 (Touch Drag Coin Catcher — 14 seconds)
function runCoinCatcher(container, onComplete) {
  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-header">
        <span class="mg-badge">🎮 天降金幣</span>
        <span class="mg-stat">剩餘 <strong id="mgTime">14</strong>s</span>
        <span class="mg-stat">點券 <strong id="mgScore">0</strong></span>
      </div>
      <p class="mg-tip">左右滑動手指接住金幣與元寶，小心躲開炸彈！</p>
      <div class="mg-canvas-box">
        <canvas id="mgCanvas" width="320" height="290"></canvas>
      </div>
    </div>
  `;

  const canvas = container.querySelector('#mgCanvas');
  const ctx = canvas.getContext('2d');
  const timeEl = container.querySelector('#mgTime');
  const scoreEl = container.querySelector('#mgScore');

  let basketX = 160;
  let score = 0;
  let timeLeft = 14;
  let items = [];
  let flash = 0;
  let alive = true;
  let spawnTick = 0;

  const setPointerX = (clientX) => {
    const rect = canvas.getBoundingClientRect();
    const rx = ((clientX - rect.left) / rect.width) * canvas.width;
    basketX = Math.max(32, Math.min(canvas.width - 32, rx));
  };

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    setPointerX(e.clientX);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons > 0 || e.pointerType === 'touch') setPointerX(e.clientX);
  });

  const timer = setInterval(() => {
    timeLeft--;
    timeEl.textContent = Math.max(0, timeLeft);
    if (timeLeft <= 0) {
      alive = false;
      clearInterval(timer);
      sound.play('good');
      const finalTickets = Math.max(15, score);
      setTimeout(() => {
        onComplete({
          title: '天降金幣結算',
          tickets: finalTickets,
          cash: 0,
          message: `手眼超快！總共獲得 ${finalTickets} 點券！`
        });
      }, 380);
    }
  }, 1000);

  function frame() {
    if (!alive) return;
    spawnTick++;
    if (spawnTick % 17 === 0) {
      const r = Math.random();
      const kind = r < 0.22 ? 'bomb' : (r < 0.42 ? 'ingot' : 'coin');
      items.push({
        x: 24 + Math.random() * (canvas.width - 48),
        y: -18,
        vy: 2.8 + Math.random() * 2.2,
        kind
      });
    }

    // Draw sunny sky
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, '#BAE6FD');
    g.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (flash > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${flash * 0.45})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      flash -= 0.08;
    }

    // Update & draw falling items
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.y += it.vy;
      ctx.font = it.kind === 'ingot' ? '26px sans-serif' : '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.kind === 'bomb' ? '💣' : (it.kind === 'ingot' ? '🏆' : '🪙'), it.x, it.y);

      // Catch check
      if (it.y >= canvas.height - 52 && it.y <= canvas.height - 16 && Math.abs(it.x - basketX) < 38) {
        if (it.kind === 'bomb') {
          score = Math.max(0, score - 8);
          flash = 1;
          sound.play('boom');
        } else if (it.kind === 'ingot') {
          score += 12;
          sound.play('coin');
        } else {
          score += 5;
          sound.play('step');
        }
        scoreEl.textContent = score;
        items.splice(i, 1);
      } else if (it.y > canvas.height + 24) {
        items.splice(i, 1);
      }
    }

    // Draw golden basket
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.roundRect(basketX - 34, canvas.height - 40, 68, 26, 10);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '800 13px "Noto Sans TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('聚寶盆', basketX, canvas.height - 26);

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// 2. 幸運轉盤 (Lucky Wheel)
function runLuckyWheel(container, onComplete) {
  const prizes = [
    { label: '+25點券', color: '#FDE047', tickets: 25, cash: 0 },
    { label: '+$2500', color: '#86EFAC', tickets: 0, cash: 2500 },
    { label: '+50點券', color: '#FCA5A5', tickets: 50, cash: 0 },
    { label: '+15點券', color: '#93C5FD', tickets: 15, cash: 0 },
    { label: '大獎+80券', color: '#F59E0B', tickets: 80, cash: 0 },
    { label: '+$4000', color: '#C4B5FD', tickets: 0, cash: 4000 },
    { label: '+35點券', color: '#5EEAD4', tickets: 35, cash: 0 },
    { label: '神秘卡片', color: '#F9A8D4', tickets: 20, cash: 0, randomCard: true }
  ];

  container.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-header">
        <span class="mg-badge">🎡 幸運大轉盤</span>
        <span class="mg-stat">免費抽獎一次！</span>
      </div>
      <div class="mg-canvas-box">
        <canvas id="wheelCanvas" width="280" height="280"></canvas>
      </div>
      <button id="spinBtn" class="btn-primary btn-block">🎯 開始旋轉！</button>
    </div>
  `;

  const canvas = container.querySelector('#wheelCanvas');
  const ctx = canvas.getContext('2d');
  const btn = container.querySelector('#spinBtn');
  let angle = 0;
  let spinning = false;

  const drawWheel = () => {
    const cx = 140, cy = 140, r = 122;
    const arc = (Math.PI * 2) / prizes.length;
    ctx.clearRect(0, 0, 280, 280);

    prizes.forEach((p, i) => {
      const a0 = angle + i * arc;
      const a1 = a0 + arc;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a0 + arc / 2);
      ctx.fillStyle = '#3B2314';
      ctx.font = '800 13px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label, r - 12, 0);
      ctx.restore();
    });

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Top pointer triangle
    ctx.beginPath();
    ctx.moveTo(cx, 24);
    ctx.lineTo(cx - 12, 4);
    ctx.lineTo(cx + 12, 4);
    ctx.closePath();
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  drawWheel();

  btn.addEventListener('click', () => {
    if (spinning) return;
    spinning = true;
    btn.disabled = true;
    btn.textContent = '旋轉中...';
    sound.play('dice');

    let vel = 0.36 + Math.random() * 0.16;
    const spin = () => {
      angle += vel;
      vel *= 0.982;
      drawWheel();
      if (vel > 0.004) {
        requestAnimationFrame(spin);
      } else {
        // Pointer is at -Math.PI/2 (top)
        const arc = (Math.PI * 2) / prizes.length;
        const norm = ((-Math.PI / 2 - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const idx = Math.floor(norm / arc) % prizes.length;
        const won = prizes[idx];
        sound.play('good');
        setTimeout(() => {
          onComplete({
            title: '幸運轉盤中獎！',
            tickets: won.tickets,
            cash: won.cash,
            randomCard: !!won.randomCard,
            message: `恭喜轉中【${won.label}】！`
          });
        }, 450);
      }
    };
    requestAnimationFrame(spin);
  });
}

// 3. 終極密碼 (Guess the Number 1~100)
function runGuessNumber(container, onComplete) {
  const secret = 2 + Math.floor(Math.random() * 98);
  let low = 1;
  let high = 100;
  let tries = 5;

  const render = (msg = '猜中隱藏數字最高贏 65 點券！') => {
    const mid = Math.round((low + high) / 2);
    const choices = Array.from(new Set([
      Math.max(low + 1, Math.round(low + (high - low) * 0.25)),
      mid,
      Math.min(high - 1, Math.round(low + (high - low) * 0.75)),
      Math.max(low + 1, Math.min(high - 1, low + Math.floor(Math.random() * Math.max(1, high - low - 1)) + 1))
    ])).sort((a, b) => a - b);

    container.innerHTML = `
      <div class="mg-wrap">
        <div class="mg-header">
          <span class="mg-badge">🔢 終極密碼</span>
          <span class="mg-stat">剩餘機會 <strong>${tries}</strong> 次</span>
        </div>
        <div class="guess-range">${low} ～ ${high}</div>
        <p class="mg-tip">${msg}</p>
        <div class="guess-input-row">
          <input id="guessInput" type="number" min="${low + 1}" max="${high - 1}" value="${mid}" inputmode="numeric" />
          <button id="guessBtn" class="btn-primary">猜！</button>
        </div>
        <div class="guess-quick">
          ${choices.map(n => `<button class="chip-btn" data-n="${n}">${n}</button>`).join('')}
        </div>
      </div>
    `;

    const submitGuess = (val) => {
      const n = parseInt(val, 10);
      if (isNaN(n) || n <= low || n >= high) return;
      tries--;
      if (n === secret) {
        sound.play('win');
        const bonus = 30 + tries * 12;
        onComplete({
          title: '神準猜中終極密碼！',
          tickets: bonus,
          cash: 0,
          message: `答案就是 ${secret}！獲得 ${bonus} 點券！`
        });
        return;
      }
      sound.play('click');
      if (n < secret) low = n;
      else high = n;

      if (tries <= 0) {
        const diff = Math.abs(secret - n);
        const consolation = diff <= 5 ? 30 : 18;
        sound.play('good');
        onComplete({
          title: '終極密碼結束',
          tickets: consolation,
          cash: 0,
          message: `正確密碼是 ${secret}！獲得參與獎 ${consolation} 點券！`
        });
      } else {
        render(n < secret ? `${n} 太小了！往上猜` : `${n} 太大了！往下猜`);
      }
    };

    container.querySelector('#guessBtn').addEventListener('click', () => {
      submitGuess(container.querySelector('#guessInput').value);
    });
    container.querySelectorAll('.chip-btn').forEach(b => {
      b.addEventListener('click', () => submitGuess(b.dataset.n));
    });
  };

  render();
}
