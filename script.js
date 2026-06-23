(function () {
  /* ─── DOM refs ──────────────────────────────────────────────────── */
  const canvas      = document.getElementById('wheelCanvas');
  const ctx         = canvas.getContext('2d');
  const optionsInput = document.getElementById('optionsInput');
  const spinButton  = document.getElementById('spinButton');
  const updateButton = document.getElementById('updateButton');
  const resetButton = document.getElementById('resetButton');
  const clearHistoryButton = document.getElementById('clearHistoryButton');
  const winnerText  = document.getElementById('winnerText');
  const errorText   = document.getElementById('errorText');
  const confettiContainer = document.getElementById('confettiContainer');
  const historyList = document.getElementById('historyList');

  /* ─── Constants ─────────────────────────────────────────────────── */
  const COLORS = [
    '#7c61ff', '#52d9a4', '#ff6b8a', '#ffd166', '#3a86ff',
    '#ef476f', '#06d6a0', '#f77f00', '#9b5de5', '#00bbf9',
    '#fee440', '#f15bb5', '#00f5d4', '#fb5607', '#8338ec',
  ];

  const DEFAULT_TEXT = 'Pizza\nBurgers\nSushi\nTacos\nPasta';

  /* ─── State ──────────────────────────────────────────────────────── */
  let segments    = [];
  let currentAngle = 0;   // cumulative wheel rotation (radians)
  let spinning    = false;
  let spinHistory = [];

  /* ─── HiDPI canvas setup ─────────────────────────────────────────── */
  const LOGICAL_SIZE = 500; // CSS pixels
  function setupCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = LOGICAL_SIZE * dpr;
    canvas.height = LOGICAL_SIZE * dpr;
    canvas.style.width  = LOGICAL_SIZE + 'px';
    canvas.style.height = LOGICAL_SIZE + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // scale all draws up by dpr
  }
  setupCanvas();
  window.addEventListener('resize', () => { setupCanvas(); drawWheel(); });

  /* ─── Boot ───────────────────────────────────────────────────────── */
  optionsInput.value = DEFAULT_TEXT;
  buildSegments();
  drawWheel();

  /* ─── Event listeners ────────────────────────────────────────────── */
  optionsInput.addEventListener('input', () => { buildSegments(); drawWheel(); });
  updateButton.addEventListener('click', () => { buildSegments(); drawWheel(); });
  resetButton.addEventListener('click', resetWheel);
  spinButton.addEventListener('click', startSpin);
  clearHistoryButton && clearHistoryButton.addEventListener('click', () => {
    spinHistory = [];
    renderHistory();
  });

  /* ─── Parsing ────────────────────────────────────────────────────── */
  /**
   * Parse lines like:
   *   Pizza            → unweighted
   *   Burgers (30)     → weight 30 (%)
   *   Tacos (30%)      → weight 30 (%)
   *
   * Unweighted items share whatever percentage remains after
   * the explicit weights are summed. If ALL items have explicit weights
   * they are normalised so they always add to 100%.
   */
  function parseOptions(text) {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) return null;

    const raw = lines.map(line => {
      const m = line.match(/^(.+?)\s*\((\d+(?:\.\d+)?)\s*%?\)\s*$/);
      if (m) return { label: m[1].trim(), weight: parseFloat(m[2]), explicit: true };
      return { label: line, weight: 0, explicit: false };
    });

    const totalExplicit  = raw.filter(i => i.explicit).reduce((s, i) => s + i.weight, 0);
    const unweightedCount = raw.filter(i => !i.explicit).length;

    // Validate
    if (raw.filter(i => i.explicit).length > 0 && totalExplicit > 100 && unweightedCount === 0) {
      // Over 100% but no unweighted items → normalise
    }

    let items;
    if (unweightedCount === 0) {
      // Normalise explicit weights so they sum to 100
      const scale = 100 / (totalExplicit || 100);
      items = raw.map(i => ({ ...i, pct: i.weight * scale }));
    } else {
      const remaining = Math.max(0, 100 - totalExplicit);
      const pctEach   = remaining / unweightedCount;
      items = raw.map(i => ({ ...i, pct: i.explicit ? i.weight : pctEach }));
    }

    return items;
  }

  /* ─── Build segments from parsed options ──────────────────────────── */
  function buildSegments() {
    const items = parseOptions(optionsInput.value);

    if (!items) {
      errorText.textContent = 'Enter at least 2 options to spin.';
      segments = [];
      return;
    }
    errorText.textContent = '';

    let angle = 0;
    segments = items.map((item, i) => {
      const sweep = (item.pct / 100) * 2 * Math.PI;
      const seg = {
        label:      item.label,
        pct:        item.pct,
        startAngle: angle,
        endAngle:   angle + sweep,
        color:      COLORS[i % COLORS.length],
      };
      angle += sweep;
      return seg;
    });
  }

  /* ─── Canvas drawing ─────────────────────────────────────────────── */
  function drawWheel() {
    const W  = LOGICAL_SIZE;
    const cx = W / 2;
    const cy = W / 2;
    const R  = W / 2 - 10;

    ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

    if (segments.length === 0) {
      // Empty state ring
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.font = 'bold 16px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Add options above', cx, cy);
      return;
    }

    // Draw each segment. Segments are defined in [0, 2π]. We draw them
    // offset by (currentAngle − π/2) so that startAngle=0 initially sits
    // at the top (pointer position).
    const offset = currentAngle - Math.PI / 2;

    segments.forEach(seg => {
      const start = seg.startAngle + offset;
      const end   = seg.endAngle   + offset;

      /* filled wedge */
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, start, end);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();

      /* divider line */
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      /* label */
      const mid   = (start + end) / 2;
      const sweep = end - start;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(mid);

      ctx.textBaseline = 'middle';
      ctx.shadowColor  = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur   = 6;
      ctx.fillStyle    = '#fff';

      if (sweep < 0.08) {
        // Slice is too narrow — skip text
      } else if (sweep < 0.22) {
        // Tiny slice — just a dot marker
        ctx.textAlign = 'center';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillText('•', R * 0.72, 0);
      } else {
        const fontSize = clamp(sweep * R * 0.155, 9, 15);
        ctx.font = `bold ${fontSize}px Inter, sans-serif`;
        ctx.textAlign = 'right';
        const maxW  = R * 0.75 - 12;
        const label = truncateText(ctx, seg.label, maxW);
        ctx.fillText(label, R * 0.86, 0);
      }
      ctx.restore();
    });

    // Outer rim
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Centre cap
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, 2 * Math.PI);
    ctx.fillStyle = '#08111e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function truncateText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) {
      t = t.slice(0, -1);
    }
    return t + '…';
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /* ─── Spin animation ─────────────────────────────────────────────── */
  function startSpin() {
    if (spinning) return;
    if (segments.length < 2) {
      errorText.textContent = 'Add at least 2 options to spin.';
      return;
    }
    errorText.textContent = '';
    spinning = true;
    spinButton.disabled = true;

    // 5–9 full rotations + a random landing angle
    const extraTurns  = (5 + Math.random() * 4) * 2 * Math.PI;
    const landingAngle = Math.random() * 2 * Math.PI;
    const targetAngle  = currentAngle + extraTurns + landingAngle;

    const startA   = currentAngle;
    const duration = 3800 + Math.random() * 1400; // 3.8–5.2 s
    const startTime = performance.now();

    function frame(now) {
      const t       = Math.min((now - startTime) / duration, 1);
      const eased   = easeOutQuart(t);
      currentAngle  = startA + (targetAngle - startA) * eased;
      drawWheel();

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        currentAngle = targetAngle;
        spinning     = false;
        spinButton.disabled = false;
        const winner = getWinner();
        celebrateWinner(winner);
      }
    }
    requestAnimationFrame(frame);
  }

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  /* ─── Winner detection ───────────────────────────────────────────── */
  /**
   * Segments live in [0, 2π]. The wheel is drawn with an offset so that
   * angle 0 starts at the top. After spinning by currentAngle, the angle
   * that ends up at the top corresponds to:
   *
   *   segAngle + currentAngle − π/2  =  −π/2   (top of canvas)
   *   ⟹  segAngle  =  −currentAngle  (mod 2π)
   */
  function getWinner() {
    let pointer = (-currentAngle) % (2 * Math.PI);
    if (pointer < 0) pointer += 2 * Math.PI;

    for (const seg of segments) {
      if (pointer >= seg.startAngle && pointer < seg.endAngle) return seg;
    }
    // Floating-point edge: check last segment's boundary
    return segments[segments.length - 1];
  }

  /* ─── Celebration ────────────────────────────────────────────────── */
  function celebrateWinner(seg) {
    winnerText.textContent = seg.label;

    // Pulse the winner display
    const panel = document.getElementById('winnerPanel');
    if (panel) {
      panel.style.transition = 'box-shadow 0.3s ease';
      panel.style.boxShadow  = `0 0 0 3px ${seg.color}, 0 18px 45px rgba(1,12,32,0.35)`;
      setTimeout(() => { panel.style.boxShadow = ''; }, 1800);
    }

    spinHistory.unshift({ label: seg.label, color: seg.color });
    if (spinHistory.length > 12) spinHistory.pop();
    renderHistory();
    launchConfetti(seg.color);
  }

  /* ─── History ────────────────────────────────────────────────────── */
  function renderHistory() {
    if (!historyList) return;
    if (spinHistory.length === 0) {
      historyList.innerHTML = '<li class="history-empty">No spins yet</li>';
      return;
    }
    historyList.innerHTML = spinHistory.map((item, i) => `
      <li>
        <span class="history-rank">#${i + 1}</span>
        <span class="history-dot" style="background:${item.color}"></span>
        <span class="history-label">${escHtml(item.label)}</span>
      </li>`).join('');
  }

  renderHistory(); // show "No spins yet" on load

  function escHtml(s) {
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  /* ─── Confetti ───────────────────────────────────────────────────── */
  function launchConfetti(accentColor) {
    const palette = [accentColor, '#7c61ff', '#52d9a4', '#ffd166', '#ff6b8a', '#3a86ff'];
    for (let i = 0; i < 70; i++) {
      setTimeout(() => {
        const el = document.createElement('div');
        el.className = 'confetti-piece';
        el.style.cssText = `
          left: ${Math.random() * 100}vw;
          background: ${palette[Math.floor(Math.random() * palette.length)]};
          width: ${5 + Math.random() * 7}px;
          height: ${12 + Math.random() * 10}px;
          border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
          animation-duration: ${1.2 + Math.random() * 1.4}s;
          animation-delay: 0s;
          opacity: 0;
        `;
        confettiContainer.appendChild(el);
        setTimeout(() => el.remove(), 3000);
      }, i * 22);
    }
  }

  /* ─── Reset ──────────────────────────────────────────────────────── */
  function resetWheel() {
    optionsInput.value  = DEFAULT_TEXT;
    winnerText.textContent = 'No spin yet';
    errorText.textContent  = '';
    const panel = document.getElementById('winnerPanel');
    if (panel) panel.style.boxShadow = '';
    buildSegments();
    drawWheel();
  }

})();