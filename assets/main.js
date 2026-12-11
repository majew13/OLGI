function olgiEvent(e, p) { if (typeof window.olgiTrack === 'function') window.olgiTrack(e, p); }

// OLGI – nawigacja mobilna, cień nagłówka, wysyłka formularza (Web3Forms)
(function () {
  var header = document.querySelector('.header');
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');

  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
      }
    });
  }

  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type="submit"]');

  function setStatus(text, type) {
    status.textContent = text;
    status.className = 'form__status' + (type ? ' is-' + type : '');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      var firstInvalid = form.querySelector(':invalid');
      setStatus('Uzupełnij wymagane pola: imię i nazwisko, e-mail, wiadomość i zgodę.', 'err');
      olgiEvent('form_validation_error', { field: firstInvalid ? firstInvalid.name : '' });
      if (firstInvalid) firstInvalid.focus();
      return;
    }
    button.disabled = true;
    setStatus('Wysyłanie…');

    fetch(form.action, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok && d.success, d: d }; }); })
      .then(function (res) {
        if (res.ok) {
          var type = form.querySelector('input[name="client_type"]:checked');
          olgiEvent('form_submitted', { client_type: type ? type.value : 'nie wybrano', has_company: !!form.company.value, has_phone: !!form.phone.value });
          form.reset();
          setStatus('Dziękujemy! Wiadomość dotarła, odezwiemy się wkrótce.', 'ok');
          if (window.olgiThanks) window.olgiThanks.open();
        } else {
          throw new Error(res.d && res.d.message);
        }
      })
      .catch(function () {
        olgiEvent('form_send_error');
        setStatus('Nie udało się wysłać. Napisz bezpośrednio na kontakt@olgi.pl.', 'err');
      })
      .finally(function () { button.disabled = false; });
  });
})();

// Usługi: przypięcie sekcji i przyklejanie karteczek 1–6 podczas przewijania
(function () {
  var sec = document.querySelector('.services-pin');
  if (!sec) return;
  var cards = Array.prototype.slice.call(sec.querySelectorAll('.service'));
  var dots = Array.prototype.slice.call(sec.querySelectorAll('.pin-progress i'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduce.matches) return;
  var pinMq = window.matchMedia('(min-width: 1024px) and (min-height: 820px)');
  var io = null, ticking = false, allSeen = false;

  sec.classList.add('notes');

  var shown = 0;
  function show(n) {
    // kilka karteczek naraz (szybkie przewinięcie) – przyklejają się jedna po drugiej, nie hurtem
    cards.forEach(function (c, i) {
      var on = i < n;
      if (on && !c.classList.contains('is-on')) c.style.transitionDelay = Math.max(0, i - shown) * 70 + 'ms';
      else if (!on) c.style.transitionDelay = '';
      c.classList.toggle('is-on', on);
    });
    shown = n;
    if (n === cards.length && !allSeen) { allSeen = true; olgiEvent('services_all_revealed'); }
    dots.forEach(function (d, i) { d.classList.toggle('is-on', i < n); });
  }

  function update() {
    ticking = false;
    if (!sec.classList.contains('pin-on')) return;
    var total = sec.offsetHeight - window.innerHeight;
    var p = total > 0 ? Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / total)) : 1;
    // 1. karteczka od razu po przypięciu, 6. przy ~65% – reszta to krótka chwila na przeczytanie
    var n = Math.max(0, Math.min(cards.length, Math.ceil((p + 0.02) / 0.65 * cards.length)));
    show(n);
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }

  function mode() {
    if (io) { io.disconnect(); io = null; }
    if (pinMq.matches) {
      sec.classList.add('pin-on');
      update();
    } else {
      sec.classList.remove('pin-on');
      // telefon / niski ekran: karteczki przyklejają się, gdy wjadą na ekran
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-on'); io.unobserve(e.target); }
        });
      }, { threshold: 0.35 });
      cards.forEach(function (c) { if (!c.classList.contains('is-on')) io.observe(c); });
    }
  }

  // Na czas powrotu na górę (klik w logo) sekcja zostaje „odpięta”, żeby strona
  // przejechała przez nią płynnie, bez zatrzymania. Pozycja przewinięcia jest korygowana
  // o różnicę wysokości, więc na ekranie nic nie przeskakuje.
  var suspended = false;
  function instantTo(y) { window.scrollTo({ top: y, behavior: 'instant' }); }
  window.olgiPin = {
    suspend: function () {
      if (suspended || !sec.classList.contains('pin-on')) return;
      var y = window.scrollY, top = sec.offsetTop, before = sec.offsetHeight;
      suspended = true;
      sec.classList.remove('pin-on');
      show(cards.length);
      var delta = before - sec.offsetHeight;
      if (y > top) instantTo(y - Math.min(delta, y - top));
    },
    resume: function () {
      if (!suspended) return;
      suspended = false;
      if (!pinMq.matches) { mode(); return; }
      var y = window.scrollY, top = sec.offsetTop, before = sec.offsetHeight;
      sec.classList.add('pin-on');
      var delta = sec.offsetHeight - before;
      if (y > top) instantTo(y + delta);
      update();
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if (pinMq.addEventListener) pinMq.addEventListener('change', function () { if (!suspended) mode(); }); else pinMq.addListener(function () { if (!suspended) mode(); });
  mode();
})();

