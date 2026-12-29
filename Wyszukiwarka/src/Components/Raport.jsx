import { useEffect, useMemo, useState } from "react";
import { etykieta } from "./Magazyny";
import { nazwaPlikuInwentaryzacji } from "./Eksport";
import { zbudujRaport } from "./daneRaportu";

const format = (n) => n.toLocaleString("pl-PL", { maximumFractionDigits: 3 });

function Policzone({ p }) {
  if (p.ile === null) return <span className="drobne">nie policzono</span>;
  if (Number.isNaN(p.ile)) return <span className="niezgodne">{p.tekst} (błędny wpis)</span>;
  return format(p.ile);
}

function Roznica({ r }) {
  if (r === null) return "–";
  if (r === 0) return <span className="zgodne">0</span>;
  return <span className="niezgodne">{(r > 0 ? "+" : "−") + format(Math.abs(r))}</span>;
}

function Sekcja({ tytul, pozycje, pusto, zPliku = true }) {
  return (
    <section>
      <h2>
        {tytul} ({pozycje.length})
      </h2>
      {pozycje.length === 0 ? (
        <p className="drobne">{pusto}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Produkt</th>
              {zPliku && <th>W pliku</th>}
              <th>Policzone</th>
              {zPliku && <th>Różnica</th>}
            </tr>
          </thead>
          <tbody>
            {pozycje.map((p) => (
              <tr key={p.klucz}>
                <td>
                  {p.nazwa}
                  <div className="drobne">{p.symbol || "bez kodu"}</div>
                </td>
                {zPliku && (
                  <td>
                    {Number.isFinite(Number(p.stan)) ? format(Number(p.stan)) : p.stan} {p.jm}
                  </td>
                )}
                <td>
                  <Policzone p={p} />
                </td>
                {zPliku && (
                  <td>
                    <Roznica r={p.roznica} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default function Raport({ produkty, wpisane, zapisane, onWroc }) {
  const { naStanie, znalezione, dopisane } = useMemo(() => zbudujRaport(produkty, wpisane), [produkty, wpisane]);
  const [data] = useState(() => new Date().toLocaleString("pl-PL", { dateStyle: "long", timeStyle: "short" }));

  // Tytuł strony jest podpowiadany jako nazwa pliku PDF
  useEffect(() => {
    const poprzedni = document.title;
    document.title = `raport_${nazwaPlikuInwentaryzacji().replace(".txt", "")}`;
    window.scrollTo({ top: 0 });
    return () => {
      document.title = poprzedni;
    };
  }, []);

  const zPliku = [...naStanie, ...znalezione];
  const niepoliczone = naStanie.filter((p) => p.ile === null).length;

  return (
    <article className="raport">
      <div className="przyciski nie-drukuj">
        <button type="button" onClick={onWroc}>
          ‹ Wróć
        </button>
        <button type="button" className="glowny" onClick={() => window.print()}>
          Drukuj / zapisz PDF
        </button>
      </div>

      <h1>Raport z inwentaryzacji</h1>
      <p className="drobne">
        {data}
        <br />
        Magazyny: {zapisane.map(etykieta).join(", ")}
      </p>
      <p>
        Braki: <strong>{zPliku.filter((p) => p.roznica < 0).length}</strong> · Nadwyżki:{" "}
        <strong>{zPliku.filter((p) => p.roznica > 0).length}</strong> · Niepoliczone: <strong>{niepoliczone}</strong>
      </p>

      <Sekcja tytul="Pozycje na stanie" pozycje={naStanie} pusto="Brak pozycji ze stanem większym niż 0." />
      <Sekcja tytul="Znalezione mimo stanu 0" pozycje={znalezione} pusto="Nie znaleziono takich produktów." />
      <Sekcja tytul="Dopisane, spoza magazynu" pozycje={dopisane} pusto="Nie dopisano żadnych produktów." zPliku={false} />
    </article>
  );
}
