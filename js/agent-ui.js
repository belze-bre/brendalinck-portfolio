/* Agent UI case: reveal on scroll, focus rings, flowchart, screens-only theme toggle. */
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Focus rings: positions are in the crop's CSS pixels, drawn as percentages */
  document.querySelectorAll('[data-rings]').forEach(function (fig) {
    var w = +fig.dataset.w, h = +fig.dataset.h;
    fig.dataset.rings.split('|').forEach(function (r) {
      var p = r.split(','), label = p.slice(4).join(',');
      var el = document.createElement('div');
      el.className = 'au-ring';
      el.style.cssText = 'left:' + (p[0] / w * 100) + '%;top:' + (p[1] / h * 100) + '%;width:' + (p[2] / w * 100) + '%;height:' + (p[3] / h * 100) + '%';
      if ((+p[0] + +p[2]) / w > 0.7) el.classList.add('au-ring--r');
      var s = document.createElement('span'); s.textContent = label; el.append(s);
      fig.append(el);
    });
  });




  /* Flowcharts: Mermaid, drawn from the page theme, edges drawn in one by one */
  var mm = document.querySelector('[data-au-mm]');
  if (mm) {
    var cv = function (n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888'; };
    var seen = {};
    var drawMM = function () {
      if (!window.mermaid) return;
      mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme: 'base', fontFamily: 'DM Sans, sans-serif',
        themeVariables: { fontFamily: 'DM Sans, sans-serif', fontSize: '15px', background: cv('--color-bg'), primaryColor: cv('--color-surface'), primaryTextColor: cv('--color-text'), primaryBorderColor: cv('--color-border'), lineColor: cv('--color-text-muted'), secondaryColor: cv('--color-surface'), tertiaryColor: cv('--color-bg'), clusterBkg: 'transparent', edgeLabelBackground: cv('--color-bg'), textColor: cv('--color-text') },
        flowchart: { htmlLabels: true, curve: 'basis', nodeSpacing: 24, rankSpacing: 40, padding: 14, useMaxWidth: false } });
      mm.querySelectorAll('[data-mm]').forEach(function (host) {
        var key = host.dataset.mm, src = document.getElementById('mm-' + key).textContent.trim();
        mermaid.render('mmsvg-' + key + '-' + Date.now(), src).then(function (r) {
          host.innerHTML = r.svg;
          var was = seen[key];
          host.querySelectorAll('.node rect, .cluster rect').forEach(function (r) { r.setAttribute('rx', 10); r.setAttribute('ry', 10); });
          host.querySelectorAll('.node, .cluster').forEach(function (n, i) { n.style.transitionDelay = (i * 60) + 'ms'; });
          host.querySelectorAll('.edgePaths path').forEach(function (p, i) { var L = p.getTotalLength ? p.getTotalLength() : 0; if (L && !reduce) { p.style.strokeDasharray = L; p.style.strokeDashoffset = was ? 0 : L; p.style.transitionDelay = (300 + i * 70) + 'ms'; } });
          host.querySelectorAll('.edgeLabel').forEach(function (n, i) { n.style.transitionDelay = (500 + i * 70) + 'ms'; });
          if (was || reduce) { host.classList.add('is-in'); }
          else if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (es, ob) { es.forEach(function (e) { if (e.isIntersecting) { host.classList.add('is-in'); host.querySelectorAll('.edgePaths path').forEach(function (p) { p.style.strokeDashoffset = 0; }); seen[key] = true; ob.disconnect(); } }); }, { threshold: 0.12 }).observe(host);
          } else { host.classList.add('is-in'); }
        }).catch(function () {});
      });
    };
    var start = function () { drawMM(); new MutationObserver(function () { drawMM(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); };
    if (window.mermaid) start(); else window.addEventListener('load', function () { if (window.mermaid) start(); });
  }

  /* Pin: replay the real transition while it is on screen */
  var pt = document.querySelector('[data-au-pt]');
  if (pt) {
    var tm = [], on = false, run = false;
    var set = function (n) { pt.dataset.state = String(n); };
    var after = function (fn, ms) { tm.push(setTimeout(fn, ms)); };
    var loop = function () {
      if (!on) { run = false; return; }
      set(0); after(function () { set(1); after(function () { set(2); after(function () { loop(); }, 4200); }, 1100); }, 1800);
    };
    set(0);
    if (reduce || !('IntersectionObserver' in window)) { set(2); }
    else new IntersectionObserver(function (es) {
      es.forEach(function (e) { on = e.isIntersecting; if (on && !run) { run = true; loop(); } if (!on) { tm.forEach(clearTimeout); tm = []; run = false; } });
    }, { threshold: 0.4 }).observe(pt);
  }

  /* How a component is chosen: random data, one sequence. Plays on its own; tabs are optional. */
  var EX = [
    { tab: 'A trend', q: 'How have registrations grown since March?', cols: ['week', 'registrations'], rows: [['Mar 3', 12], ['Mar 10', 18], ['Mar 17', 25], ['Mar 24', 31], ['Apr 1', 44], ['Apr 8', 52]],
      shape: ['1 measure', '1 time axis', '6 points'], rules: [['Change over time', 'draw a line'], ['Say where it came from', 'source in the footer'], ['Everything has a table', 'keep a table view']], chosen: 'Line chart', type: 'line',
      lead: 'Registrations grew more than 4× in six weeks.', source: 'People system', freq: 'Daily' },
    { tab: 'Parts of a whole', q: 'How is the budget split?', cols: ['category', 'amount'], rows: [['Flights', 47650], ['Lodging', 41200], ['Events', 14050], ['Catering', 9800]],
      shape: ['1 measure', '4 categories', 'adds up to a whole'], rules: [['Parts of a whole', 'one stacked bar'], ['Work alone', 'title, unit and filter inside'], ['Status is an icon and a word', 'legend with labels, never colour alone']], chosen: 'Stacked bar', type: 'stack',
      lead: 'Flights are the biggest share, at 42%.', source: 'Budget sheet', freq: 'Daily' },
    { tab: 'A comparison', q: 'Which home city costs the most to fly in from?', cols: ['city', 'fare'], rows: [['Paris', 1250], ['London', 1100], ['Toronto', 460], ['New York', 570], ['Austin', 450]],
      shape: ['1 measure', '5 categories', 'no order of its own'], rules: [['Compare categories', 'horizontal bars, sorted'], ['Respect the source’s rhythm', 'fares change daily, so the card does']], chosen: 'Horizontal bars', type: 'hbar',
      lead: 'Paris is the most expensive, at $1,250 a person.', source: 'Travel system', freq: 'Daily' },
    { tab: 'Just a fact', q: 'Is the venue confirmed?', cols: ['field', 'value'], rows: [['venue', 'Atrium'], ['status', 'confirmed'], ['confirmed_on', 'Mar 3']],
      shape: ['1 fact', 'nothing to compare', 'nothing to scan'], rules: [['Lead with the point', 'answer in one sentence'], ['Not everything needs a component', 'a short answer stays text']], chosen: 'Plain text', type: 'text',
      lead: 'Yes. The Atrium was confirmed on Mar 3.' }
  ];
  var morph = document.querySelector('[data-au-morph]');
  if (morph) {
    var tabsEl = morph.querySelector('[data-morph-tabs]'), steps = morph.querySelectorAll('.au-step');
    var mq = morph.querySelector('[data-m-q]'), mraw = morph.querySelector('[data-m-raw]'), mshape = morph.querySelector('[data-m-shape]'),
      mrules = morph.querySelector('[data-m-rules]'), mchosen = morph.querySelector('[data-m-chosen]'), mout = morph.querySelector('[data-m-out]'), prog = morph.querySelector('[data-m-progress]');
    var cur = 0, timers = [], visible = false, paused = false, playing = false, halted = false;
    var COL = ['#5b4bdb', '#0a84c6', '#0a9a6a', '#d97a06'];
    var fmt = function (v) { return typeof v === 'number' ? v.toLocaleString('en-US') : v; };
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clear() { timers.forEach(clearTimeout); timers = []; }
    function mk(t, cls, txt) { var n = document.createElement(t); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
    function svg(t, a) { var n = document.createElementNS('http://www.w3.org/2000/svg', t); Object.keys(a || {}).forEach(function (k) { n.setAttribute(k, a[k]); }); return n; }

    function viz(d) {
      var box = mk('div', 'au-out__viz'), max, tot;
      if (d.type === 'line') {
        var W = 280, H = 110, P = 8, vals = d.rows.map(function (r) { return r[1]; }); max = Math.max.apply(null, vals);
        var pts = vals.map(function (v, i) { return [P + i * (W - 2 * P) / (vals.length - 1), H - P - v / max * (H - 2 * P - 8)]; });
        var s = svg('svg', { class: 'au-line', viewBox: '0 0 ' + W + ' ' + (H + 16), 'aria-hidden': 'true' });
        [0.33, 0.66, 1].forEach(function (g) { s.append(svg('line', { x1: P, x2: W - P, y1: H - g * (H - 2 * P) + 0, y2: H - g * (H - 2 * P) + 0 })); });
        s.append(svg('path', { class: 'a', d: 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L') + ' L' + pts[pts.length - 1][0] + ' ' + (H - P) + ' L' + pts[0][0] + ' ' + (H - P) + ' Z' }));
        s.append(svg('path', { class: 'l', pathLength: 1, d: 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L') }));
        pts.forEach(function (p, i) { if (i === 0 || i === pts.length - 1) s.append(svg('circle', { cx: p[0], cy: p[1], r: 3.5 })); });
        [0, vals.length - 1].forEach(function (i) { var t = svg('text', { x: pts[i][0], y: H + 12, 'text-anchor': i ? 'end' : 'start' }); t.textContent = d.rows[i][0]; s.append(t); });
        box.append(s);
      } else if (d.type === 'stack') {
        tot = d.rows.reduce(function (a, r) { return a + r[1]; }, 0);
        var bar = mk('div', 'au-stack'); d.rows.forEach(function (r, i) { var seg = mk('i'); seg.style.setProperty('--w', (r[1] / tot * 100) + '%'); seg.style.background = COL[i]; bar.append(seg); });
        var lg = mk('div', 'au-legend'); d.rows.forEach(function (r, i) { var sp = mk('span'); sp.style.setProperty('--c', COL[i]); sp.append(r[0] + ' ', (function () { var b = mk('b', null, Math.round(r[1] / tot * 100) + '%'); return b; })()); lg.append(sp); });
        box.append(bar, lg);
      } else if (d.type === 'hbar') {
        var sorted = d.rows.slice().sort(function (a, b) { return b[1] - a[1]; }); max = sorted[0][1];
        var hb = mk('div', 'au-hbars'); sorted.forEach(function (r) { var row = mk('div'); var i = mk('i'); i.style.setProperty('--w', (r[1] / max * 100) + '%'); row.append(mk('span', null, r[0]), (function () { var w = mk('span'); w.style.cssText = 'display:block;background:var(--color-border);border-radius:5px'; w.append(i); return w; })(), mk('b', null, '$' + fmt(r[1]))); hb.append(row); });
        box.append(hb);
      }
      return box;
    }

    function build(i) {
      var d = EX[i];
      mq.textContent = ''; mraw.replaceChildren(); mshape.replaceChildren(); mrules.replaceChildren(); mchosen.replaceChildren(); mchosen.classList.remove('in'); mout.replaceChildren(); mout.classList.remove('in');
      var head = mk('div'); head.append(mk('span', null, d.cols[0]), mk('span', null, d.cols[1])); mraw.append(head);
      d.rows.forEach(function (r) { var row = mk('div'); row.append(mk('span', null, r[0]), mk('span', null, fmt(r[1]))); mraw.append(row); });
      d.shape.forEach(function (t) { mshape.append(mk('i', null, t)); });
      d.rules.forEach(function (r) { var li = mk('li'); li.append(mk('b', null, r[0]), r[1]); mrules.append(li); });
      mchosen.append('Chosen: ', mk('em', null, d.chosen));
      mout.append(mk('p', 'au-out__lead', d.lead));
      if (d.type === 'text') { var tx = mk('p', 'au-out__text au-out__viz', 'Short answers stay text: there is nothing to scan, so there is nothing to render.'); mout.append(tx); }
      else { mout.append(viz(d)); var ft = mk('div', 'au-out__foot'); ft.append(mk('span', null, 'Source: ' + d.source + ' · data from 14:08'), mk('b', null, d.freq)); mout.append(ft); var ac = mk('div', 'au-out__acts'); ac.append(mk('span', null, 'Pin'), mk('span', null, 'Ask about this')); mout.append(ac); }
      steps.forEach(function (s) { s.classList.remove('on', 'now'); });
    }
    function setStep(n) { morph.classList.toggle('is-done', n === 4); steps.forEach(function (s, k) { s.classList.toggle('on', k < n); s.classList.toggle('now', k === n - 1); }); }
    function type(txt, done) { var k = 0; (function tick() { mq.textContent = txt.slice(0, ++k); if (k < txt.length) later(tick, 22); else done(); })(); }

    function play(i, auto) {
      clear(); cur = i; build(i);
      tabsEl.querySelectorAll('button').forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
      var d = EX[i];
      prog.style.transition = 'none'; prog.style.width = '0%';
      if (reduce) { mq.textContent = d.q; mraw.querySelectorAll('div').forEach(function (r) { r.classList.add('in'); }); mshape.querySelectorAll('i').forEach(function (r) { r.classList.add('in'); }); mrules.querySelectorAll('li').forEach(function (r) { r.classList.add('in'); }); mchosen.classList.add('in'); mout.classList.add('in'); setStep(4); return; }
      setStep(1);
      type(d.q, function () {
        later(function () { setStep(2); mraw.querySelectorAll('div').forEach(function (r, k) { later(function () { r.classList.add('in'); }, k * 140); }); }, 300);
        var t2 = 300 + d.rows.length * 140 + 900;
        later(function () { setStep(3); mshape.querySelectorAll('i').forEach(function (r, k) { later(function () { r.classList.add('in'); }, k * 220); }); mrules.querySelectorAll('li').forEach(function (r, k) { later(function () { r.classList.add('in'); }, 700 + k * 420); }); later(function () { mchosen.classList.add('in'); }, 700 + d.rules.length * 420); }, t2);
        var t3 = t2 + 700 + d.rules.length * 420 + 900;
        later(function () { setStep(4); mout.classList.add('in'); }, t3);
        if (auto !== false && !halted) { prog.style.transition = 'width 4.2s linear'; later(function () { prog.style.width = '100%'; }, t3 + 50); later(function adv() { if (!paused && visible) play((cur + 1) % EX.length); else later(adv, 800); }, t3 + 4300); }
      });
    }
    /* Double-click the title: fill the animation at once and stop the auto-play to the next example. */
    function finish() {
      halted = true; clear();
      var d = EX[cur]; build(cur); mq.textContent = d.q;
      [mraw.querySelectorAll('div'), mshape.querySelectorAll('i'), mrules.querySelectorAll('li')].forEach(function (list) { list.forEach(function (r) { r.classList.add('in'); }); });
      mchosen.classList.add('in'); mout.classList.add('in'); setStep(4);
      prog.style.transition = 'none'; prog.style.width = '100%';
    }
    var ttl = document.getElementById('orc-one');
    if (ttl) { ttl.addEventListener('dblclick', function (e) { e.preventDefault(); finish(); }); ttl.style.cursor = 'pointer'; ttl.title = 'Double-click to show the full animation'; }
    EX.forEach(function (d, i) { var b = mk('button', null, d.tab); b.type = 'button'; b.setAttribute('role', 'tab'); b.addEventListener('click', function () { play(i); }); tabsEl.append(b); });
    build(0); setStep(1); mq.textContent = EX[0].q;
    morph.addEventListener('mouseenter', function () { paused = true; }); morph.addEventListener('mouseleave', function () { paused = false; });
    morph.addEventListener('focusin', function () { paused = true; }); morph.addEventListener('focusout', function () { paused = false; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { visible = e.isIntersecting; if (visible && !playing) { playing = true; play(0); } }); }, { threshold: 0.35 }).observe(morph);
    } else { play(0, false); }
  }

  /* Reveal */
  var targets = document.querySelectorAll('[data-reveal], [data-au-chart], .au-fig');
  function show(el) {
    el.classList.add('is-in');
    el.querySelectorAll('.au-ring').forEach(function (r, i) { setTimeout(function () { r.classList.add('on'); }, reduce ? 0 : 700 + i * 450); });
    if (el.matches('.au-ring')) return;
    if (el.classList.contains('au-fig')) el.querySelectorAll('.au-ring').forEach(function () {});
  }
  if (reduce || !('IntersectionObserver' in window)) { targets.forEach(show); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  targets.forEach(function (t) { io.observe(t); });
})();
