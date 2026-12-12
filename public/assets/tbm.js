/* True Bridge Media — shared page behaviours (matches the home page motion system) */
(function () {
  document.documentElement.classList.add('js');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.min(b, Math.max(a, v)); };

  var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm) document.documentElement.classList.add('rm');

  /* menu */
  var mb = $('#mbtn');
  if (mb) mb.addEventListener('click', function () {
    var o = !document.body.classList.contains('mo');
    document.body.classList.toggle('mo', o);
    mb.setAttribute('aria-expanded', o ? 'true' : 'false');
    mb.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
  });
  $$('.sheet a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('mo'); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') document.body.classList.remove('mo'); });

  /* progress bar */
  var pbar = $('#pbar');
  function prog() {
    if (!pbar) return;
    var h = document.documentElement, sc = h.scrollTop || document.body.scrollTop;
    var max = (h.scrollHeight - h.clientHeight) || 1;
    pbar.style.transform = 'scaleX(' + clamp(sc / max) + ')';
  }

  /* reveal on scroll */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('go'); io.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(function (el) { io.observe(el); });
  } else {
    $$('.rv').forEach(function (el) { el.classList.add('go'); });
  }

  /* word-by-word lighted body copy ([data-lit]) */
  function wrapLit(root, out) {
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span'); s.className = 'lw'; s.textContent = part; s.setAttribute('aria-hidden', 'true'); frag.appendChild(s); out.push(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) { wrap(n); }
      });
    })(root);
  }
  /* Extend the same reveal to supporting copy on About and Blog. */
  $$('.heat p, .cards .card p, .mini p').forEach(function (el) {
    el.classList.add('bt', 'bt-small');
    el.setAttribute('data-lit', '');
  });
  var litGroups = [];
  function addLit(el) {
    if (el.getAttribute('data-lit-ready') === 'true') return;
    el.setAttribute('data-lit-ready', 'true');
    var words = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    wrapLit(el, words);
    litGroups.push({ el: el, words: words });
  }
  $$('.bt[data-lit]').forEach(addLit);
  function updateLit() {
    litGroups.forEach(function (g) {
      var top = g.el.getBoundingClientRect().top;
      var progress = clamp((innerHeight * .9 - top) / (innerHeight * .5));
      g.words.forEach(function (word, i) {
        word.style.opacity = (.2 + .8 * clamp(progress * g.words.length - i)).toFixed(2);
      });
    });
  }
  var litQueued = false;
  function queueLit() {
    if (litQueued) return;
    litQueued = true;
    requestAnimationFrame(function () { litQueued = false; updateLit(); });
  }
  window.tbmLightText = function (root) {
    $$('.bt[data-lit]', root || document).forEach(addLit);
    if (!rm) queueLit();
  };
  if (!rm && litGroups.length) {
    addEventListener('scroll', queueLit, { passive: true });
    addEventListener('resize', queueLit);
    addEventListener('load', queueLit);
    queueLit();
  }

  /* tape marquee (CSS-free rAF, honours rm + pointer hover slow-down) */
  var tracks = $$('.trk').map(function (el) {
    var dir = parseFloat(el.getAttribute('data-dir') || '1');
    var sp = parseFloat(el.getAttribute('data-sp') || '40');
    if (!el.getAttribute('data-t')) el.innerHTML = '<span>' + el.textContent.trim() + '</span>';
    // duplicate the content 4x so the loop is seamless (wrap at one copy = half of 2x... use scrollWidth/4)
    var html = el.innerHTML;
    el.innerHTML = html + html + html + html;
    var parent = el.parentElement, tk = 1;
    if (parent) {
      parent.addEventListener('pointerenter', function () { tk = .25; });
      parent.addEventListener('pointerleave', function () { tk = 1; });
    }
    return { el: el, dir: dir, sp: sp, dist: 0, half: el.scrollWidth / 4, tk: tk };
  });
  function measure() { tracks.forEach(function (o) { o.half = o.el.scrollWidth / 4; }); }
  var last = performance.now();
  function run(now) {
    var dt = Math.min((now - last) / 1000, .05); last = now;
    if (!rm) {
      tracks.forEach(function (o) {
        o.dist += o.sp * o.tk * dt;            // distance scrolled, always positive
        var w = o.half || 1, m = o.dist % w;   // seamless within one copy
        // dir -1 → content drifts left (translateX 0 → -half); dir 1 → drifts right (-half → 0)
        var tx = o.dir < 0 ? -m : -w + m;
        o.el.style.transform = 'translateX(' + tx.toFixed(1) + 'px)';
      });
    }
    requestAnimationFrame(run);
  }
  requestAnimationFrame(run);
  measure();
  addEventListener('load', measure);
  addEventListener('resize', measure);

  /* scroll-driven: progress */
  addEventListener('scroll', function () { prog(); }, { passive: true });
  prog();

  /* Focus frame: eases around interactive targets and carries their home-page label. */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !rm) {
    var root = document.documentElement, fx = $('#fx'), fp = $('#fp');
    if (fx && fp) {
      var fl = $('em', fx), mx = -100, my = -100, seen = false, locked = null, label = '', frame = 0;
      var box = { x: -100, y: -100, w: 34, h: 34 };
      function hover(el) {
        if (!el || !el.closest) return;
        var target = el.closest('a, button, [data-focus], [data-cur]');
        locked = null; label = '';
        if (target) {
          var rect = target.getBoundingClientRect();
          if (rect.width * rect.height < 420000) locked = target;
          var labeled = target.closest('[data-cur]');
          if (labeled) label = labeled.getAttribute('data-cur') || '';
        }
        fx.classList.toggle('lab', !!label);
        if (fl && label) fl.textContent = label;
      }
      root.classList.add('hasc');
      addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        mx = e.clientX; my = e.clientY;
        if (!seen) { seen = true; box.x = mx - 17; box.y = my - 17; }
        root.classList.add('cur-on');
      }, { passive: true });
      document.addEventListener('pointerover', function (e) { hover(e.target); });
      root.addEventListener('mouseleave', function () { root.classList.remove('cur-on'); });
      (function cursorLoop() {
        if (seen && (frame++ % 6 === 0)) hover(document.elementFromPoint(mx, my));
        var target;
        if (locked && document.body.contains(locked)) {
          var rect = locked.getBoundingClientRect();
          target = { x: rect.left - 6, y: rect.top - 6, w: rect.width + 12, h: rect.height + 12 };
        } else target = { x: mx - 17, y: my - 17, w: 34, h: 34 };
        box.x += (target.x - box.x) * .25;
        box.y += (target.y - box.y) * .25;
        box.w += (target.w - box.w) * .25;
        box.h += (target.h - box.h) * .25;
        fx.style.transform = 'translate3d(' + box.x.toFixed(1) + 'px,' + box.y.toFixed(1) + 'px,0)';
        fx.style.width = box.w.toFixed(1) + 'px';
        fx.style.height = box.h.toFixed(1) + 'px';
        fp.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
        requestAnimationFrame(cursorLoop);
      })();
    }
  }
})();
