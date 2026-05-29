/* ============================================================
   heelhook.wear — carrito + WhatsApp + interacciones
   ============================================================ */
(function () {
  'use strict';

  var WA_NUMBER = '5493584184241'; // +54 358 418 4241
  var STORE_KEY = 'hh_cart_v2';   // v2: keys include size

  // ---- price formatting (ARS) ----
  function ars(n) {
    return '$' + n.toLocaleString('es-AR');
  }

  // ---- cart key helpers ----
  // key format: "{id}" (no size) or "{id}::{SIZE}"
  function makeKey(id, size) { return size ? id + '::' + size : id; }
  function keyId(key)   { return key.split('::')[0]; }
  function keySize(key) { return key.split('::')[1] || null; }

  // ---- state ----
  var cart = load();
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  // product catalog is read from the DOM cards (keeps markup editable)
  var catalog = {};
  function indexCatalog() {
    document.querySelectorAll('.card[data-id]').forEach(function (card) {
      catalog[card.dataset.id] = {
        id:    card.dataset.id,
        name:  card.dataset.name,
        cat:   card.dataset.cat,
        price: parseInt(card.dataset.price, 10)
      };
    });
  }

  // ---- cart ops ----
  function add(id, size) {
    if (!catalog[id]) return;
    var key = makeKey(id, size);
    cart[key] = (cart[key] || 0) + 1;
    save(); render();
  }
  function setQty(key, q) {
    if (q <= 0) delete cart[key]; else cart[key] = q;
    save(); render();
  }

  function count() {
    return Object.keys(cart).reduce(function (s, k) { return s + cart[k]; }, 0);
  }
  function total() {
    return Object.keys(cart).reduce(function (s, k) {
      var p = catalog[keyId(k)];
      return s + (p ? p.price * cart[k] : 0);
    }, 0);
  }

  // ---- DOM refs ----
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var fab, fabCount, hcCount, panel, overlay, itemsEl, emptyEl, totalEl, waBtn, footEl;

  // ---- pick-size mode ----
  function enterPickSize(card) {
    cancelPickSize();
    card.classList.add('picking-size');
    var lbl = card.querySelector('.card__add .lbl');
    if (lbl) lbl.textContent = 'ELEGÍ UN TALLE';
  }
  function cancelPickSize() {
    document.querySelectorAll('.card.picking-size').forEach(function (c) {
      c.classList.remove('picking-size');
    });
    render(); // restores button labels
  }

  // ---- render ----
  function render() {
    var c = count();

    // header + fab counts
    if (hcCount) hcCount.textContent = c;
    if (fabCount) fabCount.textContent = c;
    if (fab) fab.setAttribute('data-empty', c ? '0' : '1');

    // mark added buttons (sum all sizes of a product)
    document.querySelectorAll('.card[data-id]').forEach(function (card) {
      if (card.classList.contains('picking-size')) return; // leave as-is while picking
      var btn = card.querySelector('.card__add');
      if (!btn) return;
      var id = card.dataset.id;
      var inCart = Object.keys(cart).reduce(function (s, k) {
        return s + (keyId(k) === id ? cart[k] : 0);
      }, 0);
      if (inCart) {
        btn.classList.add('added');
        btn.querySelector('.lbl').textContent = 'EN EL CARRITO (' + inCart + ')';
      } else {
        btn.classList.remove('added');
        btn.querySelector('.lbl').textContent = 'AGREGAR AL CARRITO';
      }
    });

    // cart rows
    if (!itemsEl) return;
    itemsEl.innerHTML = '';
    var keys = Object.keys(cart);
    if (!keys.length) {
      emptyEl.classList.add('show');
      footEl.style.display = 'none';
    } else {
      emptyEl.classList.remove('show');
      footEl.style.display = '';
      keys.forEach(function (key) {
        var p = catalog[keyId(key)]; if (!p) return;
        var sz = keySize(key);
        var q  = cart[key];
        var row = document.createElement('div');
        row.className = 'cart-row';
        row.innerHTML =
          '<div>' +
            '<div class="cart-row__cat">' + p.cat + '</div>' +
            '<div class="cart-row__name">' + p.name +
              (sz ? '<span class="cart-row__size"> / ' + sz + '</span>' : '') +
            '</div>' +
            '<div class="qty">' +
              '<button data-dec aria-label="Restar">−</button>' +
              '<span>' + q + '</span>' +
              '<button data-inc aria-label="Sumar">+</button>' +
            '</div>' +
          '</div>' +
          '<div class="cart-row__price">' + ars(p.price * q) + '</div>' +
          '<button class="cart-row__rm" data-rm>Quitar</button>';
        row.querySelector('[data-inc]').onclick = function () { setQty(key, q + 1); };
        row.querySelector('[data-dec]').onclick = function () { setQty(key, q - 1); };
        row.querySelector('[data-rm]').onclick  = function () { setQty(key, 0); };
        itemsEl.appendChild(row);
      });
      totalEl.textContent = ars(total());
    }

    // whatsapp link
    if (waBtn) {
      if (keys.length) { waBtn.removeAttribute('disabled'); waBtn.href = waLink(); }
      else             { waBtn.setAttribute('disabled', ''); waBtn.href = '#'; }
    }
  }

  function waLink() {
    var lines = Object.keys(cart).map(function (key) {
      var p  = catalog[keyId(key)];
      var sz = keySize(key);
      return '• ' + p.name +
        (sz ? ' (talle ' + sz + ')' : '') +
        ' (x' + cart[key] + ') — ' + ars(p.price * cart[key]);
    });
    var msg =
      '¡Hola! Me interesan los siguientes productos de heelhook.wear:\n\n' +
      lines.join('\n') +
      '\n\nTOTAL: ' + ars(total()) +
      '\n\n¿Me pasás más info y cómo coordinar el envío?';
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
  }

  // ---- panel open/close ----
  function openCart()  { panel.classList.add('open');    overlay.classList.add('open');    document.body.style.overflow = 'hidden'; }
  function closeCart() { panel.classList.remove('open'); overlay.classList.remove('open'); document.body.style.overflow = ''; }

  // ---- filters ----
  function initFilters() {
    var tabs      = document.querySelectorAll('.filter');
    var subGroups = document.querySelectorAll('.subfilters');
    var subBtns   = document.querySelectorAll('.subfilter');
    var emptyEl   = $('.grid-empty');
    var activeCat = 'todos';
    var activeSub = null;

    function apply() {
      var anyVisible = false;
      document.querySelectorAll('.card[data-id]').forEach(function (card) {
        var catOk = activeCat === 'todos' || card.dataset.cat.toLowerCase() === activeCat;
        var subOk = !activeSub || (card.dataset.sub || '').split(' ').indexOf(activeSub) !== -1;
        var show  = catOk && subOk;
        card.classList.toggle('hide', !show);
        if (show) anyVisible = true;
      });
      if (emptyEl) emptyEl.hidden = anyVisible;
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        activeCat = tab.dataset.filter;
        activeSub = null;
        subBtns.forEach(function (b) { b.classList.remove('active'); });
        subGroups.forEach(function (g) { g.hidden = g.dataset.for !== activeCat; });
        apply();
      });
    });

    subBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var s = btn.dataset.sub;
        if (activeSub === s) {
          activeSub = null;
          btn.classList.remove('active');
        } else {
          activeSub = s;
          subBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        }
        apply();
      });
    });
  }

  // ---- scroll progress bar ----
  function initScrollbar() {
    var bar = $('.scrollbar'); if (!bar) return;
    var tick = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    };
    window.addEventListener('scroll', tick, { passive: true });
    tick();
  }

  // ---- hero reveal ----
  function initHero() {
    var hero = $('.hero'); if (!hero) return;
    requestAnimationFrame(function () { setTimeout(function () { hero.classList.add('lit'); }, 120); });
  }

  // ---- animated stat counters ----
  function animateCount(el) {
    var target = parseFloat(el.dataset.count);
    var dur = 1400, start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = Math.round(target * eased);
      el.textContent = val.toLocaleString('es-AR');
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString('es-AR');
    }
    requestAnimationFrame(step);
  }

  // ---- filter counts ----
  function initFilterCounts() {
    document.querySelectorAll('.filter').forEach(function (tab) {
      var f = tab.dataset.filter;
      var n = f === 'todos'
        ? document.querySelectorAll('.card[data-id]').length
        : [].filter.call(document.querySelectorAll('.card[data-id]'), function (c) {
            return c.dataset.cat.toLowerCase() === f;
          }).length;
      var span = document.createElement('span');
      span.className = 'n'; span.textContent = String(n).padStart(2, '0');
      tab.appendChild(span);
    });
  }

  // ---- reveal on scroll + redlines ----
  function initReveal() {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal,.redline').forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          if (e.target.hasAttribute && e.target.hasAttribute('data-count')) animateCount(e.target);
          else {
            var c = e.target.querySelector ? e.target.querySelector('[data-count]') : null;
            if (c) animateCount(c);
          }
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal,.redline,[data-count]').forEach(function (el) { io.observe(el); });
  }

  // ---- wire up ----
  function init() {
    indexCatalog();
    fab      = $('.cart-fab'); fabCount = $('.fab-count', fab);
    hcCount  = $('.hc-count');
    panel    = $('.cart-panel'); overlay  = $('.cart-overlay');
    itemsEl  = $('.cart-items'); emptyEl  = $('.cart-empty');
    totalEl  = $('.cart-foot .total'); waBtn = $('.cart-wa'); footEl = $('.cart-foot');

    document.addEventListener('click', function (e) {
      // 1. clicking a size while in pick-size mode
      var szBtn = e.target.closest('.sz');
      if (szBtn && szBtn.closest('.card.picking-size') && !szBtn.classList.contains('out')) {
        var card = szBtn.closest('.card');
        add(card.dataset.id, szBtn.textContent.trim());
        card.classList.remove('picking-size');
        openCart();
        return;
      }

      // 2. "Agregar al carrito" button
      var addBtn = e.target.closest('.card__add');
      if (addBtn) {
        var card = addBtn.closest('.card');
        var available = card.querySelectorAll('.card__sizes .sz:not(.out)');
        if (available.length > 0) {
          enterPickSize(card);
        } else {
          add(card.dataset.id, null);
          openCart();
        }
        return;
      }

      // 3. cancel pick-size when clicking outside a picking card
      if (!e.target.closest('.card.picking-size')) {
        cancelPickSize();
      }

      if (e.target.closest('.js-open-cart')) { e.preventDefault(); openCart(); }
      if (e.target.closest('.js-close-cart')) { closeCart(); }
    });

    overlay.addEventListener('click', closeCart);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeCart(); cancelPickSize(); }
    });
    window.addEventListener('scroll', function () {
      if (document.querySelector('.card.picking-size')) cancelPickSize();
    }, { passive: true });

    initFilters();
    initFilterCounts();
    initScrollbar();
    initHero();
    initReveal();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
