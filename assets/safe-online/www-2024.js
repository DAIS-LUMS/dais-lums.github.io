/* Safe Online: the WWW 2024 results page. Draws the country charts, the duration chart, the labeling
   comparison and the ad-theme charts from the numbers below (taken from the paper's analysis).
   Needs charts.js. No animation: the bars are drawn at their final length. */
(function () {
  'use strict';

  var countryData = [
      {c:'USA',    policy:'high', inapp:3.3,  ulInapp:9.3,  childDir:23.3, ulChildDir:4.7,  totalAds:591, dur:187.1},
      {c:'UK',     policy:'high', inapp:2.7,  ulInapp:11.3, childDir:17.0, ulChildDir:5.0,  totalAds:545, dur:139.0},
      {c:'France', policy:'high', inapp:4.7,  ulInapp:11.0, childDir:16.0, ulChildDir:8.3,  totalAds:319, dur:82.8},
      {c:'Germany',policy:'high', inapp:3.0,  ulInapp:5.3,  childDir:20.0, ulChildDir:6.0,  totalAds:480, dur:195.2},
      {c:'Sweden', policy:'high', inapp:5.7,  ulInapp:5.7,  childDir:15.7, ulChildDir:5.7,  totalAds:206, dur:63.7},
      {c:'Pakistan',   policy:'low', inapp:20.3, ulInapp:18.3, childDir:7.3,  ulChildDir:6.3,  totalAds:452, dur:285.2},
      {c:'Bangladesh', policy:'low', inapp:31.0, ulInapp:27.7, childDir:8.7,  ulChildDir:6.3,  totalAds:203, dur:113.7},
      {c:'Morocco',    policy:'low', inapp:22.0, ulInapp:15.0, childDir:8.7,  ulChildDir:7.0,  totalAds:205, dur:148.3},
      {c:'Sri Lanka',  policy:'low', inapp:35.3, ulInapp:28.7, childDir:9.3,  ulChildDir:9.3,  totalAds:181, dur:175.7},
      {c:'Venezuela',  policy:'low', inapp:38.7, ulInapp:38.7, childDir:8.3,  ulChildDir:3.3,  totalAds:169, dur:235.1},
  ];

  var GROUP = {
    high: { cls: 'c1', name: 'High policy' },
    low:  { cls: 'c2', name: 'Low policy' }
  };
  var LEGEND = [{ cls: 'c1', label: 'High-policy region' }, { cls: 'c2', label: 'Low-policy region' }];

  function byValue(rows) { return rows.slice().sort(function (a, b) { return b.value - a.value; }); }
  function legends() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-legend]'), function (h) { SO.legend(h, LEGEND); });
  }
  function perCountry(key) {
    return byValue(countryData.map(function (d) {
      return { label: d.c, sub: GROUP[d.policy].name, value: d[key], cls: GROUP[d.policy].cls, note: GROUP[d.policy].name };
    }));
  }
  function addTable(card, caption, cols, rows) { SO.table(card, caption, cols, rows); }

  legends();

  /* ---- Finding 1: the three country charts, one per tab ---- */
  var oneDecimal = function (v) { return v.toFixed(1) + '%'; };
  SO.bars(document.getElementById('bars-inapp'), perCountry('inapp'), { max: 45, format: oneDecimal, name: 'Inappropriate ad rate by country' });
  SO.bars(document.getElementById('bars-childdir'), perCountry('childDir'), { format: oneDecimal, name: 'Child-directed ad rate by country' });
  SO.bars(document.getElementById('bars-totalads'), perCountry('totalAds'), { format: SO.int, name: 'Total ads collected per country' });
  SO.tabs(document.getElementById('tabs-country'));

  /* ---- the full comparison table ---- */
  (function () {
    var tb = document.querySelector('#country-table tbody');
    countryData.forEach(function (d) {
      var tr = SO.make('tr');
      var first = SO.make('td'); first.appendChild(SO.make('strong', null, d.c)); tr.appendChild(first);
      var pol = SO.make('td', 'nowrap'); pol.appendChild(SO.make('i', 'so-key ' + (d.policy === 'high' ? 'c1' : 'c2')));
      pol.appendChild(document.createTextNode(GROUP[d.policy].name)); tr.appendChild(pol);
      [d.inapp, d.ulInapp, d.childDir, d.ulChildDir].map(oneDecimal).concat(d.dur.toFixed(1) + 's')
        .forEach(function (v) { tr.appendChild(SO.make('td', 'num', v)); });
      tb.appendChild(tr);
    });
  })();

  /* ---- Finding 2: ad time per video ---- */
  SO.bars(document.getElementById('bars-duration'), perCountry('dur'),
    { format: function (v) { return v.toFixed(1) + 's'; }, name: 'Mean ad duration by country, in seconds' });

  /* ---- Finding 3: labeled against unlabeled ---- */
  var labeled = [
    { label: 'High policy', sub: 'Labeled',   inapp: 3.6,  child: 19.2, cls: 'c1' },
    { label: 'High policy', sub: 'Unlabeled', inapp: 8.3,  child: 6.8,  cls: 'c1' },
    { label: 'Low policy',  sub: 'Labeled',   inapp: 28.8, child: 8.3,  cls: 'c2' },
    { label: 'Low policy',  sub: 'Unlabeled', inapp: 25.3, child: 6.8,  cls: 'c2' }
  ];
  function labelRows(key) {
    return labeled.map(function (r) {
      return { label: r.label, sub: r.sub, value: r[key], cls: r.cls, note: r.sub + ' content' };
    });
  }
  SO.bars(document.getElementById('bars-label-inapp'), labelRows('inapp'), { max: 35, format: oneDecimal, name: 'Inappropriate ads by region and label' });
  SO.bars(document.getElementById('bars-label-child'), labelRows('child'), { max: 35, format: oneDecimal, name: 'Child-directed ads by region and label' });

  /* ---- Finding 4: themes and categories ---- */
  function simple(rows, cls) { return rows.map(function (r) { return { label: r[0], value: r[1], cls: cls }; }); }
  SO.bars(document.getElementById('bars-theme-high'), simple([['Scariness', 25.9], ['Suggestive', 22.2], ['Drugs/Alcohol', 14.8]], 'c1'), { max: 40, format: oneDecimal, name: 'Top inappropriate themes, high-policy regions' });
  SO.bars(document.getElementById('bars-theme-low'), simple([['Suggestive', 37.2], ['Drugs/Alcohol', 14.0], ['Weapons', 10.2]], 'c2'), { max: 40, format: oneDecimal, name: 'Top inappropriate themes, low-policy regions' });

  var catHigh = [['Science & Tech', 15.1], ['Entertainment', 12.4], ['People & Blogs', 9.1], ['Music', 8.2], ['Other', 55.2]];
  var catLow  = [['Music', 36.8], ['Entertainment', 18.3], ['People & Blogs', 14.5], ['Science & Tech', 5.3], ['Other', 25.1]];
  SO.bars(document.getElementById('bars-cat-high'), simple(catHigh, 'c1'), { max: 60, format: oneDecimal, name: 'Ad categories, high-policy regions' });
  SO.bars(document.getElementById('bars-cat-low'), simple(catLow, 'c2'), { max: 60, format: oneDecimal, name: 'Ad categories, low-policy regions' });

  /* ---- the same numbers as tables, for anyone who prefers to read them ---- */
  var pctCol = function (key, label) { return { key: key, label: label, num: true, fmt: oneDecimal }; };
  addTable(document.getElementById('bars-label-inapp').parentNode, 'Ads by region and label (percent of sampled ads)',
    [{ key: 'label', label: 'Region' }, { key: 'sub', label: 'Label' }, pctCol('inapp', 'Inappropriate'), pctCol('child', 'Child-directed')], labeled);
  addTable(document.getElementById('bars-cat-low').parentNode.parentNode.parentNode, 'Ad categories (percent of all ads)',
    [{ key: 'cat', label: 'Category' }, pctCol('high', 'High-policy'), pctCol('low', 'Low-policy')],
    ['Science & Tech', 'Entertainment', 'Music', 'People & Blogs', 'Other'].map(function (c) {
      var f = function (a) { return a.filter(function (x) { return x[0] === c; })[0][1]; };
      return { cat: c, high: f(catHigh), low: f(catLow) };
    }));
})();
