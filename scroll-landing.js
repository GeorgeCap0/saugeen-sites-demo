(() => {
  const canvas = document.getElementById('scene-canvas');
  const ctx = canvas.getContext('2d');
  const nav = document.getElementById('site-nav');
  const hudRail = document.getElementById('hud-rail');
  const hudCounter = document.getElementById('hud-counter');
  const hudFrame = document.getElementById('hud-frame');
  const hudFill = document.getElementById('hud-progress-fill');
  const hudHint = document.getElementById('hud-hint');
  const pricingOverlay = document.getElementById('pricing-overlay');
  const hudSteps = [...document.querySelectorAll('.hud-step')];

  const TOTAL_FRAMES = 240;

  // Math helpers
  const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a));
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOutCubic = t => {
    t = clamp(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  const easeOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t)));

  function roundRect(x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawDraftingGrid(W, H, spacing, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = spacing; x < W; x += spacing) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
    }
    for (let y = spacing; y < H; y += spacing) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawRegMark(x, y, size, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - size, y);
    ctx.lineTo(x + size, y);
    ctx.moveTo(x, y - size);
    ctx.lineTo(x, y + size);
    ctx.stroke();
    ctx.restore();
  }

  // Mini Lake Huron sunset illustration (crisp procedural vector art)
  function drawLakeScene(x, y, w, h, fillAlpha = 1, archTop = true) {
    ctx.save();
    if (archTop) {
      const r = w / 2;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + Math.min(r, h * 0.55));
      ctx.arc(x + r, y + Math.min(r, h * 0.55), r, Math.PI, 0, false);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
    }
    ctx.globalAlpha = fillAlpha;

    // Sky gradient
    const sky = ctx.createLinearGradient(x, y, x, y + h * 0.65);
    sky.addColorStop(0, '#f3d4a8');
    sky.addColorStop(1, '#f7ebd4');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    // Sun
    ctx.fillStyle = '#c96843';
    ctx.beginPath();
    ctx.arc(x + w * 0.64, y + h * 0.36, w * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Distant shore hills
    ctx.fillStyle = '#9fb09c';
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.60);
    ctx.quadraticCurveTo(x + w * 0.25, y + h * 0.44, x + w * 0.55, y + h * 0.56);
    ctx.quadraticCurveTo(x + w * 0.80, y + h * 0.47, x + w, y + h * 0.54);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    // Pine trees along shore
    ctx.fillStyle = '#2c554a';
    const pines = [0.08, 0.17, 0.26, 0.78, 0.88, 0.95];
    for (const px of pines) {
      const tx = x + w * px;
      const ty = y + h * 0.61;
      const s = w * 0.055;
      ctx.beginPath();
      ctx.moveTo(tx, ty - s * 2.2);
      ctx.lineTo(tx - s, ty);
      ctx.lineTo(tx + s, ty);
      ctx.closePath();
      ctx.fill();
    }

    // Water
    const water = ctx.createLinearGradient(x, y + h * 0.60, x, y + h);
    water.addColorStop(0, '#4c7c71');
    water.addColorStop(1, '#264d43');
    ctx.fillStyle = water;
    ctx.fillRect(x, y + h * 0.60, w, h * 0.40);

    // Water shimmer lines
    ctx.fillStyle = `rgba(247, 224, 182, 0.45)`;
    for (let i = 0; i < 7; i++) {
      const ly = y + h * (0.65 + i * 0.048);
      const lw = w * (0.28 - i * 0.025);
      ctx.fillRect(x + w * 0.52 - lw / 2 + (i % 2 ? 8 : -6), ly, lw, Math.max(1.5, h * 0.01));
    }

    // Sailboat
    const bx = x + w * 0.49;
    const by = y + h * 0.62;
    const bs = w * 0.12;
    ctx.fillStyle = '#fff6e3';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx, by - bs * 1.45);
    ctx.lineTo(bx - bs * 0.9, by - bs * 0.08);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f1dbb6';
    ctx.beginPath();
    ctx.moveTo(bx + bs * 0.12, by - bs * 0.08);
    ctx.lineTo(bx + bs * 0.12, by - bs * 1.15);
    ctx.lineTo(bx + bs * 0.85, by - bs * 0.08);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b95c3c';
    ctx.beginPath();
    ctx.moveTo(bx - bs, by + bs * 0.08);
    ctx.lineTo(bx + bs, by + bs * 0.08);
    ctx.lineTo(bx + bs * 0.72, by + bs * 0.34);
    ctx.lineTo(bx - bs * 0.76, by + bs * 0.34);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Mini card art (coffee, croissant, sourdough)
  function drawMiniCardArt(type, x, y, w, h) {
    ctx.save();
    roundRect(x, y, w, h, 4);
    ctx.clip();
    if (type === 0) {
      ctx.fillStyle = '#d9a477';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#f6ecd8';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, h * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c4e31';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, h * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f3dfc0';
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, h * 0.09, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 1) {
      ctx.fillStyle = '#e8c6a4';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#f8f0df';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w * 0.36, h * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cf8d40';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w * 0.24, h * 0.16, -0.15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#315b50';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#c89d6b';
      roundRect(x + w * 0.18, y + h * 0.22, w * 0.64, h * 0.56, 8);
      ctx.fill();
      ctx.fillStyle = '#c9883e';
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w * 0.24, h * 0.19, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // ACT 1 (0.00 -> 0.16): Studio White + Logo Assembly
  // =========================================================================
  function renderAct1(W, H, p) {
    const tIn = easeOutCubic(invLerp(0.0, 0.08, p));
    const tOut = easeInOutCubic(invLerp(0.115, 0.16, p));
    const isMobile = W < 760;

    // Background
    ctx.fillStyle = '#f9fafc';
    ctx.fillRect(0, 0, W, H);
    drawDraftingGrid(W, H, isMobile ? 48 : 72, `rgba(13,19,33,0.038)`, 1 - tOut * 0.5);

    // Registration marks
    const pad = isMobile ? 28 : 56;
    drawRegMark(pad, 96, 8, `rgba(13,19,33,0.22)`);
    drawRegMark(W - pad, 96, 8, `rgba(13,19,33,0.22)`);
    drawRegMark(pad, H - 56, 8, `rgba(13,19,33,0.22)`);
    drawRegMark(W - pad, H - 56, 8, `rgba(13,19,33,0.22)`);

    ctx.save();
    ctx.globalAlpha = 1 - tOut;
    const liftY = -tOut * 55;
    ctx.translate(0, liftY);

    const cx = W / 2;
    const cy = H * (isMobile ? 0.39 : 0.41);

    // Assembling emblem and wordmark, sized automatically from BRAND.
    const markSize = isMobile ? 64 : 92;
    const letters = [...BRAND.upper, '.'];
    let wordSize = isMobile ? 48 : 96;
    const measureWord = size => {
      ctx.font = '900 ' + size + 'px Inter, sans-serif';
      return letters.reduce((sum, ch) => sum + ctx.measureText(ch).width - size * 0.03, 0);
    };
    const available = W - (isMobile ? 48 : 180) - (isMobile ? 0 : markSize + 24);
    const naturalW = measureWord(wordSize);
    if (naturalW > available) wordSize = Math.floor(wordSize * available / naturalW);
    const wordWidth = measureWord(wordSize);
    const totalW = isMobile ? markSize : markSize + 24 + wordWidth;
    const markX = isMobile ? cx - markSize / 2 : cx - totalW / 2;
    const markY = isMobile ? cy - markSize - 24 : cy - markSize / 2;

    // Precision guide lines around the assembling emblem
    const guideAlpha = (1 - tIn) * 0.45 + 0.12;
    ctx.save();
    ctx.strokeStyle = `rgba(${BRAND.accentRgb}, ${guideAlpha})`;
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(markX - 36, markY);
    ctx.lineTo(markX + totalW + 36, markY);
    ctx.moveTo(markX - 36, markY + markSize);
    ctx.lineTo(markX + totalW + 36, markY + markSize);
    ctx.stroke();
    ctx.restore();

    // Blue badge slides & locks into place from slight exploded pieces
    // At p=0, pieces are cleanly offset by a tasteful amount (still readable!) and snap flush by tIn=1
    const spread = (1 - tIn) * (isMobile ? 16 : 24);

    // 4 quadrant architectural tiles forming the brand colour emblem
    const half = markSize / 2;
    const tiles = [
      { ox: -spread, oy: -spread, x: 0, y: 0, w: half, h: half },
      { ox: spread, oy: -spread * 0.6, x: half, y: 0, w: half, h: half },
      { ox: -spread * 0.7, oy: spread, x: 0, y: half, w: half, h: half },
      { ox: spread, oy: spread, x: half, y: half, w: half, h: half }
    ];

    ctx.save();
    // Clip rounded badge once nearly locked, or draw individual crisp tiles
    for (const tl of tiles) {
      ctx.fillStyle = BRAND.accent;
      const r = tIn > 0.85 ? 10 : 6;
      roundRect(markX + tl.x + tl.ox, markY + tl.y + tl.oy, tl.w - (1 - tIn) * 3, tl.h - (1 - tIn) * 3, r);
      ctx.fill();
    }
    // Seamless locked badge overlay as tIn approaches 1
    if (tIn > 0.35) {
      ctx.globalAlpha = invLerp(0.35, 0.9, tIn) * (1 - tOut);
      ctx.fillStyle = BRAND.accent;
      roundRect(markX, markY, markSize, markSize, markSize * 0.24);
      ctx.fill();
    }

    // Crisp white initial inside badge
    ctx.globalAlpha = (0.45 + 0.55 * tIn) * (1 - tOut);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(markSize * 0.64)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(BRAND.initial, markX + markSize / 2, markY + markSize / 2 + 2);
    ctx.restore();

    // Wordmark letters sliding horizontally into crisp kerning
    
    ctx.save();
    ctx.font = `900 ${wordSize}px Inter, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const wordStartX = isMobile ? cx - wordWidth / 2 : markX + markSize + 24;
    const wordY = isMobile ? cy + 28 : cy + 4;

    let cursorX = wordStartX;
    letters.forEach((ch, idx) => {
      const delay = idx / Math.max(1, letters.length - 1) * 0.035;
      const charT = easeOutCubic(invLerp(delay, 0.06 + delay, p));
      const offsetY = (1 - charT) * (idx % 2 === 0 ? -18 : 18);
      const offsetX = (1 - charT) * ((idx % 5) * 5);
      ctx.fillStyle = idx === letters.length - 1 ? BRAND.accent : '#0d1321';
      ctx.globalAlpha = (0.35 + 0.65 * charT) * (1 - tOut);
      ctx.fillText(ch, cursorX + offsetX, wordY + offsetY);
      cursorX += ctx.measureText(ch).width - (wordSize * 0.03);
    });
    ctx.restore();

    // Big bold uppercase headline below logo
    const headT = easeOutCubic(invLerp(0.01, 0.09, p));
    const headY = isMobile ? cy + 104 : cy + 106;
    ctx.save();
    ctx.globalAlpha = (0.25 + 0.75 * headT) * (1 - tOut);
    ctx.fillStyle = '#0d1321';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const hFont = isMobile ? 26 : Math.min(44, Math.round(W * 0.031));
    ctx.font = `900 ${hFont}px Inter, sans-serif`;
    const slideY = (1 - headT) * 20;

    if (isMobile) {
      ctx.fillText('YOUR BUSINESS', cx, headY + slideY);
      ctx.fillText('DESERVES TO BE FOUND.', cx, headY + hFont * 1.15 + slideY);
    } else {
      ctx.fillText('YOUR BUSINESS DESERVES TO BE FOUND.', cx, headY + slideY);
    }

    // Sub-kicker
    ctx.fillStyle = '#475569';
    ctx.font = `700 ${isMobile ? 11 : 13}px Inter, sans-serif`;
    const subY = headY + (isMobile ? hFont * 2.55 : hFont * 1.45) + slideY;
    ctx.fillText((isMobile ? BRAND.domain : BRAND.domain + '  ·  PORT ELGIN & ONTARIO LOCAL WEB DESIGN'), cx, subY);

    // Accent rule under sub-kicker
    const ruleW = (isMobile ? 120 : 180) * headT;
    ctx.fillStyle = BRAND.accent;
    ctx.fillRect(cx - ruleW / 2, subY + 28, ruleW, 3);
    ctx.restore();

    ctx.restore();
  }

  // =========================================================================
  // ACT 2 (0.16 -> 0.42): Self-Building Browser + Counter + Zoom-Through
  // =========================================================================
  function renderAct2(W, H, p) {
    const isMobile = W < 860;
    const tEnter = easeOutCubic(invLerp(0.15, 0.20, p));
    const tWire = easeOutCubic(invLerp(0.16, 0.23, p));
    const tFill = easeOutCubic(invLerp(0.22, 0.30, p));
    const tCards = easeOutCubic(invLerp(0.26, 0.33, p));
    const tZoom = easeInOutCubic(invLerp(0.34, 0.42, p));

    // Studio background
    ctx.fillStyle = '#f2f4fa';
    ctx.fillRect(0, 0, W, H);
    drawDraftingGrid(W, H, isMobile ? 48 : 64, `rgba(13,19,33,0.04)`, 1 - tZoom);

    // Subtle floor horizon glow
    const bgGrad = ctx.createRadialGradient(W * 0.62, H * 0.5, 40, W * 0.62, H * 0.5, W * 0.55);
    bgGrad.addColorStop(0, `rgba(${BRAND.accentRgb}, 0.08)`);
    bgGrad.addColorStop(1, `rgba(${BRAND.accentRgb}, 0)`);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Layout geometry for browser window
    const bw = isMobile ? W - 36 : Math.min(710, W * 0.50);
    const bh = isMobile ? Math.min(390, H * 0.46) : Math.min(500, H * 0.60);
    const bx = isMobile ? (W - bw) / 2 : W * 0.38;
    const by = isMobile ? H * 0.41 : (H - bh) / 2 + 16;

    // Target focal point for zoom-through: center of the Lake Huron hero inside browser
    const focusX = bx + bw * 0.72;
    const focusY = by + 34 + (bh - 34) * 0.40;

    // Left-side editorial typography + ticking counter (fades out as zoom begins)
    const textAlpha = tEnter * (1 - easeOutCubic(invLerp(0.33, 0.38, p)));
    if (textAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = textAlpha;
      const tx = isMobile ? 24 : clamp(W * 0.055, 36, 90);
      const ty = isMobile ? 96 : H * 0.24;

      // Eyebrow
      ctx.fillStyle = BRAND.accent;
      ctx.font = '800 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('01 / FROM IDEA TO LIVE', tx, ty);

      // Bold uppercase heading
      ctx.fillStyle = '#0d1321';
      const headSz = isMobile ? 28 : Math.min(46, Math.round(W * 0.032));
      ctx.font = `900 ${headSz}px Inter, sans-serif`;
      ctx.fillText('WATCH YOUR SITE', tx, ty + 22);
      ctx.fillText('COME TO LIFE.', tx, ty + 22 + headSz * 1.06);

      // Stage indicator & live counter
      const buildProg = clamp(invLerp(0.16, 0.33, p));
      const days = Math.max(1, Math.min(7, Math.round(1 + buildProg * 6)));
      const pct = Math.round(buildProg * 100);
      const stageLabel =
        buildProg < 0.33 ? 'STAGE 01 · WIREFRAME'
        : buildProg < 0.68 ? 'STAGE 02 · DESIGN & COPY'
        : buildProg < 0.95 ? 'STAGE 03 · MOBILE POLISH'
        : 'STAGE 04 · READY FOR REVIEW';

      const counterY = isMobile ? ty + 22 + headSz * 2.25 : ty + 22 + headSz * 2.55;

      // Counter block
      ctx.fillStyle = BRAND.accent;
      const numSz = isMobile ? 48 : 82;
      ctx.font = `900 ${numSz}px Inter, sans-serif`;
      ctx.fillText(`0${days}`, tx, counterY);
      const numW = ctx.measureText(`0${days}`).width;

      ctx.fillStyle = '#0d1321';
      ctx.font = `800 ${isMobile ? 13 : 16}px Inter, sans-serif`;
      ctx.fillText('DAYS', tx + numW + 14, counterY + (isMobile ? 8 : 16));
      ctx.fillStyle = '#64748b';
      ctx.font = `600 ${isMobile ? 11 : 13}px Inter, sans-serif`;
      ctx.fillText('AVERAGE BUILD TIME', tx + numW + 14, counterY + (isMobile ? 26 : 38));

      if (!isMobile) {
        // Telemetry progress bar
        const barY = counterY + numSz + 26;
        const barW = Math.min(310, W * 0.25);
        ctx.fillStyle = '#0d1321';
        ctx.font = '700 11px Inter, sans-serif';
        ctx.fillText(stageLabel, tx, barY);
        ctx.textAlign = 'right';
        ctx.fillStyle = BRAND.accent;
        ctx.fillText(`${pct}%`, tx + barW, barY);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#dbe2f0';
        roundRect(tx, barY + 18, barW, 6, 3);
        ctx.fill();
        ctx.fillStyle = BRAND.accent;
        roundRect(tx, barY + 18, Math.max(6, barW * buildProg), 6, 3);
        ctx.fill();

        // Short description
        ctx.fillStyle = '#475569';
        ctx.font = '500 14px Inter, sans-serif';
        ctx.fillText('Custom layout, real copy, mobile-ready.', tx, barY + 40);
        ctx.fillText('You review it before you pay a cent.', tx, barY + 60);
      }

      ctx.restore();
    }

    // Apply camera zoom-through transform centered on browser viewport
    ctx.save();
    const zoomScale = 1 + Math.pow(tZoom, 2.2) * 5.6;
    ctx.translate(W / 2, H / 2);
    ctx.scale(zoomScale, zoomScale);
    ctx.translate(-lerp(W / 2, focusX, tZoom), -lerp(H / 2, focusY, tZoom));

    // Browser rise entrance
    const enterY = (1 - tEnter) * 48;
    ctx.translate(0, enterY);
    ctx.globalAlpha = tEnter;

    // Browser soft shadow
    ctx.save();
    ctx.shadowColor = `rgba(13, 19, 33, 0.16)`;
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = '#ffffff';
    roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.restore();

    // Browser frame border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    roundRect(bx, by, bw, bh, 14);
    ctx.stroke();

    // Clip to browser interior
    ctx.save();
    roundRect(bx, by, bw, bh, 14);
    ctx.clip();

    // Browser top chrome bar
    const barH = 34;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx, by, bw, barH);
    const dotColors = ['#ef4444', '#f59e0b', '#22c55e'];
    dotColors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(bx + 18 + i * 14, by + barH / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    // URL pill
    const urlW = Math.min(260, bw * 0.48);
    ctx.fillStyle = '#1e293b';
    roundRect(bx + (bw - urlW) / 2, by + 7, urlW, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('example-cafe.example', bx + bw / 2, by + 17);

    // Viewport canvas inside browser
    const vx = bx;
    const vy = by + barH;
    const vw = bw;
    const vh = bh - barH;

    // Base blank white page -> floods to warm café cream as tFill grows
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(vx, vy, vw, vh);
    if (tFill > 0) {
      ctx.fillStyle = '#f8f2e6';
      ctx.fillRect(vx, vy, vw, vh * tFill);
    }

    // Technical wireframe boxes (draw in during tWire, fade out as tFill completes)
    const wireAlpha = tWire * (1 - easeOutCubic(invLerp(0.22, 0.28, p)));
    if (wireAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = wireAlpha;
      ctx.strokeStyle = BRAND.accent;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.1;

      // Wireframe navbar
      ctx.strokeRect(vx + 22, vy + 14, vw - 44, 24);
      // Wireframe hero left text blocks
      ctx.strokeRect(vx + 22, vy + 58, vw * 0.44, 22);
      ctx.strokeRect(vx + 22, vy + 88, vw * 0.36, 22);
      ctx.strokeRect(vx + 22, vy + 122, vw * 0.42, 42);
      ctx.strokeRect(vx + 22, vy + 178, 108, 28);
      // Wireframe hero right arch image
      ctx.strokeRect(vx + vw * 0.52, vy + 52, vw * 0.43, vh * 0.52);
      ctx.beginPath();
      ctx.moveTo(vx + vw * 0.52, vy + 52);
      ctx.lineTo(vx + vw * 0.95, vy + 52 + vh * 0.52);
      ctx.moveTo(vx + vw * 0.95, vy + 52);
      ctx.lineTo(vx + vw * 0.52, vy + 52 + vh * 0.52);
      ctx.stroke();

      // Wireframe 3 bottom cards
      const cw = (vw - 44 - 20) / 3;
      for (let i = 0; i < 3; i++) {
        ctx.strokeRect(vx + 22 + i * (cw + 10), vy + vh * 0.69, cw, vh * 0.24);
      }

      // Blueprint dimension tags
      ctx.setLineDash([]);
      ctx.fillStyle = BRAND.accent;
      ctx.font = '700 9px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('NAV · 100%', vx + 26, vy + 29);
      ctx.fillText('HERO_MEDIA · 4:3', vx + vw * 0.53, vy + 66);
      ctx.restore();
    }

    // Real site content materializing (tFill)
    if (tFill > 0.02) {
      ctx.save();
      ctx.globalAlpha = tFill;

      // Mini site navbar
      ctx.fillStyle = '#293d32';
      ctx.font = `400 ${Math.round(vw * 0.030)}px "DM Serif Display", Georgia, serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Example Café', vx + 24, vy + 28);

      ctx.fillStyle = '#596457';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Story    Menu    Gallery    Visit', vx + vw - 24, vy + 28);

      ctx.strokeStyle = '#e5dccb';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(vx, vy + 46);
      ctx.lineTo(vx + vw, vy + 46);
      ctx.stroke();

      // Hero left copy
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ad5637';
      ctx.font = '700 9px Inter, sans-serif';
      ctx.fillText('A LITTLE CAFÉ BY LAKE HURON', vx + 24, vy + 70);

      const h1Sz = Math.round(vw * 0.056);
      ctx.fillStyle = '#234b40';
      ctx.font = `400 ${h1Sz}px "DM Serif Display", Georgia, serif`;
      ctx.fillText('Good coffee.', vx + 24, vy + 88 + h1Sz * 0.5);
      ctx.fillText('Slow mornings.', vx + 24, vy + 88 + h1Sz * 1.5);
      ctx.fillStyle = '#ad5637';
      ctx.font = `italic 400 ${h1Sz}px "DM Serif Display", Georgia, serif`;
      ctx.fillText('Stay awhile.', vx + 24, vy + 88 + h1Sz * 2.5);

      // Subcopy
      ctx.fillStyle = '#596457';
      ctx.font = '400 11px Inter, sans-serif';
      const pY = vy + 88 + h1Sz * 3.25;
      ctx.fillText('Freshly brewed coffee, warm pastries', vx + 24, pY);
      ctx.fillText('and the slower side of lakeside life.', vx + 24, pY + 15);

      // CTA Pill
      ctx.fillStyle = '#234b40';
      roundRect(vx + 24, pY + 28, 118, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#fff8eb';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Explore our menu', vx + 24 + 59, pY + 42);

      // Lake Huron arch hero illustration
      drawLakeScene(vx + vw * 0.53, vy + 58, vw * 0.42, vh * 0.52, tFill, true);
      ctx.restore();
    }

    // 3 bottom gallery cards popping in sequentially (tCards)
    if (tCards > 0.01) {
      const cw = (vw - 48 - 20) / 3;
      const ch = vh * 0.22;
      const cy = vy + vh * 0.70;
      const labels = ['Example coffee', 'Example pastries', 'Example bakery'];
      for (let i = 0; i < 3; i++) {
        const ct = easeOutCubic(invLerp(i * 0.22, 0.55 + i * 0.22, tCards));
        if (ct <= 0) continue;
        ctx.save();
        ctx.globalAlpha = ct;
        const cxCard = vx + 24 + i * (cw + 10);
        const slide = (1 - ct) * 14;
        drawMiniCardArt(i, cxCard, cy + slide, cw, ch);
        ctx.fillStyle = '#293d32';
        ctx.font = '600 9px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(labels[i], cxCard, cy + ch + 13 + slide);
        ctx.restore();
      }
    }

    // Subtle twilight dark veil fading in right at the peak of zoom-through to bridge cleanly to Act 3
    if (tZoom > 0.55) {
      const bridge = invLerp(0.55, 1.0, tZoom);
      ctx.fillStyle = `rgba(11, 18, 32, ${bridge})`;
      ctx.fillRect(bx, by, bw, bh);
    }

    ctx.restore(); // end clip
    ctx.restore(); // end zoom transform
  }

  // =========================================================================
  // ACT 3 (0.42 -> 0.66): Storefront Offline->Lit Up + Phone Zoom-Through
  // =========================================================================
  function renderAct3(W, H, p) {
    const isMobile = W < 820;
    const tEnter = easeOutCubic(invLerp(0.415, 0.45, p));
    const tLight = easeInOutCubic(invLerp(0.48, 0.56, p));
    const tPhone = easeOutCubic(invLerp(0.51, 0.585, p));
    const tZoom = easeInOutCubic(invLerp(0.59, 0.66, p));

    // Phone geometry (computed early so zoom-through can target its screen center)
    const phW = isMobile ? Math.min(200, W * 0.52) : Math.min(248, W * 0.185);
    const phH = phW * 2.02;
    const phX = isMobile ? W - phW - 18 : W * 0.72;
    const phYBase = isMobile ? H * 0.44 : H * 0.25;
    const phY = lerp(H + 40, phYBase, tPhone);
    const phFocusX = phX + phW / 2;
    const phFocusY = phYBase + phH * 0.5;

    ctx.save();
    // Apply phone zoom-through transform
    const zScale = 1 + Math.pow(tZoom, 2.3) * 7.2;
    ctx.translate(W / 2, H / 2);
    ctx.scale(zScale, zScale);
    ctx.translate(-lerp(W / 2, phFocusX, tZoom), -lerp(H / 2, phFocusY, tZoom));

    // Sky gradient (transitions from cold dark slate to richer evening dusk as lights turn on)
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.78);
    sky.addColorStop(0, '#09101d');
    sky.addColorStop(0.6, tLight > 0.5 ? '#15233d' : '#101a2e');
    sky.addColorStop(1, tLight > 0.5 ? '#26334a' : '#182233');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Subtle stars
    ctx.fillStyle = `rgba(255,255,255,0.45)`;
    const stars = [[0.08,0.14],[0.19,0.22],[0.31,0.11],[0.45,0.17],[0.62,0.13],[0.77,0.19],[0.89,0.15],[0.24,0.30],[0.68,0.26]];
    for (const [sx, sy] of stars) {
      ctx.beginPath();
      ctx.arc(W * sx, H * sy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant Lake Huron shoreline silhouette & horizon glow
    const horizonY = H * 0.73;
    ctx.fillStyle = '#0f1b2d';
    ctx.fillRect(0, horizonY - 24, W, 30);

    // Sidewalk & street plane
    ctx.fillStyle = '#141c2b';
    ctx.fillRect(0, horizonY, W, H - horizonY);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, horizonY, W, 16);

    // Storefront architectural building
    const sfW = isMobile ? W * 0.86 : Math.min(600, W * 0.48);
    const sfH = isMobile ? H * 0.38 : Math.min(390, H * 0.46);
    const sfX = isMobile ? (W - sfW) / 2 : W * 0.14;
    const sfY = horizonY - sfH;

    // Warm ambient glow behind building when lit
    if (tLight > 0.02) {
      const glow = ctx.createRadialGradient(
        sfX + sfW * 0.5, sfY + sfH * 0.65, 20,
        sfX + sfW * 0.5, sfY + sfH * 0.65, sfW * 0.85
      );
      glow.addColorStop(0, `rgba(255, 178, 72, ${0.32 * tLight})`);
      glow.addColorStop(1, `rgba(255, 178, 72, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }

    // Building facade
    ctx.fillStyle = tLight > 0.1 ? `rgb(${Math.round(lerp(36, 56, tLight))}, ${Math.round(lerp(43, 52, tLight))}, ${Math.round(lerp(58, 56, tLight))})` : '#242b3a';
    roundRect(sfX, sfY, sfW, sfH, 6);
    ctx.fill();

    // Architectural roof cornice
    ctx.fillStyle = '#172030';
    ctx.fillRect(sfX - 10, sfY - 14, sfW + 20, 18);
    ctx.fillStyle = '#2c3a4f';
    ctx.fillRect(sfX - 6, sfY + 4, sfW + 12, 6);

    // Signboard: EXAMPLE CAFÉ
    const signW = sfW * 0.54;
    const signH = 42;
    const signX = sfX + (sfW - signW) / 2;
    const signY = sfY + 24;
    ctx.fillStyle = tLight > 0.2 ? '#1f4439' : '#182230';
    roundRect(signX, signY, signW, signH, 5);
    ctx.fill();
    ctx.strokeStyle = tLight > 0.2 ? `rgba(255, 214, 138, ${0.3 + 0.6 * tLight})` : `rgba(255,255,255,0.12)`;
    ctx.lineWidth = 1.5;
    roundRect(signX, signY, signW, signH, 5);
    ctx.stroke();

    ctx.fillStyle = tLight > 0.2 ? `rgba(255, 245, 224, ${0.55 + 0.45 * tLight})` : '#64748b';
    ctx.font = `400 ${isMobile ? 19 : 24}px "DM Serif Display", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Example Café', signX + signW / 2, signY + signH / 2 + 1);

    // Striped awning
    const awY = signY + signH + 14;
    const awH = 34;
    const stripes = 8;
    const stripeW = (sfW - 36) / stripes;
    for (let i = 0; i < stripes; i++) {
      const isTerracotta = i % 2 === 0;
      ctx.fillStyle = isTerracotta
        ? (tLight > 0.2 ? `rgb(${Math.round(lerp(82, 173, tLight))}, ${Math.round(lerp(52, 86, tLight))}, ${Math.round(lerp(54, 55, tLight))})` : '#523436')
        : (tLight > 0.2 ? `rgb(${Math.round(lerp(42, 35, tLight))}, ${Math.round(lerp(54, 75, tLight))}, ${Math.round(lerp(66, 64, tLight))})` : '#2a3642');
      ctx.fillRect(sfX + 18 + i * stripeW, awY, stripeW + 0.5, awH);
    }

    // Large storefront display window (left) + glass entrance door (right)
    const winX = sfX + 28;
    const winY = awY + awH + 18;
    const winW = sfW * 0.58;
    const winH = sfH - (winY - sfY) - 24;

    const doorX = winX + winW + 20;
    const doorW = sfW - (doorX - sfX) - 28;
    const doorH = sfH - (winY - sfY);

    // Window interior fill: dark cool glass -> warm golden café interior
    const winGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
    if (tLight > 0.02) {
      winGrad.addColorStop(0, `rgba(255, 206, 118, ${0.15 + 0.85 * tLight})`);
      winGrad.addColorStop(1, `rgba(218, 128, 52, ${0.12 + 0.82 * tLight})`);
    } else {
      winGrad.addColorStop(0, '#121a29');
      winGrad.addColorStop(1, '#0d1420');
    }
    ctx.fillStyle = '#121a29';
    ctx.fillRect(winX, winY, winW, winH);
    ctx.fillStyle = winGrad;
    ctx.fillRect(winX, winY, winW, winH);

    // Interior café details when lit (pendant lamps + silhouettes of customers at tables)
    if (tLight > 0.15) {
      ctx.save();
      ctx.globalAlpha = invLerp(0.15, 0.85, tLight);
      // Hanging pendant lamps
      for (const lx of [0.25, 0.52, 0.78]) {
        const px = winX + winW * lx;
        ctx.strokeStyle = '#3b2414';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, winY);
        ctx.lineTo(px, winY + 34);
        ctx.stroke();
        ctx.fillStyle = '#fff5d6';
        ctx.beginPath();
        ctx.arc(px, winY + 38, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Seated customer silhouettes
      ctx.fillStyle = `rgba(42, 26, 18, 0.65)`;
      // Table 1
      ctx.fillRect(winX + winW * 0.16, winY + winH - 36, 48, 6);
      ctx.fillRect(winX + winW * 0.16 + 21, winY + winH - 30, 6, 30);
      ctx.beginPath();
      ctx.arc(winX + winW * 0.15, winY + winH - 58, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(winX + winW * 0.15 - 10, winY + winH - 46, 20, 26);

      ctx.beginPath();
      ctx.arc(winX + winW * 0.36, winY + winH - 56, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(winX + winW * 0.36 - 10, winY + winH - 44, 20, 24);

      // Counter + barista on right side of window
      ctx.fillRect(winX + winW * 0.62, winY + winH - 44, winW * 0.34, 44);
      ctx.beginPath();
      ctx.arc(winX + winW * 0.78, winY + winH - 64, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(winX + winW * 0.78 - 11, winY + winH - 52, 22, 16);
      ctx.restore();
    }

    // Window mullions
    ctx.strokeStyle = '#1b2638';
    ctx.lineWidth = 4;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.beginPath();
    ctx.moveTo(winX + winW / 2, winY);
    ctx.lineTo(winX + winW / 2, winY + winH);
    ctx.stroke();

    // Door
    ctx.fillStyle = '#182334';
    ctx.fillRect(doorX, winY, doorW, doorH);
    ctx.fillStyle = tLight > 0.1 ? `rgba(255, 198, 108, ${0.1 + 0.78 * tLight})` : '#111827';
    ctx.fillRect(doorX + 10, winY + 12, doorW - 20, doorH * 0.52);

    // Door sign: CLOSED -> OPEN
    const badgeW = Math.min(doorW - 14, 72);
    const badgeX = doorX + (doorW - badgeW) / 2;
    const badgeY = winY + doorH * 0.30;
    ctx.fillStyle = tLight > 0.5 ? '#16a34a' : '#334155';
    roundRect(badgeX, badgeY, badgeW, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tLight > 0.5 ? 'OPEN' : 'CLOSED', badgeX + badgeW / 2, badgeY + 10.5);

    // Warm light spill cones onto sidewalk when lit
    if (tLight > 0.05) {
      ctx.save();
      const spill = ctx.createLinearGradient(0, horizonY, 0, horizonY + 115);
      spill.addColorStop(0, `rgba(255, 192, 92, ${0.35 * tLight})`);
      spill.addColorStop(1, `rgba(255, 192, 92, 0)`);
      ctx.fillStyle = spill;
      ctx.beginPath();
      ctx.moveTo(winX, horizonY);
      ctx.lineTo(winX + winW, horizonY);
      ctx.lineTo(winX + winW + 45, horizonY + 115);
      ctx.lineTo(winX - 45, horizonY + 115);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Streetlamp on left of storefront
    if (!isMobile) {
      const lx = sfX - 48;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(lx, horizonY + 10);
      ctx.lineTo(lx, sfY + 18);
      ctx.lineTo(lx + 24, sfY + 18);
      ctx.stroke();
      if (tLight > 0.1) {
        const lGlow = ctx.createRadialGradient(lx + 24, sfY + 26, 2, lx + 24, sfY + 26, 95);
        lGlow.addColorStop(0, `rgba(255, 224, 150, ${0.7 * tLight})`);
        lGlow.addColorStop(1, `rgba(255, 224, 150, 0)`);
        ctx.fillStyle = lGlow;
        ctx.beginPath();
        ctx.arc(lx + 24, sfY + 26, 95, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = tLight > 0.1 ? '#fff7d6' : '#475569';
      ctx.beginPath();
      ctx.arc(lx + 24, sfY + 24, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Editorial bold uppercase overlay (top-left, fades as zoom starts)
    const capAlpha = tEnter * (1 - easeOutCubic(invLerp(0.585, 0.625, p)));
    if (capAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = capAlpha;
      const tx = isMobile ? 22 : clamp(W * 0.06, 40, 86);
      const ty = isMobile ? 88 : 104;

      // Status pill
      ctx.fillStyle = tLight > 0.5 ? `rgba(34, 197, 94, 0.18)` : `rgba(148, 163, 184, 0.16)`;
      roundRect(tx, ty, tLight > 0.5 ? 190 : 185, 26, 13);
      ctx.fill();
      ctx.fillStyle = tLight > 0.5 ? '#4ade80' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(tx + 14, ty + 13, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(tLight > 0.5 ? 'ONLINE · FOUND LOCALLY' : 'OFFLINE · NO WEBSITE', tx + 26, ty + 13.5);

      const hSz = isMobile ? 26 : Math.min(44, Math.round(W * 0.031));
      ctx.font = `900 ${hSz}px Inter, sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(tLight > 0.5 ? 'LIT UP & DISCOVERED.' : 'INVISIBLE ONLINE.', tx, ty + 38);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = `500 ${isMobile ? 12 : 14}px Inter, sans-serif`;
      ctx.fillText(
        tLight > 0.5
          ? 'Customers find your hours, menu and directions right from their phone.'
          : 'Great local businesses lose walk-ins every day without a website.',
        tx,
        ty + 44 + hSz
      );
      ctx.restore();
    }

    // Foreground Smartphone showing live mobile site (rises during tPhone)
    if (tPhone > 0.01) {
      ctx.save();
      const tilt = (1 - tPhone) * 0.08 * (1 - tZoom);
      ctx.translate(phX + phW / 2, phY + phH / 2);
      ctx.rotate(tilt);
      ctx.translate(-(phX + phW / 2), -(phY + phH / 2));

      // Phone shadow
      ctx.save();
      ctx.shadowColor = `rgba(0,0,0,0.55)`;
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 20;
      ctx.fillStyle = '#0f172a';
      roundRect(phX, phY, phW, phH, 30);
      ctx.fill();
      ctx.restore();

      // Phone titanium bezel
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      roundRect(phX, phY, phW, phH, 30);
      ctx.stroke();

      // Screen clip
      const padS = 9;
      const sx = phX + padS;
      const sy = phY + padS;
      const sw = phW - padS * 2;
      const sh = phH - padS * 2;

      ctx.save();
      roundRect(sx, sy, sw, sh, 22);
      ctx.clip();

      // Mobile site UI inside phone
      ctx.fillStyle = '#f8f2e6';
      ctx.fillRect(sx, sy, sw, sh);

      // Notch pill
      ctx.fillStyle = '#0f172a';
      roundRect(sx + sw / 2 - 26, sy + 7, 52, 13, 7);
      ctx.fill();

      // Mini mobile header
      ctx.fillStyle = '#234b40';
      ctx.font = '400 15px "DM Serif Display", Georgia, serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Example Café', sx + 14, sy + 30);

      // Mobile Lake Huron hero
      drawLakeScene(sx + 12, sy + 56, sw - 24, sh * 0.34, 1, false);

      // Mobile copy
      ctx.fillStyle = '#234b40';
      ctx.font = '400 20px "DM Serif Display", Georgia, serif';
      ctx.fillText('Good coffee.', sx + 14, sy + 56 + sh * 0.34 + 14);
      ctx.fillStyle = '#ad5637';
      ctx.font = 'italic 400 20px "DM Serif Display", Georgia, serif';
      ctx.fillText('Stay awhile.', sx + 14, sy + 56 + sh * 0.34 + 38);

      ctx.fillStyle = '#596457';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.fillText('OPEN NOW · 123 EXAMPLE ST', sx + 14, sy + 56 + sh * 0.34 + 68);

      // Electric-blue interactive card / accent flood that expands as we zoom into the phone!
      const floodT = easeInOutCubic(invLerp(0.59, 0.645, p));
      const btnY = sy + sh - 54;
      const fx = lerp(sx + 14, sx - 2, floodT);
      const fy = lerp(btnY, sy - 2, floodT);
      const fw = lerp(sw - 28, sw + 4, floodT);
      const fh = lerp(38, sh + 4, floodT);
      ctx.fillStyle = BRAND.accent;
      roundRect(fx, fy, fw, fh, lerp(10, 0, floodT));
      ctx.fill();

      if (floodT < 0.45) {
        ctx.globalAlpha = 1 - floodT * 2.2;
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('VIEW MENU & HOURS →', sx + sw / 2, btnY + 19);
      }

      ctx.restore(); // end screen clip
      ctx.restore(); // end phone
    }

    ctx.restore(); // end zoom transform

    // Seamless solid electric-blue fill at the exact handoff to Act 4
    if (tZoom > 0.85) {
      ctx.fillStyle = `rgba(${BRAND.accentRgb}, ${invLerp(0.85, 1.0, tZoom)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // =========================================================================
  // ACT 4 (0.66 -> 0.85): Electric Blue Brand Canvas + 4 Steps + Wipe to White
  // =========================================================================
  function renderAct4(W, H, p) {
    const isMobile = W < 820;
    const tHead = easeOutCubic(invLerp(0.655, 0.70, p));
    const tSteps = clamp(invLerp(0.695, 0.79, p));
    const tWipe = easeInOutCubic(invLerp(0.80, 0.855, p));

    // Vivid brand colour canvas
    ctx.fillStyle = BRAND.accent;
    ctx.fillRect(0, 0, W, H);
    drawDraftingGrid(W, H, isMobile ? 48 : 72, `rgba(255,255,255,0.08)`, 1);

    // Subtle parallax ghost watermark
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,0.045)`;
    ctx.font = `900 ${Math.round(W * 0.24)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const driftX = lerp(40, -60, invLerp(0.66, 0.84, p));
    const wmWidth = ctx.measureText(BRAND.upper).width;
    const wmSize = Math.min(W * 0.24, W * 0.24 * (W * 0.94 / wmWidth));
    ctx.font = '900 ' + Math.round(wmSize) + 'px Inter, sans-serif';
    ctx.fillText(BRAND.upper, W / 2 + driftX, H * 0.52);
    ctx.restore();

    // Main bold uppercase heading
    const padX = isMobile ? 24 : clamp(W * 0.06, 48, 96);
    const topY = isMobile ? 96 : H * 0.17;

    ctx.save();
    ctx.globalAlpha = tHead;
    ctx.fillStyle = `rgba(255,255,255,0.78)`;
    ctx.font = '800 11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText((isMobile ? '03 / HOW ' + BRAND.upper + ' WORKS' : '03 / HOW ' + BRAND.upper + ' WORKS  ·  PORT ELGIN & ONTARIO'), padX, topY + (1 - tHead) * 18);

    const hSz = isMobile ? 34 : Math.min(72, Math.round(W * 0.05));
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${hSz}px Inter, sans-serif`;
    ctx.fillText('BUILT FOR', padX, topY + 24 + (1 - tHead) * 24);
    ctx.fillText('LOCAL BUSINESS.', padX, topY + 24 + hSz * 1.02 + (1 - tHead) * 24);
    ctx.restore();

    // 4-step architectural process cards animating in sequentially
    const steps = [
      { num: '01', title: 'WE BUILD', desc: 'We design a real website preview for your business first.' },
      { num: '02', title: 'YOU REVIEW', desc: 'Tell us what to tweak. Nothing goes live until you love it.' },
      { num: '03', title: 'LAUNCH', desc: 'One-time fee. You own 100% of your HTML files forever.' },
      { num: '04', title: 'HOST & EDIT', desc: 'Optional monthly care for hosting, SSL and change requests.' }
    ];

    const gridTop = isMobile ? topY + 24 + hSz * 2.35 : H * 0.52;
    const padRight = isMobile ? 24 : Math.max(136, W * 0.10);
    const gridW = W - padX - padRight;

    if (!isMobile) {
      // Connecting progress line across the 4 steps
      ctx.save();
      ctx.strokeStyle = `rgba(255,255,255,0.22)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, gridTop - 22);
      ctx.lineTo(padX + gridW, gridTop - 22);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(padX, gridTop - 22);
      ctx.lineTo(padX + gridW * tSteps, gridTop - 22);
      ctx.stroke();
      ctx.restore();
    }

    const cols = isMobile ? 1 : 4;
    const gap = isMobile ? 12 : 20;
    const cardW = (gridW - gap * (cols - 1)) / cols;
    const cardH = isMobile ? 86 : Math.min(220, H * 0.27);

    steps.forEach((st, i) => {
      const stT = easeOutCubic(invLerp(i * 0.18, 0.36 + i * 0.18, tSteps));
      if (stT <= 0.01) return;
      const cxCard = isMobile ? padX : padX + i * (cardW + gap);
      const cyCard = isMobile ? gridTop + i * (cardH + gap) : gridTop;
      const slide = (1 - stT) * 28;

      ctx.save();
      ctx.globalAlpha = stT;

      // Translucent architectural card
      ctx.fillStyle = `rgba(255,255,255,0.11)`;
      roundRect(cxCard, cyCard + slide, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,0.24)`;
      ctx.lineWidth = 1;
      roundRect(cxCard, cyCard + slide, cardW, cardH, 14);
      ctx.stroke();

      // Step badge
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(st.num, cxCard + 20, cyCard + 18 + slide);

      // Step title
      ctx.font = `900 ${isMobile ? 17 : 21}px Inter, sans-serif`;
      ctx.fillText(st.title, cxCard + (isMobile ? 52 : 20), cyCard + (isMobile ? 15 : 48) + slide);

      // Step description (simple line wrap)
      ctx.fillStyle = `rgba(255,255,255,0.86)`;
      ctx.font = `500 ${isMobile ? 12 : 13.5}px Inter, sans-serif`;
      wrapText(st.desc, cxCard + (isMobile ? 52 : 20), cyCard + (isMobile ? 40 : 84) + slide, cardW - (isMobile ? 68 : 40), isMobile ? 17 : 20);
      ctx.restore();
    });

    // Crisp architectural sweep-to-white curtain
    if (tWipe > 0.001) {
      const wipeX = W * (1 - tWipe);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(wipeX, 0, W - wipeX + 2, H);
      // Thin leading electric-blue accent edge on the wipe
      if (tWipe < 0.99) {
        ctx.fillStyle = '#0d1321';
        ctx.fillRect(wipeX - 4, 0, 4, H);
      }
    }
  }

  // =========================================================================
  // ACT 5 (0.85 -> 1.00): Pure White Backdrop for Interactive Pricing & CTA
  // =========================================================================
  function renderAct5(W, H) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    drawDraftingGrid(W, H, 72, `rgba(13,19,33,0.03)`, 1);

    // Subtle top-right electric blue studio radial tint
    const grad = ctx.createRadialGradient(W * 0.88, H * 0.14, 20, W * 0.88, H * 0.14, W * 0.45);
    grad.addColorStop(0, `rgba(${BRAND.accentRgb}, 0.06)`);
    grad.addColorStop(1, `rgba(${BRAND.accentRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function wrapText(text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
  }

  // =========================================================================
  // Master deterministic render(progress)
  // =========================================================================
  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render(getProgress());
  }

  function getProgress() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  function updateChrome(p) {
    // Theme switching for pinned header & HUD
    const isDark = p >= 0.415 && p < 0.655;
    const isAccent = p >= 0.655 && p < 0.83;

    [nav, hudRail, hudCounter].forEach(el => {
      el.classList.toggle('theme-dark', isDark);
      el.classList.toggle('theme-accent', isAccent);
    });

    // Frame readout
    const frame = Math.round(p * TOTAL_FRAMES);
    hudFrame.textContent = `FRAME ${String(frame).padStart(3, '0')} / ${TOTAL_FRAMES}`;
    hudFill.style.width = (p * 100).toFixed(1) + '%';

    // Hide bottom HUD hint once user starts scrolling
    hudHint.classList.toggle('hidden', p > 0.04);
    hudCounter.classList.toggle('hidden', p > 0.90);

    // Active scene step in right rail
    const activeIdx = p < 0.16 ? 0 : p < 0.42 ? 1 : p < 0.66 ? 2 : p < 0.84 ? 3 : 4;
    hudSteps.forEach((btn, idx) => btn.classList.toggle('active', idx === activeIdx));

    // Pricing & CTA interactive overlay synced smoothly to Act 5
    const overlayT = easeOutCubic(invLerp(0.845, 0.915, p));
    pricingOverlay.style.opacity = overlayT.toFixed(3);
    pricingOverlay.style.transform = `translateY(${((1 - overlayT) * 34).toFixed(1)}px)`;
    pricingOverlay.classList.toggle('interactive', overlayT > 0.55);
  }

  function render(p) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (p < 0.16) {
      renderAct1(W, H, p);
    } else if (p < 0.42) {
      renderAct2(W, H, p);
    } else if (p < 0.66) {
      renderAct3(W, H, p);
    } else if (p < 0.855) {
      renderAct4(W, H, p);
    } else {
      renderAct5(W, H);
    }
    updateChrome(p);
  }

  // Deterministic RAF-scheduled scroll listener (zero drift, instant stop)
  let rafId = 0;
  function onScroll() {
    if (!rafId) {
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        render(getProgress());
      });
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resize, { passive: true });

  // Jump-to-scene buttons (header nav + right HUD rail)
  function scrollToProgress(targetP) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: Math.round(targetP * maxScroll), behavior: 'smooth' });
  }

  document.querySelectorAll('[data-jump]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      const targetP = parseFloat(el.dataset.jump);
      if (!Number.isNaN(targetP)) scrollToProgress(targetP);
      const navLinks = document.getElementById('nav-links');
      if (navLinks) navLinks.classList.remove('open');
    });
  });

  // Mobile menu toggle
  const menuBtn = document.getElementById('nav-menu-btn');
  const navLinks = document.getElementById('nav-links');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  // Expose deterministic scrubber hook for verification scripts
  window.__setScrollProgress = p => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo(0, Math.round(clamp(p) * maxScroll));
    render(getProgress());
  };

  // Direct loads such as /#build have no matching in-page target, so map
  // section hashes to the same progress values used by the nav jump buttons.
  const HASH_PROGRESS = {
    '#top': 0,
    '#build': 0.28,
    '#local': 0.54,
    '#process': 0.77,
    '#pricing': 0.96
  };

  function scrollToHash() {
    const hash = location.hash;
    if (!Object.prototype.hasOwnProperty.call(HASH_PROGRESS, hash)) return false;
    window.__setScrollProgress(HASH_PROGRESS[hash]);
    return true;
  }

  window.addEventListener('hashchange', scrollToHash);

  // Initial render once fonts are ready
  resize();
  const initialProgress = new URLSearchParams(location.search).get('p');
  if (initialProgress !== null && Number.isFinite(Number(initialProgress))) {
    window.__setScrollProgress(Number(initialProgress));
  } else {
    scrollToHash();
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => render(getProgress()));
  }
})();
