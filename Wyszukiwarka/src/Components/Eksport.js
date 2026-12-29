// Eksport inwentaryzacji do pliku tekstowego o stałej szerokości kolumn (bez nagłówków),
// w tym samym stylu co pliki z magazynami (m00.txt…).
import { naLiczbe } from "./Stan";

// Pozycje kolumn: [początek, koniec) liczone od 0
const KOLUMNY = {
  lp: [0, 5], // numer pozycji (do prawej)
  nazwa: [6, 106], // nazwa do 100 znaków
  symbol: [106, 126], // kod kreskowy – tekst
  przewidywany: [126, 138], // stan z magazynu (do prawej)
  aktualny: [138, 150], // stan wpisany przez użytkownika (do prawej)
};
const DO_PRAWEJ = new Set(["lp", "przewidywany", "aktualny"]);

function skrocNazwe(nazwa, limit = KOLUMNY.nazwa[1] - KOLUMNY.nazwa[0]) {
  return nazwa.length <= limit ? nazwa : nazwa.slice(0, limit - 3) + "...";
}

// Stan wpisany przez użytkownika: liczba -> "10.000" (jak w plikach z magazynów),
// pusty -> "", coś innego niż liczba -> zostaje tak, jak wpisano
function formatujAktualny(wpisany) {
  const w = naLiczbe(wpisany ?? "");
  if (w === null) return "";
  return Number.isFinite(w) ? w.toFixed(3) : String(wpisany).trim();
}

function linia(pola) {
  const dlugosc = KOLUMNY.aktualny[1];
  const znaki = new Array(dlugosc).fill(" ");
  for (const [nazwa, [od, do_]] of Object.entries(KOLUMNY)) {
    const szer = do_ - od;
    let tekst = String(pola[nazwa]).slice(0, szer);
    tekst = DO_PRAWEJ.has(nazwa) ? tekst.padStart(szer) : tekst.padEnd(szer);
    znaki.splice(od, szer, ...tekst);
  }
  return znaki.join("").trimEnd();
}

// produkty: lista z useMagazyny (po scaleniu), wpisane: { [klucz]: tekst }
export function zbudujTekstInwentaryzacji(produkty, wpisane) {
  return (
    produkty
      .map((p, i) =>
        linia({
          lp: i + 1,
          nazwa: skrocNazwe(p.nazwa),
          symbol: p.symbol,
          przewidywany: p.stan,
          aktualny: formatujAktualny(wpisane[p.klucz]),
        })
      )
      .join("\r\n") + "\r\n"
  );
}

export function nazwaPlikuInwentaryzacji() {
  const d = new Date();
  const dwie = (n) => String(n).padStart(2, "0");
  return `inwentaryzacja_${d.getFullYear()}-${dwie(d.getMonth() + 1)}-${dwie(d.getDate())}.txt`;
}

// Zwykłe pobranie pliku – działa w każdej przeglądarce. Miejsce zapisu wybiera przeglądarka:
// do folderu pobranych albo, po włączeniu w jej ustawieniach opcji "Pytaj, gdzie zapisać
// każdy plik przed pobraniem", z oknem wyboru folderu.
export function pobierzPlik(tekst, nazwa) {
  const blob = new Blob([tekst], { type: "text/plain;charset=utf-8" });
  const adres = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = adres;
  a.download = nazwa;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adres), 10000);
}

// Czy przeglądarka ma okno "Zapisz jako" (Chrome / Edge na komputerze)?
export const obslugujeWyborMiejsca = () => typeof window.showSaveFilePicker === "function";

// Zapis w miejscu wskazanym w oknie "Zapisz jako". Zwraca "zapisano" albo "anulowano".
// Niektóre komputery (np. z zasadami firmowymi) blokują taki zapis – wtedy zgłaszany jest
// błąd, a plik NIE jest pobierany drugi raz.
export async function zapiszJako(tekst, nazwa) {
  let uchwyt;
  try {
    uchwyt = await window.showSaveFilePicker({
      suggestedName: nazwa,
      types: [{ description: "Plik tekstowy", accept: { "text/plain": [".txt"] } }],
    });
  } catch (e) {
    if (e.name === "AbortError") return "anulowano";
    throw new Error(`Nie udało się otworzyć okna zapisu (${e.name}: ${e.message})`, { cause: e });
  }
  try {
    const zapis = await uchwyt.createWritable();
    await zapis.write(tekst);
    await zapis.close();
    return "zapisano";
  } catch (e) {
    throw new Error(
      `Przeglądarka zablokowała zapis w wybranym miejscu (${e.name}). ` +
        `Użyj przycisku „Eksportuj inwentaryzację”, który pobiera plik zwykłym sposobem.`,
      { cause: e }
    );
  }
}