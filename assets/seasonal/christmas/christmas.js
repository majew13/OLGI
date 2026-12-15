/*!
 * OLGI – sezonowa nakładka świąteczno-zimowa (tylko warstwa wizualna).
 *
 * Plik jest ładowany na każdej stronie, ale sam waży kilka kB i NICZEGO nie zmienia,
 * dopóki nakładka nie jest aktywna. Style (christmas.css) i grafiki SVG są pobierane
 * dopiero w okresie świątecznym albo w trybie podglądu.
 *
 * Podgląd:            https://olgi.pl/?seasonal=christmas
 * Wymuszone wyłączenie: https://olgi.pl/?seasonal=off
 * (działa tylko dla danego adresu; nic nie jest zapisywane w cookies ani localStorage)
 */
(function () {
  'use strict';

  // =====================================================================
  // KONFIGURACJA – tu włączasz/wyłączasz nakładkę i poszczególne elementy
  // =====================================================================
  var CHRISTMAS_CONFIG = {
    enabled: true,               // false = nakładka całkowicie wyłączona (również w podglądzie)
    timezone: 'Europe/Warsaw',   // strefa czasowa, według której liczone są daty
    startMonth: 12,              // początek: miesiąc (1–12)
    startDay: 20,                // początek: dzień – od godz. 00:00
    endMonth: 12,                // koniec: miesiąc
    endDay: 27,                  // koniec: dzień WŁĄCZNIE (nakładka znika o 00:00 następnego dnia)

    decorations: {
      santaHat: true,            // czapka Mikołaja na logo w nagłówku
      buttonSnow: true,          // śnieg na górnej krawędzi głównych przycisków CTA
      frost: true,               // szron w narożnikach wybranych sekcji
      christmasLights: true,     // girlandy lampek na granicach sekcji
      snowfall: false            // padający śnieg (domyślnie wyłączony)
    },

    animation: {
      lights: true,              // powolne rozjaśnianie/przygasanie lampek
      snowfall: false            // animacja padającego śniegu (działa razem z decorations.snowfall)
    },

    previewEnabled: true         // false = parametry ?seasonal=christmas / ?seasonal=off są ignorowane
  };
  // =====================================================================

  var NS = 'olgi-christmas';
  if (window.__olgiChristmas) return;             // ochrona przed podwójną inicjalizacją
  var script = document.currentScript;
  var BASE = script ? script.src.replace(/[^/]*$/, '') : 'assets/seasonal/christmas/';

  // ---------- harmonogram ----------
  function warsawMonthDay(now) {
    try {
      var parts = new Intl.DateTimeFormat('en-GB', { timeZone: CHRISTMAS_CONFIG.timezone, month: 'numeric', day: 'numeric' }).formatToParts(now);
      var m = 0, d = 0;
      parts.forEach(function (p) { if (p.type === 'month') m = +p.value; if (p.type === 'day') d = +p.value; });
      return m * 100 + d;
    } catch (e) {
      return (now.getMonth() + 1) * 100 + now.getDate(); // bardzo stare przeglądarki: czas lokalny
    }
  }
  function inSeason(now) {
    var md = warsawMonthDay(now || new Date());
    var a = CHRISTMAS_CONFIG.startMonth * 100 + CHRISTMAS_CONFIG.startDay;
    var b = CHRISTMAS_CONFIG.endMonth * 100 + CHRISTMAS_CONFIG.endDay;
    return a <= b ? (md >= a && md <= b) : (md >= a || md <= b); // obsługa okresu na przełomie roku
  }
  function preview() {
    if (!CHRISTMAS_CONFIG.previewEnabled) return null;
    var v = null;
    try { v = new URLSearchParams(window.location.search).get('seasonal'); } catch (e) {}
    return v === 'christmas' ? 'on' : v === 'off' ? 'off' : null;
  }
  function shouldBeActive() {
    if (!CHRISTMAS_CONFIG.enabled) return false;
    var p = preview();
    if (p === 'on') return true;
    if (p === 'off') return false;
    return inSeason(new Date());
  }

  // ---------- pomocnicze ----------
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var dec = CHRISTMAS_CONFIG.decorations;
  var active = false, cssLink = null, resizeTimer = null;

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    e.className = cls;
    e.setAttribute('aria-hidden', 'true');
    e.setAttribute('data-' + NS, '');
    if (parent) parent.appendChild(e);
    return e;
  }
  function host(node) { node.classList.add(NS + '-host'); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function loadCss(done) {
    if (cssLink) { if (cssLink.sheet) done(); else cssLink.addEventListener('load', done, { once: true }); return; }
    cssLink = document.createElement('link');
    cssLink.rel = 'stylesheet';
    cssLink.href = BASE + 'christmas.css';
    cssLink.setAttribute('data-' + NS, '');
    cssLink.addEventListener('load', done, { once: true });
    document.head.appendChild(cssLink);
  }

  // ---------- A. czapka na logo ----------
  function addHat() {
    Array.prototype.forEach.call(document.querySelectorAll('.header .header__logo'), function (logo) {
      if (logo.querySelector('.' + NS + '-hat')) return;
      host(logo);
      el('span', NS + '-hat', logo);
    });
  }

  // ---------- B. śnieg na przyciskach CTA ----------
  var CTA = [
    '.header .nav > .btn',                      // Kontakt w menu
    '.hero__cta .btn:not(.btn--ghost)',         // główne CTA w hero
    '.section-cta .btn',                        // CTA pod modelami współpracy i FAQ
    '.partners__body .btn'                      // podstrona Współpraca
  ].join(',');
  function addButtonSnow() {
    Array.prototype.forEach.call(document.querySelectorAll(CTA), function (b) {
      if (b.closest('.cookie-bar, form, .thanks')) return; // nigdy cookies, formularze i popup
      if (b.querySelector('.' + NS + '-snowcap')) return;
      host(b);
      el('span', NS + '-snowcap', b);
    });
  }

  // ---------- C. szron ----------
  function addFrost() {
    var targets = [];
    var hero = document.querySelector('main .hero, main .page-hero');
    if (hero) targets.push([hero, ['tr']]);
    Array.prototype.forEach.call(document.querySelectorAll('main > section.bg-ink'), function (s) { targets.push([s, ['tl', 'br']]); });
    targets.forEach(function (t) {
      var s = t[0];
      if (s.querySelector(':scope > .' + NS + '-frost')) return;
      host(s);
      s.classList.add(NS + '-isolate');
      var dark = s.classList.contains('bg-ink');
      t[1].forEach(function (corner) {
        el('span', NS + '-frost ' + NS + '-frost--' + corner + (dark ? ' ' + NS + '-frost--dark' : ''), s);
      });
    });
  }

  // ---------- D. lampki ----------
  var COLORS = ['#d24b45', '#3d9a68', '#4a7fd4', '#f2c25c'];
  function garlandSvg(width) {
    var narrow = width < 600;
    var gap = narrow ? 46 : 64;
    var n = Math.max(6, Math.round(width / gap));
    var step = width / n, H = 30, wire = '', bulbs = '';
    var svgns = 'http://www.w3.org/2000/svg';
    for (var i = 0; i <= n; i++) {
      var x = i * step;
      if (i === 0) wire += 'M' + x.toFixed(1) + ' 3';
      else wire += ' Q' + (x - step / 2).toFixed(1) + ' 13 ' + x.toFixed(1) + ' 3';
      if (i < n) {
        var bx = x + step / 2, by = 8.2, c = COLORS[i % COLORS.length], rot = (i % 2 ? 1 : -1) * rand(6, 16);
        var dur = rand(3.2, 6.4).toFixed(2), delay = (-rand(0, 6)).toFixed(2);
        bulbs += '<g class="' + NS + '-bulb" style="--d:' + dur + 's;--dl:' + delay + 's" transform="translate(' + bx.toFixed(1) + ' ' + by + ') rotate(' + rot.toFixed(1) + ')">' +
          '<circle class="' + NS + '-glow" cx="0" cy="9" r="11" fill="url(#' + NS + '-g' + (i % COLORS.length) + ')"/>' +
          '<rect x="-2" y="0" width="4" height="4" rx="1" fill="#3a3a3a"/>' +
          '<ellipse class="' + NS + '-lamp" cx="0" cy="9" rx="3.4" ry="5.2" fill="' + c + '"/>' +
          '<ellipse cx="-1.1" cy="7.2" rx=".9" ry="1.8" fill="#fff" opacity=".55"/></g>';
      }
    }
    var defs = '<defs>' + COLORS.map(function (c, k) {
      return '<radialGradient id="' + NS + '-g' + k + '"><stop offset="0" stop-color="' + c + '" stop-opacity=".55"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient>';
    }).join('') + '</defs>';
    var svg = document.createElementNS(svgns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + width.toFixed(0) + ' ' + H);
    svg.setAttribute('width', width.toFixed(0));
    svg.setAttribute('height', H);
    svg.setAttribute('focusable', 'false');
    svg.innerHTML = defs + '<path d="' + wire + '" fill="none" stroke="#5c5c5c" stroke-width="1.2" stroke-opacity=".75"/>' + bulbs;
    return svg;
  }
  function lightTargets() {
    var list = Array.prototype.slice.call(document.querySelectorAll('main > section'), 1); // granice między sekcjami
    var footer = document.querySelector('body > footer.footer');
    if (footer) list.push(footer);
    return list;
  }
  function addLights() {
    lightTargets().forEach(function (s) {
      var g = s.querySelector(':scope > .' + NS + '-lights');
      if (!g) { host(s); g = el('div', NS + '-lights', s); }
      g.innerHTML = '';
      g.appendChild(garlandSvg(Math.max(320, s.clientWidth || document.documentElement.clientWidth)));
    });
    if (!CHRISTMAS_CONFIG.animation.lights) document.documentElement.classList.add(NS + '-static');
  }

  // ---------- E. padający śnieg (opcjonalny) ----------
  function addSnowfall() {
    if (!dec.snowfall || !CHRISTMAS_CONFIG.animation.snowfall || reduce.matches) return;
    if (document.querySelector('.' + NS + '-snowfall')) return;
    var box = el('div', NS + '-snowfall', document.body);
    var count = window.innerWidth < 700 ? 14 : 34;
    for (var i = 0; i < count; i++) {
      var f = el('i', NS + '-flake', box);
      var size = rand(2, 5.5);
      f.style.cssText = 'left:' + rand(0, 100).toFixed(2) + '%;width:' + size.toFixed(1) + 'px;height:' + size.toFixed(1) + 'px;opacity:' + rand(.35, .85).toFixed(2) +
        ';--fd:' + rand(14, 26).toFixed(1) + 's;--fdl:' + (-rand(0, 26)).toFixed(1) + 's;--fx:' + rand(-30, 30).toFixed(0) + 'px';
    }
  }

  // ---------- włączanie / wyłączanie ----------
  function decorate() {
    if (!active) return;
    if (dec.santaHat) addHat();
    if (dec.buttonSnow) addButtonSnow();
    if (dec.frost) addFrost();
    if (dec.christmasLights) addLights();
    addSnowfall();
  }
  function activate() {
    if (active) return;
    active = true;
    loadCss(function () {
      if (!active) return;
      document.documentElement.classList.add(NS);
      decorate();
    });
  }
  function deactivate() {
    if (!active && !cssLink) return;
    active = false;
    document.documentElement.classList.remove(NS, NS + '-static');
    Array.prototype.forEach.call(document.querySelectorAll('[data-' + NS + ']'), function (n) { n.parentNode && n.parentNode.removeChild(n); });
    Array.prototype.forEach.call(document.querySelectorAll('.' + NS + '-host'), function (n) { n.classList.remove(NS + '-host', NS + '-isolate'); });
    cssLink = null;
  }
  function sync() { if (shouldBeActive()) activate(); else deactivate(); }

  function onResize() {
    if (!active || !dec.christmasLights) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(addLights, 200);
  }

  function start() {
    sync();
    // strona otwarta podczas rozpoczęcia lub zakończenia okresu – sprawdzenie co minutę i po powrocie do karty
    setInterval(sync, 60 * 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
    window.addEventListener('resize', onResize, { passive: true });
  }

  window.__olgiChristmas = { config: CHRISTMAS_CONFIG, sync: sync, isActive: function () { return active; }, inSeason: inSeason };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
