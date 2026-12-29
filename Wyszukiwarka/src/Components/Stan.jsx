// Wspólne elementy do wpisywania stanu rzeczywistego (wyszukiwarka + inwentaryzacja)

const TOLERANCJA = 0.0005; // stany w pliku mają 3 miejsca po przecinku

// "12,5" i "12.5" są tym samym; pusty tekst -> null, nie liczba -> NaN
export function naLiczbe(tekst) {
  const t = String(tekst).trim().replace(",", ".");
  if (t === "") return null;
  return Number(t);
}

// "puste" (nic nie wpisano) | "zgodne" (równe stanowi z pliku) | "niezgodne" (różne lub nie liczba)
export function statusStanu(wpisany, stanZPliku) {
  const w = naLiczbe(wpisany ?? "");
  if (w === null) return "puste";
  const oczekiwany = naLiczbe(stanZPliku);
  return Number.isFinite(w) && Math.abs(w - oczekiwany) < TOLERANCJA ? "zgodne" : "niezgodne";
}

// Pole na stan rzeczywisty z przyciskami − / +; kolor tekstu pokazuje zgodność z plikiem
export function PoleStanu({ wartosc, stan, onChange, opis, autoFocus }) {
  const liczba = naLiczbe(wartosc ?? "") ?? 0;
  const zmien = (o) => onChange(String(Math.max(0, Number((liczba + o).toFixed(3)))));
  return (
    <div className="pole-stanu">
      <button type="button" aria-label={`Odejmij 1: ${opis}`} onClick={() => zmien(-1)} disabled={!(liczba > 0)}>
        −
      </button>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        autoFocus={autoFocus}
        aria-label={`Stan rzeczywisty: ${opis}`}
        placeholder="ile?"
        className={statusStanu(wartosc, stan)}
        value={wartosc ?? ""}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.target.select()}
      />
      <button type="button" aria-label={`Dodaj 1: ${opis}`} onClick={() => zmien(1)} disabled={Number.isNaN(liczba)}>
        +
      </button>
    </div>
  );
}
