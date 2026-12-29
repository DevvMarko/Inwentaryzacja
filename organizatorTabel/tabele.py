#!/usr/bin/env python3
"""
Konwersja pliku z tabelą towarów na układ kolumnowy o stałej szerokości.

Uruchomienie bez argumentów:
    python konwersja.py
    -> skrypt prosi o wklejenie tabeli (w takim samym formacie jak dotąd,
       czyli skopiowanej z Excela/bazy), a po pustej linii wypisuje wynik
       na ekran i zapisuje go do pliku wyjscie.txt

Z plikiem wejściowym (opcjonalnie):
    python konwersja.py dane.txt wynik.txt
"""
import sys
from pathlib import Path

PLIK_WYJSCIOWY = "wyjscie.txt"

# Szerokość kolumny z nazwą towaru (w znakach). Najdłuższa nazwa w danych
# testowych ma 75 znaków; 100 zostawia zapas. Zmiana tej liczby przesuwa
# wszystkie kolejne kolumny (pamiętaj o tym samym układzie w aplikacji React).
SZEROKOSC_NAZWY = 100

# Pozycje kolumn: [początek, koniec) liczone od 0 (jak slice w JavaScript)
_n_od = 6
_n_do = _n_od + SZEROKOSC_NAZWY
KOLUMNY = {
    "lp":     (0, 5),
    "nazwa":  (_n_od, _n_do),
    "symbol": (_n_do, _n_do + 20),         # EAN - zawsze jako tekst
    "jm":     (_n_do + 20, _n_do + 26),
    "stan":   (_n_do + 26, _n_do + 38),
    "zakup":  (_n_do + 38, _n_do + 48),    # cena zakupu brutto
    "cena":   (_n_do + 48, _n_do + 58),    # cena sprzedaży 1 brutto
    "cena2":  (_n_do + 58, _n_do + 68),    # cena sprzedaży 2 brutto
}

# Kolumny wyrównywane do prawej (liczby); reszta do lewej (tekst)
DO_PRAWEJ = {"lp", "stan", "zakup", "cena", "cena2"}


def wczytaj_tekst(sciezka):
    """Czyta plik, próbując kilku popularnych kodowań."""
    surowe = Path(sciezka).read_bytes()
    for kodowanie in ("utf-8-sig", "cp1250", "iso-8859-2"):
        try:
            return surowe.decode(kodowanie)
        except UnicodeDecodeError:
            continue
    return surowe.decode("utf-8", errors="replace")


def skroc_nazwe(nazwa, limit=SZEROKOSC_NAZWY):
    """Nazwy dłuższe niż limit skraca do limit znaków: (limit - 3) znaków + '...'.

    Przykład przy limicie 100: 97 znaków nazwy + '...' = dokładnie 100 znaków.
    Nazwy nie dłuższe niż limit zostają bez zmian.
    """
    if len(nazwa) <= limit:
        return nazwa
    return nazwa[:limit - 3] + "..."


def liczba(s):
    return float(s.strip().replace(",", ".").replace(" ", ""))


def wyciagnij_dane(tekst):
    """Zwraca listę słowników z danymi (pomija nagłówek i puste linie)."""
    wiersze = []
    for linia in tekst.splitlines():
        if not linia.strip():
            continue
        separator = "\t" if "\t" in linia else ";"
        pola = [p.strip() for p in linia.split(separator)]
        while pola and pola[-1] == "":
            pola.pop()
        if len(pola) < 8 or not pola[0].isdigit():
            continue  # nagłówek lub śmieci
        nazwa = skroc_nazwe(pola[1])
        if nazwa != pola[1]:
            print(f"Skrócono nazwę pozycji {int(pola[0])} "
                  f"({len(pola[1])} -> {len(nazwa)} znaków): {nazwa}")
        wiersze.append({
            "lp": str(int(pola[0])),
            "nazwa": nazwa,
            "symbol": pola[2],                 # EAN jako tekst (zera z przodu zostają)
            "jm": pola[3],
            "stan": f"{liczba(pola[4]):.3f}",
            "zakup": f"{liczba(pola[5]):.2f}",
            "cena": f"{liczba(pola[6]):.2f}",
            "cena2": f"{liczba(pola[7]):.2f}",
        })
    return wiersze


def sprawdz_ucinanie(dane):
    """Ostrzega, gdy jakieś pole jest dłuższe niż jego kolumna (zostanie ucięte)."""
    for w in dane:
        for nazwa, (od, do) in KOLUMNY.items():
            if len(w[nazwa]) > do - od:
                print(f"UWAGA: pozycja {w['lp']}: pole '{nazwa}' ma {len(w[nazwa])} znaków, "
                      f"kolumna mieści {do - od} - zostanie ucięte.")


def formatuj(w):
    """Układa pola w linię według pozycji z KOLUMNY."""
    dlugosc = max(k for _, k in KOLUMNY.values())
    linia = [" "] * dlugosc
    for nazwa, (od, do) in KOLUMNY.items():
        szerokosc = do - od
        tekst = w[nazwa][:szerokosc]           # ucięcie, gdy za długie
        tekst = tekst.rjust(szerokosc) if nazwa in DO_PRAWEJ else tekst.ljust(szerokosc)
        linia[od:do] = tekst
    return "".join(linia).rstrip()


def wczytaj_z_klawiatury():
    """Czyta wklejone linie do pustej linii (lub do końca wejścia)."""
    print("Wklej tabelę (z nagłówkiem lub bez) i zakończ pustą linią (Enter).")
    print("Gdy wklejasz z pliku/potoku, wystarczy koniec danych (Ctrl+Z+Enter / Ctrl+D).")
    print("-" * 60)
    linie = []
    while True:
        try:
            linia = input()
        except EOFError:
            break
        if not linia.strip():
            if any(l.strip() for l in linie):
                break          # pusta linia po danych = koniec
            continue           # puste linie na początku ignoruj
        linie.append(linia)
    return "\n".join(linie)


def main():
    if len(sys.argv) > 1:
        wejscie = sys.argv[1]
        if not Path(wejscie).exists():
            sys.exit(f"Nie znaleziono pliku wejściowego: {wejscie}")
        tekst = wczytaj_tekst(wejscie)
        zrodlo = f"pliku '{wejscie}'"
    else:
        tekst = wczytaj_z_klawiatury()
        zrodlo = "wklejonego tekstu"
    wyjscie = sys.argv[2] if len(sys.argv) > 2 else PLIK_WYJSCIOWY

    dane = wyciagnij_dane(tekst)
    if not dane:
        sys.exit("Nie znaleziono żadnych wierszy z danymi we wprowadzonym tekście.")

    sprawdz_ucinanie(dane)
    wynik = "\n".join(formatuj(w) for w in dane)

    print("\n" + "-" * 60)
    print(wynik)
    print("-" * 60)

    with open(wyjscie, "w", encoding="utf-8") as f:
        f.write(wynik + "\n")

    print(f"Gotowe: przetworzono {len(dane)} pozycji z {zrodlo}, zapisano do '{wyjscie}'.")


if __name__ == "__main__":
    main()