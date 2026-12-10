// OLGI – zgody na cookies + analityka PostHog (region EU).
// PostHog ładuje się WYŁĄCZNIE po kliknięciu „Akceptuję”. Bez zgody nie ma żadnych żądań do PostHog.
(function () {
  // Project API key PostHog (projekt olgi.pl, region EU) – klucz publiczny z założenia
  var PH_KEY = 'phc_Dab4uvdaw38YsdTpANnGEqNVc2AG9QVNEbyKkqLQLtvR';
  var PH_HOST = 'https://eu.i.posthog.com';
  var STORE = 'olgi_consent_v1';
  var started = false;

  function readChoice() {
    try { var c = JSON.parse(localStorage.getItem(STORE)); return c && c.v ? c.v : null; } catch (e) { return null; }
  }
  function saveChoice(v) {
    try { localStorage.setItem(STORE, JSON.stringify({ v: v, t: new Date().toISOString() })); } catch (e) {}
  }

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
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
      disable_session_recording: true,
      disable_surveys: true
    });
  }

  function clearPostHog() {
    if (window.posthog && started) {
      try { window.posthog.opt_out_capturing(); window.posthog.reset(); } catch (e) {}
    }
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name.indexOf('ph_') === 0) {
        document.cookie = name + '=; Max-Age=0; path=/';
        document.cookie = name + '=; Max-Age=0; path=/; domain=.' + location.hostname.replace(/^www\./, '');
      }
    });
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ph_') === 0) localStorage.removeItem(k); }); } catch (e) {}
  }

  // Wywołanie zdarzenia z innych skryptów: window.olgiTrack('nazwa', { ... })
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
    banner.setAttribute('aria-live', 'polite');
    banner.setAttribute('aria-label', 'Zgoda na pliki cookies');
    banner.innerHTML =
      '<p class="cookie-bar__txt"><strong>Cookies analityczne.</strong> Za Twoją zgodą używamy PostHog (serwery w&nbsp;UE), żeby sprawdzać, ' +
      'które części strony są przydatne. Bez zgody strona działa tak samo, a&nbsp;dane analityczne nie są zbierane. ' +
      '<a&nbsp;href="' + policyHref() + '">Szczegóły w&nbsp;polityce prywatności</a>.</p>' +
      '<div class="cookie-bar__btns">' +
      '<button type="button" class="btn btn--accent" data-consent="granted">Akceptuję</button>' +
      '<button type="button" class="btn btn--ghost-light" data-consent="denied">Odrzucam</button>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consent]');
      if (!b) return;
      var v = b.getAttribute('data-consent');
      saveChoice(v);
      if (v === 'granted') startPostHog(); else clearPostHog();
      hide();
    });
    document.body.appendChild(banner);
  }
  function show() {
    if (!banner) buildBanner();
    banner.hidden = false;
    var first = banner.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }
  function hide() { if (banner) banner.hidden = true; }

  // link „Ustawienia cookies” w stopce
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-cookie-settings]');
    if (t) { e.preventDefault(); show(); }
  });

  function init() {
    var choice = readChoice();
    if (choice === 'granted') startPostHog();
    else if (choice !== 'denied') show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
