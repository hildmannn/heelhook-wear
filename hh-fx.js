/* ============================================================
   heelhook.wear — FX kinéticos (no toca la lógica del carrito)
   cursor custom · luz del hero · parallax · tilt 3D · decode
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var wide = window.innerWidth >= 1024;

  /* ---------------- CURSOR CUSTOM ---------------- */
  function initCursor() {
    if (!fine || !wide || reduce) return;
    document.body.classList.add('has-cursor');
    var ring = document.createElement('div'); ring.className = 'cur-ring';
    var dot = document.createElement('div');  dot.className = 'cur-dot';
    document.body.appendChild(ring); document.body.appendChild(dot);

    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      requestAnimationFrame(loop);
    })();

    document.addEventListener('mouseover', function (e) {
      if (e.target.closest('a,button,.card,.filter,image-slot,input')) document.body.classList.add('cur-hot');
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest('a,button,.card,.filter,image-slot,input')) document.body.classList.remove('cur-hot');
    });
    document.addEventListener('mousedown', function () { document.body.classList.add('cur-down'); });
    document.addEventListener('mouseup', function () { document.body.classList.remove('cur-down'); });
  }

  /* ---------------- LUZ DIRECCIONAL DEL HERO ---------------- */
  function initHeroLight() {
    if (reduce) return;
    var hero = document.querySelector('.hero'); if (!hero) return;
    var spot = document.createElement('div'); spot.className = 'hero__spot';
    hero.insertBefore(spot, hero.firstChild);
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      spot.style.setProperty('--x', (e.clientX - r.left) + 'px');
      spot.style.setProperty('--y', (e.clientY - r.top) + 'px');
      spot.style.opacity = '1';
    });
    hero.addEventListener('mouseleave', function () { spot.style.opacity = '0'; });
  }

  /* ---------------- PARALLAX EN SCROLL ---------------- */
  function initParallax() {
    if (reduce) return;
    var items = [
      { el: document.querySelector('.hero__watermark'), speed: 0.18, rot: -4 },
      { el: document.querySelector('.hero__frame image-slot'), speed: -0.06 }
    ].filter(function (i) { return i.el; });
    var ticking = false;
    function update() {
      var y = window.scrollY || document.documentElement.scrollTop;
      items.forEach(function (i) {
        var off = y * i.speed;
        i.el.style.transform = 'translateY(' + off + 'px)' + (i.rot ? ' rotate(' + i.rot + 'deg)' : '');
      });
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  /* ---------------- TILT 3D EN CARDS ---------------- */
  function initTilt() {
    if (!fine || reduce) return;
    document.querySelectorAll('.card').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform =
          'perspective(900px) rotateX(' + (-py * 5).toFixed(2) + 'deg) rotateY(' + (px * 5).toFixed(2) + 'deg) translateY(-6px)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    });
  }

  /* ---------------- BOTÓN FLOTANTE MAGNÉTICO ---------------- */
  function initMagnetic() {
    if (!fine || reduce) return;
    document.querySelectorAll('[data-magnetic], .cart-fab').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - (r.left + r.width / 2);
        var y = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + (x * 0.28).toFixed(1) + 'px,' + (y * 0.28).toFixed(1) + 'px) scale(1.06)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------------- DECODE / SCRAMBLE AL ENTRAR ---------------- */
  var CHARS = 'ABCDEFGHKLMNPRSTUVXZ0123456789/#·░▒';
  function scramble(el) {
    var final = el.getAttribute('data-final');
    if (final == null) { final = el.textContent; el.setAttribute('data-final', final); }
    var total = final.length, frame = 0, speed = 1.6;
    var id = setInterval(function () {
      var revealed = Math.floor(frame / speed), out = '';
      for (var i = 0; i < total; i++) {
        var c = final[i];
        if (c === ' ') { out += ' '; continue; }
        out += i < revealed ? c : CHARS[(Math.random() * CHARS.length) | 0];
      }
      el.textContent = out; frame++;
      if (revealed >= total) { clearInterval(id); el.textContent = final; }
    }, 26);
  }
  function initDecode() {
    var targets = document.querySelectorAll('.eyebrow, .kicker, .hero__cap span, .about__media .badge, .cart-panel__head .sub');
    if (reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { scramble(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* ---------------- TÍTULOS: WIPE REVEAL ---------------- */
  function initTitleWipe() {
    if (reduce || !('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('fx-in');
          // fallback: tras la animación, dejar el título en estado natural visible
          var el = e.target;
          setTimeout(function () { el.classList.remove('fx-wipe', 'fx-in'); }, 1150);
          io.unobserve(el);
        }
      });
    }, { threshold: 0.4 });
    document.querySelectorAll('.section-title').forEach(function (t) { t.classList.add('fx-wipe'); io.observe(t); });
  }

  function init() {
    initCursor();
    initHeroLight();
    initParallax();
    initTilt();
    initMagnetic();
    initDecode();
    initTitleWipe();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
