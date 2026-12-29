// Odczyt pliku magazynu. Format jest rozpoznawany automatycznie:
//  1) eksport z Small Business – pola rozdzielone tabulatorem lub średnikiem, z nagłówkiem lub bez
//  2) kolumny o stałej szerokości – wynik skryptu organizatorTabel/tabele.py

// Pozycje kolumn (liczone od 0, slice(od, do)) – zgodne z plikiem stałej szerokości
const KOLUMNY = {
  lp: [0, 5],
  nazwa: [6, 106], // nazwa do 100 znaków
  symbol: [106, 126], // EAN – zawsze jako tekst
  jm: [126, 132],
  stan: [132, 144],
  zakup: [144, 154], // cena zakupu brutto
  cena: [154, 164], // cena sprzedaży 1 brutto
  cena2: [164, 174], // cena sprzedaży 2 brutto
};
const POLA = Object.keys(KOLUMNY); // także domyślna kolejność kolumn w eksporcie bez nagłówka

// Po czym rozpoznać kolumnę w nagłówku, np. "_CENA_1_SPRZEDAZ__BRUTTO_"
const NAGLOWKI = {
  lp: /^LP/,
  nazwa: /^NAZWA/,
  symbol: /^SYMBOL/,
  jm: /^JEDN/,
  stan: /^STAN/,
  zakup: /^CENA_ZAKUPU/,
  cena: /^CENA_1/,
  cena2: /^CENA_2/,
};

// Polskie programy zapisują pliki w UTF-8 albo Windows-1250
export function dekoduj(bajty) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bajty);
  } catch {
    return new TextDecoder("windows-1250").decode(bajty);
  }
}

// "1 234,5" -> "1234.500"; tekst, który nie jest liczbą, zostaje bez zmian
function liczba(tekst, miejsca) {
  const t = tekst.replace(/\s/g, "").replace(",", ".");
  return t !== "" && Number.isFinite(Number(t)) ? Number(t).toFixed(miejsca) : tekst;
}

// Zwraca { pole: numer kolumny } albo null, gdy nagłówek nie zawiera wszystkich kolumn
function kolejnoscZNaglowka(pola) {
  const nazwy = pola.map((p) => p.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_/, ""));
  const kolejnosc = {};
  for (const pole of POLA) {
    kolejnosc[pole] = nazwy.findIndex((n) => NAGLOWKI[pole].test(n));
    if (kolejnosc[pole] === -1) return null;
  }
  return kolejnosc;
}

function parsujRozdzielany(linie, separator) {
  let kolejnosc = Object.fromEntries(POLA.map((pole, i) => [pole, i]));
  const produkty = [];
  for (const linia of linie) {
    const pola = linia.split(separator).map((p) => p.trim());
    const zNaglowka = kolejnoscZNaglowka(pola);
    if (zNaglowka) {
      kolejnosc = zNaglowka;
      continue;
    }
    const p = Object.fromEntries(POLA.map((pole) => [pole, pola[kolejnosc[pole]] ?? ""]));
    if (!/^\d+$/.test(p.lp) || !p.nazwa) continue; // nierozpoznany nagłówek, podsumowanie itp.
    p.stan = liczba(p.stan, 3);
    for (const pole of ["zakup", "cena", "cena2"]) p[pole] = liczba(p[pole], 2);
    produkty.push(p);
  }
  return produkty;
}

export function parsujPlik(tekst) {
  const linie = tekst.split(/\r?\n/).filter((linia) => linia.trim() !== "");
  if (linie.some((linia) => linia.includes("\t"))) return parsujRozdzielany(linie, "\t");
  // pojedynczy średnik może być częścią nazwy, więc wymagamy kompletu kolumn
  if (linie.some((linia) => linia.split(";").length >= POLA.length)) return parsujRozdzielany(linie, ";");
  return linie.map((linia) =>
    Object.fromEntries(POLA.map((pole) => [pole, linia.slice(...KOLUMNY[pole]).trim()]))
  );
}
