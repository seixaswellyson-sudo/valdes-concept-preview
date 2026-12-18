/* ==========================================================================
   Valdes & Associates, A.P.C. — concept polish layer
   - Orbit Cards Hero: a restrained ring of San Diego photos around the monogram
   - Scroll Gradient Reveal: rising hill at the gallery → attorney transition
   - Popup Cards-inspired stand-up for the process steps
   - GSAP + ScrollTrigger word reveals (same engine as the bundled app)
   - Pause / play control for the Edge Blur Marquee (also pauses the orbit)
   - Scene rail tone switching (light sections / dark sections)
   Text is only split at runtime. If this file fails, the page copy stays whole
   and visible. Reduced motion shows the readable static version.
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var phoneQuery = window.matchMedia ? window.matchMedia('(max-width: 639px)') : null;
  var mobileEntry = function (desktopStart) {
    return function () { return window.matchMedia('(max-width: 767px)').matches ? 'top bottom' : desktopStart; };
  };
  var reduce = function () { return !!(reduceQuery && reduceQuery.matches); };
  var isPhone = function () { return !!(phoneQuery && phoneQuery.matches); };

  /* ---------------------------------------------------------------------- *\
   * Scene rail: keep the 01–04 markers legible on ivory and dark sections
   * ---------------------------------------------------------------------- */
  function initRail() {
    var rail = doc.querySelector('.scene-rail');
    if (!rail) return;
    var sections = Array.prototype.slice.call(doc.querySelectorAll('main > section, main > .creds'));
    if (!sections.length) return;
    var ticking = false;
    var update = function () {
      ticking = false;
      if (!window.matchMedia('(min-width: 1280px)').matches) return;
      var mid = window.innerHeight * 0.5;
      var current = null;
      for (var i = 0; i < sections.length; i++) {
        var r = sections[i].getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) { current = sections[i]; break; }
      }
      // The rail marks the main sections only. Step aside once the footer
      // reaches the middle of the screen so it never sits over the wordmark.
      var footer = doc.querySelector('footer.footer');
      if (footer && footer.getBoundingClientRect().top <= mid) {
        rail.setAttribute('data-hidden', 'true');
        return;
      }
      rail.removeAttribute('data-hidden');
      if (!current) return;
      var light = current.classList.contains('theme-ivory') || current.classList.contains('theme-paper');
      rail.setAttribute('data-tone', light ? 'light' : 'dark');
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }

  /* ---------------------------------------------------------------------- *\
   * Edge Blur Marquee: pause / play control (hover pause comes from the app)
   * The same control also pauses the Orbit Cards ring.
   * ---------------------------------------------------------------------- */
  var manualPaused = false;
  var focusPaused = false;
  var marqueeSync = null;
  var orbitTweens = [];
  var orbitOffscreen = false;

  function applyMarqueePause() {
    window.__valdesMarqueePaused = manualPaused || focusPaused;
  }

  function syncOrbitPause() {
    if (!orbitTweens.length) return;
    var paused = manualPaused || focusPaused || orbitOffscreen;
    for (var i = 0; i < orbitTweens.length; i++) {
      try { orbitTweens[i].timeScale(paused ? 0 : 1); } catch (e) {}
    }
  }

  function initMarquee() {
    var marquee = doc.querySelector('.hero-marquee');
    var ebm = marquee && marquee.querySelector('.ebm');
    if (!marquee || !ebm || marquee.querySelector('.marquee-toggle')) return;

    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'marquee-toggle';
    btn.setAttribute('data-state', 'playing');
    var icon = doc.createElement('span');
    icon.className = 'marquee-toggle__icon';
    icon.setAttribute('aria-hidden', 'true');
    var label = doc.createElement('span');
    label.className = 'marquee-toggle__label';
    btn.appendChild(icon);
    btn.appendChild(label);
    marquee.appendChild(btn);

    marqueeSync = function () {
      applyMarqueePause();
      var paused = manualPaused || focusPaused;
      label.textContent = paused ? 'Play motion' : 'Pause motion';
      btn.setAttribute('data-state', paused ? 'paused' : 'playing');
      btn.setAttribute('aria-label', paused
        ? 'Resume the movement of the San Diego photos in the hero'
        : 'Pause the movement of the San Diego photos in the hero');
      syncOrbitPause();
    };

    btn.addEventListener('click', function () {
      manualPaused = !manualPaused;
      marqueeSync();
    });

    // Stop while keyboard focus is inside the image band (same as hover)
    ebm.addEventListener('focusin', function () {
      focusPaused = true;
      marqueeSync();
    });
    ebm.addEventListener('focusout', function (e) {
      if (!ebm.contains(e.relatedTarget)) {
        focusPaused = false;
        marqueeSync();
      }
    });

    marqueeSync();
  }

  /* ---------------------------------------------------------------------- *\
   * Orbit Cards Hero: a few San Diego photos orbit slowly around the V&A
   * monogram on desktop. They stay behind the copy, never over the headline.
   * ---------------------------------------------------------------------- */
  function initOrbit() {
    if (!gsap || reduce()) return;
    if (!window.matchMedia || !window.matchMedia('(min-width: 1100px)').matches) return;
    var hero = doc.querySelector('.hero');
    var stage = hero && hero.querySelector('.monogram-stage');
    if (!hero || !stage || hero.querySelector('.hero-orbit')) return;

    var CARDS = [
      { src: './images/skyline.webp', alt: 'Illustrative San Diego photograph: downtown skyline across the bay', w: 146, ar: '3 / 2', a: 32 },
      { src: './images/tower.webp', alt: 'Illustrative San Diego photograph: California Tower in Balboa Park', w: 104, ar: '3 / 4', a: 140 },
      { src: './images/coronado.webp', alt: 'Illustrative San Diego photograph: Coronado Bridge over the bay', w: 134, ar: '16 / 10', a: 214 },
      { src: './images/library.webp', alt: 'Illustrative San Diego photograph: San Diego Central Library dome', w: 112, ar: '4 / 3', a: 322 }
    ];

    var orbit = doc.createElement('div');
    orbit.className = 'hero-orbit';
    orbit.setAttribute('role', 'group');
    orbit.setAttribute('aria-label', 'Illustrative San Diego photographs around the Valdes monogram');
    var ring = doc.createElement('div');
    ring.className = 'hero-orbit__ring';
    var spins = [];
    var cards = [];

    for (var i = 0; i < CARDS.length; i++) {
      var c = CARDS[i];
      var angle = c.a * Math.PI / 180;
      var card = doc.createElement('div');
      card.className = 'hero-orbit__card';
      card.style.setProperty('--w', c.w + 'px');
      card.style.setProperty('--ar', c.ar);
      // Wide, shallow ellipse: the cards pass to the sides and top of the
      // monogram and stay clear of the caption below it.
      card.style.left = (50 + 47 * Math.cos(angle)).toFixed(2) + '%';
      card.style.top = (50 + 28 * Math.sin(angle)).toFixed(2) + '%';
      var spin = doc.createElement('div');
      spin.className = 'hero-orbit__spin';
      var img = doc.createElement('img');
      img.src = c.src;
      img.alt = c.alt;
      img.width = c.w;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.draggable = false;
      spin.appendChild(img);
      card.appendChild(spin);
      ring.appendChild(card);
      cards.push(card);
      spins.push(spin);
    }
    orbit.appendChild(ring);
    hero.insertBefore(orbit, hero.firstChild);

    function place() {
      var sr = stage.getBoundingClientRect();
      var hr = hero.getBoundingClientRect();
      if (!sr.width || !sr.height) return;
      var sx = sr.width / (stage.offsetWidth || sr.width);
      var sy = sr.height / (stage.offsetHeight || sr.height);
      var w = sr.width / (sx || 1);
      var h = sr.height / (sy || 1);
      var left = (sr.left - hr.left) / (sx || 1);
      var top = (sr.top - hr.top) / (sy || 1);
      orbit.style.left = (left - w * 0.10).toFixed(1) + 'px';
      orbit.style.top = (top - h * 0.08).toFixed(1) + 'px';
      orbit.style.width = (w * 1.20).toFixed(1) + 'px';
      orbit.style.height = (h * 1.16).toFixed(1) + 'px';
    }
    place();
    window.addEventListener('resize', place, { passive: true });
    window.setTimeout(place, 1500);
    window.setTimeout(place, 2600);

    var DURATION = 96;
    orbitTweens.push(gsap.to(ring, { rotation: 360, duration: DURATION, ease: 'none', repeat: -1, transformOrigin: '50% 50%' }));
    for (var k = 0; k < spins.length; k++) {
      orbitTweens.push(gsap.to(spins[k], { rotation: -360, duration: DURATION, ease: 'none', repeat: -1, transformOrigin: '50% 50%' }));
    }
    // One-time entrance for the photo cards
    gsap.from(cards, { opacity: 0, scale: 0.86, y: 14, duration: 0.8, stagger: 0.09, ease: 'power3.out', delay: 0.2, transformOrigin: '50% 50%' });

    if ('IntersectionObserver' in window) {
      try {
        new IntersectionObserver(function (entries) {
          orbitOffscreen = !entries[0].isIntersecting;
          syncOrbitPause();
        }, { threshold: 0.01 }).observe(hero);
      } catch (e) {}
    }
  }

  /* ---------------------------------------------------------------------- *\
   * Scroll Gradient Reveal: a soft gold-to-ivory hill with a wine field rises
   * once at the Gallery → Attorney transition. Native scroll, no pinning.
   * ---------------------------------------------------------------------- */
  function initSgr() {
    var attorney = doc.getElementById('attorney');
    if (!attorney || doc.querySelector('.sgr')) return;
    var sgr = doc.createElement('div');
    sgr.className = 'sgr';
    sgr.setAttribute('aria-hidden', 'true');
    var hill = doc.createElement('div');
    hill.className = 'sgr__hill';
    sgr.appendChild(hill);
    attorney.parentNode.insertBefore(sgr, attorney);
    if (!gsap || !ST || reduce()) return;
    gsap.fromTo(hill,
      { yPercent: 66, scaleX: 0.92 },
      {
        yPercent: 0,
        scaleX: 1.04,
        ease: 'none',
        scrollTrigger: {
          trigger: sgr,
          start: 'top bottom',
          end: 'bottom 55%',
          scrub: 0.6,
          invalidateOnRefresh: true
        }
      }
    );
  }

  /* ---------------------------------------------------------------------- *\
   * Popup Cards inspiration: the four process steps stand up from the floor
   * with a small wave, once. Same GSAP engine as the existing section reveal.
   * ---------------------------------------------------------------------- */
  function initPopup() {
    if (!gsap || !ST || reduce()) return;
    var steps = doc.querySelectorAll('.steps .step');
    if (!steps.length) return;
    gsap.fromTo(steps,
      { rotateX: 46, y: 26, transformOrigin: '50% 100%', transformPerspective: 900 },
      {
        rotateX: 0,
        y: 0,
        duration: 0.85,
        stagger: 0.09,
        ease: 'power3.out',
        scrollTrigger: { trigger: steps[0].parentNode, start: mobileEntry('top 80%'), once: true }
      }
    );
  }

  /* ---------------------------------------------------------------------- *\
   * Halftone wordmark footer (from the supplied Google Doc component)
   * A giant "Valdes" wordmark printed as a field of halftone dots, sized by
   * how much of each letter covers its grid cell, cropped by the bottom edge.
   * The pointer parts the dots on springs and warms them from ivory to muted
   * gold; a click sends a shock ring through the word. It sits under the link
   * row, hairline and back-to-top link, inside the existing site footer, with
   * real Valdes content. Static when the pointer is coarse or motion is reduced,
   * with a plain text fallback if the canvas cannot start.
   * ---------------------------------------------------------------------- */
  function initHwf() {
    if (doc.querySelector('.hwf-root')) return;
    var footer = doc.querySelector('footer.footer');
    if (!footer) return;

    var root = doc.createElement('div');
    root.className = 'hwf-root';
    root.innerHTML = [
      '<div class="hwf-inner">',
        '<div class="hwf-top">',
          '<div class="hwf-brand">',
            '<span class="hwf-brand__name">Valdes &amp; Associates, A.P.C.</span>',
            '<span class="hwf-brand__meta">&copy; 2026 Concept preview &middot; San Diego, CA</span>',
          '</div>',
          '<nav class="hwf-col" aria-label="Explore the page">',
            '<h2>Explore</h2>',
            '<ul>',
              '<li><a href="#about">About</a></li>',
              '<li><a href="#services">Services</a></li>',
              '<li><a href="#gallery">Gallery</a></li>',
              '<li><a href="#attorney">Attorney</a></li>',
            '</ul>',
          '</nav>',
          '<nav class="hwf-col" aria-label="Practice and next step">',
            '<h2>Next step</h2>',
            '<ul>',
              '<li><a href="#process">Process</a></li>',
              '<li><a href="#faq">FAQ</a></li>',
              '<li><a href="#consultation">Consultation</a></li>',
            '</ul>',
          '</nav>',
          '<nav class="hwf-col hwf-col--visit" aria-label="Visit and contact">',
            '<h2>Visit &amp; contact</h2>',
            '<ul>',
              '<li><a href="tel:+16195953107">619-595-3107</a></li>',
              '<li><a class="hwf-break" href="mailto:valdeslawassociates@gmail.com">valdeslawassociates@gmail.com</a></li>',
              '<li>402 W Broadway, Suite 400<br>San Diego, CA 92101</li>',
              '<li><a href="https://www.google.com/maps/search/?api=1&amp;query=Valdes+%26+Associates+402+W+Broadway+Suite+400+San+Diego+CA+92101" target="_blank" rel="noopener noreferrer">Open in Google Maps<span class="hwf-sr"> (opens in a new tab)</span></a></li>',
            '</ul>',
          '</nav>',
        '</div>',
        '<div class="hwf-rule">',
          '<span>Se habla espa&ntilde;ol &middot; English &amp; Spanish</span>',
          '<a class="hwf-up" href="#top">Back to top <span aria-hidden="true">&#8593;</span></a>',
        '</div>',
      '</div>',
      '<div class="hwf-mark" aria-hidden="true">',
        '<canvas></canvas>',
        '<div class="hwf-fallback">Valdes</div>',
      '</div>'
    ].join('');
    footer.appendChild(root);
    initHwfCanvas(root);
  }

  function initHwfCanvas(root) {
    var mark = root.querySelector('.hwf-mark');
    var canvas = mark && mark.querySelector('canvas');
    if (!mark || !canvas) return;
    var ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) {}
    if (!ctx) return;

    var WORD = 'Valdes';
    var INK = [247, 240, 216];
    var WARM = [201, 161, 90];
    var INK_RGB = 'rgb(247,240,216)';
    var BG = '#2a000d';
    var DOT_ALPHA = 0.9;
    var CROP = 0.22;
    var REACH = 80;
    var GRAIN = 0.045;
    var reduced = reduce();
    var w = 0, h = 0, dpr = 1;
    var px = -1e5, py = -1e5;
    var raf = 0, visible = true, awake = false;
    var ring = { x: 0, y: 0, t: -1 };
    var dots = new Float32Array(0), count = 0;
    var grainTile = null;

    function face(size) {
      return '400 ' + size + 'px Gloock, Georgia, "Times New Roman", serif';
    }

    function layout() {
      var rect = mark.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      // Draw the word once into a 1x mask, sized to fill the width.
      var mask = doc.createElement('canvas');
      mask.width = w;
      mask.height = h;
      var m = mask.getContext('2d', { willReadFrequently: true });
      if (!m) return;
      m.font = face(100);
      var measured = m.measureText(WORD).width;
      if (!measured) return;
      var fit = (w / measured) * 100 * 1.01;
      m.font = face(fit);
      var box = m.measureText(WORD);
      var cap = box.actualBoundingBoxAscent || fit * 0.72;
      m.fillStyle = '#000';
      m.textAlign = 'center';
      m.textBaseline = 'alphabetic';
      m.fillText(WORD, w / 2, h + cap * CROP);
      var img = m.getImageData(0, 0, w, h).data;

      // Each dot is sized by letter coverage of its cell (3x3 samples).
      var gap = w < 640 ? 4.5 : 6;
      var cols = Math.ceil(w / gap);
      var rows = Math.ceil(h / gap);
      var tmp = [];
      for (var gy = 0; gy < rows; gy++) {
        for (var gx = 0; gx < cols; gx++) {
          var sum = 0;
          for (var sy = 0; sy < 3; sy++) {
            for (var sx = 0; sx < 3; sx++) {
              var px0 = Math.min(w - 1, Math.floor(gx * gap + ((sx + 0.5) * gap) / 3));
              var py0 = Math.min(h - 1, Math.floor(gy * gap + ((sy + 0.5) * gap) / 3));
              sum += img[(py0 * w + px0) * 4 + 3];
            }
          }
          var cov = sum / (9 * 255);
          if (cov < 0.06) continue;
          var hx = gx * gap + gap / 2;
          var hy = gy * gap + gap / 2;
          tmp.push(hx, hy, 0, 0, hx, hy, Math.sqrt(cov) * gap * 0.56);
        }
      }
      dots = new Float32Array(tmp);
      count = tmp.length / 7;

      // A small fixed tile of print grain, drawn once and laid over every frame.
      if (!grainTile) {
        grainTile = doc.createElement('canvas');
        grainTile.width = 256;
        grainTile.height = 256;
        var g = grainTile.getContext('2d');
        if (g) {
          var id = g.createImageData(256, 256);
          for (var i = 0; i < id.data.length; i += 4) {
            var v = Math.floor(Math.random() * 255);
            id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
            id.data[i + 3] = Math.random() < 0.5 ? 0 : 255;
          }
          g.putImageData(id, 0, 0);
        }
      }
      awake = true;
    }

    function draw(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, w, h);

      var push = reduced ? 0 : REACH;
      var ringAge = ring.t < 0 ? 1e9 : now - ring.t;
      var ringR = ringAge * 0.9;
      var moving = false;

      ctx.globalAlpha = DOT_ALPHA;
      for (var i = 0; i < count; i++) {
        var j = i * 7;
        var x = dots[j], y = dots[j + 1], vx = dots[j + 2], vy = dots[j + 3];
        var hx = dots[j + 4], hy = dots[j + 5];
        if (!reduced) {
          if (ringAge < 900) {
            var rdx = hx - ring.x, rdy = hy - ring.y;
            var rd = Math.sqrt(rdx * rdx + rdy * rdy) + 0.001;
            var band = 1 - Math.min(1, Math.abs(rd - ringR) / 26);
            if (band > 0) {
              var f = band * 3.2 * (1 - ringAge / 900);
              vx += (rdx / rd) * f;
              vy += (rdy / rd) * f;
            }
          }
          var ddx = x - px, ddy = y - py;
          var d2 = ddx * ddx + ddy * ddy;
          if (push > 0 && d2 < push * push) {
            var d = Math.sqrt(d2) + 0.001;
            var pf = (1 - d / push) * 2.6;
            vx += (ddx / d) * pf;
            vy += (ddy / d) * pf;
          }
          vx = (vx + (hx - x) * 0.05) * 0.84;
          vy = (vy + (hy - y) * 0.05) * 0.84;
          x += vx;
          y += vy;
          if (Math.abs(vx) + Math.abs(vy) > 0.02 || Math.abs(x - hx) + Math.abs(y - hy) > 0.05) {
            moving = true;
          } else {
            x = hx; y = hy; vx = 0; vy = 0;
          }
          dots[j] = x; dots[j + 1] = y; dots[j + 2] = vx; dots[j + 3] = vy;
        }
        var warmth = Math.sqrt((x - hx) * (x - hx) + (y - hy) * (y - hy)) / 28;
        var k = warmth > 1 ? 1 : warmth;
        if (k > 0.02) {
          ctx.fillStyle = 'rgb(' + Math.round(INK[0] + (WARM[0] - INK[0]) * k) + ',' + Math.round(INK[1] + (WARM[1] - INK[1]) * k) + ',' + Math.round(INK[2] + (WARM[2] - INK[2]) * k) + ')';
        } else {
          ctx.fillStyle = INK_RGB;
        }
        ctx.beginPath();
        ctx.arc(x, y, dots[j + 6], 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (grainTile) {
        ctx.globalAlpha = GRAIN;
        ctx.globalCompositeOperation = 'overlay';
        var pattern = ctx.createPattern(grainTile, 'repeat');
        if (pattern) {
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, w, h);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      awake = moving || ringAge < 900;
    }

    function loop(now) {
      raf = 0;
      if (!visible) return;
      draw(now);
      if (awake) raf = window.requestAnimationFrame(loop);
    }

    function wake() {
      awake = true;
      if (!raf && visible) raf = window.requestAnimationFrame(loop);
    }

    function onMove(e) {
      if (reduced || e.pointerType !== 'mouse') return;
      var b = canvas.getBoundingClientRect();
      px = e.clientX - b.left;
      py = e.clientY - b.top;
      wake();
    }
    function onLeave() {
      px = -1e5;
      py = -1e5;
      wake();
    }
    function onDown(e) {
      if (reduced || e.pointerType !== 'mouse') return;
      var b = canvas.getBoundingClientRect();
      ring = { x: e.clientX - b.left, y: e.clientY - b.top, t: performance.now() };
      wake();
    }

    mark.addEventListener('pointermove', onMove, { passive: true });
    mark.addEventListener('pointerleave', onLeave, { passive: true });
    mark.addEventListener('pointerdown', onDown, { passive: true });

    layout();
    draw(performance.now());
    root.setAttribute('data-ready', 'true');

    if ('ResizeObserver' in window) {
      try {
        new ResizeObserver(function () { layout(); wake(); }).observe(mark);
      } catch (e) {}
    } else {
      window.addEventListener('resize', function () { layout(); wake(); }, { passive: true });
    }
    if ('IntersectionObserver' in window) {
      try {
        new IntersectionObserver(function (entries) {
          visible = entries[0] ? entries[0].isIntersecting : true;
          if (visible) wake();
        }, { threshold: 0.01 }).observe(mark);
      } catch (e) {}
    }
    // A web font that lands late re-sets the word in its real face.
    if (doc.fonts && doc.fonts.load) {
      try {
        doc.fonts.load(face(100), WORD).then(function () { layout(); wake(); }, function () {});
      } catch (e) {}
    }
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(function () { layout(); wake(); });
    }
    if (reduceQuery && reduceQuery.addEventListener) {
      reduceQuery.addEventListener('change', function (e) {
        reduced = e.matches;
        if (reduced) { px = -1e5; py = -1e5; ring.t = -1; }
        layout();
        wake();
      });
    }
  }

  /* ---------------------------------------------------------------------- *\
   * GSAP word-by-word reveal
   * ---------------------------------------------------------------------- */
  var SKIP = [
    '.sr-only', 'noscript', 'script', 'style', 'svg', 'canvas',
    '[aria-hidden="true"]', '.glass-reveal', '.ebm', '.hero-marquee',
    '.arc', '.assistant', 'dialog', '.gradient-menu', '.nav', '.skip-link',
    '.cursor', '.scene-rail', '.hwf-root', '.footer__bottom', 'input', 'textarea', 'select',
    '[contenteditable]', '.faq-item__panel', '.hero__actions', '.marquee-toggle',
    // gradient-clipped single glyphs: keep them whole (no word split needed)
    '.attorney__emblem-mark', '.reputation__value'
  ].join(', ');

  var GROUP = 'h1, h2, h3, h4, p, blockquote, figcaption, dt, dd, button, a, label';

  var PRESET = {
    heading: { st: 0.038, dur: 0.62, y: 14 },
    body: { st: 0.014, dur: 0.48, y: 9 },
    utility: { st: 0.008, dur: 0.4, y: 6 }
  };

  function typeOf(group) {
    var tag = group.tagName;
    var cls = typeof group.className === 'string' ? group.className : '';
    if (/^H[1-4]$/.test(tag)) return 'heading';
    if (tag === 'BUTTON' || tag === 'A' || tag === 'DT' || tag === 'DD') return 'utility';
    if (/(^|\s)(btn|btn--primary|btn--outline|card__link|hero__cue|kicker|card__tag|step__of|fine|hero__notice|hero__stage-note|footer__legal|brand__sub)(\s|$)/.test(cls)) return 'utility';
    return 'body';
  }

  // Split one text node into word spans, keeping spaces as real text nodes.
  function splitTextNode(node) {
    var parent = node.parentElement;
    if (!parent) return null;
    var parts = node.nodeValue.split(/(\s+)/);
    var hasWord = parts.some(function (p) { return p && !/^\s+$/.test(p); });
    if (!hasWord) return null;

    var host = parent;
    var cs = window.getComputedStyle(parent);
    var flexy = /flex|grid/.test(cs.display);
    if (flexy) {
      host = doc.createElement('span');
      host.className = 'vw-wrap';
      parent.insertBefore(host, node);
      host.appendChild(node);
    }
    var frag = doc.createDocumentFragment();
    var words = [];
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.appendChild(doc.createTextNode(part));
      } else {
        var span = doc.createElement('span');
        span.className = 'vw';
        span.textContent = part;
        frag.appendChild(span);
        words.push(span);
      }
    }
    host.replaceChild(frag, node);
    return words;
  }

  function splitCopy() {
    var body = doc.body;
    if (!body) return null;

    var groups = [];
    var seen = typeof Map !== 'undefined' ? new Map() : null;
    var hero = { title: [], lede: [], util: [] };

    var walker = doc.createTreeWalker(body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !/\S/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        var parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var parent = node.parentElement;
      if (!parent || !parent.isConnected) continue;
      var group = parent.closest(GROUP);
      if (!group || group.closest(SKIP)) continue;

      var words = splitTextNode(node);
      if (!words || !words.length) continue;

      if (group.closest('.hero')) {
        if (group.closest('.hero__title')) hero.title = hero.title.concat(words);
        else if (group.closest('.hero__lede')) hero.lede = hero.lede.concat(words);
        else hero.util = hero.util.concat(words);
      } else if (seen) {
        var entry = seen.get(group);
        if (!entry) {
          entry = { el: group, type: typeOf(group), words: [] };
          seen.set(group, entry);
          groups.push(entry);
        }
        entry.words = entry.words.concat(words);
      }
    }
    return { groups: groups, hero: hero };
  }

  function revealGroupGsap(entry) {
    var p = PRESET[entry.type] || PRESET.body;
    var phone = isPhone();
    gsap.fromTo(entry.words,
      { opacity: 0, y: p.y * (phone ? 0.6 : 1) },
      {
        opacity: 1,
        y: 0,
        duration: p.dur * (phone ? 0.86 : 1),
        stagger: p.st * (phone ? 0.85 : 1),
        ease: 'power3.out',
        // Elements at the very bottom of the page can never reach 88% of the
        // viewport, so they start as soon as they enter it.
        scrollTrigger: { trigger: entry.el, start: entry.el.closest('footer') ? 'top bottom-=8' : mobileEntry('top 88%'), once: true }
      }
    );
  }

  function playHero(hero) {
    var phone = isPhone();
    var tl = gsap.timeline({ delay: 0.02 });
    if (hero.title.length) {
      tl.fromTo(hero.title,
        { opacity: 0, y: phone ? 9 : 14 },
        { opacity: 1, y: 0, duration: phone ? 0.46 : 0.56, stagger: phone ? 0.036 : 0.048, ease: 'power3.out' },
        0
      );
    }
    if (hero.lede.length) {
      tl.fromTo(hero.lede,
        { opacity: 0, y: phone ? 5 : 8 },
        { opacity: 1, y: 0, duration: phone ? 0.4 : 0.46, stagger: phone ? 0.010 : 0.012, ease: 'power2.out' },
        0.14
      );
    }
    if (hero.util.length) {
      tl.fromTo(hero.util,
        { opacity: 0, y: phone ? 4 : 6 },
        { opacity: 1, y: 0, duration: 0.38, stagger: 0.01, ease: 'power2.out' },
        0.22
      );
    }
  }

  function whenIntroClear(cb) {
    var started = performance.now();
    var seen = false;
    var done = false;
    var skip = function () {
      try { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); } catch (e) {}
    };
    var finish = function () {
      if (done) return;
      done = true;
      window.removeEventListener('wheel', skip);
      cb();
    };
    var tick = function () {
      if (done) return;
      if (doc.querySelector('.glass-reveal')) {
        if (!seen) {
          seen = true;
          window.addEventListener('wheel', skip, { passive: true });
        }
        window.requestAnimationFrame(tick);
        return;
      }
      if (seen) { finish(); return; }
      if (performance.now() - started > 220) { finish(); return; }
      window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  }

  function initReveal() {
    if (!gsap || !ST || reduce()) return;
    var copy = splitCopy();
    if (!copy) return;

    for (var i = 0; i < copy.groups.length; i++) {
      if (copy.groups[i].words.length) revealGroupGsap(copy.groups[i]);
    }
    if (copy.hero.title.length || copy.hero.lede.length || copy.hero.util.length) {
      whenIntroClear(function () { playHero(copy.hero); });
    }
    try { ST.refresh(); } catch (e) {}
  }

  /* ---------------------------------------------------------------------- *\
   * Boot: wait for the compiled app to mount its sections
   * ---------------------------------------------------------------------- */
  function boot() {
    initRail();
    initSgr();
    initHwf();
    if (reduce()) return; // static, readable version
    initMarquee();
    initOrbit();
    initReveal();
    initPopup();
    try { if (ST) ST.refresh(); } catch (e) {}
  }

  function whenMounted(cb) {
    if (doc.querySelector('#top') && doc.querySelector('.hero-marquee') && doc.querySelector('.creds') && doc.querySelector('footer.footer')) {
      cb();
      return;
    }
    var fired = false;
    var run = function () {
      if (fired) return;
      if (doc.querySelector('#top') && doc.querySelector('.hero-marquee') && doc.querySelector('.creds') && doc.querySelector('footer.footer')) {
        fired = true;
        try { mo.disconnect(); } catch (e) {}
        window.clearInterval(poll);
        cb();
      }
    };
    var mo = new MutationObserver(run);
    mo.observe(doc.documentElement, { childList: true, subtree: true });
    var poll = window.setInterval(run, 40);
    window.addEventListener('load', run, { once: true });
    window.setTimeout(function () {
      if (!fired) { fired = true; try { mo.disconnect(); } catch (e) {} window.clearInterval(poll); cb(); }
    }, 3000);
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', function () { whenMounted(boot); }, { once: true });
  } else {
    whenMounted(boot);
  }
})();
