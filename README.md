# olgi.pl

Strona OLGI to statyczna strona typu one-page. Jest hostowana na GitHub Pages pod domeną **olgi.pl**.

## Struktura

```
index.html                 strona główna
polityka-prywatnosci.html  polityka prywatności
404.html                   strona błędu
CNAME                      domena dla GitHub Pages (olgi.pl)
assets/styles.css          style
assets/main.js             menu mobilne i wysyłka formularza
assets/fonts/              Druk Wide Bold i Inter (fonty hostowane lokalnie, bez Google Fonts)
assets/img/                zdjęcia i obrazek do udostępnień (og-olgi.png)
assets/*.svg               logo, narożniki, logo z narożnikami (wersje wektorowe)
```

## Do zrobienia przed publikacją

1. **Klucz Web3Forms.** Wejdź na https://web3forms.com, wpisz adres kontakt@olgi.pl i skopiuj klucz z maila. W `index.html` zamień `WEB3FORMS_ACCESS_KEY` na ten klucz.
2. **Realizacje.** W `index.html`, w sekcji `#realizacje`, zamień trzy przykładowe kafelki na prawdziwe projekty. Wzór jest w komentarzu w tej sekcji. Zdjęcia zapisz w `assets/img/realizacje/` jako .webp, w pionie 4:5, około 800×1000 px.
3. **Dane firmy.** Jeśli masz już nazwę działalności, adres i NIP, dopisz je w `polityka-prywatnosci.html` w punkcie 1.
4. **Licencja Druk Wide.** To font komercyjny firmy Commercial Type. Używaj go na stronie tylko wtedy, gdy masz licencję webową.

## Publikacja na GitHub Pages

1. Utwórz repozytorium, np. `olgi-www`, i wgraj do niego całą zawartość tego folderu (plik `index.html` w głównym katalogu).
2. Wejdź w Settings → Pages → Source i wybierz `Deploy from a branch`, gałąź `main`, folder `/ (root)`.
3. W polu Custom domain wpisz `olgi.pl` i zapisz. Plik `CNAME` już jest w repozytorium.
4. Gdy DNS zacznie działać, zaznacz **Enforce HTTPS**. Certyfikat może pojawić się dopiero po kilku godzinach.

## DNS w nazwa.pl

Najpierw **wyłącz obecne przekierowanie / przekierowanie ramkowe** z olgi.pl na majew.pl.

Potem ustaw te rekordy:

| Typ   | Nazwa | Wartość               |
|-------|-------|-----------------------|
| A     | @     | 185.199.108.153       |
| A     | @     | 185.199.109.153       |
| A     | @     | 185.199.110.153       |
| A     | @     | 185.199.111.153       |
| CNAME | www   | TWOJLOGIN.github.io.  |

Opcjonalnie możesz dodać rekordy AAAA dla `@`: 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153.

**Nie zmieniaj** serwerów nazw (NS) ani rekordów **MX** i **TXT** dotyczących poczty. Inaczej przestanie działać kontakt@olgi.pl.

Zmiany w DNS rozchodzą się zwykle w ciągu kilku godzin, maksymalnie do 48 h. Sprawdzisz je poleceniem `dig olgi.pl +short`.

Po uruchomieniu przekieruj majew.pl na https://olgi.pl. Możesz to zrobić w WebWave albo w nazwa.pl jako przekierowanie 301, a nie ramkowe. Potem zgłoś olgi.pl w Google Search Console i dodaj mapę strony `https://olgi.pl/sitemap.xml`.
