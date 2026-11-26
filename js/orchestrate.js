/* Orchestrate case: the prototype components live in frames. This keeps their theme in step with the page
   and lets the embedded components report their height. The "how a component is chosen" demo and the
   scroll reveal come from agent-ui.js. */
(function () {
  'use strict';
  var frames = Array.prototype.slice.call(document.querySelectorAll('[data-orc-frame]'));
  var theme = function () { return 'dark'; }; /* the components are always dark */
  var scheme = function () { var t = document.documentElement.getAttribute('data-theme'); return t === 'light' || t === 'dark' ? t : (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); };
  var push = function (f) { try { f.contentWindow && f.contentWindow.postMessage({ theme: theme(), scheme: scheme() }, '*'); } catch (e) {} };
  var pushAll = function () { frames.forEach(push); };
  frames.forEach(function (f) {
    var src = f.getAttribute('src'); if (src && src.indexOf('theme=') < 0) f.setAttribute('src', src + (src.indexOf('?') > -1 ? '&' : '?') + 'theme=' + theme());
    f.addEventListener('load', function () { push(f); });
  });
  new MutationObserver(pushAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('message', function (e) {
    if (!e.data || !e.data.orcEmbed) return;
    frames.forEach(function (f) {
      if (f.contentWindow === e.source && f.dataset.orcFrame !== 'full' && e.data.h) f.style.height = (e.data.h + 2) + 'px';
    });
  });

  /* Copy the starter prompt */
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
    b.addEventListener('click', function () {
      var el = document.querySelector(b.dataset.copy); if (!el) return;
      var done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy prompt'; }, 1800); };
      try { navigator.clipboard.writeText(el.textContent.trim()).then(function () { done('Copied'); }, function () { done('Select the text to copy'); }); } catch (e) { done('Select the text to copy'); }
    });
  });

  /* Print carousel: two big prints that leave the screen on both sides. */
  Array.prototype.forEach.call(document.querySelectorAll('.orc-pcar'), function (box) {
    var track = box.querySelector('.orc-pcar__track'), items = Array.prototype.slice.call(track.children), n = box.querySelector('.orc-pcar__n'), btns = box.querySelectorAll('.orc-pcar__btn');
    var step = function () { return items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : track.clientWidth; };
    var idx = function () { return Math.min(items.length - 1, Math.max(0, Math.round(track.scrollLeft / step()))); };
    var sync = function () { n.textContent = 'The decision · ' + (idx() + 1) + ' of ' + items.length; btns[0].disabled = track.scrollLeft < 2; btns[1].disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var go = function (d) { track.scrollTo({ left: (idx() + d) * step(), behavior: reduce ? 'auto' : 'smooth' }); };
    Array.prototype.forEach.call(btns, function (b) { b.addEventListener('click', function () { go(+b.dataset.dir); }); });
    track.addEventListener('scroll', function () { window.requestAnimationFrame(sync); });
    (function drag() { /* mouse and pen drag; touch already scrolls */
      var down = false, moved = false, sx = 0, sl = 0;
      track.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch' || e.button !== 0) return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; });
      track.addEventListener('pointermove', function (e) { if (!down) return; var dx = e.clientX - sx; if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('is-drag'); try { track.setPointerCapture(e.pointerId); } catch (x) {} } if (moved) track.scrollLeft = sl - dx; });
      var end = function (e) { if (!down) return; down = false; if (moved) { track.classList.remove('is-drag'); try { track.releasePointerCapture(e.pointerId); } catch (x) {} go(0); } };
      track.addEventListener('pointerup', end); track.addEventListener('pointercancel', end);
      track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    })();
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    window.addEventListener('resize', sync); sync();
  });

  /* Flowchart toggle: two panels, one visible at a time. */
  Array.prototype.forEach.call(document.querySelectorAll('.orc-flowtabs'), function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll('[role=tab]'));
    function show(t, focus) {
      tabs.forEach(function (o) {
        var on = o === t, p = document.getElementById(o.getAttribute('aria-controls'));
        o.setAttribute('aria-selected', String(on)); o.tabIndex = on ? 0 : -1; if (p) p.hidden = !on;
      });
      if (focus) t.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!n) return;
        e.preventDefault(); show(tabs[(i + n + tabs.length) % tabs.length], true);
      });
    });
    show(tabs[0]);
  });

  /* Tabs that swap the component shown in a frame, without reloading it. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-orc-switch]'), function (box) {
    var frame = box.querySelector('iframe'), tabs = Array.prototype.slice.call(box.querySelectorAll('.orc-tab'));
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (o) { o.setAttribute('aria-pressed', String(o === t)); });
        frame.classList.add('is-swapping');
        setTimeout(function () { try { frame.contentWindow.postMessage({ show: t.dataset.show }, '*'); } catch (e) {} frame.classList.remove('is-swapping'); }, 140);
      });
    });
  });
})();
