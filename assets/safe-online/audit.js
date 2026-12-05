/* Safe Online: the 30-country audit explorer. A choropleth of four measures plus an arc map of cross-border
   ad flows. Needs charts.js, audit-data.js, and D3 and topojson-client (copies in assets/safe-online/vendor/, loaded on this page only).
   If the map libraries or the world outline fail to load, the panels, the flow list and the table of values still work; only the map is missing.
   Text is always set with textContent, and the panels are plain HTML in the page. */
(function () {
  'use strict';
  var make = SO.make;
  var A = window.SO_AUDIT;
  var countryData = A.countryData;
  var customCoords = A.customCoords;
  var nameAliases = A.nameAliases;
  var flows = A.flows.filter(function (f) { return f.count >= 10; });   // the map only shows corridors with 10+ ads
  var hasMap = typeof d3 !== 'undefined' && typeof topojson !== 'undefined' && !!window.fetch;
  var TOPO_URL = '../assets/safe-online/vendor/countries-110m.json';   // relative to safe-online/audit.html
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* one single-hue ramp per measure: light to dark on the light theme, dark to light on the dark theme */
  var METRICS = {
    inapp:  { label: 'Inappropriate ads',              max: 80,  light: ['#fdeadd', '#f47230', '#7a2a05'], dark: ['#3b2519', '#e76624', '#ffc9a8'] },
    child:  { label: 'Child-directed ads',             max: 25,  light: ['#d9f5ee', '#00b894', '#00513f'], dark: ['#0f3a31', '#00a888', '#9af0dc'] },
    unver:  { label: 'Ads by unverified advertisers',  max: 40,  light: ['#dce9fb', '#257de0', '#0b3a78'], dark: ['#15304f', '#338ced', '#b5d6fb'] },
    native: { label: 'Ads by native advertisers',      max: 100, light: ['#e6e0f8', '#7b5cd6', '#2f1d6e'], dark: ['#2b2350', '#8f74e3', '#d5c8fa'] }
  };
  var NOTE_BASE = 'Gray countries were not analyzed in this study.';
  var NOTE_FLOWS = 'Each arc runs from the advertiser\'s country (the plain dot) to the viewer\'s country (the orange dot). Arcs grow wider and darker with the number of ads. Only corridors with 10 or more ads are shown.';

  var state = { metric: 'inapp', origin: 'all', target: 'all', ready: false, features: [], projection: null, pins: [] };
  var el = {
    buttons: document.getElementById('metric-buttons'),
    panels: document.querySelectorAll('#info-panel [data-panel]'),
    scale: document.getElementById('map-scale'),
    scaleBar: document.getElementById('scale-bar'),
    scaleMin: document.getElementById('scale-min'),
    scaleMax: document.getElementById('scale-max'),
    note: document.getElementById('map-note'),
    fail: document.getElementById('map-fail'),
    list: document.getElementById('flow-list'),
    detail: document.getElementById('flow-detail'),
    origin: document.getElementById('flow-origin'),
    target: document.getElementById('flow-target'),
    svgNode: document.getElementById('dashboard-map')
  };

  function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
  function stops(m) { return METRICS[m][isDark() ? 'dark' : 'light']; }
  function colorScale(m) {
    return d3.scaleSequential(d3.piecewise(d3.interpolateLab, stops(m))).domain([0, METRICS[m].max]).clamp(true);
  }
  function pct(v) { return v.toFixed(1) + '%'; }
  function pinNote() {
    var n = state.pins.length, names = state.pins.join(n === 2 ? ' and ' : ', ');
    return 'Small circles mark ' + names + ', ' + (n === 1 ? 'which is' : 'which are') + ' too small to show at this scale.';
  }
  function resolve(feature) { var n = feature.properties.name; return nameAliases[n] || n; }
  function arcWidth(count) { return Math.max(1.5, Math.min(5, Math.log2(count))); }

  /* each origin's total over the corridors that are shown, so a percentage does not change with the filters */
  var totals = {};
  flows.forEach(function (f) { totals[f.source] = (totals[f.source] || 0) + f.count; });
  function share(f) { return f.count / totals[f.source] * 100; }

  /* ---------- the filters ---------- */
  function fillSelect(select, values) {
    values.forEach(function (v) { select.appendChild(new Option(v, v)); });
  }
  fillSelect(el.origin, Array.from(new Set(flows.map(function (f) { return f.source; }))).sort());
  fillSelect(el.target, Array.from(new Set(flows.map(function (f) { return f.target; }))).sort());
  function onFilter() {
    state.origin = el.origin.value; state.target = el.target.value;
    clearHighlight();
    renderFlows();
    renderFlowList();
  }
  el.origin.addEventListener('change', onFilter);
  el.target.addEventListener('change', onFilter);
  function visibleFlows() {
    return flows.filter(function (f) {
      return (state.origin === 'all' || f.source === state.origin) && (state.target === 'all' || f.target === state.target);
    });
  }

  /* ---------- the detail card for one corridor ---------- */
  function defaultDetail() {
    el.detail.textContent = '';
    el.detail.appendChild(make('p', 'so-map-note', 'Hover or tap an arc, or move through the list below the map, to see a corridor in detail.'));
  }
  function showFlow(f) {
    el.detail.textContent = '';
    el.detail.appendChild(make('h4', null, f.source + ' → ' + f.target));
    el.detail.appendChild(make('p', 'stat', pct(share(f))));
    el.detail.appendChild(make('p', null, 'of the ads from ' + f.source + ' in corridors with 10 or more ads'));
    var p = make('p'); p.appendChild(make('strong', null, String(f.count))); p.appendChild(document.createTextNode(' ad occurrences in this corridor'));
    el.detail.appendChild(p);
  }
  defaultDetail();

  /* ---------- the map ---------- */
  var svg, gMap, gPins, gArcs;

  function paintMap() {
    if (!state.ready) return;
    var m = state.metric, scale = m === 'flows' ? null : colorScale(m);
    gMap.selectAll('.country').each(function (d) {
      var nm = resolve(d), dt = countryData[nm];
      this.style.fill = (scale && dt) ? scale(dt[m]) : 'var(--map-empty)';
      if (dt) {
        if (scale) {
          this.setAttribute('tabindex', '0');
          this.setAttribute('role', 'img');
          this.setAttribute('aria-label', nm + ', COSI Quartile ' + dt.cosi + ': ' + METRICS[m].label + ' ' + pct(dt[m]));
        } else {
          this.setAttribute('tabindex', '-1');
          this.removeAttribute('role');
          this.removeAttribute('aria-label');
        }
      }
    });
    gPins.selectAll('.pin').each(function (nm) {
      var dt = countryData[nm];
      this.style.display = scale ? '' : 'none';
      if (!scale) return;
      this.style.fill = scale(dt[m]);
      this.setAttribute('aria-label', nm + ', COSI Quartile ' + dt.cosi + ': ' + METRICS[m].label + ' ' + pct(dt[m]));
    });
  }

  function bindMark(node, nm) {
    var dt = countryData[nm];
    function text() {
      if (state.metric === 'flows') return null;
      return dt ? { v: pct(dt[state.metric]), l: nm + ' · COSI Quartile ' + dt.cosi } : { v: 'Not analyzed', l: nm };
    }
    node.addEventListener('pointermove', function (e) {
      var t = text(); if (t) SO.tip.show(e.clientX, e.clientY, t.v, t.l);
      if (t && dt) node.classList.add('hot');
    });
    node.addEventListener('pointerleave', function () { SO.tip.hide(); node.classList.remove('hot'); });
    if (dt) {
      node.addEventListener('focus', function () {
        var t = text(); if (!t) return;
        var r = node.getBoundingClientRect();
        SO.tip.show(r.left + r.width / 2, r.top, t.v, t.l);
        node.classList.add('hot');
      });
      node.addEventListener('blur', function () { SO.tip.hide(); node.classList.remove('hot'); });
    }
  }

  function arcColor(count) {
    var s = d3.scaleSequential(d3.piecewise(d3.interpolateLab, stops('inapp'))).domain([-26, 60]).clamp(true);   // starts past the palest tint so thin arcs stay visible
    return s(count);
  }

  function renderFlows(still) {
    if (!state.ready) return;
    gArcs.selectAll('*').remove();
    if (state.metric !== 'flows') return;
    visibleFlows().forEach(function (f) {
      var s = customCoords[f.source], t = customCoords[f.target];
      if (!s || !t) return;
      var ps = state.projection(s), pt = state.projection(t);
      var dx = pt[0] - ps[0], dy = pt[1] - ps[1], dr = Math.sqrt(dx * dx + dy * dy) * 1.5;
      var line = gArcs.append('path').datum(f).attr('class', 'flow-line')
        .attr('d', 'M' + ps[0] + ',' + ps[1] + ' A' + dr + ',' + dr + ' 0 0,1 ' + pt[0] + ',' + pt[1])
        .style('stroke', arcColor(f.count)).style('stroke-width', arcWidth(f.count));
      line.on('pointerenter', function (e, d) { highlight(d); }).on('pointerleave', clearHighlight);
      if (!reduceMotion && !still) {
        var len = line.node().getTotalLength();
        line.attr('stroke-dasharray', len + ' ' + len).attr('stroke-dashoffset', len)
          .transition().duration(900).attr('stroke-dashoffset', 0)
          .on('end', function () { line.attr('stroke-dasharray', null).attr('stroke-dashoffset', null); });
      }
      gArcs.append('circle').attr('class', 'flow-src').attr('cx', ps[0]).attr('cy', ps[1]).attr('r', 3.5);
      gArcs.append('circle').attr('class', 'flow-dest').attr('cx', pt[0]).attr('cy', pt[1]).attr('r', 4.5);
    });
  }

  function highlight(f) {
    if (state.ready) {
      gMap.selectAll('.country').each(function (d) {
        var nm = resolve(d), on = nm === f.source || nm === f.target;
        this.classList.toggle('hot', on); this.classList.toggle('dim', !on);
      });
      gArcs.selectAll('.flow-line').each(function (d) {
        this.style.strokeWidth = d === f ? 6 : arcWidth(d.count);
        this.style.opacity = d === f ? 1 : 0.2;
      });
    }
    showFlow(f);
  }
  function clearHighlight() {
    if (state.ready) {
      gMap.selectAll('.country').each(function () { this.classList.remove('hot'); this.classList.remove('dim'); });
      gArcs.selectAll('.flow-line').each(function (d) { this.style.strokeWidth = arcWidth(d.count); this.style.opacity = ''; });
    }
    defaultDetail();
  }

  /* ---------- the list of corridors: the same arcs, reachable from the keyboard ---------- */
  function renderFlowList() {
    el.list.textContent = '';
    if (state.metric !== 'flows') { el.list.hidden = true; return; }
    el.list.hidden = false;
    var rows = visibleFlows().slice().sort(function (a, b) { return b.count - a.count; });
    var wrap = make('div', 'so-table-wrap');
    var t = make('table', 'so-table');
    t.appendChild(make('caption', null, 'Cross-border corridors with 10 or more inappropriate ads (' + rows.length + ' shown). Shares are taken over the corridors shown. Move through the rows to highlight a corridor on the map.'));
    var hr = make('tr');
    [['From', false], ['To', false], ['Ads', true], ['Share of origin\'s ads', true]].forEach(function (c) {
      var th = make('th', c[1] ? 'num' : '', c[0]); th.scope = 'col'; hr.appendChild(th);
    });
    var thead = make('thead'); thead.appendChild(hr); t.appendChild(thead);
    var tb = make('tbody');
    rows.forEach(function (f) {
      var tr = make('tr'); tr.tabIndex = 0;
      tr.appendChild(make('td', null, f.source));
      tr.appendChild(make('td', null, f.target));
      tr.appendChild(make('td', 'num', String(f.count)));
      tr.appendChild(make('td', 'num', pct(share(f))));
      tr.addEventListener('pointerenter', function () { highlight(f); });
      tr.addEventListener('pointerleave', clearHighlight);
      tr.addEventListener('focus', function () { highlight(f); });
      tr.addEventListener('blur', clearHighlight);
      tb.appendChild(tr);
    });
    t.appendChild(tb); wrap.appendChild(t); el.list.appendChild(wrap);
  }

  /* ---------- switching the measure ---------- */
  function setMetric(m) {
    state.metric = m;
    Array.prototype.forEach.call(el.buttons.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.metric === m ? 'true' : 'false');
    });
    Array.prototype.forEach.call(el.panels, function (p) { p.hidden = p.dataset.panel !== m; });
    var flowsMode = m === 'flows';
    el.scale.hidden = flowsMode;
    el.note.textContent = flowsMode ? NOTE_FLOWS : NOTE_BASE + (state.pins.length ? ' ' + pinNote() : '');
    if (!flowsMode) {
      el.scaleMin.textContent = '0%';
      el.scaleMax.textContent = METRICS[m].max + '%';
      el.scaleBar.style.background = 'linear-gradient(to right, ' + stops(m).join(', ') + ')';
    }
    clearHighlight();
    paintMap();
    renderFlows();
    renderFlowList();
  }
  el.buttons.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b && b.dataset.metric) setMetric(b.dataset.metric);
  });

  /* ---------- every value, as a table ---------- */
  (function () {
    var names = Object.keys(countryData).sort(function (a, b) {
      return countryData[a].cosi.localeCompare(countryData[b].cosi) || a.localeCompare(b);
    });
    var rows = names.map(function (n) {
      var d = countryData[n];
      return { name: n, cosi: d.cosi, inapp: d.inapp, child: d.child, unver: d.unver, native: d.native };
    });
    var p = function (key, label) { return { key: key, label: label, num: true, fmt: pct }; };
    SO.table(document.getElementById('country-table-host'), 'All 30 countries, grouped by COSI quartile (A is the strongest protection, D the weakest)',
      [{ key: 'name', label: 'Country' }, { key: 'cosi', label: 'COSI quartile' },
       p('inapp', 'Inappropriate ads'), p('child', 'Child-directed ads'), p('unver', 'By unverified advertisers'), p('native', 'By native advertisers')], rows);
  })();

  setMetric('inapp');

  /* ---------- load the world map ---------- */
  function showFail() { el.fail.hidden = false; el.svgNode.style.display = 'none'; }
  if (!hasMap) { showFail(); return; }

  svg = d3.select(el.svgNode);
  gMap = svg.append('g');
  gPins = svg.append('g');
  gArcs = svg.append('g').attr('aria-hidden', 'true');

  fetch(TOPO_URL)
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (topo) {
      var all = topojson.feature(topo, topo.objects.countries).features;
      state.features = all.filter(function (f) { return f.properties.name !== 'Antarctica'; });
      var collection = { type: 'FeatureCollection', features: state.features };
      var W = 800;
      state.projection = d3.geoNaturalEarth1().fitWidth(W, collection);
      var path = d3.geoPath(state.projection);
      var H = Math.ceil(path.bounds(collection)[1][1]) + 2;
      svg.attr('viewBox', '0 0 ' + W + ' ' + H);
      gMap.selectAll('path').data(state.features).enter().append('path')
        .attr('class', 'country').attr('d', path)
        .each(function (d) { bindMark(this, resolve(d)); });
      /* analyzed countries too small for this map get a pin at their known position */
      var drawn = {}; state.features.forEach(function (f) { drawn[resolve(f)] = true; });
      state.pins = Object.keys(countryData).filter(function (n) { return !drawn[n] && customCoords[n]; });
      state.pins.forEach(function (n) {
        var pos = state.projection(customCoords[n]);
        var c = gPins.append('circle').datum(n).attr('class', 'pin').attr('cx', pos[0]).attr('cy', pos[1]).attr('r', 4.5)
          .attr('tabindex', 0).attr('role', 'img');
        bindMark(c.node(), n);
      });
      state.ready = true;
      setMetric(state.metric);
    })
    .catch(function (err) { console.error('Map could not load:', err); showFail(); });

  /* repaint when the visitor switches between light and dark */
  SO.onTheme(function () {
    if (!state.ready) return;
    el.scaleBar.style.background = state.metric === 'flows' ? '' : 'linear-gradient(to right, ' + stops(state.metric).join(', ') + ')';
    paintMap();
    renderFlows(true);
  });
})();
