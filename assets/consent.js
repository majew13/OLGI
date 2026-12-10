// OLGI – zgody na cookies + analityka PostHog (region EU).
// Zasady: bez zgody PostHog nie jest w ogóle ładowany (zero żądań, zero cookies).
// Odrzucenie jest tak samo łatwe jak akceptacja, zgodę można zmienić w stopce („Ustawienia cookies”),
// wycofanie zgody usuwa dane PostHog z przeglądarki i przeładowuje stronę, żeby skrypt na pewno przestał działać.
// Wybór ważny 12 miesięcy, potem baner pojawia się ponownie.
(function () {
  // Project API key PostHog (projekt olgi.pl, region EU) – klucz publiczny z założenia
  var PH_KEY = 'phc_Dab4uvdaw38YsdTpANnGEqNVc2AG9QVNEbyKkqLQLtvR';
  var PH_HOST = 'https://eu.i.posthog.com';
  var STORE = 'olgi_consent_v2';
  var OLD_STORES = ['olgi_consent_v1'];
  var MAX_AGE_DAYS = 365;
  var started = false;

  // ---------- zapis wyboru ----------
  function readChoice() {
    try {
      var c = JSON.parse(localStorage.getItem(STORE));
      if (!c || typeof c.analytics !== 'boolean' || !c.t) return null;
      if ((Date.now() - new Date(c.t).getTime()) / 864e5 > MAX_AGE_DAYS) return null;
      return c;
    } catch (e) { return null; }
  }
  function saveChoice(analytics) {
    try {
      localStorage.setItem(STORE, JSON.stringify({ analytics: !!analytics, t: new Date().toISOString(), v: 2 }));
      OLD_STORES.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
  }

  // ---------- PostHog ----------
  function startPostHog() {
    if (started || PH_KEY.indexOf('phc_') !== 0) return;
    started = true;
    /* eslint-disable */
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags on onFeatureFlags onSessionId identify setPersonProperties group resetGroups reset get_distinct_id get_session_id alias set_config startSessionRecording stopSessionRecording opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    /* eslint-enable */
    window.posthog.init(PH_KEY, {
      api_host: PH_HOST,
      ui_host: 'https://eu.posthog.com',
      person_profiles: 'identified_only',
      persistence: 'localStorage+cookie',
      cross_subdomain_cookie: false,
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
      disable_session_recording: true,
      disable_surveys: true
    });
  }

  // usuwa wszystko, co PostHog zapisał w przeglądarce (cookies ph_* / __ph_*, localStorage, sessionStorage)
  function clearPostHogData() {
    var isPh = function (k) { return k.indexOf('ph_') === 0 || k.indexOf('__ph') === 0; };
    var host = location.hostname, bare = host.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!isPh(name)) return;
      [ '', '; domain=' + host, '; domain=.' + host, '; domain=.' + bare ].forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + d;
      });
    });
    [window.localStorage, window.sessionStorage].forEach(function (s) {
      try { Object.keys(s).forEach(function (k) { if (isPh(k)) s.removeItem(k); }); } catch (e) {}
    });
  }

  function apply(analytics) {
    saveChoice(analytics);
    if (analytics) { startPostHog(); return; }
    if (started) {
      // PostHog już działał w tej karcie: zatrzymaj, wyczyść i przeładuj, żeby skrypt zniknął z pamięci
      try { window.posthog.opt_out_capturing(); } catch (e) {}
      clearPostHogData();
      location.reload();
      return;
    }
    clearPostHogData();
  }

  // Zdarzenia z innych skryptów: window.olgiTrack('nazwa', { ... }) – działa tylko po zgodzie
  window.olgiTrack = function (event, props) {
    if (started && window.posthog && window.posthog.capture) window.posthog.capture(event, props || {});
  };

  // ---------- baner ----------
  var banner = null;
  function policyHref() {
    return /polityka-prywatnosci/.test(location.pathname) ? '#cookies' : 'polityka-prywatnosci.html#cookies';
  }
  function buildBanner() {
    banner = document.createElement('div');
    banner.className = 'cookie-bar';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'cookie-bar-title');
    banner.innerHTML =
      '<div class="cookie-bar__main">' +
        '<p class="cookie-bar__txt"><strong id="cookie-bar-title">Pliki cookies.</strong> Za Twoją zgodą używamy cookies analitycznych, ' +
        'żeby sprawdzać, które części strony są przydatne. ' +
        '<span class="cookie-bar__extra" id="cookie-bar-extra" hidden>Narzędzie analityczne ma serwery w&nbsp;Unii Europejskiej. ' +
        'Bez zgody strona działa tak samo, a&nbsp;dane analityczne nie są zbierane. ' +
        'Zgodę możesz zmienić w&nbsp;każdej chwili w&nbsp;stopce strony. ' +
        '<a href="' + policyHref() + '">Szczegóły w&nbsp;polityce prywatności</a>.</span>' +
        '<button type="button" class="cookie-bar__readmore" aria-expanded="false" aria-controls="cookie-bar-extra">więcej…</button></p>' +
        '<div class="cookie-bar__btns">' +
          '<button type="button" class="btn btn--accent" data-consent="all">Akceptuję</button>' +
          '<button type="button" class="btn btn--light" data-consent="none">Odrzucam</button>' +
          '<button type="button" class="btn btn--ghost-light cookie-bar__more" data-consent="settings" aria-expanded="false" aria-controls="cookie-bar-prefs">Dostosuj</button>' +
        '</div>' +
      '</div>' +
      '<div class="cookie-bar__prefs" id="cookie-bar-prefs" hidden>' +
        '<div class="cookie-pref">' +
          '<div><strong>Niezbędne</strong><span>Zapamiętanie Twojego wyboru w&nbsp;sprawie cookies. Bez nich okienko pojawiałoby się przy każdej wizycie.</span></div>' +
          '<span class="cookie-pref__always">Zawsze aktywne</span>' +
        '</div>' +
        '<label class="cookie-pref">' +
          '<div><strong>Analityczne (PostHog)</strong><span>Anonimowe statystyki odwiedzin: które sekcje są oglądane, skąd trafiają odwiedzający, czy formularz został wysłany. Bez nagrywania sesji.</span></div>' +
          '<input type="checkbox" class="cookie-pref__switch" data-pref="analytics">' +
        '</label>' +
        '<div class="cookie-bar__btns"><button type="button" class="btn btn--accent" data-consent="save">Zapisz wybór</button></div>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var rm = e.target.closest('.cookie-bar__readmore');
      if (rm) {
        banner.querySelector('.cookie-bar__extra').hidden = false;
        rm.hidden = true; rm.setAttribute('aria-expanded', 'true');
        return;
      }
      var b = e.target.closest('[data-consent]');
      if (!b) return;
      var v = b.getAttribute('data-consent');
      if (v === 'settings') { togglePrefs(); return; }
      var analytics = v === 'all' ? true : v === 'none' ? false : banner.querySelector('[data-pref="analytics"]').checked;
      hide();
      apply(analytics);
    });
    document.body.appendChild(banner);
  }
  function togglePrefs(force) {
    var prefs = banner.querySelector('.cookie-bar__prefs');
    var open = typeof force === 'boolean' ? force : prefs.hidden;
    prefs.hidden = !open;
    banner.classList.toggle('cookie-bar--prefs', open);
    banner.querySelector('.cookie-bar__more').setAttribute('aria-expanded', String(open));
  }
  function show(withPrefs) {
    if (!banner) buildBanner();
    var c = readChoice();
    banner.querySelector('[data-pref="analytics"]').checked = !!(c && c.analytics);
    togglePrefs(!!withPrefs);
    banner.hidden = false;
    var first = banner.querySelector(withPrefs ? '.cookie-pref__switch' : 'button');
    if (first) first.focus({ preventScroll: true });
  }
  function hide() { if (banner) banner.hidden = true; }

  // „Ustawienia cookies” w stopce – otwiera od razu szczegółowe ustawienia z aktualnym wyborem
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-cookie-settings]');
    if (t) { e.preventDefault(); show(true); }
  });

  function init() {
    var c = readChoice();
    if (c && c.analytics) startPostHog();
    else {
      clearPostHogData(); // brak zgody = żadnych pozostałości po PostHog
      if (!c) show(false);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
