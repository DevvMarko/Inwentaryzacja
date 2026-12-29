import { opisZrodel } from "./Magazyny";
import { PoleStanu, naLiczbe, statusStanu } from "./Stan";

// Różnica między stanem wpisanym a stanem z pliku, np. "+2" albo "−1,5"
function Roznica({ wpisany, stan }) {
  const status = statusStanu(wpisany, stan);
  if (status === "puste") return null;
  if (status === "zgodne") return <span className="znacznik zgodne">zgodne</span>;
  const r = naLiczbe(wpisany) - naLiczbe(stan);
  if (!Number.isFinite(r)) {
    // produktu dopisanego ręcznie nie ma z czym porównać
    return Number.isFinite(naLiczbe(wpisany)) ? null : <span className="znacznik niezgodne">to nie jest liczba</span>;
  }
  const ile = Math.abs(r).toLocaleString("pl-PL", { maximumFractionDigits: 3 });
  return <span className="znacznik niezgodne">{r > 0 ? `+${ile}` : `−${ile}`}</span>;
}

// Wiersz produktu z polem na stan rzeczywisty – wspólny dla inwentaryzacji i wyszukiwarki
export default function Produkt({ p, magazyny, wpisane, setWpisane, ceny = false, autoFocus = false }) {
  const { zapisane, usunDodany } = magazyny;
  const zrodla = opisZrodel(p, zapisane.length);

  function usun() {
    usunDodany(p);
    setWpisane((w) => {
      const reszta = { ...w };
      delete reszta[p.klucz];
      return reszta;
    });
  }

  return (
    <li className="produkt">
      <div className="produkt-opis">
        <strong>{p.nazwa}</strong>
        <div className="drobne">{p.symbol || "bez kodu"}</div>
        <div className="drobne">
          W pliku: {p.stan} {p.jm} <Roznica wpisany={wpisane[p.klucz]} stan={p.stan} />
        </div>
        {zrodla && <div className="drobne">{zrodla}</div>}
        {ceny && !p.dodany && (
          <div className="drobne">
            cena: {p.cena} zł · cena 2: {p.cena2} zł · zakup: {p.zakup} zł
          </div>
        )}
        {p.dodany && (
          <div className="drobne">
            dopisany ręcznie{" "}
            <button type="button" className="link" onClick={usun}>
              Usuń dopisany produkt
            </button>
          </div>
        )}
      </div>
      <PoleStanu
        wartosc={wpisane[p.klucz]}
        stan={p.stan}
        opis={p.nazwa}
        autoFocus={autoFocus}
        onChange={(t) => setWpisane((w) => ({ ...w, [p.klucz]: t }))}
      />
    </li>
  );
}
