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
      if (firstInvalid) firstInvalid.focus();
      return;
    }
    button.disabled = true;
    setStatus('Wysyłanie…');

    fetch(form.action, { method: 'POST', headers: { 'Accept': 'application/json' }, body: new FormData(form) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok && d.success, d: d }; }); })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          setStatus('Dziękujemy! Wiadomość dotarła, odezwiemy się wkrótce.', 'ok');
        } else {
          throw new Error(res.d && res.d.message);
        }
      })
      .catch(function () {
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
  var io = null, ticking = false;

  sec.classList.add('notes');

  function show(n) {
    cards.forEach(function (c, i) { c.classList.toggle('is-on', i < n); });
    dots.forEach(function (d, i) { d.classList.toggle('is-on', i < n); });
  }

  function update() {
    ticking = false;
    if (!sec.classList.contains('pin-on')) return;
    var total = sec.offsetHeight - window.innerHeight;
    var p = total > 0 ? Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / total)) : 1;
    // 1. karteczka tuż po przypięciu, 6. przy ~80% – reszta to chwila na przeczytanie
    var n = Math.max(0, Math.min(cards.length, Math.ceil((p - 0.03) / 0.8 * cards.length)));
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

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if (pinMq.addEventListener) pinMq.addEventListener('change', mode); else pinMq.addListener(mode);
  mode();
})();
