import { useMemo, useState } from "react";
import { WyborMagazynu } from "./Magazyny";
import Produkt from "./Produkt";
import Szukaj from "./Szukaj";
import { znajdz } from "./kody";

const MAKS_WYNIKOW = 20;

// Podgląd cen i stanów. wpisane / setWpisane to te same stany rzeczywiste co w inwentaryzacji
export default function WyszukiwarkaEAN({ magazyny, wpisane, setWpisane }) {
  const { produkty } = magazyny;
  const [fraza, setFraza] = useState("");
  const wyniki = useMemo(() => znajdz(produkty, fraza), [produkty, fraza]);

  return (
    <>
      <WyborMagazynu magazyny={magazyny} />
      <Szukaj magazyny={magazyny} setWpisane={setWpisane} fraza={fraza} setFraza={setFraza} liczbaWynikow={wyniki.length} />

      {produkty.length > 0 && !fraza.trim() && (
        <p className="pusto">Zeskanuj kod albo wpisz nazwę lub końcówkę kodu, aby zobaczyć ceny i stan.</p>
      )}

      <ul className="lista">
        {wyniki.slice(0, MAKS_WYNIKOW).map((p) => (
          <Produkt key={p.klucz} p={p} magazyny={magazyny} wpisane={wpisane} setWpisane={setWpisane} ceny />
        ))}
      </ul>
      {wyniki.length > MAKS_WYNIKOW && (
        <p className="pusto">
          Pokazano {MAKS_WYNIKOW} z {wyniki.length} wyników. Wpisz więcej, aby zawęzić.
        </p>
      )}
    </>
  );
}
