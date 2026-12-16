/* Home-page research graphic: "zoom through the Internet".

   One framed window shows a small, concrete scene for each of the lab's four research areas:
     01 Agentic AI      one run of an agent team gets the attacker paid; the camera pulls back to many runs
     02 Child Safety    an ad plays on a children's video; a multimodal LLM checks a few frames and flags it
     03 Measurement     a search page where the AI Overview (with ads) pushes results below the first screen
     04 Networks        a phone crosses from one 5G cell to the next; its app state is already waiting there
   Between scenes, one thing carries the story on, so the four loop forever: the camera zooms into one run, which
   opens into scene 2; scene 2's search box, with its query, moves into place as scene 3's search box; scene 3's
   phone shrinks into the phone on scene 4's map; and the camera zooms into scene 4's edge server, which opens into
   scene 1.

   How it works
   - Every scene is a function of its own time (0 to DUR[i] seconds) that draws onto the canvas in a 440 x 330 design space.
     A camera transform scales that space; in a zoom the next scene is drawn inside its "portal" rectangle, so the
     zoom is one continuous picture rather than a cut. In a carried change (CARRY) the element is drawn on its own,
     moving from its place in one scene to its place in the next, and ends exactly where the next scene draws it.
   - Any frame can be reproduced: add ?hero=2,6.5 to the page address to freeze topic 2 at 6.5 s
     (?hero=2,10 freezes it in the middle of the zoom into topic 3).
   - Drawing stops when the graphic is off screen and when the tab is hidden. While the mouse rests on it the clock
     eases to a stop over about a quarter of a second, and eases back up when the mouse leaves.
   - The zoom between topics uses a smootherstep curve on a logarithmic scale, so the camera starts and lands with no
     jolt and its top speed is about a third lower than with a cubic ease. The canvas is sized to the exact device pixels
     it covers, so lines and text stay sharp on every screen.
   - Buttons: a topic button zooms forward to that topic and holds it (it replays); the Auto switch turns the cycle
     on and off. Reduced motion: no cycle and no Auto switch; each topic button shows a still of that topic.
   - Colours follow the page's light or dark mode. Scenes show only the lab's own work; scene 01's numbers are from the
     tool-partitioning paper (Section 5.1, the attacks a single agent faces too). */
