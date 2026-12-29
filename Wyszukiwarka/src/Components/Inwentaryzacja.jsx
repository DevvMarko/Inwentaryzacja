import { useMemo, useState } from "react";
import { WyborMagazynu } from "./Magazyny";
import Produkt from "./Produkt";
import Szukaj from "./Szukaj";
import Raport from "./Raport";
import { statusStanu } from "./Stan";
import { znajdz } from "./kody";
import {
  nazwaPlikuInwentaryzacji,
  obslugujeWyborMiejsca,
  pobierzPlik,
  zapiszJako,
  zbudujTekstInwentaryzacji,
} from "./Eksport";

const ROZMIAR_STRONY = 15;

const FILTRY = [
  { id: "wszystkie", nazwa: "Wszystkie" },
  { id: "puste", nazwa: "Do policzenia" },
  { id: "zgodne", nazwa: "Zgodne" },
  { id: "niezgodne", nazwa: "Różnice" },
];

// wpisane / setWpisane trzyma App, dzięki czemu wpisy nie znikają po zmianie widoku
export default function Inwentaryzacja({ magazyny, wpisane, setWpisane }) {
  const { zapisane, dane, produkty, blad } = magazyny;
  const [filtr, setFiltr] = useState("wszystkie");
  const [strona, setStrona] = useState(0);
  const [fraza, setFraza] = useState("");
  const [skan, setSkan] = useState({ kod: null, nr: 0 }); // ostatni zeskanowany kod
  const [komunikat, setKomunikat] = useState(null); // { tekst, blad }
  const [eksportuje, setEksportuje] = useState(false);
  const [raport, setRaport] = useState(false); // czy otwarty jest raport

  // Migawka wpisanych stanów, według której działa filtr. Dzięki niej pozycja nie znika
  // z listy w trakcie wpisywania (np. w filtrze "Niewpisane" po wpisaniu pierwszej cyfry).
  // Odświeża się po kliknięciu filtra (także aktywnego).
  const [migawka, setMigawka] = useState(wpisane);

  function wybierzFiltr(id) {
    setFiltr(id);
    setMigawka(wpisane);
    setStrona(0);
  }

  // Liczniki na przyciskach filtrów – na bieżąco
  const liczniki = useMemo(() => {
    const l = { wszystkie: produkty.length, puste: 0, zgodne: 0, niezgodne: 0 };
    for (const p of produkty) l[statusStanu(wpisane[p.klucz], p.stan)]++;
    return l;
  }, [produkty, wpisane]);

  // Szukanie obejmuje wszystkie produkty, niezależnie od filtra
  const szuka = fraza.trim() !== "";
  const wyniki = useMemo(() => znajdz(produkty, fraza), [produkty, fraza]);
  const poSkanie = szuka && fraza === skan.kod;

  const przefiltrowane = useMemo(
    () =>
      szuka
        ? wyniki
        : filtr === "wszystkie"
        ? produkty
        : produkty.filter((p) => statusStanu(migawka[p.klucz], p.stan) === filtr),
    [produkty, filtr, migawka, szuka, wyniki]
  );

  const liczbaStron = Math.max(1, Math.ceil(przefiltrowane.length / ROZMIAR_STRONY));
  const aktualna = Math.min(strona, liczbaStron - 1); // gdy lista się skróci, wróć na ostatnią stronę
  const od = aktualna * ROZMIAR_STRONY;
  const widoczne = przefiltrowane.slice(od, od + ROZMIAR_STRONY);

  function idzDoStrony(n) {
    setStrona(Math.max(0, Math.min(liczbaStron - 1, n)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const policzone = liczniki.wszystkie - liczniki.puste;

  function wyczysc() {
    if (!window.confirm("Usunąć wszystkie wpisane stany? Tej operacji nie można cofnąć.")) return;
    setWpisane({});
    setMigawka({});
    setStrona(0);
  }

  // tryb "pobierz" – zwykłe pobranie pliku (działa wszędzie)
  // tryb "wybierz" – okno "Zapisz jako" z wyborem folderu (tylko Chrome / Edge na komputerze)
  async function eksportuj(tryb) {
    if (eksportuje) return; // blokada podwójnego kliknięcia
    setEksportuje(true);
    setKomunikat(null);
    try {
      const tekst = zbudujTekstInwentaryzacji(produkty, wpisane);
      const nazwa = nazwaPlikuInwentaryzacji();
      if (tryb === "wybierz") {
        const wynik = await zapiszJako(tekst, nazwa);
        if (wynik === "zapisano") setKomunikat({ tekst: `Zapisano plik z ${produkty.length} pozycjami.` });
      } else {
        pobierzPlik(tekst, nazwa);
        setKomunikat({ tekst: `Pobrano plik ${nazwa} z ${produkty.length} pozycjami.` });
      }
    } catch (e) {
      setKomunikat({ tekst: e.message, blad: true });
    } finally {
      setEksportuje(false);
    }
  }

  if (raport) {
    return <Raport produkty={produkty} wpisane={wpisane} zapisane={zapisane} onWroc={() => setRaport(false)} />;
  }

  return (
    <>
      <WyborMagazynu magazyny={magazyny} />

      {produkty.length > 0 && (
        <section className="postep">
          <div className="postep-opis">
            <strong>
              Policzone: {policzone} z {liczniki.wszystkie}
            </strong>
            <span className="drobne">Różnice: {liczniki.niezgodne}</span>
          </div>
          <progress value={policzone} max={liczniki.wszystkie} aria-label="Postęp inwentaryzacji" />
        </section>
      )}

      <Szukaj
        magazyny={magazyny}
        setWpisane={setWpisane}
        fraza={fraza}
        setFraza={(t) => {
          setFraza(t);
          setStrona(0);
        }}
        onSkan={(kod) => setSkan((s) => ({ kod, nr: s.nr + 1 }))}
        liczbaWynikow={wyniki.length}
      />

      {produkty.length > 0 && !szuka && (
        <div className="filtry">
          {FILTRY.map((f) => (
            <button key={f.id} type="button" onClick={() => wybierzFiltr(f.id)} aria-pressed={filtr === f.id}>
              {f.nazwa} ({liczniki[f.id]})
            </button>
          ))}
        </div>
      )}

      {zapisane.length > 0 && produkty.length === 0 && !blad && (
        <p className="pusto">
          {zapisane.every((plik) => dane[plik]) ? "Wybrane magazyny nie zawierają produktów." : "Wczytywanie produktów…"}
        </p>
      )}

      {produkty.length > 0 && !szuka && przefiltrowane.length === 0 && (
        <p className="pusto">Brak produktów spełniających to kryterium.</p>
      )}

      <ul className="lista">
        {widoczne.map((p) => (
          <Produkt
            // po skanie wiersz montuje się od nowa, dzięki czemu pole ilości dostaje fokus
            key={poSkanie ? `${p.klucz}-${skan.nr}` : p.klucz}
            p={p}
            magazyny={magazyny}
            wpisane={wpisane}
            setWpisane={setWpisane}
            autoFocus={poSkanie && wyniki.length === 1}
          />
        ))}
      </ul>

      {liczbaStron > 1 && (
        <nav className="strony" aria-label="Strony">
          <button type="button" onClick={() => idzDoStrony(aktualna - 1)} disabled={aktualna === 0}>
            ‹ Poprzednia
          </button>
          <span className="drobne">
            {aktualna + 1} z {liczbaStron}
          </span>
          <button type="button" onClick={() => idzDoStrony(aktualna + 1)} disabled={aktualna === liczbaStron - 1}>
            Następna ›
          </button>
        </nav>
      )}

      {produkty.length > 0 && !szuka && (
        <section className="karta zakoncz">
          <strong>Zakończenie inwentaryzacji</strong>
          {liczniki.puste > 0 && <p className="drobne">Niepoliczone produkty ({liczniki.puste}) będą miały w pliku puste pole.</p>}
          <div className="przyciski">
            <button type="button" className="glowny" onClick={() => setRaport(true)}>
              Generuj raport
            </button>
            <button type="button" onClick={() => eksportuj("pobierz")} disabled={eksportuje}>
              Eksportuj inwentaryzację
            </button>
            {obslugujeWyborMiejsca() && (
              <button type="button" onClick={() => eksportuj("wybierz")} disabled={eksportuje}>
                Zapisz jako…
              </button>
            )}
            <button type="button" className="grozny" onClick={wyczysc} disabled={Object.keys(wpisane).length === 0}>
              Wyczyść wpisane stany
            </button>
          </div>
          {komunikat && <p className={komunikat.blad ? "blad" : "sukces"}>{komunikat.tekst}</p>}
        </section>
      )}
    </>
  );
}
