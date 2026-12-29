# Skaner kodów kreskowych

Program do inwentaryzacji: skanujesz kod kreskowy aparatem lub wyszukujesz produkt, wpisujesz stan rzeczywisty i eksportujesz wynik do pliku. Pokazuje też ceny i stany produktów.

## Wymagania

- [Node.js](https://nodejs.org) 24 lub nowszy (razem z npm)
- [Python 3](https://www.python.org) – tylko do przygotowania list produktów
- internet przy skanowaniu aparatem (czytnik kodów jest pobierany z sieci)

## Uruchomienie

W katalogu głównym projektu:

```
cd Wyszukiwarka
npm install
npm run dev
```

`npm install` wystarczy wykonać raz – pobiera wszystkie biblioteki, w tym `barcode-detector`.

Otwórz w przeglądarce adres wypisany w konsoli (domyślnie http://localhost:5173) i zaznacz magazyny, z których chcesz korzystać. Program zatrzymuje się skrótem `Ctrl+C`.

## Przygotowanie danych

Aplikacja czyta listy produktów z folderu `magazine` w katalogu głównym projektu. Wczytuje wszystkie pliki `.txt`, np. `m00.txt`, `m01.txt`; nazwa pliku może być dowolna.

Aplikacja sama rozpoznaje format pliku: może to być bezpośredni eksport z Small Business albo wynik skryptu `tabele.py`.

### Kolumny w pliku magazynu

| Nr | Kolumna | Nagłówek w Small Business | Pozycje znaków* |
|---|---|---|---|
| 1 | Numer pozycji | `LP_` | 0–5 |
| 2 | Nazwa towaru | `NAZWA_TOWARU_USLUGI` | 6–106 |
| 3 | Kod kreskowy | `SYMBOL_KOD_PASK` | 106–126 |
| 4 | Jednostka miary | `JEDN__MIARY` | 126–132 |
| 5 | Stan (ilość) | `STAN_ILOSCIOWO` | 132–144 |
| 6 | Cena zakupu brutto | `CENA_ZAKUPU__BRUTTO_` | 144–154 |
| 7 | Cena sprzedaży 1 brutto | `_CENA_1_SPRZEDAZ__BRUTTO_` | 154–164 |
| 8 | Cena sprzedaży 2 brutto | `_CENA_2_SPRZEDAZ__BRUTTO_` | 164–174 |

\* Dotyczy tylko plików z `tabele.py` (stała szerokość, bez nagłówka). Liczone od 0, koniec nie należy do kolumny.

### Sposób 1: bezpośredni eksport (zalecany)

Skopiuj plik `.txt` z Small Business do folderu `magazine` i odśwież stronę.

- Kolumny muszą być rozdzielone tabulatorem lub średnikiem.
- Nagłówek jest opcjonalny. Z nagłówkiem kolejność kolumn może być dowolna, bez niego musi być taka jak w tabeli.
- Liczby mogą mieć kropkę lub przecinek, a plik może być zapisany w UTF-8 lub Windows-1250.
- Wiersze bez numeru pozycji lub nazwy są pomijane.

### Sposób 2: skrypt `tabele.py`

1. Uruchom skrypt:

   ```
   cd organizatorTabel
   python tabele.py
   ```

2. Wklej tabelę skopiowaną z Small Business i zakończ pustą linią (Enter).
3. Skrypt zapisze wynik do `organizatorTabel/wyjscie.txt`. Skopiuj ten plik do folderu `magazine` pod wybraną nazwą, np. `m01.txt`.
4. Odśwież stronę.

Dane można też wczytać z pliku: `python tabele.py wejscie.txt wyjscie.txt`.

Plik wynikowy ma kolumny o stałej szerokości, więc nie zmieniaj w nim odstępów.

## Produkty spoza magazynu

Kliknij **+ Dodaj produkt** i podaj nazwę oraz ilość. Kod kreskowy jest opcjonalny. Po zeskanowaniu nieznanego kodu aplikacja sama zaproponuje dopisanie produktu.

Dopisane produkty są zapisane w przeglądarce tego urządzenia i trafiają do raportu oraz eksportu, ale nie do pliku w folderze `magazine`.

## Raport i eksport

Na dole ekranu „Inwentaryzacja”:

- **Generuj raport** – zestawienie do przejrzenia, wydruku lub zapisania jako PDF. Zawiera pozycje ze stanem większym niż 0, pozycje ze stanem 0 (lub ujemnym), których sztuki jednak znaleziono, oraz produkty dopisane podczas inwentaryzacji.
- **Eksportuj inwentaryzację** – plik tekstowy ze wszystkimi pozycjami.

## Uruchomienie na telefonie

Komputer i telefon muszą być w tej samej sieci Wi-Fi. Na komputerze, w folderze `Wyszukiwarka`:

```
npm run telefon
```

1. Jeśli zapora Windows zapyta o Node.js, zezwól na dostęp. Jeśli Twoja sieć jest ustawiona w Windows jako publiczna, zaznacz też sieci publiczne albo zmień jej profil na prywatny (Ustawienia → Sieć i Internet).
2. Otwórz na telefonie adres „Network” z konsoli, np. `https://192.168.1.20:5173` (koniecznie z `https`).
3. Przeglądarka ostrzeże o certyfikacie, bo jest on utworzony lokalnie. Wybierz **Zaawansowane** i przejdź do strony.
4. Kliknij **Skanuj** i zezwól na użycie aparatu.

Komputer musi być włączony, a program uruchomiony. Wpisane stany są zapisywane w przeglądarce telefonu, osobno dla każdego adresu. Nie przechodzą na komputer, więc po zakończeniu wyeksportuj plik z telefonu.

## Wersja produkcyjna

```
npm run build
npm run preview
```

Gotowe pliki trafiają do `Wyszukiwarka/dist` razem z kopią folderu `magazine`. Po zmianie magazynów zbuduj aplikację ponownie.
