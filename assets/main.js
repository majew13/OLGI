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
