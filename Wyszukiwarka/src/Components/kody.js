// Porównywanie i wyszukiwanie produktów po kodzie kreskowym i nazwie

// Ile ostatnich cyfr kodu wpisuje się "po kolei" (od 1. z tych cyfr)
export const DLUGOSC_KONCOWKI = 5;

// Ten sam kod bywa zapisany z zerem z przodu lub bez niego (EAN-13 / UPC-A),
// zależnie od programu i czytnika
const bezZer = (kod) => kod.replace(/^0+/, "");
export const tenSamKod = (a, b) => a === b || (a.length >= 8 && b.length >= 8 && bezZer(a) === bezZer(b));

// Dopasowanie:
//  - do 5 znaków: wpisany ciąg ma być POCZĄTKIEM ostatnich 5 cyfr kodu
//    (kod 2323321132501 -> końcówka "32501": pasuje "3", "32", "325", "3250", "32501")
//  - powyżej 5 znaków (np. cały kod ze skanera): kod ma KOŃCZYĆ SIĘ wpisanym ciągiem
export function pasuje(symbol, fraza) {
  if (fraza.length <= DLUGOSC_KONCOWKI) {
    return symbol.slice(-DLUGOSC_KONCOWKI).startsWith(fraza);
  }
  return symbol.endsWith(fraza) || tenSamKod(symbol, fraza);
}

// "Żółty ser" -> "zolty ser"
const uprosc = (t) => t.toLowerCase().replaceAll("ł", "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Same cyfry = szukanie po kodzie; inaczej nazwa musi zawierać wszystkie wpisane słowa
// (albo kod zgadza się z całą frazą – kody Code 128 / Code 39 mogą mieć litery)
export function znajdz(produkty, fraza) {
  const f = fraza.trim();
  if (!f) return [];
  if (/^\d+$/.test(f)) return produkty.filter((p) => pasuje(p.symbol, f));
  const slowa = uprosc(f).split(/\s+/);
  return produkty.filter((p) => p.symbol === f || slowa.every((s) => uprosc(p.nazwa).includes(s)));
}