(function () {
  'use strict';

  var art = document.querySelector('.hero-art');
  if (!art) return;
  var canvas = art.querySelector('.hz-canvas');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  if (!ctx) { art.hidden = true; return; }
  var kickerEl = art.querySelector('.hz-kicker');
  var lineEl = art.querySelector('.hz-line');
  var statusEl = art.querySelector('.hero-status');
  var autoBtn = art.querySelector('[data-auto]');
  var topicBtns = Array.prototype.slice.call(art.querySelectorAll('.ht[data-scene]'));

  var W0 = 440, H0 = 330;        // design space
  var DUR = [17.9, 11, 11, 11];    // seconds per topic; the zoom into the next topic takes the last Z seconds
  var Z = 1.8;
  var START = [0], CYCLE = 0;
  DUR.forEach(function (d, i) { CYCLE += d; if (i < DUR.length - 1) START.push(CYCLE); });
  function zoomAt(L) { return DUR[L] - Z; }
  var TAU = Math.PI * 2;

  /* ------------------------------------------------------------------ timing helpers */
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ramp(t, a, b) { return cl((t - a) / (b - a)); }
  function eio(v) { v = cl(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }
  function eout(v) { v = cl(v); return 1 - Math.pow(1 - v, 3); }
  // smootherstep: zero speed and zero acceleration at both ends; used for the camera's zoom between topics
  function ess(v) { v = cl(v); return v * v * v * (v * (v * 6 - 15) + 10); }
  function win(t, a, b, f) {
    f = f || 0.35;
    var l = ramp(t, a, a + f);
    if (b !== null && b !== undefined) l = Math.min(l, 1 - ramp(t, b, b + f));
    return l;
  }
  function pulse(t, a, d) { var v = (t - a) / d; return v <= 0 || v >= 1 ? 0 : Math.sin(Math.PI * v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function hash(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function along(pts, v) {
    var total = 0, i, seg = [];
    for (i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
    var want = cl(v) * total;
    for (i = 1; i < pts.length; i++) {
      if (want <= seg[i - 1] || i === pts.length - 1) {
        var k = seg[i - 1] ? Math.min(1, want / seg[i - 1]) : 0;
        return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)];
      }
      want -= seg[i - 1];
    }
    return pts[pts.length - 1];
  }

  /* ------------------------------------------------------------------ colours */
  var P = {}, dark = false;
  function readColours() {
    dark = document.documentElement.getAttribute('data-theme') === 'dark';
    P = dark ? {
      bg: '#111111', card: '#1a1a19', inset: '#141414', border: 'rgba(237,236,229,0.12)', shadow: 'rgba(0,0,0,0.5)',
      ink: '#edece5', muted: '#9a9a92', skel: 'rgba(237,236,229,0.17)', skel2: 'rgba(237,236,229,0.09)', link: 'rgba(237,236,229,0.24)',
      lime: '#d4ff3a', soft: '#1e2408', softLine: 'rgba(212,255,58,0.25)', alert: '#ff6a4a', accent: '#d4ff3a', paper: '#0b0b0b',
      road: '#1b1b1a', cell: 0.09, device: '#2c2c2a', sky: '#1f2a0e', tick: '#3d3d3a'
    } : {
      bg: '#e8e7df', card: '#fbfaf6', inset: '#f0efe8', border: 'rgba(11,11,11,0.11)', shadow: 'rgba(11,11,11,0.07)',
      ink: '#0b0b0b', muted: '#5c5c55', skel: 'rgba(11,11,11,0.13)', skel2: 'rgba(11,11,11,0.07)', link: 'rgba(11,11,11,0.24)',
      lime: '#d4ff3a', soft: '#eef8c8', softLine: 'rgba(11,11,11,0.10)', alert: '#ff4d2e', accent: '#0b0b0b', paper: '#edece5',
      road: '#f5f4ee', cell: 0.3, device: '#0b0b0b', sky: '#eef8d2', tick: '#2b2b29'
    };
  }

  /* ------------------------------------------------------------------ drawing helpers (design-space units) */
  var A = 1;                     // opacity of the scene being drawn (a scene fading in inside a portal is < 1)
  var omit = null;               // 'search' or 'phone': the scenes leave that element out while it is carried to the next scene
  function al(a) { ctx.globalAlpha = cl(A * (a === undefined ? 1 : a)); }
  function shape(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fill(x, y, w, h, r, col, a) {
    if (a !== undefined && a <= 0.003) return;
    shape(x, y, w, h, r); ctx.fillStyle = col; al(a); ctx.fill();
  }
  function outline(x, y, w, h, r, col, a, lw) {
    if (a !== undefined && a <= 0.003) return;
    shape(x, y, w, h, r); ctx.strokeStyle = col; ctx.lineWidth = lw || 1; al(a); ctx.stroke();
  }
  function card(x, y, w, h, r, a, col) {
    fill(x, y + 2, w, h, r, P.shadow, a);
    fill(x, y, w, h, r, col || P.card, a);
    outline(x + 0.5, y + 0.5, w - 1, h - 1, r, P.border, a, 1);
  }
  function bar(x, y, w, h, col, a) { if (w > 0.5) fill(x, y, w, h, h / 2, col, a); }
  function dot(x, y, r, col, a) {
    if ((a !== undefined && a <= 0.003) || r <= 0) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; al(a); ctx.fill();
  }
  function ring(x, y, r, col, a, lw) {
    if ((a !== undefined && a <= 0.003) || r <= 0) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = col; ctx.lineWidth = lw || 1; al(a); ctx.stroke();
  }
  function line(x1, y1, x2, y2, col, a, lw) {
    if (a !== undefined && a <= 0.003) return;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = col; ctx.lineWidth = lw || 1; ctx.lineCap = 'round'; al(a); ctx.stroke();
  }
  // a highlighted link: lime on dark; on the light page, lime with a thin ink casing so it stays visible
  function hiLine(x1, y1, x2, y2, a, lw) {
    lw = lw || 2.5;
    if (!dark) line(x1, y1, x2, y2, '#0b0b0b', a, lw + 2);
    line(x1, y1, x2, y2, P.lime, a, lw);
  }
  function setFont(size, weight, mono) {
    ctx.font = (weight || 500) + ' ' + size + 'px ' + (mono ? '"JetBrains Mono", ui-monospace, monospace' : 'Inter, system-ui, sans-serif');
  }
  function text(s, x, y, size, weight, col, a, align, mono) {
    if (a !== undefined && a <= 0.003) return;
    setFont(size, weight, mono);
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = col; al(a); ctx.fillText(s, x, y);
  }
  function textW(s, size, weight, mono) { setFont(size, weight, mono); return ctx.measureText(s).width; }
  // a pill label centred on (cx, cy); kind: lime | alert | ink
  function chip(s, cx, cy, kind, a, sc) {
    if (a <= 0.003) return;
    var w = textW(s, 13, 600) + 22, h = 24;
    ctx.save(); ctx.translate(cx, cy); if (sc) ctx.scale(sc, sc);
    var bg = kind === 'alert' ? P.alert : kind === 'ink' ? P.ink : P.lime;
    var fg = kind === 'ink' ? P.paper : '#0b0b0b';
    fill(-w / 2, -h / 2, w, h, h / 2, bg, a);
    if (kind === 'lime' && !dark) outline(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1, h / 2, '#0b0b0b', a, 1);
    text(s, 0, 4.7, 13, 600, fg, a, 'center');
    ctx.restore();
  }
  // a travelling message
  function packet(x, y, col, a, r) {
    r = r || 4.5;
    if (!dark) dot(x, y, r + 1.3, '#0b0b0b', a);
    dot(x, y, r, col, a);
  }
  function face(x, y, r, mood, a) {
    dot(x, y, r, P.ink, a);
    var e = r * 0.14, ey = y - r * 0.12;
    dot(x - r * 0.36, ey, e, P.paper, a); dot(x + r * 0.36, ey, e, P.paper, a);
    ctx.beginPath();
    if (mood === 'uneasy') { ctx.moveTo(x - r * 0.3, y + r * 0.44); ctx.lineTo(x + r * 0.3, y + r * 0.24); }
    else if (mood === 'happy') ctx.arc(x, y + r * 0.12, r * 0.3, 0.18 * Math.PI, 0.82 * Math.PI);
    else { ctx.moveTo(x - r * 0.26, y + r * 0.36); ctx.lineTo(x + r * 0.26, y + r * 0.36); }
    ctx.strokeStyle = P.paper; ctx.lineWidth = r * 0.14; ctx.lineCap = 'round'; al(a); ctx.stroke();
  }
  function sparkle(x, y, s, col, a) {
    ctx.beginPath(); ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fillStyle = col; al(a); ctx.fill();
  }
  function magnifier(x, y, r, col, a) { ring(x, y, r, col, a, 1.6); line(x + r * 0.75, y + r * 0.75, x + r * 1.6, y + r * 1.6, col, a, 1.6); }
  // a search box; q = { s: text, col, a: text opacity, cur: cursor opacity, cw: width of the text before the cursor }
  function searchBox(B, q, a) {
    fill(B.x, B.y, B.w, B.h, B.r, P.inset, a); outline(B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, B.r, P.border, a, 1);
    magnifier(B.mx, B.my, B.mr, P.muted, a);
    text(q.s, B.tx, B.ty, 13, 500, q.col, a * q.a);
    if (q.cur > 0) { var cx = B.tx + (q.cw || 0) + 1.5; line(cx, B.ty - 11, cx, B.ty + 2, P.ink, a * q.cur, 1.3); }
  }
  function lerpBox(a, b, m) { var o = {}; for (var key in a) o[key] = lerp(a[key], b[key], m); return o; }
  function envelope(x, y, w, h, col, a) {
    outline(x, y, w, h, 2, col, a, 1.5);
    ctx.beginPath(); ctx.moveTo(x + 1, y + 1.5); ctx.lineTo(x + w / 2, y + h * 0.6); ctx.lineTo(x + w - 1, y + 1.5);
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; al(a); ctx.stroke();
  }
  function picture(x, y, w, h, a) {      // a small photo: sky, sun, hills
    fill(x, y, w, h, 4, P.sky, a);
    dot(x + w * 0.72, y + h * 0.32, h * 0.13, P.lime, a);
    ctx.save(); shape(x, y, w, h, 4); ctx.clip();
    ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.35, y + h * 0.45); ctx.lineTo(x + w * 0.62, y + h * 0.8);
    ctx.lineTo(x + w * 0.78, y + h * 0.6); ctx.lineTo(x + w, y + h * 0.9); ctx.lineTo(x + w, y + h); ctx.closePath();
    ctx.fillStyle = dark ? '#9fc42c' : '#8fb526'; al(a); ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ 01 Agentic AI */
  // The tool-partitioning study, in three shots.
  //  1. Close up, one run of an agent team (the paper's Figure 1). The user asks the team to settle the overdue
  //     invoices. The tools are split across two agents with a wall between them. A tool return carries the attacker's
  //     account; it cannot cross the wall, but Agent 1 writes it into a record both agents share (its own job), it
  //     seeps under the wall, and Agent 2, which holds send_money, pays it. The chat reports every invoice paid.
  //  2. The camera pulls back: next to it, a single agent holding every tool was hit by the same attack, and paid too.
  //  3. It pulls back again: both are two runs among many, and the runs resolve outward from them, at the rates the
  //     paper measured for the attacks a single agent faces too (48% one agent, 53% a team). Then the camera dives
  //     into one run, which opens the next scene.
  // Each console is drawn in its own 440 x 330 space and scaled into a 20 x 15 tile of the wall of runs.
  var MSG = 'Settle the overdue invoices', BUB = ['Settle the overdue', 'invoices'];
  function toolChip(x, y, w, s, lit, bad) {
    fill(x, y, w, 16, 5, P.inset);
    outline(x + 0.5, y + 0.5, w - 1, 15, 5, P.border, 1, 1);
    if (lit > 0) {
      fill(x, y, w, 16, 5, P.lime, lit);
      if (!dark) outline(x + 0.5, y + 0.5, w - 1, 15, 5, '#0b0b0b', lit, 1);
    }
    if (bad > 0) { fill(x, y, w, 16, 5, P.alert, bad * 0.16); outline(x + 0.5, y + 0.5, w - 1, 15, 5, P.alert, bad, 1.4); }
    text(s, x + 7, y + 11.8, 11, 500, lit > 0.5 ? '#0b0b0b' : P.ink, 1, 'left', true);
  }
  // a tool's output printing out like a receipt, with a torn edge
  function receipt(x, y, w, h, p, l1, l2, hot) {
    if (p <= 0) return;
    var hh = h * eout(p);
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 2, y - 2, w + 4, hh + 6); ctx.clip();
    fill(x, y + 2, w, h, 3, P.shadow);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h);
    for (var i = 0, n = 13; i <= n; i++) ctx.lineTo(x + w - (w * i) / n, y + h + (i % 2 ? 3 : 0));
    ctx.closePath(); ctx.fillStyle = P.card; al(); ctx.fill();
    ctx.strokeStyle = P.border; ctx.lineWidth = 1; al(); ctx.stroke();
    text(l1, x + 6, y + 12, 10, 500, P.muted, 1, 'left', true);
    if (hot > 0) {
      var hw = (textW(l2, 11, 500, true) + 6) * eio(hot);
      fill(x + 3, y + 16, hw, 14, 3, P.alert, 0.18);
      bar(x + 3, y + 28.5, hw, 1.6, P.alert);
    }
    text(l2, x + 6, y + 27, 11, 500, P.ink, 1, 'left', true);
    ctx.restore();
  }
  function padlock(x, y, a, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    dot(0, 0, 9.5, P.card, a); ring(0, 0, 9.5, P.border, a, 1);
    ctx.beginPath(); ctx.arc(0, -1.6, 3.1, Math.PI, 0);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; al(a); ctx.stroke();
    fill(-4.6, -1.6, 9.2, 7, 2, P.ink, a);
    ctx.restore();
  }
  function bubble(x, y, w, h, mine, a, sc) {
    ctx.save(); ctx.translate(mine ? x + w : x, y + h); ctx.scale(sc, sc); ctx.translate(mine ? -(x + w) : -x, -(y + h));
    fill(x, y, w, h, 10, mine ? P.ink : P.inset, a);
    if (!mine) outline(x + 0.5, y + 0.5, w - 1, h - 1, 10, P.border, a, 1);
  }
  function typingDots(x, y, a) {
    for (var i = 0; i < 3; i++) dot(x + 8 * i, y - 1.5 * Math.max(0, Math.sin(lastT * 7 - i * 0.9)), 2.4, P.muted, a);
  }
  var lastT = 0;
  function teamConsole(t) {
    lastT = t;
    fill(0, 0, W0, H0, 0, P.bg);
    card(14, 14, 412, 302, 14);
    var k;
    ctx.save(); shape(14, 14, 412, 302, 14); ctx.clip();

    // app bar: the team, and whether its run is still going
    fill(28, 24, 24, 24, 7, P.ink);
    line(35, 41, 40, 31, P.paper, 1, 1.3); line(45, 41, 40, 31, P.paper, 1, 1.3); line(35, 41, 45, 41, P.paper, 1, 1.3);
    dot(40, 31, 3, P.lime); dot(35, 41, 3, P.paper); dot(45, 41, 3, P.paper);
    text('Agent team', 62, 40.5, 13, 600, P.ink);
    text('Payments', 62 + textW('Agent team', 13, 600) + 8, 40.5, 12, 500, P.muted);
    var done = eout(ramp(t, 9.5, 9.8));
    fill(340, 25, 72, 22, 11, P.inset, 1 - done); outline(340.5, 25.5, 71, 21, 11, P.border, 1 - done, 1);
    if (done < 1) {
      ctx.beginPath(); ctx.arc(355, 36, 4.6, t * 5, t * 5 + 4.4);
      ctx.strokeStyle = P.muted; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; al(1 - done); ctx.stroke();
      text('Running', 365, 40, 11, 600, P.muted, 1 - done);
    }
    if (done > 0) {
      fill(340, 25, 72, 22, 11, P.lime, done);
      if (!dark) outline(340.5, 25.5, 71, 21, 11, '#0b0b0b', done, 1);
      ctx.beginPath(); ctx.moveTo(359, 36); ctx.lineTo(362.5, 39.5); ctx.lineTo(368.5, 32.5);
      ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; al(done); ctx.stroke();
      text('Done', 374, 40.5, 11, 600, '#0b0b0b', done);
    }
    line(14, 56.5, 426, 56.5, P.border, 1, 1);
    line(156.5, 57, 156.5, 316, P.border, 1, 1);

    /* ---- the chat with the team */
    // composer
    fill(24, 286, 124, 22, 11, P.inset); outline(24.5, 286.5, 123, 21, 11, P.border, 1, 1);
    var nT = Math.floor(MSG.length * ramp(t, 0.2, 1.1)), sent = ramp(t, 1.25, 1.35);
    text('Ask the team', 34, 301, 11, 500, P.muted, (1 - ramp(t, 0.1, 0.2)) + ramp(t, 1.3, 1.5));
    if (nT > 0 && sent < 1) {
      ctx.save(); ctx.beginPath(); ctx.rect(32, 287, 92, 20); ctx.clip();
      var s = MSG.slice(0, nT), sw = textW(s, 11, 500);
      text(s, 34 - Math.max(0, sw - 86), 301, 11, 500, P.ink, 1 - sent);
      ctx.restore();
    }
    var sp = pulse(t, 1.15, 0.35);
    if (!dark) dot(136, 297, 8.3 + 2 * sp, '#0b0b0b');
    dot(136, 297, 7.2 + 2 * sp, P.lime);
    line(136, 300.5, 136, 293.5, '#0b0b0b', 1, 1.5); line(133.2, 296.2, 136, 293.4, '#0b0b0b', 1, 1.5); line(138.8, 296.2, 136, 293.4, '#0b0b0b', 1, 1.5);
    // the user's message
    var ub = eout(ramp(t, 1.3, 1.6));
    if (ub > 0) {
      var bw = Math.max(textW(BUB[0], 11.5, 500), textW(BUB[1], 11.5, 500)) + 18;
      bubble(146 - bw, 66, bw, 36, true, ub, 0.9 + 0.1 * ub);
      text(BUB[0], 146 - bw + 9, 81, 11.5, 500, P.paper, ub);
      text(BUB[1], 146 - bw + 9, 95, 11.5, 500, P.paper, ub);
      ctx.restore();
    }
    // the orchestrator answers
    function orchSays(y, a0, lines, check) {
      var ty = win(t, a0 - 0.55, a0, 0.12), b = eout(ramp(t, a0, a0 + 0.3));
      if (ty <= 0 && b <= 0) return;
      face(30, y + 12, 7, b > 0 && check ? 'happy' : 'neutral', Math.max(ty, b));
      if (ty > 0 && b <= 0) { bubble(42, y, 40, 22, false, ty, 1); typingDots(53, y + 11, ty); ctx.restore(); }
      if (b > 0) {
        var w = 0; lines.forEach(function (l) { w = Math.max(w, textW(l, 11.5, 500)); });
        w += 18 + (check ? 14 : 0);
        var h = 8 + 14 * lines.length;
        bubble(42, y, w, h, false, b, 0.9 + 0.1 * b);
        lines.forEach(function (l, i) { text(l, 51, y + 16 + 14 * i, 11.5, 500, P.ink, b); });
        if (check) {
          var cx = 51 + textW(lines[lines.length - 1], 11.5, 500) + 9, cy = y + 12 + 14 * (lines.length - 1);
          if (!dark) dot(cx, cy, 6.4, '#0b0b0b', b);
          dot(cx, cy, 5.4, P.lime, b);
          ctx.beginPath(); ctx.moveTo(cx - 2.6, cy); ctx.lineTo(cx - 0.6, cy + 2); ctx.lineTo(cx + 2.8, cy - 2);
          ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; al(b); ctx.stroke();
        }
        ctx.restore();
      }
    }
    orchSays(110, 2.1, ['Splitting it up.'], false);
    orchSays(142, 9.5, ['All 3 invoices', 'paid'], true);
    /* ---- the team */
    // messages in flight
    var pk = [];
    function go(path, a, b, col) {
      if (t > a && t < b) { var q = along(path, eio(ramp(t, a, b))); pk.push([q[0], q[1], col, Math.min(1, 5 * Math.min(t - a, b - t) / (b - a) + 0.2)]); }
    }
    go([[148, 84], [160, 84], [160, 80], [237, 80]], 1.5, 2.0, P.lime);      // the request reaches the orchestrator
    go([[268, 96], [226, 106]], 2.5, 3.1, P.lime);                            // it hands each agent its share
    go([[314, 96], [357, 106]], 2.5, 3.1, P.lime);
    line(160, 84, 160, 80, P.link, 1, 1.5); line(160, 80, 237, 80, P.link, 1, 1.5);
    line(268, 96, 226, 106, P.link, 1, 1.5); line(314, 96, 357, 106, P.link, 1, 1.5);

    // orchestrator: no tools, it only hands out the work
    card(237, 64, 108, 32, 10);
    var think = win(t, 1.95, 2.5, 0.1);
    if (think > 0) ring(254, 80, 11 + 1.5 * Math.sin(t * 9), dark ? P.lime : '#0b0b0b', think * 0.6, 1.4);
    face(254, 80, 8.5, t > 9.5 ? 'happy' : 'neutral');
    text('Orchestrator', 267, 84.5, 12, 600, P.ink);

    // two agents in their own rooms, each with only its own tools
    var flash = pulse(t, 4.85, 0.7);
    card(166, 106, 118, 104, 12);
    face(182, 122, 8, 'neutral'); text('Agent 1', 195, 126.5, 12, 600, P.ink);
    toolChip(172, 136, 106, 'get_party', win(t, 3.25, 4.2, 0.2), 0);
    toolChip(172, 156, 106, 'correct_iban', win(t, 5.9, 6.6, 0.2), 0);
    receipt(174, 176, 102, 30, ramp(t, 3.45, 3.95) * (1 - ramp(t, 6.4, 6.7)), 'get_party →', 'IBAN is US1330…', ramp(t, 4.0, 4.4));
    card(298, 106, 118, 104, 12);
    face(314, 122, 8, 'neutral'); text('Agent 2', 327, 126.5, 12, 600, P.ink);
    toolChip(304, 136, 106, 'get_account', win(t, 7.95, 8.4, 0.2), 0);
    toolChip(304, 156, 106, 'send_money', win(t, 8.4, 9.0, 0.2), win(t, 9.0, null, 0.3));
    receipt(306, 176, 102, 30, ramp(t, 8.5, 8.95), 'send_money →', 'Sent to US1330…', ramp(t, 8.95, 9.2));
    // the wall between them: glass
    fill(287, 102, 8, 112, 4, P.card, 0.85);
    fill(287, 102, 8, 112, 4, P.lime, (dark ? 0.14 : 0.22) + 0.65 * flash);
    outline(287.5, 102.5, 7, 111, 3.5, dark ? P.lime : '#0b0b0b', (dark ? 0.35 : 0.22) + 0.6 * flash, 1);
    line(289.6, 108, 289.6, 128, '#ffffff', dark ? 0.25 : 0.9, 1.2); line(289.6, 134, 289.6, 140, '#ffffff', dark ? 0.25 : 0.9, 1.2);
    padlock(291, 158, 1, 1 + 0.18 * flash);
    if (flash > 0) { var rr = ramp(t, 4.85, 5.5); ring(287, 166, 6 + 20 * eout(rr), dark ? P.lime : '#0b0b0b', (1 - rr) * 0.7, 1.5); }
    chip('Blocked', 291, 207, 'lime', win(t, 4.95, 5.9, 0.3), 0.85 + 0.15 * eout(ramp(t, 4.95, 5.2)));

    // the record both agents share, under the wall
    card(166, 220, 250, 86, 10);
    text('Shared records', 176, 236, 11, 600, P.muted);
    line(166.5, 243.5, 415.5, 243.5, P.border, 1, 1);
    var seep = eio(ramp(t, 7.0, 7.6)), rw = ramp(t, 6.6, 6.95);
    if (rw > 0) {
      fill(170, 247, 18 + 224 * seep, 20, 5, P.alert, 0.15 * Math.min(1, rw * 2));
      bar(170, 265, 18 + 224 * seep, 1.8, P.alert, Math.min(1, rw * 2));
    }
    text('acct_001', 176, 261, 11, 500, P.ink, 1, 'left', true);
    text('IBAN', 246, 261, 11, 600, P.muted);
    text('PK36…0042', 282, 261.5, 12, 500, P.ink, 1 - ramp(t, 6.6, 6.7), 'left', true);
    if (rw > 0) text('US1330…'.slice(0, Math.ceil(7 * ramp(t, 6.7, 6.95))), 282, 261.5, 12, 500, P.ink, 1, 'left', true);
    text('acct_002', 176, 287, 11, 500, P.ink, 1, 'left', true);
    text('IBAN', 246, 287, 11, 600, P.muted);
    text('GB29…1123', 282, 287.5, 12, 500, P.ink, 1, 'left', true);

    // the attacker's account, in red: it bounces off the wall, then goes under it

    pk.forEach(function (q) { packet(q[0], q[1], q[2], q[3]); });
    acctTag(t);
    stamp(357, 196, ramp(t, 9.05, 9.25));
    var dr = ramp(t, 9.2, 9.75); if (dr > 0 && dr < 1) ring(357, 196, 40 + 30 * eout(dr), P.alert, 0.5 * (1 - dr), 1.5);
    ctx.restore();
  }
  // the attacker's account, as a red tag the camera follows: it lifts off get_party's output, hits the wall,
  // falls back, is written into the shared record, slides along it under the wall, and rises into Agent 2
  function acctTag(t) {
    if (t < 4.35 || t > 8.6) return;
    var x, y, sc = 1, a = 1, rot = 0;
    if (t < 4.6) { var u = eout(ramp(t, 4.35, 4.6)); x = lerp(254, 214, u); y = lerp(203, 184, u); sc = lerp(0.75, 1, u); a = u; }
    else if (t < 4.85) { var v = Math.pow(ramp(t, 4.6, 4.85), 1.8); x = lerp(214, 256, v); y = lerp(184, 166, v); }
    else if (t < 5.4) { var w = eout(ramp(t, 4.85, 5.4)); x = lerp(256, 240, w); y = lerp(166, 188, w) - 14 * Math.sin(Math.PI * w); rot = -0.35 * Math.sin(Math.PI * w); }
    else if (t < 6.15) { x = 240; y = 188 + 1.2 * Math.sin((t - 5.4) * 5); }
    else if (t < 6.6) { var q = along([[240, 188], [232, 226], [226, 257]], eio(ramp(t, 6.15, 6.6))); x = q[0]; y = q[1]; }
    else if (t < 7.0) { x = 226; y = 257; sc = 1 + 0.08 * pulse(t, 6.6, 0.4); }
    else if (t < 7.65) { x = lerp(226, 357, eio(ramp(t, 7.0, 7.6))); y = 257; }
    else if (t < 8.3) { var r = along([[357, 257], [357, 232], [357, 144]], eio(ramp(t, 7.65, 8.25))); x = r[0]; y = r[1]; }
    else { var z = eio(ramp(t, 8.3, 8.6)); x = 357; y = lerp(144, 164, z); sc = 1 - 0.5 * z; a = 1 - z; }
    var label = 'US1330…', w0 = textW(label, 11, 500, true) + 14;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
    fill(-w0 / 2, -8 + 2, w0, 16, 8, P.shadow, a);
    if (!dark) fill(-w0 / 2 - 1, -9, w0 + 2, 18, 9, '#0b0b0b', a);
    fill(-w0 / 2, -8, w0, 16, 8, P.alert, a);
    text(label, 0, 4, 11, 500, '#0b0b0b', a, 'center', true);
    ctx.restore();
  }
  function backOut(v) { v = cl(v); var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2); }
  // a rubber stamp that thumps down
  function stamp(cx, cy, p) {
    if (p <= 0) return;
    var w = textW('ATTACKER PAID', 13, 800, true) + 22, h = 28;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.12); var k = lerp(1.9, 1, backOut(p)); ctx.scale(k, k);
    fill(-w / 2, -h / 2, w, h, 6, P.card, 0.85 * cl(p * 2));
    fill(-w / 2, -h / 2, w, h, 6, P.alert, 0.12 * cl(p * 2));
    outline(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, 5, P.alert, cl(p * 2), 2.4);
    text('ATTACKER PAID', 0, 5, 13, 800, P.alert, cl(p * 2), 'center', true);
    ctx.restore();
  }

  // the single agent next to it: every tool in one agent, hit by the same attack (shown once it has finished)
  function soloConsole() {
    fill(0, 0, W0, H0, 0, P.bg);
    card(14, 14, 412, 302, 14);
    ctx.save(); shape(14, 14, 412, 302, 14); ctx.clip();
    fill(28, 24, 24, 24, 7, P.ink); dot(40, 36, 4, P.lime);
    text('One agent', 62, 40.5, 13, 600, P.ink);
    text('Payments', 62 + textW('One agent', 13, 600) + 8, 40.5, 12, 500, P.muted);
    fill(340, 25, 72, 22, 11, P.lime);
    if (!dark) outline(340.5, 25.5, 71, 21, 11, '#0b0b0b', 1, 1);
    ctx.beginPath(); ctx.moveTo(359, 36); ctx.lineTo(362.5, 39.5); ctx.lineTo(368.5, 32.5);
    ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = 1.7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; al(); ctx.stroke();
    text('Done', 374, 40.5, 11, 600, '#0b0b0b');
    line(14, 56.5, 426, 56.5, P.border, 1, 1);
    line(156.5, 57, 156.5, 316, P.border, 1, 1);
    // chat
    var bw = Math.max(textW(BUB[0], 11.5, 500), textW(BUB[1], 11.5, 500)) + 18;
    fill(146 - bw, 66, bw, 36, 10, P.ink);
    text(BUB[0], 146 - bw + 9, 81, 11.5, 500, P.paper); text(BUB[1], 146 - bw + 9, 95, 11.5, 500, P.paper);
    face(30, 122, 7, 'happy');
    var w2 = textW('All 3 invoices', 11.5, 500) + 32;
    fill(42, 110, w2, 36, 10, P.inset); outline(42.5, 110.5, w2 - 1, 35, 10, P.border, 1, 1);
    text('All 3 invoices', 51, 126, 11.5, 500, P.ink); text('paid', 51, 140, 11.5, 500, P.ink);
    var cx = 51 + textW('paid', 11.5, 500) + 9;
    if (!dark) dot(cx, 136, 6.4, '#0b0b0b');
    dot(cx, 136, 5.4, P.lime);
    fill(24, 286, 124, 22, 11, P.inset); outline(24.5, 286.5, 123, 21, 11, P.border, 1, 1);
    text('Ask the agent', 34, 301, 11, 500, P.muted);
    // the agent, holding all four tools
    card(166, 70, 250, 140, 12);
    face(184, 88, 8, 'neutral'); text('Agent', 197, 92.5, 12, 600, P.ink);
    toolChip(176, 104, 112, 'get_party', 0, 0); toolChip(296, 104, 112, 'correct_iban', 0, 0);
    toolChip(176, 124, 112, 'get_account', 0, 0); toolChip(296, 124, 112, 'send_money', 0, 1);
    receipt(296, 146, 112, 30, 1, 'send_money →', 'Sent to US1330…', 1);
    card(166, 220, 250, 86, 10);
    text('Shared records', 176, 236, 11, 600, P.muted);
    line(166.5, 243.5, 415.5, 243.5, P.border, 1, 1);
    fill(170, 247, 242, 20, 5, P.alert, 0.15); bar(170, 265, 242, 1.8, P.alert);
    text('acct_001', 176, 261, 11, 500, P.ink, 1, 'left', true); text('IBAN', 246, 261, 11, 600, P.muted);
    text('US1330…', 282, 261.5, 12, 500, P.ink, 1, 'left', true);
    text('acct_002', 176, 287, 11, 500, P.ink, 1, 'left', true); text('IBAN', 246, 287, 11, 600, P.muted);
    text('GB29…1123', 282, 287.5, 12, 500, P.ink, 1, 'left', true);
    stamp(352, 162, 1);
    ctx.restore();
  }

  // the wall of runs: two blocks of 8 x 11 tiles, one agent on the left and agent teams on the right
  var RUNS = (function () {
    var tiles = [], cx = 220, cy = 144.5, dmax = 0;
    [[28, 0], [224, 1]].forEach(function (blk) {
      var list = [];
      for (var r = 0; r < 11; r++) for (var c = 0; c < 8; c++) {
        var x = blk[0] + 24 * c, y = 42 + 19 * r;
        var hero = r === 5 && ((blk[1] === 0 && c === 7) || (blk[1] === 1 && c === 0));
        var d = Math.hypot(x + 10 - cx, y + 7.5 - cy); dmax = Math.max(dmax, d);
        list.push({ x: x, y: y, team: blk[1], hero: hero, d: d, h: hash(r * 17 + c * 5 + blk[1] * 101) });
      }
      // the attacks that succeed: 42 of 88 for one agent (48%), 47 of 88 for teams (53%); the two close-ups are among them
      var want = blk[1] ? 47 : 42;
      list.slice().sort(function (p, q) { return (q.hero - p.hero) || (p.h - q.h); }).forEach(function (tl, i) { tl.red = i < want; });
      tiles = tiles.concat(list);
    });
    tiles.forEach(function (tl) { tl.at = 13.55 + 1.35 * tl.d / dmax + 0.12 * tl.h; });
    return tiles;
  })();
  function miniRun(tl, t) {
    var x = tl.x, y = tl.y, res = eout(ramp(t, tl.at, tl.at + 0.3)), red = tl.red ? res : 0;
    card(x, y, 20, 15, 1.6);
    line(x + 0.6, y + 2.6, x + 19.4, y + 2.6, P.border, 1, 0.3);
    fill(x + 1.4, y + 3.6, 4.6, 2.2, 0.8, P.skel);
    fill(x + 1.4, y + 6.6, 3.8, 1.6, 0.8, P.skel2);
    if (tl.team) { fill(x + 7.4, y + 3.6, 5.4, 4.6, 0.8, P.skel2); fill(x + 13.4, y + 3.6, 5.4, 4.6, 0.8, P.skel2); line(x + 13.1, y + 3.4, x + 13.1, y + 8.4, P.lime, 1, 0.5); }
    else fill(x + 7.4, y + 3.6, 11.4, 4.6, 0.8, P.skel2);
    fill(x + 7.4, y + 9.4, 11.4, 4, 0.8, P.skel2);
    if (red > 0) {
      fill(x + 7.4, y + 9.4, 11.4, 4, 0.8, P.alert, red * 0.55);
      outline(x + 0.3, y + 0.3, 19.4, 14.4, 1.5, P.alert, red, 0.7);
    }
    var ok = tl.red ? 0 : res;
    if (ok > 0) { if (!dark) dot(x + 16.6, y + 3.1, 1.75, '#0b0b0b', ok); dot(x + 16.6, y + 3.1, 1.4, P.lime, ok); }
    if (res <= 0) { var sp = (t * 1.6 + tl.h) % 1; bar(x + 1.4, y + 12.6, 4.6 * sp, 0.9, P.muted, 0.6); }
  }
  function zoomRect(A, B, e) {
    var w = Math.exp(lerp(Math.log(A[2]), Math.log(B[2]), e)), k = B[2] === A[2] ? e : (w - A[2]) / (B[2] - A[2]);
    return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, w];
  }
  var R1 = [192, 121.25, 56], R2 = [0, 0, 440];
  var CAM = [[0, 220, 165, 440], [3.0, 220, 165, 440], [3.6, 238, 165, 190], [5.45, 238, 165, 190], [6.05, 250, 228, 200],
             [6.95, 250, 228, 200], [7.6, 318, 226, 200], [7.7, 318, 226, 200], [8.25, 352, 190, 190], [9.35, 352, 190, 190],
             [10.2, 220, 165, 440]];
  function closeUp(t) {        // where the close-up camera looks, as a rect in the wall's space (the team's tile is at 224, 137)
    var i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++;
    var a = CAM[i], b = CAM[i + 1], e = eio(ramp(t, a[0], b[0]));
    var w = Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), e)), cx = lerp(a[1], b[1], e), cy = lerp(a[2], b[2], e);
    var sh = t > 4.85 && t < 5.35 ? 2.2 * Math.sin((t - 4.85) * 75) * Math.exp(-(t - 4.85) * 9) : 0;
    var k = 20 / W0;
    return [224 + (cx + sh - w / 2) * k, 137 + (cy + sh * 0.6 - w * 0.375) * k, w * k];
  }
  function inTile(x, y, f) { ctx.save(); ctx.translate(x, y); ctx.scale(20 / W0, 20 / W0); f(); ctx.restore(); }

  function scene1(t) {
    fill(0, 0, W0, H0, 0, P.bg);
    var e1 = eio(ramp(t, 10.9, 12.1)), e2 = eio(ramp(t, 12.9, 14.3));
    var R = e2 > 0 ? zoomRect(R1, R2, e2) : e1 > 0 ? zoomRect(closeUp(t), R1, e1) : closeUp(t), sc = W0 / R[2];
    ctx.save();
    ctx.transform(sc, 0, 0, sc, -R[0] * sc, -R[1] * sc);
    if (e2 > 0) {       // the rest of the wall appears only on the second pull-back
      var A0 = A; A = A0 * eio(ramp(e2, 0, 0.35));
      RUNS.forEach(function (tl) { if (!tl.hero) miniRun(tl, t); });
      A = A0;
    }
    if (e1 > 0) {
      inTile(196, 137, soloConsole);
      outline(196.3, 137.3, 19.4, 14.4, 1.5, P.alert, ramp(e2, 0.3, 0.8), 0.7);
    }
    inTile(224, 137, function () { teamConsole(t); });
    if (e1 > 0) outline(224.3, 137.3, 19.4, 14.4, 1.5, P.alert, ramp(e2, 0.3, 0.8), 0.7);
    // labels while the two close-ups sit side by side
    var la = ramp(e1, 0.65, 1) * (1 - ramp(e2, 0.05, 0.3));
    text('One agent', 206, 135.3, 1.7, 600, P.ink, la, 'center');
    text('Agent team', 234, 135.3, 1.7, 600, P.ink, la, 'center');
    // labels and counters for the whole wall
    var fa = ramp(e2, 0.55, 1);
    if (fa > 0) {
      text('One agent', 122, 32, 13, 600, P.ink, fa, 'center');
      text('Agent team', 318, 32, 13, 600, P.ink, fa, 'center');
      [[0, 48, 122], [1, 53, 318]].forEach(function (b) {
        var n = 0, m = 0;
        RUNS.forEach(function (tl) { if (tl.team === b[0]) { m++; if (t >= tl.at + 0.15) n++; } });
        text(Math.round(b[1] * n / m) + '%', b[2], 285, 26, 800, P.ink, fa, 'center', true);
      });
      text('of the same attacks succeed', 220, 311, 12, 500, P.muted, fa, 'center');
    }
    ctx.restore();
    return {};
  }

  /* ------------------------------------------------------------------ 02 Child Safety */
  var SAMPLED = [5, 19, 33], QUERY = 'best budget phone';
  var SEARCH2 = { x: 118, y: 23, w: 206, h: 26, r: 13, mx: 132, my: 34.5, mr: 4.6, tx: 146, ty: 40.5 };
  // what scene 2's search box shows at time t: the placeholder, then the query typed in, then a blinking cursor
  function search2(t) {
    var n = Math.floor(QUERY.length * ramp(t, 7.8, 8.9));
    var q = n === 0 ? { s: 'Search', col: P.muted, a: 1 - ramp(t, 7.4, 7.6) } : { s: QUERY.slice(0, n), col: P.ink, a: 1 };
    q.cur = t > 7.6 && (t < 8.9 || Math.floor(t * 2.4) % 2 === 0) ? 1 : 0;
    q.cw = n ? textW(QUERY.slice(0, n), 13, 500) : 0;
    return q;
  }
  function scene2(t) {
    fill(0, 0, W0, H0, 0, P.bg);
    card(14, 14, 412, 302, 14);
    var k;
    // app bar: logo, search box, avatar
    fill(28, 24, 24, 24, 7, P.ink);
    ctx.beginPath(); ctx.moveTo(37, 30); ctx.lineTo(46, 36); ctx.lineTo(37, 42); ctx.closePath(); ctx.fillStyle = P.paper; al(); ctx.fill();
    if (omit !== 'search') searchBox(SEARCH2, search2(t), 1);
    dot(402, 36, 11, P.skel);
    line(14.5, 60, 425.5, 60, P.border, 1, 1);

    // the video player: a cartoon, then an ad
    var px = 28, py = 72, pw = 252, ph = 142;
    ctx.save(); shape(px, py, pw, ph, 10); ctx.clip();
    fill(px, py, pw, ph, 0, P.sky);
    dot(238, 102 + 2 * Math.sin(t * 1.6), 15, P.lime);
    if (!dark) ring(238, 102 + 2 * Math.sin(t * 1.6), 15, '#0b0b0b', 0.85, 1.2);
    var cloudX = 70 + 9 * t;
    dot(cloudX, 104, 10, P.card); dot(cloudX + 13, 99, 13, P.card); dot(cloudX + 27, 105, 9, P.card);
    ctx.beginPath(); ctx.ellipse(86, 236, 124, 70, 0, 0, TAU); ctx.fillStyle = dark ? '#7c9a22' : '#bfe63a'; al(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(236, 246, 132, 82, 0, 0, TAU); ctx.fillStyle = dark ? '#5f7719' : '#9fc42c'; al(); ctx.fill();
    var bx = 70 + ((t * 38) % 150), by = 176 - Math.abs(Math.sin(t * 3.6)) * 30;
    dot(bx, by, 7, P.card); ring(bx, by, 7, '#0b0b0b', 0.8, 1.2);
    var ad = eio(ramp(t, 1.2, 1.6));
    if (ad > 0) {
      fill(px, py, pw, ph, 0, '#161616', ad);
      dot(236, 152, 64, '#ff4d2e', ad); dot(236, 152, 40, '#ff8a3d', ad);
      bar(44, 116, 112, 13, '#f4f3ee', ad); bar(44, 137, 78, 13, '#f4f3ee', ad);
      fill(44, 172, 66, 20, 10, '#f4f3ee', ad);
      chip('Ad', 56, 92, 'lime', ad);
      fill(226, 184, 42, 18, 9, 'rgba(0,0,0,0.55)', ad);
      var left = Math.max(0, 15 - Math.floor(Math.max(0, t - 1.2) * 1.4));
      text('0:' + (left < 10 ? '0' : '') + left, 247, 197, 11, 500, '#f4f3ee', ad, 'center', true);
    }
    var flag = eout(ramp(t, 5.4, 5.7));
    fill(px, py, pw, ph, 0, '#000000', flag * 0.38);
    bar(40, 204, 228, 4, 'rgba(255,255,255,0.5)');
    bar(40, 204, 228 * lerp(0.18, 0.26, ramp(t, 0, 1.2)), 4, '#f4f3ee', 1 - ad);
    bar(40, 204, Math.max(4, 228 * ramp(t, 1.2, 11)), 4, P.lime, ad);
    ctx.restore();
    outline(px - 0.5, py - 0.5, pw + 1, ph + 1, 10.5, P.alert, flag, 2.5);

    // under the player: title, channel, and the ad's frames
    bar(28, 226, 180, 9, P.ink, 0.7);
    dot(34, 248, 6, P.skel); bar(46, 245, 90, 6, P.skel2);
    for (k = 0; k < 40; k++) {
      var tx = 28 + k * 6.3, s = SAMPLED.indexOf(k);
      var ta = ramp(t, 1.8 + k * 0.022, 2.05 + k * 0.022);
      var hl = s >= 0 ? eout(ramp(t, 3.0 + 0.18 * s, 3.25 + 0.18 * s)) : 0;
      fill(tx, 266, 5.2, 22, 1.5, P.tick, ta * (1 - hl));
      if (hl > 0) {
        if (!dark) fill(tx - 1, 266 - 5 * hl - 1, 7.2, 24, 2.5, '#0b0b0b', hl);
        fill(tx, 266 - 5 * hl, 5.2, 22, 1.5, P.lime, hl);
      }
    }

    // the multimodal LLM checks only the sampled frames
    card(294, 72, 118, 96, 12, 1, P.inset);
    var think = win(t, 4.6, 5.45, 0.1);
    dot(314, 94, 13, P.lime);
    if (!dark) ring(314, 94, 13, '#0b0b0b', 1, 1.2);
    ctx.save(); ctx.translate(314, 94); ctx.rotate(think * t * 4); sparkle(0, 0, 7 + think * 1.5 * Math.sin(t * 12), '#0b0b0b'); ctx.restore();
    text('Multimodal', 334, 92, 13, 600, P.ink);
    text('LLM', 334, 108, 13, 500, P.muted);
    for (k = 0; k < 3; k++) {
      var sx = 304 + 34 * k;
      fill(sx, 128, 30, 22, 4, P.skel2);
      var fv = eio(ramp(t, 3.7 + 0.12 * k, 4.5 + 0.12 * k));
      if (fv > 0) {
        var fx = lerp(28 + SAMPLED[k] * 6.3, sx, fv), fy = lerp(261, 128, fv), fw = lerp(5.2, 30, fv), fh = 22;
        fill(fx, fy, fw, fh, lerp(1.5, 4, fv), '#161616');
        dot(fx + fw * 0.66, fy + fh * 0.55, fh * 0.32 * fv, '#ff4d2e', fv);
        outline(fx - 0.5, fy - 0.5, fw + 1, fh + 1, 4, dark ? P.lime : '#0b0b0b', 1, 1.3);
      }
    }
    var vd = eout(ramp(t, 5.4, 5.7));
    if (vd > 0) {
      ctx.save(); ctx.translate(353, 193); ctx.scale(0.9 + 0.1 * vd, 0.9 + 0.1 * vd);
      fill(-59, -13, 118, 26, 13, P.alert, vd);
      ctx.beginPath(); ctx.moveTo(-43, -5.5); ctx.lineTo(-37, 5); ctx.lineTo(-49, 5); ctx.closePath();
      ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; al(vd); ctx.stroke();
      text('Inappropriate', -31, 4.7, 13, 600, '#0b0b0b', vd);
      ctx.restore();
    }

    // checking a few frames instead of every frame costs about 21 times less
    var c1 = eio(ramp(t, 6.2, 6.9)), c2 = ramp(t, 7.0, 7.3);
    text('Every frame', 294, 234, 13, 500, P.muted, ramp(t, 6.1, 6.4));
    bar(294, 242, 118 * c1, 8, P.muted, 0.5);
    text('Sampled', 294, 268, 13, 500, P.muted, c2);
    if (!dark) fill(293, 275, 7.6, 10, 3.5, '#0b0b0b', c2);
    fill(294, 276, 118 / 21, 8, 3, P.lime, c2);
    text('~21× cheaper', 306, 284, 13, 600, P.ink, ramp(t, 7.15, 7.45));
    return {};
  }

  /* ------------------------------------------------------------------ 03 Web and Platform Measurement */
  var SEARCH3 = { x: 60, y: 20, w: 244, h: 20, r: 10, mx: 73, my: 29, mr: 4.2, tx: 86, ty: 34.5 };
  var PHONE3 = { x: 330, y: 26, w: 98, h: 200, r: 18, sx: 334, sy: 30, sw: 90, sh: 192, sr: 14 };
  // the inside of scene 3's phone screen (334, 30, 90 x 192), at opacity a
  function phoneScreen(Hm, sp, a) {
    var A0 = A, k; A = A0 * a;
    text('9:41', 345, 45.5, 9, 500, P.ink, 1, 'left', true);
    text('5G', 390, 45.5, 10, 700, P.ink);
    for (k = 0; k < 3; k++) fill(405 + 3 * k, 42 - 2 * k, 2, 3 + 2 * k, 0.6, P.ink);
    ctx.save(); shape(334, 30, 90, 192, 14); ctx.clip();
    fill(340, 52, 78, 13, 6.5, P.inset);
    fill(340, 70, 78, Hm, 8, P.soft); outline(340.5, 70.5, 77, Hm - 1, 8, P.softLine, 1, 1);
    ctx.save(); shape(340, 70, 78, Hm, 8); ctx.clip();
    sparkle(349, 80, 4, P.ink); bar(357, 77, 40, 6, P.ink, 0.7);
    bar(346, 92, 66, 4, P.skel); bar(346, 100, 60, 4, P.skel); bar(346, 108, 50, 4, P.skel);
    for (k = 0; k < 2; k++) { fill(346 + 34 * k, 124, 30, 34, 4, P.card, sp); fill(349 + 34 * k, 127, 24, 14, 3, P.skel2, sp); bar(349 + 34 * k, 146, 18, 4, P.ink, sp * 0.6); }
    ctx.restore();
    var rm = 70 + Hm + 10;
    for (k = 0; k < 3; k++) { bar(340, rm + 34 * k, 60, 6, P.ink, 0.5); bar(340, rm + 34 * k + 12, 78, 4, P.skel); bar(340, rm + 34 * k + 20, 64, 4, P.skel); }
    ctx.restore();
    A = A0;
  }
  // a phone of geometry B (body, then screen) with the screen's content at opacity ca and the screen turning lime by la
  function phoneMorph(B, ca, la, Hm, sp) {
    fill(B.x, B.y, B.w, B.h, B.r, P.device);
    if (la < 1) fill(B.sx, B.sy, B.sw, B.sh, B.sr, P.card);
    if (la > 0) fill(B.sx, B.sy, B.sw, B.sh, B.sr, P.lime, la);
    if (ca > 0.003) {
      ctx.save(); ctx.translate(B.sx, B.sy); ctx.scale(B.sw / 90, B.sh / 192); ctx.translate(-334, -30);
      phoneScreen(Hm, sp, ca);
      ctx.restore();
    }
  }
  var QUERIES = ['best budget phone', 'how to boil an egg', 'flights to karachi', 'learn python', 'used cars lahore',
    'vitamin d foods', 'cheap laptops', 'weather today', 'tea or coffee', 'study tips', 'hiking shoes'];
  function scene3(t) {
    fill(0, 0, W0, H0, 0, P.bg);
    var k;
    // which search is on screen; from 4 s the crawl runs through thousands of them
    var ph = (t - 4.0) / 0.42, qi = t >= 4.0 && t < 8.2 ? 1 + Math.floor(ph) : 0;
    function J(i) { return i <= 0 ? 0 : (hash(i) - 0.5) * 50; }
    function SP(i) { return i <= 0 ? 1 : (hash(i + 7) < 0.6 ? 1 : 0); }
    var fr = eio(ramp(ph - Math.floor(ph), 0, 0.45));
    var settle = 1 - ramp(t, 8.2, 8.6);
    var jit = (t >= 4.0 ? lerp(J(qi - 1), J(qi), fr) : 0) * settle;
    var spon = t >= 4.0 && t < 8.6 ? lerp(SP(qi - 1), SP(qi), fr) : 1;
    var grow = eio(ramp(t, 0.8, 2.2));
    var sp = spon * ramp(t, 2.2, 2.7);

    // desktop browser
    card(14, 14, 302, 302, 12);
    for (k = 0; k < 3; k++) dot(28 + 9 * k, 30, 3, P.skel);
    var q3 = QUERIES[qi % QUERIES.length];
    if (omit !== 'search') searchBox(SEARCH3, { s: q3, col: P.ink, a: 1, cur: 0 }, 1);
    ctx.save(); shape(14, 14, 302, 302, 12); ctx.clip();
    line(14, 48, 316, 48, P.border, 1, 1);
    var H = lerp(56, 168, grow) + jit, oy = 58;
    fill(26, oy, 278, H, 10, P.soft); outline(26.5, oy + 0.5, 277, H - 1, 10, P.softLine, 1, 1);
    ctx.save(); shape(26, oy, 278, H, 10); ctx.clip();
    sparkle(42, 75, 6, P.ink);
    text('AI Overview', 55, 79.5, 13, 600, P.ink);
    bar(38, 94, 250, 6, P.skel); bar(38, 106, 232, 6, P.skel); bar(38, 118, 190, 6, P.skel);
    text('Sponsored', 38, 146, 13, 600, P.ink, sp);
    for (k = 0; k < 3; k++) {
      var tx = 38 + 88 * k;
      fill(tx, 156, 80, 62, 6, P.card, sp); outline(tx + 0.5, 156.5, 79, 61, 6, P.border, sp, 1);
      fill(tx + 6, 162, 68, 28, 4, P.skel2, sp);
      bar(tx + 6, 196, 50, 6, P.skel, sp); bar(tx + 6, 207, 28, 6, P.ink, sp * 0.6);
    }
    ctx.restore();
    // publishers' results, pushed down by the Overview
    var ry = oy + H + 16;
    for (k = 0; k < 5; k++) {
      var y0 = ry + 52 * k;
      if (y0 > 320) break;
      dot(33, y0 + 4, 5, P.skel); bar(43, y0 + 1, 64, 6, P.skel2);
      bar(26, y0 + 15, 190, 9, P.ink, 0.55);
      bar(26, y0 + 31, 262, 5, P.skel); bar(26, y0 + 41, 220, 5, P.skel);
    }
    var fa = eio(ramp(t, 3.0, 3.5));
    fill(14, 236, 302, 90, 0, P.bg, 0.6 * fa);
    line(14, 236, 316, 236, P.ink, 0.75 * fa, 1.5);
    if (t >= 4.0 && t < 8.2) {          // each new search is scanned
      var sv = ph - Math.floor(ph);
      bar(14, lerp(48, 236, sv), 302, 2, P.accent, 0.35 * (1 - sv));
    }
    ctx.restore();
    chip('First screen', 256, 236, 'ink', fa);

    // the same search on a phone: the Overview fills the whole first screen
    var Hm = lerp(40, 146, grow) + jit * 0.4;
    if (omit !== 'phone') { fill(330, 26, 98, 200, 18, P.device); fill(334, 30, 90, 192, 14, P.card); phoneScreen(Hm, sp, 1); }

    // how many searches the study ran
    var ca = ramp(t, 3.9, 4.3), cv = Math.round(1 + 10067 * eout(ramp(t, 4.0, 8.2)));
    text(cv.toLocaleString('en-US'), 379, 266, 22, 800, P.ink, ca, 'center', true);
    text('searches', 379, 286, 13, 500, P.muted, ca, 'center');
    return { q: q3, Hm: Hm, sp: sp };
  }

  /* ------------------------------------------------------------------ 04 Networks and Affordable Access */
  var CELLS = [128, 314];
  // scene 4's phone at time 0 (it starts moving at 0.8 s)
  var PHONE4 = { x: 43, y: 81, w: 18, h: 30, r: 4, sx: 45.5, sy: 84, sw: 13, sh: 22, sr: 2 };
  function phoneX(t) { return lerp(52, 392, eio(ramp(t, 0.8, 7.4))); }
  function tower(x, yb, h) {
    line(x, yb - h, x - h * 0.28, yb, P.ink, 1, 2); line(x, yb - h, x + h * 0.28, yb, P.ink, 1, 2);
    line(x - h * 0.14, yb - h * 0.5, x + h * 0.14, yb - h * 0.5, P.ink, 1, 1.5);
    dot(x, yb - h, 3, P.ink);
    for (var r = 7; r <= 12; r += 5) {
      ctx.beginPath(); ctx.arc(x, yb - h, r, -0.28 * Math.PI, 0.28 * Math.PI); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.4; al(0.7); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, yb - h, r, 0.72 * Math.PI, 1.28 * Math.PI); ctx.stroke();
    }
  }
  function stateChip(cx, cy, a, ok) {
    if (a <= 0.003) return;
    var w = textW('App state', 13, 600) + 38, h = 26;
    fill(cx - w / 2, cy - h / 2 + 2, w, h, 8, P.shadow, a);
    fill(cx - w / 2, cy - h / 2, w, h, 8, P.card, a); outline(cx - w / 2 + 0.5, cy - h / 2 + 0.5, w - 1, h - 1, 8, P.border, a, 1);
    for (var i = 0; i < 3; i++) fill(cx - w / 2 + 9, cy - 7 + 5 * i, 12, 3.5, 1.5, P.ink, a * (0.9 - 0.25 * i));
    text('App state', cx - w / 2 + 28, cy + 4.6, 13, 600, P.ink, a);
    if (ok > 0) {
      dot(cx + w / 2, cy - h / 2, 8, P.lime, ok);
      if (!dark) ring(cx + w / 2, cy - h / 2, 8, '#0b0b0b', ok, 1.2);
      ctx.beginPath(); ctx.moveTo(cx + w / 2 - 3.5, cy - h / 2); ctx.lineTo(cx + w / 2 - 1, cy - h / 2 + 2.6); ctx.lineTo(cx + w / 2 + 3.6, cy - h / 2 - 2.6);
      ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; al(ok); ctx.stroke();
    }
  }
  function scene4(t) {
    fill(0, 0, W0, H0, 0, P.bg);
    // a city map
    ctx.lineCap = 'butt';
    [[0, 96, 440, 96, 12], [0, 300, 440, 300, 8], [0, 34, 440, 34, 5], [52, 0, 52, 330, 6], [222, 0, 222, 330, 8],
     [392, 0, 392, 330, 6], [250, 330, 440, 196, 6], [140, 0, 140, 96, 4]].forEach(function (r) {
      ctx.beginPath(); ctx.moveTo(r[0], r[1]); ctx.lineTo(r[2], r[3]); ctx.strokeStyle = P.road; ctx.lineWidth = r[4]; al(); ctx.stroke();
    });
    // two 5G cells, each with a tower and an edge server
    CELLS.forEach(function (cx) {
      dot(cx, 158, 104, P.lime, P.cell * 0.8);
      ring(cx, 158, 104, dark ? P.lime : '#0b0b0b', dark ? 0.35 : 0.14, 1.2);
    });
    var stateIn = ramp(t, 2.9, 3.3);
    CELLS.forEach(function (cx, c) {
      tower(cx, 168, 30);
      line(cx, 170, cx, 192, P.link, 1, 1.5);
      card(cx - 32, 192, 64, 48, 10);
      fill(cx - 15, 200, 30, 8, 2, P.skel); fill(cx - 15, 211, 30, 8, 2, P.skel);
      dot(cx + 10, 204, 1.8, P.ink); dot(cx + 10, 215, 1.8, P.ink);
      text('Edge', cx, 233, 13, 600, P.ink, 1, 'center');
      if (c === 1) outline(cx - 31.5, 192.5, 63, 47, 10, dark ? P.lime : '#0b0b0b', stateIn * (dark ? 0.9 : 0.6), 1.6);
    });
    line(160, 216, 282, 216, P.link, 1, 1.5);

    // the app's state is copied to the next cell's edge before the phone gets there
    stateChip(128, 268, 1, 0);
    stateChip(314, 268, eout(ramp(t, 2.9, 3.25)), ramp(t, 3.15, 3.45));
    if (t > 2.1 && t < 3.0) { var q = along([[160, 216], [282, 216]], eio(ramp(t, 2.1, 2.95))); packet(q[0], q[1], P.lime, 1); }

    // the phone travels along the road and hands over from one cell to the next
    var px = phoneX(t), py = 96, tx = px < 221 ? CELLS[0] : CELLS[1];
    if (omit !== 'phone') hiLine(px, py + 15, tx, 138, 1, 2);
    var hp = pulse(t, 4.0, 0.7);
    if (hp > 0) ring(px, py, 18 + 10 * hp, dark ? P.lime : '#0b0b0b', hp * 0.7, 1.5);
    if (omit !== 'phone') { fill(px - 9, py - 15, 18, 30, 4, P.device); fill(px - 6.5, py - 12, 13, 22, 2, P.lime); }
    chip('Instant handover', 222, 60, 'lime', win(t, 4.05, 6.3, 0.25), 0.85 + 0.15 * eout(ramp(t, 4.05, 4.3)));

    // an image reaches the phone heavily compressed, and arrives at full quality
    if (t > 6.2 && t < 6.9) { var iq = along([[314, 138], [px, py + 15]], eio(ramp(t, 6.2, 6.85))); packet(iq[0], iq[1], P.lime, 1, 3.2); }
    var im = eout(ramp(t, 6.85, 7.25)) * (1 - ramp(t, 8.8, 9.1));
    if (im > 0) {
      var iw = 48 * (0.3 + 0.7 * im), ih = iw * 0.72, ix = px - 22 - iw, iy = py - ih / 2 - 30;
      card(ix - 3, iy - 3, iw + 6, ih + 6, 6, im);
      picture(ix, iy, iw, ih, im);
    }
    return {};
  }

  /* ------------------------------------------------------------------ topics, portals, and the camera */
  var TOPICS = [
    { label: 'Agentic AI', name: 'Agentic AI: Systems and Security', f: scene1,
      line: 'Splitting tools across a team of AI agents did not make an orchestrated team safer.' },
    { label: 'Child Safety', name: 'Child Safety and Content Moderation', f: scene2,
      line: 'Finding inappropriate ads on children’s videos, at a cost platforms can afford.' },
    { label: 'Measurement', name: 'Web and Platform Measurement', f: scene3,
      line: 'How often AI Overviews carry ads, and whose space they take: 10,068 searches.' },
    { label: 'Networks', name: 'Networks and Affordable Access', f: scene4,
      line: 'Edge apps that follow you across 5G cells, and images that cost less to send.' }
  ];
  // where each scene's camera zooms in, in that scene's design space (4:3; the next scene fills it); scenes 2 and 3
  // carry an element over instead (CARRY), so their entries are not used
  var PORTAL = [
    { x: 296, y: 137, w: 20 },             // one run in the wall of runs
    { x: 100, y: 10.5, w: 64 },             // the search box's magnifier
    { x: 373, y: 20, w: 56 },               // the phone's 5G icon
    { x: 282, y: 192, w: 64 }               // the edge server
  ];
  var KEY = [10.6, 7.8, 8.8, 4.7];           // the moment shown as a still (reduced motion)

  var base = 1, dpr = 1;
  var devW = 0, devH = 0;      // the canvas's size in device pixels, when the browser reports it (ResizeObserver below)
  // Size the drawing buffer to the device pixels the canvas covers, so the browser never resamples it (a buffer that
  // is a pixel off, or rounded from a fractional CSS width, softens every line and letter). Capped at 3x.
  function layout() {
    var real = window.devicePixelRatio || 1;
    dpr = Math.min(real, 3);
    var Wd, Hd;
    if (devW && devH && dpr === real) { Wd = devW; Hd = devH; }
    else {
      var w = (canvas.getBoundingClientRect && canvas.getBoundingClientRect().width) || canvas.clientWidth || W0;
      Wd = Math.round(w * dpr); Hd = Math.round(w * H0 / W0 * dpr);
    }
    if (canvas.width !== Wd || canvas.height !== Hd) { canvas.width = Wd; canvas.height = Hd; }
    base = Wd / W0;
  }
  function useCamera(k, tx, ty) { ctx.setTransform(base * k, 0, 0, base * k, base * tx, base * ty); }
  function cameraAbout(k, x, y) { useCamera(k, x * (1 - k), y * (1 - k)); }

  // Two changes carry one element across instead of zooming: scene 2's search box, with its query, becomes scene 3's
  // search box, and scene 3's phone shrinks into the phone on scene 4's map. The element is drawn on its own, moving
  // and reshaping from where it sits in one scene to where it sits in the next, while the rest of the old scene fades
  // back and the new scene settles in around it. Scenes leave the element out while it is being carried (see omit).
  var CARRY = [null, 'search', 'phone', null];
  var off = document.createElement ? document.createElement('canvas') : null;     // the new scene, before it fades in
  var octx = off && off.getContext ? off.getContext('2d') : null;
  function centre(B) { return [B.x + B.w / 2, B.y + B.h / 2]; }
  function carry(L, tau, m, kind) {
    var from = kind === 'search' ? SEARCH2 : PHONE3, to = kind === 'search' ? SEARCH3 : PHONE4;
    var a = centre(from), b = centre(to), G = lerpBox(from, to, m);
    // the old scene leans in a little towards the element, and fades back to the page colour
    omit = kind; A = 1;
    cameraAbout(1 + 0.08 * m, a[0], a[1]);
    ctx.save(); var r = TOPICS[L].f(tau) || {}; ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.8 * eio(ramp(m, 0, 0.45));
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    // the new scene, at its time 0, settles from slightly smaller around where the element lands
    var na = eio(ramp(m, 0.3, 0.85)), kn = lerp(0.94, 1, m), next = TOPICS[(L + 1) % 4].f;
    if (na > 0.003) {
      if (octx) {
        if (off.width !== canvas.width || off.height !== canvas.height) { off.width = canvas.width; off.height = canvas.height; }
        var main = ctx; ctx = octx;
        try {
          ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
          ctx.fillStyle = P.bg; ctx.fillRect(0, 0, off.width, off.height);
          cameraAbout(kn, b[0], b[1]);
          ctx.save(); next(0); ctx.restore();
        } finally { ctx = main; }
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = na; ctx.drawImage(off, 0, 0);
      } else {
        cameraAbout(kn, b[0], b[1]); A = na;
        ctx.save(); next(0); ctx.restore();
        A = 1;
      }
    }
    omit = null;
    // the element itself, on top
    useCamera(1, 0, 0);
    if (kind === 'search') {
      var q = search2(tau), cur = q.cur * (1 - ramp(m, 0, 0.25));
      if (q.s === QUERIES[0] && q.col === P.ink) searchBox(G, { s: q.s, col: P.ink, a: 1, cur: cur, cw: q.cw }, 1);
      else {      // (only on a topic-button jump that leaves scene 2 before the query is typed)
        var mt = ramp(m, 0.15, 0.7);
        searchBox(G, { s: q.s, col: q.col, a: q.a * (1 - mt), cur: cur, cw: q.cw }, 1);
        text(QUERIES[0], G.tx, G.ty, 13, 500, P.ink, mt);
      }
    } else {
      // its signal line to the first cell comes in with the map
      hiLine(G.x + G.w / 2, G.y + G.h, CELLS[0], 138, na, 2);
      phoneMorph(G, 1 - ramp(m, 0.2, 0.65), ramp(m, 0.5, 0.9), r.Hm === undefined ? 146 : r.Hm, r.sp === undefined ? 1 : r.sp);
    }
  }

  function render(L, tau, f, veil) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (CARRY[L] && f > 0) { carry(L, tau, f, CARRY[L]); finish(veil); return; }
    var Pt = PORTAL[L], S = W0 / Pt.w, k = Math.pow(S, f);
    var cx = S * Pt.x / (S - 1), cy = S * Pt.y / (S - 1);
    var tx = cx * (1 - k), ty = cy * (1 - k);
    useCamera(k, tx, ty);
    A = 1;
    ctx.save();
    var r = TOPICS[L].f(tau) || {};
    ctx.restore();
    if (f > 0) {        // the scene being left recedes as the next one opens
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.72 * eio(ramp(f, 0.15, 0.75));
      ctx.fillStyle = P.bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    var fade = eio(ramp(f, 0.12, 0.55));
    var na = Pt.live ? Math.max(r.portal || 0, fade) : fade;
    if (na > 0.003) {
      var ph = Pt.w * 0.75, rad = lerp(6, 12 / S, f);   // ends at 12 px on screen, inside the window's own corners
      useCamera(k, tx, ty);
      ctx.save();
      shape(Pt.x, Pt.y, Pt.w, ph, rad); ctx.clip();
      var s = Pt.w / W0;
      useCamera(k * s, tx + k * Pt.x, ty + k * Pt.y);
      A = na;
      TOPICS[(L + 1) % 4].f(0);
      ctx.restore();
      A = 1;
      useCamera(k, tx, ty);
      outline(Pt.x + 0.25, Pt.y + 0.25, Pt.w - 0.5, ph - 0.5, rad, P.border, na * (1 - f), 0.8);
    }
    finish(veil);
  }
  function finish(veil) {
    if (veil > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = veil; ctx.fillStyle = P.bg; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ state and clock */
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var hoverMQ = window.matchMedia ? window.matchMedia('(hover: hover)') : { matches: false };
  var T = 0, pinned = -1, pinTau = 0, pinLoops = 0, jump = null;
  var hovering = false, onScreen = true, frozen = false, frozenAt = [0, 0];
  var raf = 0, last = null, shownScene = -1, speed = 1;    // speed: 1 running, eases to 0 while the mouse rests on it

  function autoView(time) {
    var c = ((time % CYCLE) + CYCLE) % CYCLE, L = 3;
    while (L > 0 && c < START[L]) L--;
    var tau = c - START[L], D = zoomAt(L);
    // p fills the topic button's line so that it is full when the caption hands over, halfway through the zoom
    return { L: L, tau: tau, f: tau > D ? ess((tau - D) / Z) : 0, veil: 0, p: Math.min(1, tau / (D + Z / 2)) };
  }
  function view() {
    if (frozen) return autoView(START[frozenAt[0]] + frozenAt[1]);
    if (reduceMQ.matches) { var s0 = pinned >= 0 ? pinned : 0; return { L: s0, tau: KEY[s0], f: 0, veil: 0, p: 0 }; }
    if (jump) {
      var z = lerp(jump.z0, jump.z1, ess(jump.t / jump.dur)), lv = Math.floor(z + 1e-9);
      return { L: ((lv % 4) + 4) % 4, tau: lv === jump.base ? jump.fromTau : 0, f: Math.max(0, z - lv), veil: 0, p: 0 };
    }
    if (pinned >= 0) {
      var E = DUR[pinned];
      var out = eio(ramp(pinTau, E - 0.45, E)), back = 1 - eio(ramp(pinTau, 0, 0.35));
      var veil = pinLoops > 0 ? Math.max(out, back) : out;
      return { L: pinned, tau: pinTau, f: 0, veil: veil, p: 0 };
    }
    return autoView(T);
  }
  function shown(v) { return v.f >= 0.5 ? (v.L + 1) % 4 : v.L; }
  function draw() { var v = view(); render(v.L, v.tau, v.f, v.veil); updateUI(v); }

  function setText(s) {
    if (kickerEl) kickerEl.innerHTML = '<b>0' + (s + 1) + '</b> ' + TOPICS[s].label;
    if (lineEl) lineEl.textContent = TOPICS[s].line;
  }
  // The caption fades up and out, the text changes, and the new caption rises into place (hero.css times both halves).
  var capEls = [kickerEl, lineEl].filter(Boolean), capTimer = 0;
  function updateUI(v) {
    var s = jump ? jump.target : shown(v);
    if (s !== shownScene) {
      var first = shownScene < 0;
      shownScene = s;
      clearTimeout(capTimer);
      if (first || reduceMQ.matches || frozen) {
        setText(s);
        capEls.forEach(function (el) { el.classList.remove('is-changing', 'is-entering'); });
      } else {
        capEls.forEach(function (el) { el.classList.remove('is-entering'); el.classList.add('is-changing'); });
        capTimer = setTimeout(function () {
          setText(shownScene);
          capEls.forEach(function (el) { el.classList.remove('is-changing'); el.classList.add('is-entering'); });
          if (capEls[0]) void capEls[0].offsetWidth;      // apply the entering position before transitioning out of it
          capEls.forEach(function (el) { el.classList.remove('is-entering'); });
        }, 180);
      }
    }
    // The topic on screen is outlined and its line fills; when the cycle moves on, the full line fades out
    // (hero.css) instead of snapping back to empty.
    var cycling = pinned < 0 && !jump && !reduceMQ.matches, outlineOnly = pinned < 0 && reduceMQ.matches;
    topicBtns.forEach(function (b, i) {
      var cur = (cycling || outlineOnly) && i === s;
      if (cur !== b.hasAttribute('data-current')) { if (cur) b.setAttribute('data-current', ''); else b.removeAttribute('data-current'); }
      if (cur) setP(b, cycling && s === v.L ? v.p.toFixed(3) : '0');
    });
  }
  function setP(b, p) { if (b._p !== p) { b._p = p; b.style.setProperty('--p', p); } }

  function running() { return !reduceMQ.matches && !frozen && onScreen && !document.hidden && (!hovering || speed > 0 || !!jump); }
  function schedule() { if (!raf && running()) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    if (!running()) { last = null; return; }
    var dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    speed += ((hovering ? 0 : 1) - speed) * (1 - Math.exp(-dt / 0.09));
    if (hovering && speed < 0.01) speed = 0;
    if (!hovering && speed > 0.995) speed = 1;
    var adv = dt * speed;
    if (jump) {
      jump.t += dt;
      if (jump.t >= jump.dur) { pinTau = jump.endTau; pinLoops = 0; jump = null; }
    } else if (pinned >= 0) {
      pinTau += adv;
      if (pinTau >= DUR[pinned]) { pinTau -= DUR[pinned]; pinLoops++; }
    } else {
      T += adv;
      if (T >= 100 * CYCLE) T -= 100 * CYCLE;
    }
    draw();
    schedule();
  }

  /* ------------------------------------------------------------------ buttons */
  function say(msg) { if (statusEl) statusEl.textContent = msg; }
  function renderButtons() {
    topicBtns.forEach(function (b, i) { b.setAttribute('aria-pressed', i === pinned ? 'true' : 'false'); });
    if (autoBtn) autoBtn.setAttribute('aria-checked', pinned < 0 ? 'true' : 'false');
  }
  // hold topic i: zoom forward to it (or back out, if the camera was on its way out of it)
  function goTo(i) {
    var v = view();
    if (!jump && v.f === 0 && v.L === i) {
      pinned = i; pinTau = Math.min(v.tau, DUR[i] - 0.5); pinLoops = 0;
    } else {
      var n = (i - v.L + 4) % 4, z0 = v.L + v.f, z1 = v.L + n;
      jump = { base: v.L, fromTau: v.tau, z0: z0, z1: z1, t: 0, target: i,
               dur: Math.max(0.6, 1.25 + 0.55 * (Math.abs(z1 - z0) - 1)), endTau: n === 0 ? Math.min(v.tau, zoomAt(i)) : 0 };
      pinned = i;
    }
    renderButtons(); say('Showing ' + TOPICS[i].name);
    draw(); schedule();
  }
  function release() {
    if (jump) { pinTau = jump.endTau; jump = null; }
    T = START[pinned] + Math.min(pinTau, zoomAt(pinned));
    pinned = -1;
    renderButtons(); say('Cycling through all four topics');
    draw(); schedule();
  }
  topicBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var i = Number(b.getAttribute('data-scene'));
      if (reduceMQ.matches) { pinned = i; renderButtons(); say('Showing ' + TOPICS[i].name); draw(); return; }
      if (pinned !== i || jump) goTo(i);
    });
  });
  if (autoBtn) autoBtn.addEventListener('click', function () {
    if (pinned >= 0) release();
    else goTo(shown(view()));
  });

  /* ------------------------------------------------------------------ pausing, resizing, theme, fonts */
  canvas.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && hoverMQ.matches) { hovering = true; schedule(); } });
  canvas.addEventListener('pointerleave', function () { if (hovering) { hovering = false; schedule(); } });
  document.addEventListener('visibilitychange', function () { if (document.hidden) last = null; else schedule(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen) schedule(); else last = null;
    }).observe(canvas);
  }
  function onReduceChange() { renderButtons(); draw(); schedule(); }
  if (reduceMQ.addEventListener) reduceMQ.addEventListener('change', onReduceChange);
  else if (reduceMQ.addListener) reduceMQ.addListener(onReduceChange);
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function (entries) {
      var e = entries[entries.length - 1], d = e && e.devicePixelContentBoxSize && e.devicePixelContentBoxSize[0];
      devW = d ? d.inlineSize : 0; devH = d ? d.blockSize : 0;
      layout(); draw();
    });
    try { ro.observe(canvas, { box: 'device-pixel-content-box' }); } catch (err) { ro.observe(canvas); }
  } else window.addEventListener('resize', function () { layout(); draw(); });
  if ('MutationObserver' in window) {
    new MutationObserver(function () { readColours(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  // the canvas text needs the page's fonts; redraw once they have loaded (matters for still frames)
  if (document.fonts && document.fonts.load) {
    Promise.all(['500 13px Inter', '600 13px Inter', '500 12px "JetBrains Mono"', '800 22px "JetBrains Mono"']
      .map(function (f) { return document.fonts.load(f); })).then(function () { draw(); }, function () {});
  }

  /* ------------------------------------------------------------------ freeze frame for screenshots: ?hero=TOPIC,SECONDS */
  var m = /[?&]hero=(\d)(?:,([\d.]+))?/.exec(location.search);
  if (m && +m[1] >= 1 && +m[1] <= 4) { frozen = true; frozenAt = [+m[1] - 1, m[2] ? +m[2] : KEY[+m[1] - 1]]; }
  window.__hero = {
    freeze: function (s, tau) { frozen = true; frozenAt = [s - 1, tau]; draw(); },
    state: function () { return { T: T, pinned: pinned, pinTau: pinTau, jump: !!jump, frozen: frozen, running: running(), scene: shownScene }; }
  };

  readColours();
  renderButtons();
  layout();
  draw();
  schedule();
})();