// Analityka: kliknięcia i obejrzane sekcje (wysyłane tylko po zgodzie na cookies)
(function () {
  function where(el) {
    var s = el.closest('section[id], header, footer, section');
    if (!s) return 'inne';
    if (s.id) return s.id;
    if (s.tagName === 'HEADER') return 'naglowek';
    if (s.tagName === 'FOOTER') return 'stopka';
    return s.classList.contains('hero') ? 'hero' : (s.getAttribute('aria-labelledby') || 'sekcja');
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (a.hasAttribute('data-job')) olgiEvent('job_apply_click', { role: a.getAttribute('data-job'), location: 'podstrona_wspolpraca' });
    else if (a.hasAttribute('data-partner')) olgiEvent('partner_click', { location: 'podstrona_wspolpraca' });
    else if (href === '#kontakt' || href === './#kontakt') olgiEvent('cta_click', { cta: a.textContent.trim(), location: where(a) });
    else if (href.indexOf('mailto:') === 0) {
      var m = href.match(/subject=([^&]+)/);
      if (m) olgiEvent('job_apply_click', { role: decodeURIComponent(m[1]).split(' ')[0], location: where(a) });
      else olgiEvent('email_click', { location: where(a) });
    }
    else if (href.indexOf('tel:') === 0) olgiEvent('phone_click', { location: where(a) });
    else if (a.classList.contains('logo-tile')) olgiEvent('client_logo_click', { client: (a.querySelector('img') || {}).alt || href });
    else if (/linkedin\.com/.test(href)) olgiEvent('social_click', { network: 'linkedin', location: where(a) });
    else if (/instagram\.com/.test(href)) olgiEvent('social_click', { network: 'instagram', location: where(a) });
  });

  if (!('IntersectionObserver' in window)) return;
  var seen = {};
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var id = en.target.getAttribute('data-track-section');
      if (en.isIntersecting && !seen[id]) { seen[id] = true; olgiEvent('section_viewed', { section: id }); obs.unobserve(en.target); }
    });
  }, { threshold: 0.2 });
  ['dla-kogo', 'uslugi', 'wspolpraca', 'jak-pracujemy', 'realizacje', 'zespol', 'klienci', 'faq', 'kontakt'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    var target = id === 'uslugi' ? (el.querySelector('.section-head') || el) : el;
    target.setAttribute('data-track-section', id);
    obs.observe(target);
  });
})();

// Logo w nagłówku: płynny, dynamiczny powrót na górę strony
(function () {
  var logo = document.querySelector('.header__logo');
  if (!logo) return;
  var raf = null;

  // krótkie, wyraźne przyspieszenie i długie, miękkie hamowanie (bez szarpnięć)
  function easeSmooth(t) { var s = Math.pow(t, 1.4); return 1 - Math.pow(1 - s, 4); }

  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.removeEventListener(ev, stop); });
    if (window.olgiPin) window.olgiPin.resume();
  }

  logo.addEventListener('click', function (e) {
    if ((logo.getAttribute('href') || '').charAt(0) !== '#') return; // podstrona: zwykłe przejście na stronę główną
    e.preventDefault();
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    stop();
    if (window.olgiPin) window.olgiPin.suspend();
    var start = window.scrollY;
    if (start <= 0) { stop(); return; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo({ top: 0, behavior: 'instant' }); stop(); return; }

    // czas zależny od odległości: 450 ms dla krótkich, do 1100 ms dla całej strony
    var duration = Math.min(1000, Math.max(450, 350 + start * 0.08));
    var t0 = null;
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stop, { passive: true }); });

    function step(now) {
      if (t0 === null) t0 = now;
      var t = Math.min(1, (now - t0) / duration);
      window.scrollTo({ top: Math.round(start * (1 - easeSmooth(t))), behavior: 'instant' });
      if (t < 1) raf = requestAnimationFrame(step); else stop();
    }
    raf = requestAnimationFrame(step);
  });
})();

