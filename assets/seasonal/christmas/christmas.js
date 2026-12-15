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
  // czapka rysowana „w lustrze”: rondo nad literą I, szpic opada w prawo; futerko i pompon z faktury (feTurbulence)
  function hatSvg(id) {
    var fur = '', pom = '', r = 7;
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    for (var i = 0; i < 15; i++) {           // rondo z puszystych kulek
      var cx = 9 + i * 3.1 + rnd() * 1.2, cy = 51 + Math.sin(i * 1.7) * 1.1 + rnd(), rr = 3.6 + rnd() * 1.8;
      fur += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rr.toFixed(1) + '"/>';
    }
    for (var j = 0; j < 11; j++) {           // pompon
      var a = j / 11 * Math.PI * 2, d = j ? 3.2 + rnd() * 1.4 : 0;
      pom += '<circle cx="' + (68 + Math.cos(a) * d).toFixed(1) + '" cy="' + (37 + Math.sin(a) * d).toFixed(1) + '" r="' + (j ? 2.8 + rnd() * 1.4 : 5).toFixed(1) + '"/>';
    }
    return '<svg viewBox="0 0 84 66">' +
      '<defs>' +
        '<linearGradient id="' + id + 'r" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="#f0574a"/><stop offset=".45" stop-color="#c92d2a"/><stop offset="1" stop-color="#7c1517"/></linearGradient>' +
        '<radialGradient id="' + id + 'v" cx=".3" cy=".35" r=".6"><stop offset="0" stop-color="#ff8a78" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a78" stop-opacity="0"/></radialGradient>' +
        '<radialGradient id="' + id + 'f" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f3f5f8"/><stop offset="1" stop-color="#c9d4df"/></radialGradient>' +
        '<radialGradient id="' + id + 's" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
        '<filter id="' + id + 'p" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6"/></filter>' +
        '<filter id="' + id + 't" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="1" seed="9"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .35 -.05"/><feComposite in2="SourceGraphic" operator="in"/></filter>' +
      '</defs>' +
      '<ellipse cx="31" cy="58" rx="25" ry="5" fill="url(#' + id + 's)"/>' +
      // korpus czapki (aksamit): kształt, połysk, fałdy, faktura
      '<path id="' + id + 'b" fill="url(#' + id + 'r)" d="M12 50C12 35 19 20 33 12c11-6 24-5 32 2 5 5 7 11 6 17-.4 2-1.4 3.4-2.6 4.2-1.6-6-6-10-12-10-8 .4-11 7-11 14 0 4 .6 7 1.6 11z"/>' +
      '<path fill="url(#' + id + 'v)" d="M12 50C12 35 19 20 33 12c11-6 24-5 32 2 5 5 7 11 6 17-.4 2-1.4 3.4-2.6 4.2-1.6-6-6-10-12-10-8 .4-11 7-11 14 0 4 .6 7 1.6 11z"/>' +
      '<path fill="#000" filter="url(#' + id + 't)" d="M12 50C12 35 19 20 33 12c11-6 24-5 32 2 5 5 7 11 6 17-.4 2-1.4 3.4-2.6 4.2-1.6-6-6-10-12-10-8 .4-11 7-11 14 0 4 .6 7 1.6 11z"/>' +
      '<g fill="none" stroke-linecap="round"><path d="M22 47c1-9 5-18 13-25" stroke="#6d1012" stroke-opacity=".45" stroke-width="2.2"/><path d="M23.4 46.5c1-8.6 4.8-17 12.2-23.8" stroke="#ff9b8a" stroke-opacity=".35" stroke-width=".9"/>' +
        '<path d="M38 47c-1-7 0-13 4-17" stroke="#6d1012" stroke-opacity=".4" stroke-width="2"/><path d="M50 15c6 0 11 3 14 8" stroke="#ffb3a6" stroke-opacity=".45" stroke-width="1.4"/></g>' +
      // rondo z futerka
      '<g filter="url(#' + id + 'p)"><g fill="#aebccb" transform="translate(0 1.6)">' + fur + '</g><g fill="url(#' + id + 'f)">' + fur + '</g></g>' +
      '<path d="M11 48.4c9-2.2 28-2.6 40-.6" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>' +
      // pompon (kołysze się)
      '<g class="' + NS + '-pompom"><g filter="url(#' + id + 'p)"><g fill="#aebccb" transform="translate(.6 1.2)">' + pom + '</g><g fill="url(#' + id + 'f)">' + pom + '</g></g>' +
        '<ellipse cx="66" cy="34" rx="2.2" ry="1.5" fill="#fff"/></g>' +
      '</svg>';
  }
  function addHat() {
    Array.prototype.forEach.call(document.querySelectorAll('.header .header__logo'), function (logo) {
      if (logo.querySelector('.' + NS + '-hat')) return;
      host(logo);
      svgEl(hatSvg(NS + '-h' + (++uid)), NS + '-hat', logo);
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
    var r = seed, H = 20;
    function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
    var id = NS + '-s' + (++uid);
    // górna krawędź: miękkie kopczyki; dolna: nieregularny brzeg z 2–3 soplami
    var d = 'M0 9', x = 0;
    while (x < w) {
      var bw = 14 + rnd() * 20, nx = Math.min(w, x + bw), h = 4 + rnd() * 5.5;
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
    var glitter = '', gn = Math.round(w / 9);
    for (var q = 0; q < gn; q++) {
      var gx = 3 + rnd() * (w - 6), gy = 6 + rnd() * 6, big = rnd() < .25;
      glitter += '<circle class="' + NS + '-glitter" style="--gt:' + (2.4 + rnd() * 3).toFixed(1) + 's;--gl:' + (-rnd() * 4).toFixed(1) + 's" cx="' + gx.toFixed(1) + '" cy="' + gy.toFixed(1) + '" r="' + (big ? .9 : .5) + '" fill="' + (rnd() < .3 ? '#bfe0ff' : '#fff') + '"/>';
    }
    return '<svg viewBox="0 0 ' + w + ' ' + (H + 6) + '" width="' + w + '" height="' + (H + 6) + '">' +
      '<defs><linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f4f8fb"/><stop offset="1" stop-color="#d6e3ee"/></linearGradient>' +
      '<filter id="' + id + 'n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="' + (seed % 50) + '"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.2 -.45"/><feComposite in2="SourceGraphic" operator="in"/></filter>' +
      '<linearGradient id="' + id + 'i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef5fb"/><stop offset="1" stop-color="#a9c7de" stop-opacity=".35"/></linearGradient></defs>' +
      '<path d="' + d + '" fill="#5d7a92" opacity=".22" transform="translate(0 1.6)"/>' +
      ice +
      '<path d="' + d + '" fill="url(#' + id + 'g)" stroke="#cbd9e5" stroke-width=".8"/>' +
      '<circle cx="3" cy="11.6" r="4" fill="url(#' + id + 'g)" stroke="#cbd9e5" stroke-width=".7"/><circle cx="' + (w - 3) + '" cy="11.2" r="4.4" fill="url(#' + id + 'g)" stroke="#cbd9e5" stroke-width=".7"/>' +
      '<path d="' + d + '" fill="#000" opacity=".08" filter="url(#' + id + 'n)"/>' +
      glitter +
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
    var gap = narrow ? 56 : 82;
    var n = Math.max(6, Math.round(width / gap));
    var step = width / n, H = 58, wire = '', bulbs = '';
    var id = NS + '-l' + (++uid);
    for (var i = 0; i <= n; i++) {
      var x = i * step;
      if (i === 0) wire += 'M' + x.toFixed(1) + ' 3';
      else wire += ' Q' + (x - step / 2).toFixed(1) + ' 17 ' + x.toFixed(1) + ' 3';
      if (i < n) {
        var bx = x + step / 2, by = 10, c = i % COLORS.length, rot = (i % 2 ? 1 : -1) * rand(5, 12);
        var dur = rand(3.6, 6.8).toFixed(2), delay = (-rand(0, 6)).toFixed(2), sway = rand(3.2, 5).toFixed(2), swdl = (-rand(0, 5)).toFixed(2);
        bulbs += '<g class="' + NS + '-bulb" style="--i:' + i + ';--d:' + dur + 's;--dl:' + delay + 's;--sw:' + sway + 's;--swdl:' + swdl + 's" transform="translate(' + bx.toFixed(1) + ' ' + by + ') rotate(' + rot.toFixed(1) + ')">' +
          '<ellipse class="' + NS + '-spill" cx="0" cy="34" rx="24" ry="9" fill="url(#' + id + 'p' + c + ')"/>' +
          '<circle class="' + NS + '-glow" cx="0" cy="14" r="26" fill="url(#' + id + 'g' + c + ')"/>' +
          '<circle class="' + NS + '-flash" cx="0" cy="14" r="18" fill="url(#' + id + 'g' + c + ')"/>' +
          '<g class="' + NS + '-sway">' +
            '<rect x="-3.4" y="0" width="6.8" height="6" rx="1.4" fill="url(#' + id + 'm)"/>' +
            '<path d="M-3.4 2h6.8M-3.4 4h6.8" stroke="#2c2c2c" stroke-width=".5" opacity=".6"/>' +
            '<path class="' + NS + '-lamp" d="M0 4.8C5 4.8 6.1 11.3 5.6 15.2 5.1 19.9 2.4 23.2 0 23.2-2.4 23.2-5.1 19.9-5.6 15.2-6.1 11.3-5 4.8 0 4.8z" fill="url(#' + id + 'b' + c + ')"/>' +
            '<ellipse class="' + NS + '-core" cx="0" cy="13.8" rx="1.6" ry="3.4" fill="url(#' + id + 'c)"/>' +
            '<path d="M-3.2 9.6C-3.4 12 -2.8 15 -1.6 17" stroke="#fff" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".8"/>' +
            '<circle cx="2.2" cy="19.2" r=".9" fill="#fff" opacity=".5"/>' +
          '</g></g>';
      }
    }
    var defs = '<defs><radialGradient id="' + id + 'c"><stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></radialGradient><linearGradient id="' + id + 'm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b5b5b"/><stop offset=".45" stop-color="#d8d8d8"/><stop offset="1" stop-color="#3c3c3c"/></linearGradient>' +
      COLORS.map(function (c, k) {
        return '<radialGradient id="' + id + 'b' + k + '" cx=".38" cy=".38" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="' + c[0] + '"/><stop offset=".7" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></radialGradient>' +
          '<radialGradient id="' + id + 'g' + k + '"><stop offset="0" stop-color="' + c[0] + '" stop-opacity=".9"/><stop offset=".22" stop-color="' + c[0] + '" stop-opacity=".45"/><stop offset=".55" stop-color="' + c[1] + '" stop-opacity=".14"/><stop offset="1" stop-color="' + c[1] + '" stop-opacity="0"/></radialGradient>' +
          '<radialGradient id="' + id + 'p' + k + '"><stop offset="0" stop-color="' + c[0] + '" stop-opacity=".55"/><stop offset="1" stop-color="' + c[0] + '" stop-opacity="0"/></radialGradient>';
      }).join('') + '</defs>';
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + width.toFixed(0) + ' ' + H);
    svg.setAttribute('width', width.toFixed(0));
    svg.setAttribute('height', H);
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = defs + '<path d="' + wire + '" fill="none" stroke="#2f3a30" stroke-width="1.8" stroke-opacity=".9"/>' +
      '<path d="' + wire + '" fill="none" stroke="#5d6b5c" stroke-width="1.8" stroke-dasharray="2.2 2.2" stroke-opacity=".9"/>' +
      '<path d="' + wire + '" fill="none" stroke="#fff" stroke-width=".5" stroke-opacity=".2" transform="translate(0 -.6)"/>' + bulbs;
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
      if (!g) {
        host(s); g = el('div', NS + '-lights', s);
        var bg = getComputedStyle(s).backgroundColor.match(/\d+(\.\d+)?/g) || [255, 255, 255];
        if ((+bg[0] + +bg[1] + +bg[2]) / 3 < 90 && (bg[3] === undefined || +bg[3] > .5)) g.classList.add(NS + '-lights--dark');
      }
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
