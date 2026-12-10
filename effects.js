// Animations of the sticker menu: one-shot effects drawn on a canvas where the user clicks, and
// looping artwork for placed stickers. Everything is drawn here; nothing is loaded from the network.
var WNEffects = (() => {
  const COLORS = ['#f43f5e', '#f59e0b', '#22c55e', '#0ea5e9', '#8b5cf6', '#ec4899'];
  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // ── One-shot effects ──────────────────────────────────────────────────────────
  // A particle: position, speed (px/s), gravity, drag, age and lifetime (s), look.
  const particle = (p) => ({ vx: 0, vy: 0, g: 0, drag: 1, age: 0, rot: 0, vr: 0, size: 4, ...p });

  function burst(x, y, delay) {
    const color = pick(COLORS);
    return Array.from({ length: 70 }, (_, i) => {
      const angle = (i / 70) * Math.PI * 2 + rand(-0.05, 0.05);
      const speed = rand(110, 330);
      return particle({
        shape: 'spark', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        g: 150, drag: 0.25, age: -delay, life: rand(0.9, 1.5), size: rand(2, 3.5),
        color: i % 7 ? color : '#fde047',
      });
    });
  }

  const SCENES = {
    fireworks: (x, y) => [
      ...burst(x, y, 0),
      ...burst(x - rand(70, 130), y - rand(30, 90), 0.3),
      ...burst(x + rand(70, 130), y - rand(20, 80), 0.55),
    ],
    confetti: (x, y) => Array.from({ length: 150 }, () => {
      const angle = -Math.PI / 2 + rand(-1.1, 1.1);
      const speed = rand(180, 620);
      return particle({
        shape: 'paper', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        g: 520, drag: 0.18, life: rand(1.8, 3), size: rand(6, 11), rot: rand(0, 6), vr: rand(-9, 9),
        color: pick(COLORS),
      });
    }),
    hearts: (x, y) => Array.from({ length: 26 }, () => particle({
      shape: 'heart', x: x + rand(-40, 40), y: y + rand(-15, 15), vx: rand(-25, 25), vy: rand(-190, -70),
      age: -rand(0, 0.8), life: rand(1.4, 2.4), size: rand(7, 15), rot: rand(0, 6), vr: rand(2, 4),
      color: pick(['#f43f5e', '#ec4899', '#ef4444', '#fb7185']),
    })),
    sparkles: (x, y) => Array.from({ length: 45 }, () => {
      const angle = rand(0, Math.PI * 2);
      const speed = rand(30, 240);
      return particle({
        shape: 'star', x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        drag: 0.08, age: -rand(0, 0.4), life: rand(0.8, 1.6), size: rand(5, 12), rot: rand(0, 6),
        color: pick(['#facc15', '#fbbf24', '#38bdf8', '#a78bfa']),
      });
    }),
    // Rockets fly off in curves and leave a trail of flames behind.
    rockets: (x, y) => Array.from({ length: 6 }, (_, i) => particle({
      shape: 'rocket', x, y, heading: (i / 6) * Math.PI * 2 + rand(-0.3, 0.3), speed: rand(170, 300),
      turn: rand(-2.2, 2.2), age: -i * 0.12, life: rand(2.4, 3.2), size: rand(0.8, 1.1), color: pick(COLORS),
    })),
  };

  function step(p, dt, spawned) {
    p.age += dt;
    if (p.age < 0) return;
    if (p.shape === 'rocket') {
      p.turn += rand(-6, 6) * dt;
      p.heading += p.turn * dt;
      p.speed += 160 * dt;
      p.vx = Math.cos(p.heading) * p.speed;
      p.vy = Math.sin(p.heading) * p.speed;
      for (let i = 0; i < 2; i++) {
        spawned.push(particle({
          shape: 'dot', x: p.x - Math.cos(p.heading) * 14 + rand(-3, 3), y: p.y - Math.sin(p.heading) * 14 + rand(-3, 3),
          life: rand(0.2, 0.55), size: rand(2, 4.5), color: pick(['#f59e0b', '#fb923c', '#fde047']),
        }));
      }
    } else {
      const keep = Math.pow(p.drag, dt);
      p.vx *= keep;
      p.vy = p.vy * keep + p.g * dt;
      p.rot += p.vr * dt;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  function starPath(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const d = i % 2 ? r * 0.28 : r;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.closePath();
  }

  function paint(ctx, p) {
    if (p.age < 0 || p.age > p.life) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (p.life - p.age) / (p.life * 0.4));
    ctx.fillStyle = ctx.strokeStyle = p.color;
    ctx.translate(p.x, p.y);
    if (p.shape === 'spark') {
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-p.vx * 0.06, -p.vy * 0.06);
      ctx.stroke();
    } else if (p.shape === 'paper') {
      ctx.rotate(p.rot);
      ctx.scale(1, Math.abs(Math.cos(p.rot * 1.7)) + 0.1); // flutter
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.shape === 'heart') {
      const s = p.size;
      ctx.translate(Math.sin(p.rot) * 10, 0);
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(-s * 1.6, -s * 0.1, -s * 0.7, -s * 1.3, 0, -s * 0.4);
      ctx.bezierCurveTo(s * 0.7, -s * 1.3, s * 1.6, -s * 0.1, 0, s);
      ctx.fill();
    } else if (p.shape === 'star') {
      ctx.rotate(p.rot);
      starPath(ctx, p.size * (0.65 + 0.35 * Math.sin(p.age * 18)));
      ctx.fill();
    } else if (p.shape === 'rocket') {
      ctx.rotate(p.heading + Math.PI / 2);
      ctx.scale(p.size, p.size);
      ctx.fill(new Path2D('M-6 4 L-12 13 L-4 10 Z M6 4 L12 13 L4 10 Z'));
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      const body = new Path2D('M0 -16 C8 -9 8 2 5 10 L-5 10 C-8 2 -8 -9 0 -16 Z');
      ctx.fill(body);
      ctx.stroke(body);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, -4, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Plays an effect at window position (x, y) on a canvas that removes itself afterwards.
  function play(name, x, y, container) {
    if (!SCENES[name]) return;
    const canvas = document.createElement('canvas');
    const dpr = window.devicePixelRatio || 1;
    const [w, h] = [window.innerWidth, window.innerHeight];
    canvas.className = 'wn-effect';
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;pointer-events:none;z-index:2147483646;`;
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    let particles = SCENES[name](x, y);
    let last = null;
    const frame = (now) => {
      if (!canvas.isConnected) return;
      const dt = last === null ? 1 / 60 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const spawned = [];
      particles.forEach(p => step(p, dt, spawned));
      particles = particles.concat(spawned).filter(p => p.age <= p.life);
      ctx.clearRect(0, 0, w, h);
      particles.forEach(p => paint(ctx, p));
      if (particles.length) requestAnimationFrame(frame);
      else canvas.remove();
    };
    requestAnimationFrame(frame);
  }

  // ── Sticker artwork, drawn in a viewBox of -50…50 (movements: content.css, `.wn-a-*`) ──
  // One look for all of them: die-cut white edge, soft colour gradient, a little gloss.
  const GRADIENTS = {
    gold: ['#fde047', '#f59e0b'], rose: ['#fb7185', '#e11d48'], green: ['#4ade80', '#15803d'],
    red: ['#f87171', '#dc2626'], blue: ['#60a5fa', '#1d4ed8'], amber: ['#fbbf24', '#ea580c'],
    violet: ['#a78bfa', '#6d28d9'], silver: ['#ffffff', '#cbd5e1'],
  };
  const fill = (name) => `url(#wn-g-${name})`;

  // The gradients, once per shadow root: all stickers and menu previews refer to them.
  function defs() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;'; // not display:none, that would disable them
    svg.innerHTML = `<defs>${Object.entries(GRADIENTS).map(([name, [top, bottom]]) =>
      `<linearGradient id="wn-g-${name}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`
    ).join('')}</defs>`;
    return svg;
  }

  const stroke = (d, color, width, extra = '') =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  // A shape with rounded corners on a white edge.
  const dieCut = (d, colour) =>
    `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="15" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="${fill(colour)}" stroke="${fill(colour)}" stroke-width="5" stroke-linejoin="round"/>`;
  // A round button with a white glyph.
  const badge = (colour, glyph) =>
    `<circle r="42" fill="#fff"/><circle r="36" fill="${fill(colour)}"/>` +
    stroke('M-26 -13 A29 29 0 0 1 6 -28', '#fff', 4.5, 'opacity=".45"') + glyph;

  const STAR = dieCut('M0 -36 L10.6 -12.6 L36 -10.4 L17.1 7.6 L22 33 L0 20 L-22 33 L-17.1 7.6 L-36 -10.4 L-10.6 -12.6 Z', 'gold') +
    stroke('M-24 -6 L-9 -8 L-2 -23', '#fff', 4, 'opacity=".6"');
  const HEART = dieCut('M0 32 C-25 15 -35 2 -35 -12 C-35 -25 -26 -32 -17 -32 C-9 -32 -3 -28 0 -20 C3 -28 9 -32 17 -32 C26 -32 35 -25 35 -12 C35 2 25 15 0 32 Z', 'rose') +
    stroke('M-26 -12 C-26 -21 -20 -25 -13 -24', '#fff', 6, 'opacity=".55"');

  const BODY = 'M0 -34 C16 -22 17 2 10 20 L-10 20 C-17 2 -16 -22 0 -34 Z';
  const FINS = 'M-11 3 C-21 9 -24 19 -23 30 L-8 19 Z M11 3 C21 9 24 19 23 30 L8 19 Z';
  const FLAME = 'M-7 22 C-8 30 -3 35 0 43 C3 35 8 30 7 22 Z';
  const ROCKET = `<g fill="#fff" stroke="#fff" stroke-width="11" stroke-linejoin="round"><path d="${BODY}"/><path d="${FINS}"/></g>
    <path class="wn-a-flame" d="${FLAME}" fill="${fill('amber')}" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/>
    <path d="${FINS}" fill="${fill('rose')}"/>
    <path d="${BODY}" fill="${fill('silver')}" stroke="#475569" stroke-width="2"/>
    <path d="M0 -34 C6 -29.5 9.5 -24.5 11.7 -19 L-11.7 -19 C-9.5 -24.5 -6 -29.5 0 -34 Z" fill="${fill('rose')}"/>
    <circle cy="-4" r="7.5" fill="${fill('blue')}" stroke="#475569" stroke-width="3"/>
    <circle cx="-2.5" cy="-6.5" r="2" fill="#fff" opacity=".8"/>`;

  // The fixed stickers, keyed by the character that is saved with a placed one.
  const STICKERS = {
    '⭐': STAR,
    '👍': badge('blue', `<g transform="translate(-22 -23) scale(1.85)" fill="#fff"><rect x="2" y="10" width="4.4" height="12" rx="1.4"/>
      <path d="M8.6 10.2 11.6 2.8a2.9 2.9 0 0 1 3.3 3.5L14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8a2 2 0 0 1-1.9 1.4H8.6z"/></g>`),
    '❤️': HEART,
    '✅': badge('green', stroke('M-17 2 L-5 14 L18 -11', '#fff', 10)),
    '❌': badge('red', stroke('M-13 -13 L13 13 M13 -13 L-13 13', '#fff', 10)),
    '⚠️': dieCut('M0 -32 L36 30 L-36 30 Z', 'gold') + stroke('M0 -9 V9', '#451a03', 8.5) + '<circle cy="21" r="5" fill="#451a03"/>',
    '💡': badge('amber', `<g transform="translate(-24 -24) scale(2)"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5z" fill="#fff"/>
      ${stroke('M9 17.5h6M10 21h4', '#fff', 2.2)}</g>`),
    '🚀': `<g transform="rotate(45) translate(0 -3)">${ROCKET}</g>`,
  };

  const SPARKLE = 'M0 -10 Q1.8 -1.8 10 0 Q1.8 1.8 0 10 Q-1.8 1.8 -10 0 Q-1.8 -1.8 0 -10 Z';
  const sparkle = (x, y, scale, late = '') =>
    `<g transform="translate(${x} ${y}) scale(${scale})"><path class="wn-a-twinkle${late}" d="${SPARKLE}" fill="#fde047" stroke="#fff" stroke-width="2.5" paint-order="stroke"/></g>`;
  const rays = (colors) => colors.map((c, i) =>
    `<g transform="rotate(${i * 360 / colors.length})">${stroke('M0 -14 V-30', c, 8)}<circle cy="-42" r="5" fill="${c}"/></g>`
  ).join('');

  const ART = {
    rocket: `<ellipse rx="20" ry="6" transform="rotate(-20)" fill="none" stroke="#c4b5fd" stroke-width="3"/>
      <circle r="11" fill="${fill('violet')}" stroke="#fff" stroke-width="2.5"/>
      <g class="wn-a-orbit">${stroke('M-30 0 A30 30 0 0 1 -5.2 -29.5', '#fbbf24', 3, 'opacity=".35"')}
        ${stroke('M-5.2 -29.5 A30 30 0 0 1 25 -16.6', '#fbbf24', 4.5, 'opacity=".85"')}
        <g transform="translate(30 0) rotate(180) scale(.55)">${ROCKET}</g></g>`,
    heart: `<g class="wn-a-beat">${HEART}</g>`,
    star: `<g class="wn-a-rock">${STAR}</g>${sparkle(34, -30, 1)}${sparkle(-36, 24, 0.75, ' wn-a-late')}`,
    arrow: `<ellipse class="wn-a-shadow" cy="43" rx="19" ry="4.5" fill="#0f172a" opacity=".28"/>
      <g class="wn-a-bounce">${dieCut('M-10 -36 H10 V-3 H25 L0 27 L-25 -3 H-10 Z', 'red')}${stroke('M-4 -30 V-10', '#fff', 4.5, 'opacity=".5"')}</g>`,
    ping: `<circle class="wn-a-ping" r="40" fill="#f43f5e" fill-opacity=".18" stroke="#f43f5e" stroke-width="4"/>
      <circle class="wn-a-ping wn-a-late" r="40" fill="#f43f5e" fill-opacity=".18" stroke="#f43f5e" stroke-width="4"/>
      <circle r="16" fill="#fff"/><circle r="11.5" fill="${fill('rose')}"/><circle cx="-3.5" cy="-4" r="3" fill="#fff" opacity=".6"/>`,
    burst: `<g class="wn-a-burst">${rays(['#f43f5e', '#f59e0b', '#22c55e', '#0ea5e9', '#8b5cf6', '#ec4899', '#facc15', '#14b8a6'])}</g>
      <g class="wn-a-burst wn-a-late"><g transform="rotate(22.5) scale(.65)">${rays(['#facc15', '#38bdf8', '#fb7185', '#a78bfa', '#4ade80', '#fb923c', '#f472b6', '#60a5fa'])}</g></g>`,
  };

  const own = (table, key) => Object.prototype.hasOwnProperty.call(table, key) ? table[key] : '';
  const sticker = (emoji) => own(STICKERS, emoji);
  // An animated sticker. The menu shows the rocket large, not on its orbit.
  const art = (name, menu) => menu && name === 'rocket' ? STICKERS['🚀'] : own(ART, name);

  return { play, art, sticker, defs, effects: Object.keys(SCENES), animated: Object.keys(ART) };
})();
