import { naLiczbe } from "./Stan";

// Dzieli produkty na sekcje raportu. wpisane: { [klucz]: tekst }
// Pomijane są tylko pozycje ze stanem 0 (lub ujemnym), dla których nic nie znaleziono.
export function zbudujRaport(produkty, wpisane) {
  const raport = { naStanie: [], znalezione: [], dopisane: [] };
  for (const p of produkty) {
    const tekst = String(wpisane[p.klucz] ?? "").trim();
    const stan = naLiczbe(p.stan) ?? NaN;
    const ile = naLiczbe(tekst); // null = nie policzono, NaN = wpis nie jest liczbą
    const roznica = ile === null ? NaN : Number((ile - stan).toFixed(3));
    const pozycja = { ...p, tekst, ile, roznica: Number.isFinite(roznica) ? roznica : null };

    if (p.dodany && Number.isNaN(stan)) raport.dopisane.push(pozycja);
    else if (!(stan <= 0)) raport.naStanie.push(pozycja);
    // błędny wpis też pokazujemy, żeby nie zniknął po cichu
    else if (ile > 0 || Number.isNaN(ile)) raport.znalezione.push(pozycja);
  }
  return raport;
}
