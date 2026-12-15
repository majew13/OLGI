# olgi.pl

Strona OLGI to statyczna strona typu one-page. Jest hostowana na GitHub Pages pod domeną **olgi.pl**. DNS obsługuje nazwa.pl w trybie „Ręczna konfiguracja DNS”.

## Struktura

```
index.html                 strona główna
polityka-prywatnosci.html  polityka prywatności, regulamin, zgody marketingowe
404.html                   strona błędu
CNAME                      domena dla GitHub Pages (olgi.pl)
robots.txt, sitemap.xml    SEO
assets/styles.css          style
assets/main.js             menu, formularz, przyklejane karteczki, zdarzenia analityczne
assets/consent.js          baner zgód + PostHog (ładowany dopiero po zgodzie)
assets/fonts/              Druk Wide Bold, Inter (fonty hostowane lokalnie)
assets/img/                zdjęcia, logo 512 px (dla Google), obrazek do udostępnień
```

## Klucze do wklejenia

| Plik | Szukaj | Wklej |
|---|---|---|
| `index.html` | `access_key` (Web3Forms) | ✅ wstawiony (konto kontakt@olgi.pl) |
| `assets/consent.js` | `PH_KEY` | ✅ wstawiony (projekt olgi.pl, EU) |

Dopóki klucze nie są wklejone, formularz nie wysyła wiadomości, a analityka się nie uruchamia. Strona poza tym działa normalnie.

## PostHog (analityka)

1. Załóż konto na https://eu.posthog.com. Region musi być **EU**, bo kod łączy się z `eu.i.posthog.com`.
2. Utwórz projekt „olgi.pl”. W Settings → Project skopiuj **Project API key** (`phc_…`).
3. Wklej klucz do `assets/consent.js` i wgraj plik do repozytorium.
4. W Settings → Project → **Authorized URLs** dodaj `https://olgi.pl` i `https://www.olgi.pl`.
5. W Settings → Project → **Session replay** zostaw nagrywanie wyłączone. Kod też je wyłącza.
6. Test: otwórz olgi.pl w oknie prywatnym, kliknij „Akceptuję” i sprawdź w PostHog → Activity, czy pojawiło się zdarzenie `$pageview`.

Jak to działa: PostHog nie ładuje się, dopóki ktoś nie kliknie „Akceptuję”. Po kliknięciu „Odrzucam” nic nie jest wysyłane. Wybór można zmienić w stopce: „Ustawienia cookies”.

### Zdarzenia, które wysyła strona

| Zdarzenie | Kiedy | Dane |
|---|---|---|
| `$pageview`, `$pageleave` | wejście i wyjście ze strony | automatycznie |
| `cta_click` | klik w przycisk prowadzący do kontaktu | `cta`, `location` |
| `form_submitted` | formularz wysłany poprawnie | `client_type`, `has_company`, `has_phone` |
| `form_validation_error` | próba wysłania z pustym wymaganym polem | `field` |
| `form_send_error` | błąd wysyłki | – |
| `email_click`, `phone_click` | klik w e-mail lub telefon | `location` |
| `job_apply_click` | „Zgłoś się” przy ogłoszeniu | `role` |
| `social_click` | LinkedIn lub Instagram | `network`, `location` |
| `section_viewed` | sekcja pojawiła się na ekranie (raz na wizytę) | `section` |
| `services_all_revealed` | ktoś doscrollował do 6. karteczki usług | – |

Najważniejszy wskaźnik to `form_submitted`. W PostHog warto zbudować lejek: `$pageview` → `section_viewed` (kontakt) → `form_submitted`.

## Google Search Console

1. Wejdź na https://search.google.com/search-console, kliknij „Dodaj usługę” i wybierz **Domena**, nie „Prefiks URL”. Wpisz `olgi.pl`.
2. Google poda rekord TXT w postaci `google-site-verification=…`.
3. W nazwa.pl wejdź w olgi.pl → Ręczna konfiguracja DNS → „Dodaj kolejny rekord” i dodaj: nazwa `olgi.pl`, TTL `3600`, typ `TXT`, wartość `"google-site-verification=…"` (w cudzysłowie, jak rekord SPF). **Nie ruszaj pozostałych rekordów.** Kliknij ZATWIERDŹ.
4. Wróć do Search Console i kliknij „Zweryfikuj”. Jeśli się nie uda, spróbuj ponownie za 30–60 minut.
5. Po weryfikacji przejdź do **Mapy witryn** i dodaj `sitemap.xml`.
6. W „Sprawdzanie adresu URL” wpisz `https://olgi.pl/` i kliknij „Poproś o zindeksowanie”.

## Publikacja na GitHub Pages

Repozytorium ma Settings → Pages ustawione na `Deploy from a branch` / `main` / `/ (root)`, a w polu Custom domain wpisane `olgi.pl`. Każdy commit na `main` publikuje stronę w ciągu 1–2 minut.

Po pierwszym uruchomieniu domeny:
- W Settings → Pages zaznacz **Enforce HTTPS**, gdy opcja stanie się dostępna.
- Zweryfikuj domenę na koncie, żeby nikt jej nie przejął: profil → Settings → Pages → Add a domain. GitHub poda rekord TXT do dodania w nazwa.pl.

