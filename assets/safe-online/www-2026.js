/* Safe Online: the WWW 2026 results page. Draws the category and cost bars, the accuracy-against-cost
   scatter (plain SVG, no library), the combination table and the per-language confidence intervals from the
   numbers below (taken from the paper's tables). Needs charts.js. Nothing is animated. */
(function () {
  'use strict';
  var make = SO.make;
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }

  var inappCats = [
          {cat:'Health & Beauty',       pct:25.4},
          {cat:'Intimacy / Romance',    pct:20.2},
          {cat:'Scariness / Violence',  pct:15.1},
          {cat:'Drugs / Alcohol',       pct:12.8},
          {cat:'Unsuitable Media',      pct:8.0},
          {cat:'Display of Weapons',    pct:5.9},
      ];
  var combos = [
      {name:'Uniform Sampling + English Transcriptions', acc:0.860, f1:0.862, tokens:1400, tier:'low'},
      {name:'Metadata + Native Transcriptions', acc:0.872, f1:0.874, tokens:994, tier:'low'},
      {name:'Metadata + Audio', acc:0.869, f1:0.871, tokens:5348, tier:'high'},
      {name:'DAVSP + English Transcriptions', acc:0.868, f1:0.870, tokens:1167, tier:'low'},
      {name:'Metadata + English Transcriptions', acc:0.876, f1:0.877, tokens:994, tier:'low'},
      {name:'Uniform Sampling + Audio', acc:0.879, f1:0.880, tokens:5216, tier:'high'},
      {name:'DAVSP + Audio', acc:0.882, f1:0.884, tokens:5216, tier:'med'},
      {name:'DAVSP + Metadata + English Transcriptions ★', acc:0.885, f1:0.886, tokens:1630, tier:'low', proposed:true},
      {name:'Metadata + Audio + Video', acc:0.887, f1:0.888, tokens:43533, tier:'high'},
      {name:'DAVSP + Audio + Metadata', acc:0.890, f1:0.891, tokens:6348, tier:'med'},
  ];
  var pareto = [
          {name:'Native Transcription',              tokens:431,   f1:0.810, acc:0.809, type:'single', notes:'Lowest performance. Struggles with low-resource languages where Gemini has limited competence. 186 FPs, 207 FNs.'},
          {name:'English Transcription',             tokens:431,   f1:0.845, acc:0.845, type:'single', notes:'4pp improvement from translation. Same token cost as native. 165 FPs, 189 FNs. Misses visual violations.'},
          {name:'Metadata only',                     tokens:563,   f1:0.850, acc:0.850, type:'single', notes:'Strong standalone. Fails when metadata does not match actual content (e.g., vague titles). 171 FPs, 175 FNs.'},
          {name:'Audio only',                        tokens:4785,  f1:0.862, acc:0.861, type:'single', notes:'High cost due to 32 tokens/sec audio. 4785 avg tokens. Over-flags romantic lyrics, misses visually-subtle violations.'},
          {name:'Full Video (audio incl.)',           tokens:38185, f1:0.896, acc:0.895, type:'single', notes:'Highest accuracy. But costs 38,185 tokens per average ad, prohibitive at platform scale.'},
          {name:'Uniform Sampling + Eng. Transcr.',  tokens:1400,  f1:0.862, acc:0.860, type:'combo', notes:'Visual baseline: 6 equidistant frames in 3×2 grid. Reduces FNs to 72. Over-generates 247 FPs from health/beauty ads.'},
          {name:'Metadata + Native Transcr.',        tokens:994,   f1:0.874, acc:0.872, type:'combo', notes:'Good low-cost combination. Metadata compensates for transcription gaps and vice versa.'},
          {name:'Metadata + Audio',                  tokens:5348,  f1:0.871, acc:0.869, type:'combo', notes:'Audio adds cost with only moderate improvement. Metadata + Eng. Transcr. is more efficient.'},
          {name:'DAVSP + Eng. Transcr.',             tokens:1167,  f1:0.870, acc:0.868, type:'davsp', notes:'DAVSP outperforms uniform sampling in FN reduction (68 vs 72) and FPs (232 vs 247). Scene-aware sampling captures temporal violations.'},
          {name:'Metadata + Eng. Transcr.',          tokens:994,   f1:0.877, acc:0.876, type:'combo', notes:'56.3% of transcription misclassifications corrected by adding metadata. 44.1% of metadata errors corrected by transcriptions.'},
          {name:'Uniform Sampling + Audio',          tokens:5216,  f1:0.880, acc:0.879, type:'combo', notes:'Audio + frames improves over either alone but at high cost. DAVSP variants are more efficient.'},
          {name:'DAVSP + Audio',                     tokens:5216,  f1:0.884, acc:0.882, type:'davsp', notes:'Scene-aware sampling with audio. Strong performance. DAVSP selects content-rich scene transitions.'},
          {name:'DAVSP + Metadata + Eng. Transcr.', tokens:1630,  f1:0.886, acc:0.885, type:'proposed', notes:'Our proposed pipeline. 40% of prior misclassifications corrected by adding metadata to DAVSP. F1 within 1pp of full video at 21.4× lower cost. 0.89 F1 on Gemini overall.'},
          {name:'Metadata + Audio + Video',          tokens:43533, f1:0.888, acc:0.887, type:'combo', notes:'Very close to full video. Extremely high cost from video + audio combined. Not practical at scale.'},
          {name:'DAVSP + Audio + Metadata',          tokens:6348,  f1:0.891, acc:0.890, type:'davsp', notes:'Highest combination F1. Moderate cost. DAVSP + Audio + Metadata captures complementary failure patterns from all three modalities.'},
      ];
  var langs = [
      {lang:'Urdu',     f1:0.934, lo:0.868, hi:0.983, n:66},
      {lang:'Swedish',  f1:0.898, lo:0.852, hi:0.938, n:181},
      {lang:'Spanish',  f1:0.892, lo:0.828, hi:0.946, n:105},
      {lang:'English',  f1:0.888, lo:0.868, hi:0.908, n:967},
      {lang:'German',   f1:0.880, lo:0.798, hi:0.955, n:66},
      {lang:'French',   f1:0.875, lo:0.832, hi:0.918, n:237},
      {lang:'Tamil',    f1:0.876, lo:0.739, hi:1.000, n:18},
      {lang:'Arabic',   f1:0.836, lo:0.752, hi:0.912, n:83},
      {lang:'Telugu',   f1:0.912, lo:0.727, hi:1.000, n:13},
      {lang:'Japanese', f1:0.792, lo:0.560, hi:1.000, n:14},
      {lang:'Turkish',  f1:1.000, lo:1.000, hi:1.000, n:12},
  ];

  /* ---------- dataset: top inappropriate categories ---------- */
  SO.bars(document.getElementById('bars-cats'),
    inappCats.map(function (d) { return { label: d.cat, value: d.pct, cls: 'c1' }; }),
    { max: 35, format: function (v) { return v.toFixed(1) + '%'; }, name: 'Share of inappropriate ads by violation type' });

  /* ---------- methodology: full video against DAVSP ---------- */
  var compare = [{ cls: 'c1', label: 'Full video (baseline)' }, { cls: 'c2', label: 'DAVSP (proposed)' }];
  SO.legend(document.getElementById('legend-compare-a'), compare);
  SO.legend(document.getElementById('legend-compare-b'), compare);
  SO.bars(document.getElementById('bars-tokens'), [
    { label: 'Full video', sub: 'baseline', value: 38185, cls: 'c1', note: '$0.01435 per ad with Gemini' },
    { label: 'DAVSP', sub: 'proposed', value: 1236, cls: 'c2', note: '$0.000669 per ad with Gemini' }
  ], { max: 50000, format: SO.int, name: 'Tokens per average ad' });
  SO.bars(document.getElementById('bars-size'), [
    { label: 'Full video', sub: 'baseline', value: 1.42, cls: 'c1' },
    { label: 'DAVSP', sub: 'proposed', value: 0.5, cls: 'c2' }
  ], { max: 1.9, format: function (v) { return v.toFixed(2) + ' MB'; }, name: 'File size per ad in megabytes' });

  /* ---------- Table 4: every combination ---------- */
  (function () {
    var tb = document.querySelector('#combo-table tbody');
    combos.forEach(function (d) {
      var tr = make('tr', d.proposed ? 'highlight' : '');
      var first = make('td');
      first.appendChild(make('strong', null, d.name.replace(/\s*★$/, '')));
      if (d.proposed) { first.appendChild(make('br')); first.appendChild(make('small', null, 'Proposed pipeline')); }
      tr.appendChild(first);
      tr.appendChild(make('td', 'num', d.acc.toFixed(3)));
      tr.appendChild(make('td', 'num', d.f1.toFixed(3)));
      tr.appendChild(make('td', 'num', '~' + SO.int(d.tokens)));
      tb.appendChild(tr);
    });
  })();

  /* ---------- the Pareto scatter ---------- */
  var TYPES = {
    single:   { cls: 'cn', label: 'Single modality',   shape: 'circle' },
    combo:    { cls: 'c1', label: 'Combination',       shape: 'square' },
    davsp:    { cls: 'c3', label: 'DAVSP variant',     shape: 'diamond' },
    proposed: { cls: 'c2', label: 'Proposed pipeline', shape: 'triangle' }
  };
  function mark(type, cx, cy, r) {
    var s = TYPES[type], el;
    if (s.shape === 'circle') el = svgEl('circle', { cx: cx, cy: cy, r: r });
    else if (s.shape === 'square') el = svgEl('rect', { x: cx - r * 0.9, y: cy - r * 0.9, width: r * 1.8, height: r * 1.8 });
    else if (s.shape === 'diamond') el = svgEl('path', { d: 'M' + cx + ' ' + (cy - r * 1.25) + 'L' + (cx + r * 1.25) + ' ' + cy + 'L' + cx + ' ' + (cy + r * 1.25) + 'L' + (cx - r * 1.25) + ' ' + cy + 'Z' });
    else el = svgEl('path', { d: 'M' + cx + ' ' + (cy - r * 1.3) + 'L' + (cx + r * 1.2) + ' ' + (cy + r) + 'L' + (cx - r * 1.2) + ' ' + (cy + r) + 'Z' });
    el.setAttribute('class', 'mark ' + s.cls);
    return el;
  }

  /* the frontier, worked out from the points: walk from cheap to costly and keep every point that beats the best F1 so far */
  var frontier = (function () {
    var sorted = pareto.slice().sort(function (a, b) { return a.tokens - b.tokens || b.f1 - a.f1; });
    var best = -1, out = [];
    sorted.forEach(function (p) { if (p.f1 > best) { out.push(p); best = p.f1; } });
    return out;
  })();
  function onFrontier(p) { return frontier.indexOf(p) !== -1; }

  /* legend with a glyph per shape, plus the frontier line */
  (function () {
    var box = make('div', 'so-legend');
    Object.keys(TYPES).forEach(function (k) {
      var s = make('span');
      var g = svgEl('svg', { 'class': 'so-glyph', width: 16, height: 16, viewBox: '0 0 16 16', 'aria-hidden': 'true' });
      g.appendChild(mark(k, 8, 8, 5));
      s.appendChild(g);
      s.appendChild(document.createTextNode(TYPES[k].label));
      box.appendChild(s);
    });
    var f = make('span');
    var g = svgEl('svg', { 'class': 'so-glyph', width: 22, height: 16, viewBox: '0 0 22 16', 'aria-hidden': 'true' });
    g.appendChild(svgEl('line', { x1: 1, y1: 8, x2: 21, y2: 8, 'class': 'so-frontier' }));
    f.appendChild(g);
    f.appendChild(document.createTextNode('Pareto frontier'));
    box.appendChild(f);
    document.getElementById('legend-pareto').appendChild(box);
  })();

  var LABELS = {
    'Native Transcription':             { text: 'Native transcription', dx: 11, dy: 4, anchor: 'start' },
    'Full Video (audio incl.)':         { text: 'Full video', dx: -11, dy: -9, anchor: 'end' },
    'DAVSP + Metadata + Eng. Transcr.': { text: 'Proposed', dx: 12, dy: 19, anchor: 'start', narrow: { dx: -12, dy: -9, anchor: 'end' } },
    'DAVSP + Audio + Metadata':         { text: 'DAVSP + Audio + Metadata', dx: 10, dy: 19, anchor: 'start', wideOnly: true }
  };

  var host = document.getElementById('pareto');
  var detail = document.getElementById('pareto-detail');
  var selected = pareto.filter(function (p) { return p.type === 'proposed'; })[0] || pareto[0];
  var drawnWidth = 0;

  function showDetail(p) {
    detail.textContent = '';
    detail.appendChild(make('h4', null, p.name));
    detail.appendChild(make('p', null, TYPES[p.type].label + (onFrontier(p) ? ', on the Pareto frontier' : ', not on the frontier')));
    var dl = make('dl');
    [['F1 score', p.f1.toFixed(3)], ['Accuracy', p.acc.toFixed(3)], ['Tokens per ad', SO.int(p.tokens)]].forEach(function (kv) {
      var d = make('div');
      d.appendChild(make('dt', null, kv[0]));
      d.appendChild(make('dd', null, kv[1]));
      dl.appendChild(d);
    });
    detail.appendChild(dl);
    detail.appendChild(make('p', null, p.notes));
  }

  function select(p) {
    selected = p;
    showDetail(p);
    Array.prototype.forEach.call(host.querySelectorAll('.pt'), function (g) {
      g.classList.toggle('on', g.getAttribute('data-name') === p.name);
      g.setAttribute('aria-pressed', g.getAttribute('data-name') === p.name ? 'true' : 'false');
    });
  }

  function draw() {
    var W = Math.max(300, Math.round(host.clientWidth || 640));
    drawnWidth = W;
    var H = W < 480 ? 340 : 400;
    var m = { top: 26, right: W < 480 ? 14 : 26, bottom: 48, left: 50 };
    var iw = W - m.left - m.right, ih = H - m.top - m.bottom;
    var x0 = 300, x1 = 60000, y0 = 0.80, y1 = 0.91;
    function X(t) { return m.left + (Math.log(t) - Math.log(x0)) / (Math.log(x1) - Math.log(x0)) * iw; }
    function Y(f) { return m.top + (1 - (f - y0) / (y1 - y0)) * ih; }

    host.textContent = '';
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'group', 'aria-label': 'F1 score against tokens per ad for 15 pipeline configurations' });

    [0.80, 0.82, 0.84, 0.86, 0.88, 0.90].forEach(function (f) {
      svg.appendChild(svgEl('line', { x1: m.left, x2: W - m.right, y1: Y(f), y2: Y(f), 'class': 'grid' }));
      var t = svgEl('text', { x: m.left - 8, y: Y(f) + 4, 'text-anchor': 'end' }); t.textContent = f.toFixed(2); svg.appendChild(t);
    });
    [[500, '500'], [1000, '1K'], [2000, '2K'], [5000, '5K'], [10000, '10K'], [20000, '20K'], [50000, '50K']].forEach(function (tk) {
      svg.appendChild(svgEl('line', { x1: X(tk[0]), x2: X(tk[0]), y1: m.top, y2: m.top + ih, 'class': 'grid' }));
      var t = svgEl('text', { x: X(tk[0]), y: m.top + ih + 18, 'text-anchor': 'middle' }); t.textContent = tk[1]; svg.appendChild(t);
    });
    svg.appendChild(svgEl('line', { x1: m.left, x2: W - m.right, y1: m.top + ih, y2: m.top + ih, 'class': 'axis' }));
    var yt = svgEl('text', { x: 0, y: 12, 'text-anchor': 'start' }); yt.textContent = 'F1 score'; svg.appendChild(yt);
    var xt = svgEl('text', { x: m.left + iw / 2, y: H - 6, 'text-anchor': 'middle' }); xt.textContent = 'Tokens per ad (log scale)'; svg.appendChild(xt);

    svg.appendChild(svgEl('polyline', {
      points: frontier.map(function (p) { return X(p.tokens).toFixed(1) + ',' + Y(p.f1).toFixed(1); }).join(' '),
      'class': 'so-frontier'
    }));

    /* the proposed point is drawn last so nothing covers it */
    pareto.slice().sort(function (a, b) { return (a.type === 'proposed') - (b.type === 'proposed'); }).forEach(function (p) {
      var cx = X(p.tokens), cy = Y(p.f1);
      var g = svgEl('g', {
        'class': 'pt', tabindex: 0, role: 'button', 'data-name': p.name,
        'aria-label': p.name + ': F1 ' + p.f1.toFixed(3) + ', ' + SO.int(p.tokens) + ' tokens per ad'
      });
      g.appendChild(svgEl('circle', { cx: cx, cy: cy, r: 15, 'class': 'hit' }));
      g.appendChild(mark(p.type, cx, cy, p.type === 'proposed' ? 7 : 5.5));
      var lab = LABELS[p.name];
      if (lab && W < 480 && lab.narrow) lab = lab.narrow;                  // a label can sit somewhere else on a phone
      if (lab && !(LABELS[p.name].wideOnly && W < 480)) {
        var t = svgEl('text', { x: cx + lab.dx, y: cy + lab.dy, 'text-anchor': lab.anchor, 'class': 'lbl' });
        t.textContent = LABELS[p.name].text; g.appendChild(t);
      }
      g.addEventListener('click', function () { select(p); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p); }
      });
      SO.attachTip(g, 'F1 ' + p.f1.toFixed(3), p.name + ' · ' + SO.int(p.tokens) + ' tokens');
      svg.appendChild(g);
    });
    host.appendChild(svg);
    select(selected);
  }
  draw();
  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      var w = Math.round(host.clientWidth || 0);
      if (w && Math.abs(w - drawnWidth) > 8) draw();
    }).observe(host);
  }

  /* ---------- languages: F1 with a 95% interval on a shared 0.5 to 1.0 scale ---------- */
  (function () {
    var rows = langs.slice().sort(function (a, b) { return b.f1 - a.f1; });
    var chart = document.getElementById('lang-chart');
    var pos = function (v) { return (v - 0.5) / 0.5 * 80; };           // percent along the track; 1.0 sits at 80% so labels fit
    var ticks = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
    chart.textContent = '';
    chart.classList.add('so-bars');
    chart.setAttribute('role', 'group');
    chart.setAttribute('aria-label', 'F1 score by language with 95 percent confidence intervals');

    var axis = make('div', 'so-axis');
    axis.appendChild(make('div'));
    var at = make('div', 'so-axis-track');
    ticks.forEach(function (v) { var s = make('span', null, v.toFixed(1)); s.style.left = pos(v) + '%'; at.appendChild(s); });
    axis.appendChild(at);
    chart.appendChild(axis);

    rows.forEach(function (d) {
      var f = function (v) { return v.toFixed(3); };
      var row = make('div', 'so-bar');
      row.tabIndex = 0;
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', d.lang + ', n = ' + d.n + ': F1 ' + f(d.f1) + ', 95% interval ' + f(d.lo) + ' to ' + f(d.hi));
      var lab = make('div', 'so-bar-label', d.lang);
      lab.appendChild(make('small', null, 'n = ' + d.n));
      var track = make('div', 'so-bar-track');
      ticks.forEach(function (v) { var t = make('i', 'so-tick'); t.style.left = pos(v) + '%'; track.appendChild(t); });
      var ci = make('div', 'so-ci');
      ci.style.left = pos(d.lo) + '%';
      ci.style.width = (pos(d.hi) - pos(d.lo)) + '%';
      var dot = make('div', 'so-dot');
      dot.style.left = pos(d.f1) + '%';
      var val = make('div', 'so-bar-value', f(d.f1));
      val.style.left = 'calc(' + pos(d.hi) + '% + 12px)';
      track.appendChild(ci); track.appendChild(dot); track.appendChild(val);
      row.appendChild(lab); row.appendChild(track);
      SO.attachTip(row, 'F1 ' + f(d.f1), d.lang + ' · 95% interval ' + f(d.lo) + ' to ' + f(d.hi) + ' · n = ' + d.n);
      chart.appendChild(row);
    });

    var fmt3 = function (v) { return v.toFixed(3); };
    SO.table(chart.parentNode, 'F1 score by language, with 95% bootstrap confidence intervals',
      [{ key: 'lang', label: 'Language' }, { key: 'n', label: 'Samples (n)', num: true },
       { key: 'f1', label: 'F1 score', num: true, fmt: fmt3 }, { key: 'lo', label: 'Interval low', num: true, fmt: fmt3 },
       { key: 'hi', label: 'Interval high', num: true, fmt: fmt3 }], rows);
  })();

  /* ---------- cost per ad ---------- */
  SO.bars(document.getElementById('bars-cost'), [
    { label: 'Gemini 2.5 Flash', value: 0.000669, cls: 'c1' },
    { label: 'GPT-4o', value: 0.009383, cls: 'c1' },
    { label: 'Claude Sonnet 4', value: 0.016656, cls: 'c1' }
  ], { max: 0.025, format: function (v) { return '$' + v.toFixed(6); }, name: 'Cost per ad in US dollars' });
})();