// Realizacje: galeria zdjęć (strzałki, kropki, przesuwanie palcem, klawiatura)
(function () {
  var ICON = {
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  Array.prototype.forEach.call(document.querySelectorAll('.gallery'), function (g) {
    var track = g.querySelector('.gallery__track');
    var imgs = track ? track.querySelectorAll('img') : [];
    var count = imgs.length;
    if (count < 2) return;
    var id = (g.closest('[data-realizacja]') || {}).getAttribute ? g.closest('[data-realizacja]').getAttribute('data-realizacja') : '';
    var used = false;

    var prev = document.createElement('button');
    prev.type = 'button'; prev.className = 'gallery__btn gallery__btn--prev'; prev.setAttribute('aria-label', 'Poprzednie zdjęcie'); prev.innerHTML = ICON.prev;
    var next = document.createElement('button');
    next.type = 'button'; next.className = 'gallery__btn gallery__btn--next'; next.setAttribute('aria-label', 'Następne zdjęcie'); next.innerHTML = ICON.next;
    var dots = document.createElement('div');
    dots.className = 'gallery__dots';
    for (var i = 0; i < count; i++) {
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'gallery__dot'; d.setAttribute('aria-label', 'Zdjęcie ' + (i + 1) + ' z ' + count);
      d.setAttribute('data-i', i);
      dots.appendChild(d);
    }
    g.appendChild(prev); g.appendChild(next); g.appendChild(dots);

    function current() { return Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); }
    function go(i) {
      i = Math.max(0, Math.min(count - 1, i));
      track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
      if (!used) { used = true; olgiEvent('project_gallery_used', { realizacja: id }); }
    }
    function sync() {
      var c = current();
      Array.prototype.forEach.call(dots.children, function (d, i) {
        d.classList.toggle('is-on', i === c);
        if (i === c) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
      prev.disabled = c <= 0;
      next.disabled = c >= count - 1;
    }
    prev.addEventListener('click', function () { go(current() - 1); });
    next.addEventListener('click', function () { go(current() + 1); });
    dots.addEventListener('click', function (e) {
      var d = e.target.closest('.gallery__dot');
      if (d) go(+d.getAttribute('data-i'));
    });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
    });
    var t = null;
    track.addEventListener('scroll', function () { if (t) cancelAnimationFrame(t); t = requestAnimationFrame(sync); }, { passive: true });
    window.addEventListener('resize', function () { track.scrollTo({ left: current() * track.clientWidth, behavior: 'instant' }); sync(); });
    sync();
  });
})();

// Formularz: możliwość odznaczenia wybranej opcji „Kim jesteś?”
(function () {
  var radios = document.querySelectorAll('#contact-form input[name="client_type"]');
  Array.prototype.forEach.call(radios, function (r) {
    var label = r.closest('label');
    function remember() { r._was = r.checked; }
    if (label) label.addEventListener('pointerdown', remember);
    r.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Spacebar') remember(); });
    r.addEventListener('click', function () {
      if (r._was) { r.checked = false; r.dispatchEvent(new Event('change', { bubbles: true })); }
      r._was = false;
    });
  });
})();

