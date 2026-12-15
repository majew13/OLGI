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

  var uid = 0;
  function svgEl(markup, cls, parent) {
    var wrap = el('span', cls, parent);
    wrap.innerHTML = markup;
    var svg = wrap.firstChild;
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    return wrap;
  }
  // pojawienie się elementu na ekranie (jednorazowo)
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add(NS + '-in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 }) : null;
  function reveal(node) { if (io && !reduce.matches) io.observe(node); else node.classList.add(NS + '-in'); }

  // ---------- A. czapka na logo (bryła, kołyszący się pompon, podskok po najechaniu) ----------
  var HAT = '<svg viewBox="0 0 70 56">' +
    '<defs>' +
      '<linearGradient id="#ID-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef5a4c"/><stop offset=".55" stop-color="#c8302c"/><stop offset="1" stop-color="#8f1d1f"/></linearGradient>' +
      '<radialGradient id="#ID-f" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f1f3f6"/><stop offset="1" stop-color="#cfd9e3"/></radialGradient>' +
      '<radialGradient id="#ID-s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
    '</defs>' +
    '<ellipse cx="25" cy="49" rx="22" ry="4.5" fill="url(#ID-s)"/>' +
    '<path fill="url(#ID-r)" d="M9 41C10 27 18 14 31 9c10-4 20-2 26 5 3 4 3 8 2 11-4-4-9-6-14-4-7 3-10 10-10 20z"/>' +
    '<path fill="#fff" opacity=".28" d="M14 33c3-10 9-17 17-21 4-2 9-2 12-1-8 1-15 7-20 16-2 3-5 5-9 6z"/>' +
    '<path fill="#6e1416" opacity=".35" d="M35 41c0-8 3-14 9-17 4-2 9-1 12 2-4-1-8 0-10 2-5 3-7 8-7 13z"/>' +
    '<path fill="url(#ID-f)" d="M7 37.5c1.6-2.2 4.2-1.8 5.6-.6 1.4-2 4.4-2 5.8-.3 1.5-1.8 4.6-1.8 6 0 1.5-1.7 4.5-1.6 5.8.2 1.6-1.6 4.4-1.3 5.6.6 2.4-.4 4.4 1.4 4.2 3.8 1.6 1.4 1.4 4-.4 5.2.6 2.2-1.2 4.2-3.4 4-1.2 1.8-4 2-5.4.6-1.4 1.6-4.2 1.6-5.6 0-1.5 1.5-4.3 1.5-5.8-.1-1.5 1.5-4.3 1.4-5.6-.4-2.4.4-4.4-1.6-4-3.8-1.8-1.2-2-3.8-.4-5.2-.3-1.8.6-3.4 2-4z"/>' +
    '<path fill="#fff" opacity=".8" d="M10 39.5c4-1.4 20-1.8 29-.4-8-.4-20 .2-29 .4z"/>' +
    '<g class="' + NS + '-pompom">' +
      '<circle cx="60" cy="27" r="6.6" fill="url(#ID-f)"/>' +
      '<circle cx="56.6" cy="24.6" r="3.2" fill="url(#ID-f)"/><circle cx="63.6" cy="24.2" r="3" fill="url(#ID-f)"/><circle cx="64.4" cy="29.8" r="3" fill="url(#ID-f)"/><circle cx="57" cy="30.6" r="3" fill="url(#ID-f)"/>' +
      '<ellipse cx="58" cy="24.4" rx="2.2" ry="1.4" fill="#fff"/>' +
    '</g></svg>';
  function addHat() {
    Array.prototype.forEach.call(document.querySelectorAll('.header .header__logo'), function (logo) {
      if (logo.querySelector('.' + NS + '-hat')) return;
      host(logo);
      var id = NS + '-h' + (++uid);
      svgEl(HAT.replace(/#ID/g, '#' + id).replace(/id="#/g, 'id="'), NS + '-hat', logo);
    });
  }

  // ---------- B. śnieg na przyciskach CTA (gruba czapa, sople, osiadanie, iskierki) ----------
  var CTA = [
    '.header .nav > .btn',                      // Kontakt w menu
    '.hero__cta .btn:not(.btn--ghost)',         // główne CTA w hero
    '.section-cta .btn',                        // CTA pod modelami współpracy i FAQ
    '.partners__body .btn'                      // podstrona Współpraca
  ].join(',');
  function snowSvg(w, seed) {
    var r = seed, H = 18;
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    var id = NS + '-s' + (++uid);
    // górna krawędź: miękkie kopczyki; dolna: nieregularny brzeg z 2–3 soplami
    var d = 'M0 9', x = 0;
    while (x < w) {
      var bw = 16 + rnd() * 22, nx = Math.min(w, x + bw), h = 3 + rnd() * 4.5;
      d += ' C' + (x + bw * .2).toFixed(1) + ' ' + (8 - h).toFixed(1) + ' ' + (nx - bw * .2).toFixed(1) + ' ' + (8 - h).toFixed(1) + ' ' + nx.toFixed(1) + ' ' + (7.5 + rnd() * 2).toFixed(1);
      x = nx;
    }
    d += ' L' + w + ' 12.5';
    var icicles = [], k = 2 + Math.floor(rnd() * 2);
    for (var j = 0; j < k; j++) icicles.push(w * (.18 + .64 * (j + rnd() * .6) / k));
    x = w;
    while (x > 0) {
      var sw = 10 + rnd() * 18, px = Math.max(0, x - sw), y = 12.6 + rnd() * 1.8;
      d += ' C' + (x - sw * .25).toFixed(1) + ' ' + (y + 1.6).toFixed(1) + ' ' + (px + sw * .25).toFixed(1) + ' ' + (y + 1.6).toFixed(1) + ' ' + px.toFixed(1) + ' ' + (12 + rnd()).toFixed(1);
      x = px;
    }
    d += ' Z';
    var ice = icicles.map(function (ix) {
      var len = 4 + rnd() * 4;
      return '<path d="M' + (ix - 2.2).toFixed(1) + ' 12.6Q' + ix.toFixed(1) + ' ' + (13 + len).toFixed(1) + ' ' + (ix + .2).toFixed(1) + ' ' + (13.2 + len).toFixed(1) + 'Q' + (ix + .6).toFixed(1) + ' ' + (13 + len * .5).toFixed(1) + ' ' + (ix + 2.2).toFixed(1) + ' 12.6Z" fill="url(#' + id + 'i)"/>' +
        '<path d="M' + (ix - .9).toFixed(1) + ' 13.4L' + (ix - .3).toFixed(1) + ' ' + (12.8 + len * .7).toFixed(1) + '" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".9"/>';
    }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + (H + 6) + '" width="' + w + '" height="' + (H + 6) + '">' +
      '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f4f8fb"/><stop offset="1" stop-color="#d6e3ee"/></linearGradient>' +
      '<linearGradient id="' + id + 'i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef5fb"/><stop offset="1" stop-color="#a9c7de" stop-opacity=".35"/></linearGradient></defs>' +
      '<path d="' + d + '" fill="#5d7a92" opacity=".22" transform="translate(0 1.6)"/>' +
      ice +
      '<path d="' + d + '" fill="url(#' + id + 'g)" stroke="#cbd9e5" stroke-width=".8"/>' +
      '<path d="M4 7.6C' + (w * .3).toFixed(0) + ' 4.6 ' + (w * .55).toFixed(0) + ' 6 ' + (w - 6) + ' 5.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".95"/>' +
      '</svg>';
  }
  function addButtonSnow() {
    Array.prototype.forEach.call(document.querySelectorAll(CTA), function (b, i) {
      if (b.closest('.cookie-bar, form, .thanks')) return; // nigdy cookies, formularze i popup
      var w = Math.round(b.offsetWidth) + 8;
      var old = b.querySelector('.' + NS + '-snowcap');
      if (old) {
        if (+old.getAttribute('data-w') === w) return;  // szerokość bez zmian – nic nie rób
        old.parentNode.removeChild(old);                // przycisk zmienił szerokość – dopasuj śnieg
      }
      if (w < 40) return;
      host(b);
      var cap = svgEl(snowSvg(w, 17 + i * 31 + w), NS + '-snowcap', b);
      cap.setAttribute('data-w', w);
      if (old) cap.style.animation = 'none';           // po zmianie rozmiaru bez ponownego „osiadania”
      cap.style.setProperty('--sd', (0.25 + i * 0.12).toFixed(2) + 's');
      for (var s = 0; s < 3; s++) {
        var sp = el('i', NS + '-spark', cap);
        sp.style.cssText = 'left:' + (18 + s * 30 + Math.random() * 10).toFixed(0) + '%;--sdl:' + (s * 0.12).toFixed(2) + 's';
      }
    });
  }

  // ---------- C. szron (miękka mgiełka, rośnie od narożnika, pojedyncze iskierki) ----------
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
        var f = el('span', NS + '-frost ' + NS + '-frost--' + corner + (dark ? ' ' + NS + '-frost--dark' : ''), s);
        el('span', NS + '-frost__mist', f);
        [[14, 22], [34, 12], [22, 44], [52, 26]].forEach(function (p, k) {
          var sp = el('i', NS + '-glint', f);
          sp.style.cssText = 'left:' + p[0] + '%;top:' + p[1] + '%;--gd:' + (5 + k * 1.7).toFixed(1) + 's;--gdl:' + (k * 1.9 + Math.random()).toFixed(1) + 's;--gs:' + (0.7 + Math.random() * 0.6).toFixed(2);
        });
        reveal(f);
      });
    });
  }

  // ---------- D. lampki (szkło, poświata, światło na tle, zapalanie po kolei, kołysanie, fala) ----------
  var COLORS = [['#ff6b5e', '#d23a33', '#8e1c1a'], ['#6fe0a0', '#2f9a62', '#155c38'], ['#7fb2ff', '#3f74d6', '#1d3f86'], ['#ffe39a', '#f0b93f', '#a8741a']];
  function garlandSvg(width) {
    var narrow = width < 600;
    var gap = narrow ? 48 : 66;
    var n = Math.max(6, Math.round(width / gap));
    var step = width / n, H = 44, wire = '', bulbs = '';
    var id = NS + '-l' + (++uid);
    for (var i = 0; i <= n; i++) {
      var x = i * step;
      if (i === 0) wire += 'M' + x.toFixed(1) + ' 3';
      else wire += ' Q' + (x - step / 2).toFixed(1) + ' 14 ' + x.toFixed(1) + ' 3';
      if (i < n) {
        var bx = x + step / 2, by = 8.6, c = i % COLORS.length, rot = (i % 2 ? 1 : -1) * rand(5, 12);
        var dur = rand(3.6, 6.8).toFixed(2), delay = (-rand(0, 6)).toFixed(2), sway = rand(3.2, 5).toFixed(2), swdl = (-rand(0, 5)).toFixed(2);
        bulbs += '<g class="' + NS + '-bulb" style="--i:' + i + ';--d:' + dur + 's;--dl:' + delay + 's;--sw:' + sway + 's;--swdl:' + swdl + 's" transform="translate(' + bx.toFixed(1) + ' ' + by + ') rotate(' + rot.toFixed(1) + ')">' +
          '<ellipse class="' + NS + '-spill" cx="0" cy="24" rx="15" ry="6" fill="url(#' + id + 'p' + c + ')"/>' +
          '<circle class="' + NS + '-glow" cx="0" cy="10.5" r="17" fill="url(#' + id + 'g' + c + ')"/>' +
          '<circle class="' + NS + '-flash" cx="0" cy="10.5" r="12" fill="url(#' + id + 'g' + c + ')"/>' +
          '<g class="' + NS + '-sway">' +
            '<rect x="-2.6" y="0" width="5.2" height="4.6" rx="1.2" fill="url(#' + id + 'm)"/>' +
            '<path class="' + NS + '-lamp" d="M0 3.6C3.8 3.6 4.6 8.6 4.2 11.6 3.8 15.2 1.8 17.6 0 17.6-1.8 17.6-3.8 15.2-4.2 11.6-4.6 8.6-3.8 3.6 0 3.6z" fill="url(#' + id + 'b' + c + ')"/>' +
            '<ellipse cx="-1.5" cy="8.4" rx="1.1" ry="2.6" fill="#fff" opacity=".75" transform="rotate(12 -1.5 8.4)"/>' +
            '<circle cx="1.6" cy="14.4" r=".7" fill="#fff" opacity=".45"/>' +
          '</g></g>';
      }
    }
    var defs = '<defs><linearGradient id="' + id + 'm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b5b5b"/><stop offset=".45" stop-color="#d8d8d8"/><stop offset="1" stop-color="#3c3c3c"/></linearGradient>' +
      COLORS.map(function (c, k) {
        return '<radialGradient id="' + id + 'b' + k + '" cx=".38" cy=".38" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="' + c[0] + '"/><stop offset=".7" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient>' +
          '<radialGradient id="' + id + 'g' + k + '"><stop offset="0" stop-color="' + c[0] + '" stop-opacity=".75"/><stop offset=".4" stop-color="' + c[1] + '" stop-opacity=".28"/><stop offset="1" stop-color="' + c[1] + '" stop-opacity="0"/></radialGradient>' +
          '<radialGradient id="' + id + 'p' + k + '"><stop offset="0" stop-color="' + c[0] + '" stop-opacity=".45"/><stop offset="1" stop-color="' + c[0] + '" stop-opacity="0"/></radialGradient>';
      }).join('') + '</defs>';
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + width.toFixed(0) + ' ' + H);
    svg.setAttribute('width', width.toFixed(0));
    svg.setAttribute('height', H);
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = defs + '<path d="' + wire + '" fill="none" stroke="#3f4a3f" stroke-width="1.4" stroke-opacity=".8"/>' +
      '<path d="' + wire + '" fill="none" stroke="#fff" stroke-width=".5" stroke-opacity=".18" transform="translate(0 -.5)"/>' + bulbs;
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
      var fresh = !g;
      if (!g) { host(s); g = el('div', NS + '-lights', s); }
      g.innerHTML = '';
      g.appendChild(garlandSvg(Math.max(320, s.clientWidth || document.documentElement.clientWidth)));
      if (fresh) reveal(g);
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
    if (io) io.disconnect();
    cssLink = null;
  }
  function sync() { if (shouldBeActive()) activate(); else deactivate(); }

  function onResize() {
    if (!active) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { addLights(); if (dec.buttonSnow) addButtonSnow(); }, 200);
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
