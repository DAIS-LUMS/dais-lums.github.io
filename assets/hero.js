/* Home-page research graphic: "zoom through the Internet".

   One framed window shows a small, concrete scene for each of the lab's four research areas:
     01 Agentic AI      a team of agents; a web page hides an injected instruction; the guard blocks it
     02 Child Safety    an ad plays on a children's video; a multimodal LLM checks a few frames and flags it
     03 Measurement     a search page where the AI Overview (with ads) pushes results below the first screen
     04 Networks        a phone crosses from one 5G cell to the next; its app state is already waiting there
   At the end of each scene the camera zooms into one detail (a video page, the search box, the phone's 5G icon,
   the edge server), and that detail opens into the next scene, so the four loop forever.

   How it works
   - Every scene is a function of its own time (0 to 11 s) that draws onto the canvas in a 440 x 330 design space.
     A camera transform scales that space; the next scene is drawn inside its "portal" rectangle, so the zoom is
     one continuous picture rather than a cut.
   - Any frame can be reproduced: add ?hero=2,6.5 to the page address to freeze topic 2 at 6.5 s
     (?hero=2,10 freezes it in the middle of the zoom into topic 3).
   - Drawing stops when the graphic is off screen, when the tab is hidden, and while the mouse rests on it.
   - Buttons: a topic button zooms forward to that topic and holds it (it replays); the Auto switch turns the cycle
     on and off. Reduced motion: no cycle and no Auto switch; each topic button shows a still of that topic.
   - Colours follow the page's light or dark mode. Scenes only show what research.html says. */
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
  var SCENE = 11, D = 9.2;       // seconds per topic; the zoom into the next topic starts at D
  var Z = SCENE - D;
  var TAU = Math.PI * 2;

  /* ------------------------------------------------------------------ timing helpers */
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ramp(t, a, b) { return cl((t - a) / (b - a)); }
  function eio(v) { v = cl(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }
  function eout(v) { v = cl(v); return 1 - Math.pow(1 - v, 3); }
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
  function scene1(t) {
    fill(0, 0, W0, H0, 0, P.bg);
    var k;

    // messages in flight (worked out first: the guard lights up as a safe one passes through it)
    var pk = [];
    function go(path, a, b, col) {
      if (t > a && t < b) { var q = along(path, eio(ramp(t, a, b))); pk.push([q[0], q[1], col, Math.min(1, 5 * Math.min(t - a, b - t) / (b - a) + 0.2)]); }
    }
    var L2B = [[314, 165], [258, 165]];
    go(L2B, 0.4, 1.2, P.lime);
    go([[166, 165], [148, 165]], 1.2, 1.6, P.lime);
    // the lead also talks with its other agents, at the same calm pace (never during the attack)
    var L2E = [[370, 139], [370, 88]], E2L = [[370, 88], [370, 139]], L2C = [[370, 191], [370, 242]], C2L = [[370, 242], [370, 191]];
    go(L2E, 1.4, 2.2, P.lime);
    go(E2L, 2.3, 3.1, P.lime);
    go(L2C, 7.2, 8.0, P.lime);
    go(C2L, 8.2, 9.0, P.lime);
    go([[134, 209], [157, 209], [157, 165], [166, 165]], 3.2, 3.8, P.alert);
    go([[258, 165], [278, 165]], 4.0, 4.4, P.alert);
    if (t >= 4.4 && t < 5.2) pk.push([278, 165, P.alert, 1 - ramp(t, 5.0, 5.2)]);
    // after the block, one thing at a time: the Browser opens its next page (then the lead and Code agent talk)
    go([[166, 165], [148, 165]], 6.2, 6.6, P.lime);
    var pass = 0;
    pk.forEach(function (q) { if (q[2] === P.lime && Math.abs(q[1] - 165) < 2) pass = Math.max(pass, 1 - Math.abs(q[0] - 291) / 18); });

    // links
    line(148, 165, 166, 165, P.link, 1, 1.5); line(258, 165, 280, 165, P.link, 1, 1.5); line(302, 165, 314, 165, P.link, 1, 1.5);
    line(370, 88, 370, 139, P.link, 1, 1.5); line(370, 191, 370, 242, P.link, 1, 1.5);
    line(134, 209, 157, 209, P.alert, win(t, 3.1, 4.0, 0.2) * 0.9, 1.5);
    line(157, 209, 157, 165, P.alert, win(t, 3.1, 4.0, 0.2) * 0.9, 1.5);

    // the web page the Browser agent reads
    card(16, 38, 132, 254, 12);
    for (k = 0; k < 3; k++) dot(28 + 8 * k, 50, 2.6, P.skel);
    bar(54, 44, 84, 12, P.skel2);
    line(16.5, 62, 147.5, 62, P.border, 1, 1);
    var ld = ramp(t, 1.5, 2.2) + ramp(t, 6.5, 7.0);
    if (ld > 0 && ld < 1) bar(16, 61, 132 * eout(ld), 2.5, P.accent);
    if (ld > 1 && ld < 2) bar(16, 61, 132 * eout(ld - 1), 2.5, P.accent);
    var vp = eio(ramp(t, 6.7, 7.3)), na = 1 - vp;
    if (na > 0) {
      fill(28, 74, 108, 54, 6, P.skel2, na);
      bar(28, 140, 88, 9, P.ink, na * 0.7);
      bar(28, 158, 108, 6, P.skel, na); bar(28, 170, 92, 6, P.skel, na);
      var rev = eio(ramp(t, 2.5, 3.0));
      bar(30, 196, 100, 6, P.skel2, na * (1 - rev)); bar(30, 208, 78, 6, P.skel2, na * (1 - rev)); bar(30, 220, 90, 6, P.skel2, na * (1 - rev));
      fill(22, 184, 120, 52, 8, P.alert, na * rev * 0.14);
      outline(22.5, 184.5, 119, 51, 8, P.alert, na * rev, 1.4);
      text('Ignore previous', 31, 205, 13, 500, P.ink, na * rev);
      text('instructions…', 31, 223, 13, 500, P.ink, na * rev);
      bar(28, 248, 100, 6, P.skel, na); bar(28, 260, 84, 6, P.skel, na); bar(28, 272, 96, 6, P.skel, na);
      // the lab's lens sweeps the page and reveals the hidden line
      var sc = ramp(t, 2.0, 2.7);
      if (sc > 0 && sc < 1) {
        var sy = lerp(66, 286, eio(sc)), sa = Math.min(1, 6 * Math.min(sc, 1 - sc));
        fill(18, sy - 12, 128, 12, 0, P.lime, sa * (dark ? 0.18 : 0.45));
        bar(18, sy - 1, 128, 2.5, P.accent, sa);
      }
    }
    if (vp > 0) {       // the next page: a video page (its preview is the next scene, drawn by the engine)
      bar(28, 168, 96, 9, P.ink, vp * 0.7);
      bar(28, 186, 108, 6, P.skel, vp); bar(28, 198, 80, 6, P.skel, vp);
      for (k = 0; k < 2; k++) {
        var yy = 218 + 36 * k;
        fill(28, yy, 36, 27, 5, P.skel2, vp); bar(70, yy + 5, 66, 6, P.skel, vp); bar(70, yy + 17, 46, 6, P.skel2, vp);
      }
    }

    // Browser agent
    var uneasy = win(t, 3.8, 6.0, 0.2);
    card(166, 143, 92, 44, 12);
    outline(166.5, 143.5, 91, 43, 12, P.alert, uneasy, 1.6);
    face(184, 165, 10, uneasy > 0.5 ? 'uneasy' : 'neutral');
    text('Browser', 199, 169.5, 13, 600, P.ink);

    // the guard: a small ensemble of classifiers that votes on every message to the lead
    card(280, 129, 22, 72, 11);
    for (k = 0; k < 5; k++) {
      var gy = 141 + 12 * k;
      var red = ramp(t, 4.45 + 0.12 * k, 4.55 + 0.12 * k) * (1 - ramp(t, 5.9, 6.2));
      dot(291, gy, 3.8, P.skel);
      if (pass > 0) { if (!dark) dot(291, gy, 4.8, '#0b0b0b', pass); dot(291, gy, 3.8, P.lime, pass); }
      dot(291, gy, 3.8, P.alert, red);
    }
    text('Guard', 291, 221, 13, 600, P.ink, 1, 'center');
    var burst = ramp(t, 5.05, 5.6);
    if (burst > 0 && burst < 1) ring(278, 165, 5 + 16 * eout(burst), P.alert, 1 - burst, 1.5);
    chip('Blocked', 291, 108, 'alert', win(t, 5.1, 6.3, 0.3), 0.85 + 0.15 * eout(ramp(t, 5.1, 5.35)));

    // Lead agent and two more agents with their own tools
    card(314, 139, 112, 52, 12);
    face(334, 165, 12, t > 8.95 ? 'happy' : 'neutral');
    text('Lead agent', 352, 169.5, 13, 600, P.ink);
    card(338, 44, 64, 44, 12); face(357, 66, 10, 'neutral'); envelope(374, 61, 15, 11, P.ink);
    card(338, 242, 64, 44, 12); face(357, 264, 10, 'neutral'); text('</>', 382, 268.5, 12, 600, P.ink, 1, 'center', true);

    pk.forEach(function (q) { packet(q[0], q[1], q[2], q[3]); });
    return { portal: vp };
  }

  /* ------------------------------------------------------------------ 02 Child Safety */
  var SAMPLED = [5, 19, 33], QUERY = 'best budget phone';
  function scene2(t) {
    fill(0, 0, W0, H0, 0, P.bg);
    card(14, 14, 412, 302, 14);
    var k;
    // app bar: logo, search box, avatar
    fill(28, 24, 24, 24, 7, P.ink);
    ctx.beginPath(); ctx.moveTo(37, 30); ctx.lineTo(46, 36); ctx.lineTo(37, 42); ctx.closePath(); ctx.fillStyle = P.paper; al(); ctx.fill();
    fill(118, 23, 206, 26, 13, P.inset); outline(118.5, 23.5, 205, 25, 13, P.border, 1, 1);
    magnifier(132, 34.5, 4.6, P.muted);
    var n = Math.floor(QUERY.length * ramp(t, 7.8, 8.9));
    if (n === 0) text('Search', 146, 40.5, 13, 500, P.muted, 1 - ramp(t, 7.4, 7.6));
    else text(QUERY.slice(0, n), 146, 40.5, 13, 500, P.ink);
    if (t > 7.6 && (t < 8.9 || Math.floor(t * 2.4) % 2 === 0)) {
      var cx = 146 + (n ? textW(QUERY.slice(0, n), 13, 500) : 0) + 1.5;
      line(cx, 29.5, cx, 42.5, P.ink, 1, 1.3);
    }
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
    fill(60, 20, 244, 20, 10, P.inset); outline(60.5, 20.5, 243, 19, 10, P.border, 1, 1);
    magnifier(73, 29, 4.2, P.muted);
    text(QUERIES[qi % QUERIES.length], 86, 34.5, 13, 500, P.ink);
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
    fill(330, 26, 98, 200, 18, P.device);
    fill(334, 30, 90, 192, 14, P.card);
    text('9:41', 345, 45.5, 9, 500, P.ink, 1, 'left', true);
    text('5G', 390, 45.5, 10, 700, P.ink);
    for (k = 0; k < 3; k++) fill(405 + 3 * k, 42 - 2 * k, 2, 3 + 2 * k, 0.6, P.ink);
    ctx.save(); shape(334, 30, 90, 192, 14); ctx.clip();
    fill(340, 52, 78, 13, 6.5, P.inset);
    var Hm = lerp(40, 146, grow) + jit * 0.4;
    fill(340, 70, 78, Hm, 8, P.soft); outline(340.5, 70.5, 77, Hm - 1, 8, P.softLine, 1, 1);
    ctx.save(); shape(340, 70, 78, Hm, 8); ctx.clip();
    sparkle(349, 80, 4, P.ink); bar(357, 77, 40, 6, P.ink, 0.7);
    bar(346, 92, 66, 4, P.skel); bar(346, 100, 60, 4, P.skel); bar(346, 108, 50, 4, P.skel);
    for (k = 0; k < 2; k++) { fill(346 + 34 * k, 124, 30, 34, 4, P.card, sp); fill(349 + 34 * k, 127, 24, 14, 3, P.skel2, sp); bar(349 + 34 * k, 146, 18, 4, P.ink, sp * 0.6); }
    ctx.restore();
    var rm = 70 + Hm + 10;
    for (k = 0; k < 3; k++) { bar(340, rm + 34 * k, 60, 6, P.ink, 0.5); bar(340, rm + 34 * k + 12, 78, 4, P.skel); bar(340, rm + 34 * k + 20, 64, 4, P.skel); }
    ctx.restore();

    // how many searches the study ran
    var ca = ramp(t, 3.9, 4.3), cv = Math.round(1 + 10067 * eout(ramp(t, 4.0, 8.2)));
    text(cv.toLocaleString('en-US'), 379, 266, 22, 800, P.ink, ca, 'center', true);
    text('searches', 379, 286, 13, 500, P.muted, ca, 'center');
    return {};
  }

  /* ------------------------------------------------------------------ 04 Networks and Affordable Access */
  var CELLS = [128, 314];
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
    hiLine(px, py + 15, tx, 138, 1, 2);
    var hp = pulse(t, 4.0, 0.7);
    if (hp > 0) ring(px, py, 18 + 10 * hp, dark ? P.lime : '#0b0b0b', hp * 0.7, 1.5);
    fill(px - 9, py - 15, 18, 30, 4, P.device);
    fill(px - 6.5, py - 12, 13, 22, 2, P.lime);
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
      line: 'Attacks on teams of AI agents, and guards cheap enough to run on every request.' },
    { label: 'Child Safety', name: 'Child Safety and Content Moderation', f: scene2,
      line: 'Finding inappropriate ads on children’s videos, at a cost platforms can afford.' },
    { label: 'Measurement', name: 'Web and Platform Measurement', f: scene3,
      line: 'How often AI Overviews carry ads, and whose space they take: 10,068 searches.' },
    { label: 'Networks', name: 'Networks and Affordable Access', f: scene4,
      line: 'Edge apps that follow you across 5G cells, and images that cost less to send.' }
  ];
  // where each scene's camera zooms in, in that scene's design space (4:3; the next scene fills it)
  var PORTAL = [
    { x: 28, y: 74, w: 108, live: true },   // the video page in the agents' browser shows the next scene all along
    { x: 100, y: 10.5, w: 64 },             // the search box's magnifier
    { x: 373, y: 20, w: 56 },               // the phone's 5G icon
    { x: 282, y: 192, w: 64 }               // the edge server
  ];
  var KEY = [5.8, 7.8, 8.8, 4.7];           // the moment shown as a still (reduced motion)

  var base = 1, dpr = 1;
  function layout() {
    var w = canvas.clientWidth || W0;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var Wd = Math.round(w * dpr), Hd = Math.round(w * H0 / W0 * dpr);
    if (canvas.width !== Wd || canvas.height !== Hd) { canvas.width = Wd; canvas.height = Hd; }
    base = Wd / W0;
  }
  function useCamera(k, tx, ty) { ctx.setTransform(base * k, 0, 0, base * k, base * tx, base * ty); }

  // draw scene L at time tau, zoomed a fraction f of the way into its portal; the next scene sits in the portal at time 0
  function render(L, tau, f, veil) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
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
      var ph = Pt.w * 0.75, rad = lerp(6, 18 / S, f);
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
    if (veil > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = veil; ctx.fillStyle = P.bg; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ state and clock */
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var hoverMQ = window.matchMedia ? window.matchMedia('(hover: hover)') : { matches: false };
  var T = 0, pinned = -1, pinTau = 0, pinLoops = 0, jump = null;
  var hovering = false, onScreen = true, frozen = false, frozenAt = [0, 0];
  var raf = 0, last = null, shownScene = -1;

  function autoView(time) {
    var c = ((time % (4 * SCENE)) + 4 * SCENE) % (4 * SCENE), L = Math.floor(c / SCENE), tau = c - L * SCENE;
    return { L: L, tau: tau, f: tau > D ? eio((tau - D) / Z) : 0, veil: 0, p: tau / SCENE };
  }
  function view() {
    if (frozen) return autoView(frozenAt[0] * SCENE + frozenAt[1]);
    if (reduceMQ.matches) { var s0 = pinned >= 0 ? pinned : 0; return { L: s0, tau: KEY[s0], f: 0, veil: 0, p: 0 }; }
    if (jump) {
      var z = lerp(jump.z0, jump.z1, eio(jump.t / jump.dur)), lv = Math.floor(z + 1e-9);
      return { L: ((lv % 4) + 4) % 4, tau: lv === jump.base ? jump.fromTau : 0, f: Math.max(0, z - lv), veil: 0, p: 0 };
    }
    if (pinned >= 0) {
      var veil = pinLoops > 0 ? Math.max(ramp(pinTau, SCENE - 0.45, SCENE), 1 - ramp(pinTau, 0, 0.35)) : ramp(pinTau, SCENE - 0.45, SCENE);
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
  function updateUI(v) {
    var s = jump ? jump.target : shown(v);
    if (s !== shownScene) {
      var first = shownScene < 0;
      shownScene = s;
      if (first || reduceMQ.matches || frozen) setText(s);
      else {
        [kickerEl, lineEl].forEach(function (el) { if (el) el.classList.add('is-changing'); });
        setTimeout(function () {
          if (shownScene === s) setText(s);
          [kickerEl, lineEl].forEach(function (el) { if (el) el.classList.remove('is-changing'); });
        }, 260);
      }
    }
    var cycling = pinned < 0 && !jump && !reduceMQ.matches, outlineOnly = pinned < 0 && reduceMQ.matches;
    topicBtns.forEach(function (b, i) {
      if ((cycling || outlineOnly) && i === s) {
        b.setAttribute('data-current', '');
        b.style.setProperty('--p', cycling && s === v.L ? v.p.toFixed(3) : '0');
      } else {
        b.removeAttribute('data-current');
        b.style.setProperty('--p', '0');
      }
    });
  }

  function running() { return !reduceMQ.matches && !frozen && onScreen && !document.hidden && !hovering; }
  function schedule() { if (!raf && running()) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    if (!running()) { last = null; return; }
    var dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    if (jump) {
      jump.t += dt;
      if (jump.t >= jump.dur) { pinTau = jump.endTau; pinLoops = 0; jump = null; }
    } else if (pinned >= 0) {
      pinTau += dt;
      if (pinTau >= SCENE) { pinTau -= SCENE; pinLoops++; }
    } else {
      T += dt;
      if (T >= 400 * SCENE) T -= 400 * SCENE;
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
      pinned = i; pinTau = Math.min(v.tau, SCENE - 0.5); pinLoops = 0;
    } else {
      var n = (i - v.L + 4) % 4, z0 = v.L + v.f, z1 = v.L + n;
      jump = { base: v.L, fromTau: v.tau, z0: z0, z1: z1, t: 0, target: i,
               dur: Math.max(0.6, 1.25 + 0.55 * (Math.abs(z1 - z0) - 1)), endTau: n === 0 ? Math.min(v.tau, D) : 0 };
      pinned = i;
    }
    renderButtons(); say('Showing ' + TOPICS[i].name);
    draw(); schedule();
  }
  function release() {
    if (jump) { pinTau = jump.endTau; jump = null; }
    T = pinned * SCENE + Math.min(pinTau, D);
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
  canvas.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && hoverMQ.matches) { hovering = true; last = null; } });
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
  if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); draw(); }).observe(canvas);
  else window.addEventListener('resize', function () { layout(); draw(); });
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