// Podziękowanie po wysłaniu formularza (popup)
(function () {
  var box = document.getElementById('thanks');
  if (!box) return;
  var card = box.querySelector('.thanks__card');
  var lastFocus = null, closeTimer = null;

  function focusables() {
    return Array.prototype.filter.call(card.querySelectorAll('a[href], button'), function (el) { return el.offsetParent !== null; });
  }
  function onKey(e) {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    var f = focusables(); if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function open() {
    clearTimeout(closeTimer);
    lastFocus = document.activeElement;
    box.hidden = false;
    document.documentElement.classList.add('thanks-open');
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add('is-open'); }); });
    card.focus({ preventScroll: true });
    document.addEventListener('keydown', onKey);
  }
  function close(after) {
    box.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    document.documentElement.classList.remove('thanks-open');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimer = setTimeout(function () {
      box.hidden = true;
      if (typeof after === 'function') after();
      else if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }, reduce ? 0 : 260);
  }

  box.addEventListener('click', function (e) {
    if (e.target.closest('[data-thanks-close]')) { close(); return; }
    var a = e.target.closest('[data-thanks]');
    if (!a) return;
    var where = a.getAttribute('data-thanks');
    olgiEvent('thanks_popup_click', { target: where });
    close(function () {
      if (where === 'home') {
        var logo = document.querySelector('.header__logo');
        if (logo) logo.click(); else window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        var sec = document.getElementById('realizacje');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  window.olgiThanks = { open: open, close: close };
})();

// Realizacje na telefonie: karty przesuwane w bok + wskaźnik
(function () {
  var work = document.querySelector('#realizacje .work');
  if (!work) return;
  var mq = window.matchMedia('(max-width: 560px)');
  var nav = null, bars = [], items = [], count = null, used = false, ticking = false;

  function visibleItems() {
    return Array.prototype.filter.call(work.querySelectorAll('.work-item'), function (el) { return getComputedStyle(el).display !== 'none'; });
  }
  function current() {
    var x = work.scrollLeft, best = 0, d = Infinity;
    items.forEach(function (el, i) { var dd = Math.abs(el.offsetLeft - items[0].offsetLeft - x); if (dd < d) { d = dd; best = i; } });
    return best;
  }
  function update() {
    ticking = false;
    if (!nav) return;
    var max = work.scrollWidth - work.clientWidth;
    var i = work.scrollLeft >= max - 4 ? items.length - 1 : current();
    bars.forEach(function (b, n) { b.classList.toggle('is-on', n === i); b.setAttribute('aria-current', n === i ? 'true' : 'false'); });
    count.textContent = (i + 1) + ' / ' + items.length;
  }
  function go(i) {
    var el = items[i]; if (!el) return;
    work.scrollTo({ left: el.offsetLeft - items[0].offsetLeft, behavior: 'smooth' });
  }
  function build() {
    items = visibleItems();
    if (items.length < 2) return;
    nav = document.createElement('div');
    nav.className = 'work-nav';
    var wrap = document.createElement('div'); wrap.className = 'work-nav__bars';
    bars = items.map(function (el, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'work-nav__bar';
      b.setAttribute('aria-label', 'Pokaż realizację ' + (i + 1));
      b.addEventListener('click', function () { go(i); });
      wrap.appendChild(b); return b;
    });
    count = document.createElement('span'); count.className = 'work-nav__count';
    nav.appendChild(wrap); nav.appendChild(count);
    work.parentNode.insertBefore(nav, work.nextSibling);
    update();
  }
  work.addEventListener('scroll', function () {
    if (!mq.matches) return;
    if (!used && work.scrollLeft > 10) { used = true; olgiEvent('projects_swiped'); }
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  build();
  window.addEventListener('resize', function () { if (nav) update(); });
})();

// FAQ: które pytania są otwierane
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.faq__item'), function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) olgiEvent('faq_opened', { question: d.querySelector('summary').textContent.trim() });
    });
  });
})();

// Menu: rozwijana lista „Zespół”
(function () {
  var dds = document.querySelectorAll('.nav__dd');
  if (!dds.length) return;
  function closeAll(except) {
    Array.prototype.forEach.call(dds, function (d) {
      if (d === except) return;
      d.classList.remove('is-open');
      d.querySelector('.nav__ddbtn').setAttribute('aria-expanded', 'false');
    });
  }
  Array.prototype.forEach.call(dds, function (d) {
    var btn = d.querySelector('.nav__ddbtn');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !d.classList.contains('is-open');
      closeAll(d);
      d.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (open) olgiEvent('nav_dropdown_opened', { menu: btn.textContent.trim() });
    });
    d.querySelector('.nav__sub').addEventListener('click', function (e) { if (e.target.closest('a')) closeAll(); });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.nav__dd')) closeAll(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var open = document.querySelector('.nav__dd.is-open');
      closeAll();
      if (open) open.querySelector('.nav__ddbtn').focus();
    }
  });
})();