## DNS w nazwa.pl (stan docelowy)

| Nazwa | Typ | Wartość |
|---|---|---|
| olgi.pl | A | 185.199.108.153 · 185.199.109.153 · 185.199.110.153 · 185.199.111.153 |
| www.olgi.pl | CNAME | majew13.github.io |
| *.olgi.pl | A | 85.128.128.104 |
| olgi.pl | MX | 10 server336273.nazwa.pl |
| olgi.pl | TXT | "v=spf1 mx a ~all" |
| olgi.pl | TXT | 99c3f8c27c458fab1c00f48e63e8d10f2f168acbdf1b3fcef3ddb890357c65b |
| _dmarc.olgi.pl | TXT | "v=DMARC1; p=none; rua=mailto:kontakt@olgi.pl" |
| olgi.pl | CAA | certum.pl, letsencrypt.org (bez zmian) |

**Rekord MX musi wskazywać na `server336273.nazwa.pl`.** Inaczej przestaje działać poczta kontakt@olgi.pl.

## Realizacje: jak dodać projekt

Sekcja ma 6 miejsc: dwa rzędy po 3. Każde ma w `index.html` swój komentarz `<!-- ===== REALIZACJA n ===== -->`.

1. **Zdjęcia** wrzuć do `assets/img/realizacje/<numer>/` i nazwij kolejno `1.webp`, `2.webp`, `3.webp`… Najlepiej w pionie 4:5, około 1000×1250 px. Mogą też być `.jpg`.
2. **W `index.html`** skopiuj blok Realizacji 2 (wypełniony wzór) w miejsce wybranego placeholdera i zmień:
   - numer w `data-realizacja="…"` i ścieżki zdjęć,
   - każde zdjęcie = jedna linia `<img …>` w `gallery__track`; strzałki i kropki tworzą się same (1 zdjęcie = bez strzałek),
   - `alt` – krótki opis zdjęcia,
   - `<h3>` – nazwa projektu i opcjonalnie `<p class="work-item__sub">` z dopiskiem (oba w `<div class="work-item__head">`; dzięki temu tabelki w rzędzie zaczynają się na tej samej wysokości),
   - karteczka autorów `<div class="work-note">` wewnątrz `<div class="gallery">` (pod zdjęciami) – wpisz Design i DTP (imię, pseudonim lub firma); pojawia się po najechaniu na zdjęcie, na telefonie jest widoczna od razu,
   - wartości w tabelce: Typ, Technologia, Zakres prac, Klient, Rodzaj klienta (np. Firma FMCG albo Producent opakowań).
3. W pustych realizacjach tabelka zostaje z pustymi polami.
4. **Dolny rząd (4–6) jest ukryty, dopóki te realizacje są puste.** Puste miejsce ma klasę `work-item--todo`; wypełniony blok (skopiowany z Realizacji 2) jej nie ma, więc pojawia się automatycznie.

Jeśli zdjęcie ma inne proporcje niż 4:5 i kadr ucina produkt, dodaj do `<img>` atrybut `style="object-position: center 12%"` (mniejsza liczba = kadr wyżej). 

## Wciąż do zrobienia

- Realizacje: uzupełnić projekty 3–6 (instrukcja wyżej).
- Dane firmy (nazwa działalności, NIP) w polityce prywatności, gdy będą dostępne.
- Licencja Druk Wide: font komercyjny (Commercial Type), wymaga licencji webowej.

## Podstrona Współpraca (wspolpraca.html)
- Ogłoszenia „Szukamy ludzi do współpracy” (przyciski „Zgłoś się” → `./#kontakt`) i sekcja „Szukamy firm do współpracy” (przycisk mailto z tematem „Współpraca partnerska”).
- Wejście z menu: „Zespół” → „Współpraca”. Nagłówek i stopka są kopią ze strony głównej – zmiany w menu wprowadzaj w obu plikach.
- Zdarzenia PostHog: `job_apply_click` (role), `partner_click`, `nav_dropdown_opened`.

## Nakładka świąteczna (assets/seasonal/christmas/)
Automatycznie co roku 20.12 00:00 – 27.12 23:59 (Europe/Warsaw). Tylko warstwa wizualna.
- Konfiguracja: górna część `assets/seasonal/christmas/christmas.js` (`CHRISTMAS_CONFIG`).
  - `enabled: false` – całkowite wyłączenie (także podgląd).
  - `decorations.*` – włączanie/wyłączanie czapki, śniegu na przyciskach, szronu, lampek, padającego śniegu.
  - `snowfall` wymaga `decorations.snowfall: true` **i** `animation.snowfall: true`.
- Podgląd: `https://olgi.pl/?seasonal=christmas`, porównanie: `https://olgi.pl/?seasonal=off` (nic nie jest zapisywane).
- Grafiki: `graphics/frost.svg` (szron), `graphics/sparkle.svg` (iskierki). Czapka, śnieg na przyciskach i lampki są rysowane w skrypcie (SVG dopasowane do szerokości).
- Usunięcie: skasuj folder `assets/seasonal/` i linię `<script src="assets/seasonal/christmas/christmas.js" defer></script>` (oraz komentarz nad nią) w `index.html`, `wspolpraca.html`, `polityka-prywatnosci.html`.
