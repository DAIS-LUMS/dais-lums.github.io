/* Small helpers shared by the Safe Online results pages: bar rows, a tooltip, a table view, tabs,
   a theme hook and the BibTeX copy button. No libraries. Text is always inserted with textContent,
   so nothing in the data is ever treated as HTML. */
(function () {
  'use strict';
  var SO = window.SO = window.SO || {};

  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  SO.make = make;

  /* ---------- numbers ---------- */
  SO.pct = function (v, d) { return v.toFixed(d == null ? 1 : d) + '%'; };
  SO.int = function (v) { return Math.round(v).toLocaleString('en-US'); };

  /* ---------- theme: run a function now and again whenever the visitor switches light/dark ---------- */
  SO.cssVar = function (name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); };
  SO.onTheme = function (fn) {
    fn();
    new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  };

  /* ---------- tooltip ---------- */
  var tip = null;
  function tipEl() {
    if (!tip) {
      tip = make('div', 'so-tip');
      tip.setAttribute('role', 'tooltip');
      tip.appendChild(make('b'));
      tip.appendChild(make('span'));
      document.body.appendChild(tip);
    }
    return tip;
  }
  SO.tip = {
    show: function (x, y, value, label) {
      var t = tipEl();
      t.firstChild.textContent = value;
      t.lastChild.textContent = label || '';
      t.classList.add('on');
      var w = t.offsetWidth, h = t.offsetHeight;
      var left = Math.min(Math.max(8, x + 14), window.innerWidth - w - 8);
      var top = y - h - 12 < 8 ? y + 18 : y - h - 12;
      t.style.left = left + 'px';
      t.style.top = top + 'px';
    },
    hide: function () { if (tip) tip.classList.remove('on'); }
  };
  /* wire the tooltip to a mark: hover with a pointer, or focus with the keyboard */
  SO.attachTip = function (node, value, label) {
    node.addEventListener('pointermove', function (e) { SO.tip.show(e.clientX, e.clientY, value, label); });
    node.addEventListener('pointerleave', SO.tip.hide);
    node.addEventListener('focus', function () {
      var r = node.getBoundingClientRect();
      SO.tip.show(r.left + Math.min(r.width, 240) / 2, r.top, value, label);
    });
    node.addEventListener('blur', SO.tip.hide);
  };

  /* ---------- legend ---------- */
  SO.legend = function (host, items) {
    var box = make('div', 'so-legend');
    items.forEach(function (it) {
      var s = make('span');
      s.appendChild(make('i', it.cls));
      s.appendChild(document.createTextNode(it.label));
      box.appendChild(s);
    });
    host.appendChild(box);
    return box;
  };

  /* ---------- horizontal bars ----------
     rows: [{ label, sub, value, cls, note }]   cls is c1, c2, c3 or cn (a data color, see the stylesheet)
     opts: { max, format, name }                bars are drawn at most 86% of the track so the value fits after them */
  SO.bars = function (host, rows, opts) {
    opts = opts || {};
    var max = opts.max || Math.max.apply(null, rows.map(function (r) { return r.value; }));
    var fmt = opts.format || SO.pct;
    host.textContent = '';
    host.classList.add('so-bars');
    host.setAttribute('role', 'group');
    if (opts.name) host.setAttribute('aria-label', opts.name);
    rows.forEach(function (r) {
      var w = r.value / max * 86;
      var row = make('div', 'so-bar');
      row.tabIndex = 0;
      row.setAttribute('role', 'img');
      row.setAttribute('aria-label', r.label + ': ' + fmt(r.value) + (r.note ? ', ' + r.note : ''));
      var lab = make('div', 'so-bar-label', r.label);
      if (r.sub) lab.appendChild(make('small', null, r.sub));
      var track = make('div', 'so-bar-track');
      var fill = make('div', 'so-bar-fill ' + (r.cls || 'c1'));
      fill.style.width = w + '%';
      var val = make('div', 'so-bar-value', fmt(r.value));
      val.style.left = 'calc(' + w + '% + 8px)';
      track.appendChild(fill);
      track.appendChild(val);
      row.appendChild(lab);
      row.appendChild(track);
      SO.attachTip(row, fmt(r.value), r.label + (r.note ? ' · ' + r.note : ''));
      host.appendChild(row);
    });
  };

  /* ---------- a table view of the same data, folded away until asked for ---------- */
  SO.table = function (host, caption, cols, rows) {
    var d = make('details', 'so-view');
    d.appendChild(make('summary', null, 'View as table'));
    var wrap = make('div', 'so-table-wrap');
    var t = make('table', 'so-table');
    t.appendChild(make('caption', null, caption));
    var thead = make('thead'), hr = make('tr');
    cols.forEach(function (c) { var th = make('th', c.num ? 'num' : '', c.label); th.scope = 'col'; hr.appendChild(th); });
    thead.appendChild(hr); t.appendChild(thead);
    var tb = make('tbody');
    rows.forEach(function (r) {
      var tr = make('tr');
      cols.forEach(function (c) {
        var v = r[c.key];
        tr.appendChild(make('td', c.num ? 'num' : '', c.fmt && v != null ? c.fmt(v) : (v == null ? '' : String(v))));
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb); wrap.appendChild(t); d.appendChild(wrap); host.appendChild(d);
    return d;
  };

  /* ---------- tabs: buttons with data-panel pointing at the id of the panel they show ---------- */
  SO.tabs = function (bar) {
    var btns = Array.prototype.slice.call(bar.querySelectorAll('button'));
    function select(b) {
      btns.forEach(function (x) {
        var on = x === b;
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.dataset.panel);
        if (p) p.hidden = !on;
      });
    }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { select(b); });
      b.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!n) return;
        var next = btns[(i + n + btns.length) % btns.length];
        select(next); next.focus(); e.preventDefault();
      });
    });
    select(btns[0]);
  };

  /* ---------- BibTeX copy button ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.so-copy');
    if (!b) return;
    var pre = document.getElementById(b.dataset.target);
    if (!pre) return;
    var done = function (msg) { b.textContent = msg; setTimeout(function () { b.textContent = 'Copy'; }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(pre.textContent).then(function () { done('Copied'); }, function () { done('Press Ctrl+C'); });
    } else {
      var r = document.createRange(); r.selectNodeContents(pre);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); done('Press Ctrl+C');
    }
  });
})();
