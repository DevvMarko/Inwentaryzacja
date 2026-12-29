import { useState } from "react";
import SkanerKodow from "./SkanerKodow";
import DodajProdukt from "./DodajProdukt";
import { tenSamKod, DLUGOSC_KONCOWKI } from "./kody";

// Pasek wyszukiwania ze skanerem i dopisywaniem brakującego produktu.
// onSkan(kod) – wywoływane po zatwierdzeniu zeskanowanego kodu.
export default function Szukaj({ magazyny, setWpisane, fraza, setFraza, onSkan, liczbaWynikow }) {
  const { zapisane, produkty, blad, dodajProdukt } = magazyny;
  const [skanuje, setSkanuje] = useState(false);
  const [dodawanie, setDodawanie] = useState(false);

  const f = fraza.trim();
  const brak = f !== "" && liczbaWynikow === 0 && !blad && produkty.length > 0;
  const cyfry = /^\d+$/.test(f);
  const moznaDopisac = brak && cyfry && f.length >= DLUGOSC_KONCOWKI;

  function szukaj(tekst) {
    setFraza(tekst);
    setDodawanie(false);
  }

  function skanuj() {
    szukaj("");
    setSkanuje(true);
    window.scrollTo({ top: 0 });
  }

  function dodaj(plik, nazwa, symbol, ilosc) {
    const klucz = dodajProdukt(plik, nazwa, symbol); // rzuca błąd, gdy dane są niepoprawne
    setWpisane((w) => ({ ...w, [klucz]: ilosc }));
    szukaj(symbol.trim() || nazwa.trim()); // pokaż świeżo dopisany produkt
  }

  return (
    <>
      {skanuje && (
        <SkanerKodow
          opisKodu={(kod) => produkty.find((p) => tenSamKod(p.symbol, kod))?.nazwa ?? null}
          onWykryto={(kod) => {
            szukaj(kod);
            setSkanuje(false);
            onSkan?.(kod);
          }}
          onZamknij={() => setSkanuje(false)}
        />
      )}

      {!skanuje && (
        <div className="pasek-szukania">
          <input
            id="ean"
            type="search"
            autoComplete="off"
            aria-label="Nazwa, ostatnie 5 cyfr kodu albo cały kod"
            placeholder="Nazwa lub końcówka kodu"
            value={fraza}
            onChange={(e) => szukaj(e.target.value)}
          />
          <button type="button" className="glowny" onClick={skanuj} disabled={produkty.length === 0}>
            Skanuj
          </button>
        </div>
      )}

      {!skanuje && !dodawanie && produkty.length > 0 && (
        <button type="button" onClick={() => setDodawanie(true)}>
          + Dodaj produkt
        </button>
      )}

      {blad && <p className="blad">{blad}</p>}

      {brak && !dodawanie && (
        <div className="pusto">
          <p>Brak pasujących produktów.</p>
          {moznaDopisac && (
            <button type="button" onClick={() => setDodawanie(true)}>
              Dopisz ten produkt do magazynu
            </button>
          )}
        </div>
      )}

      {dodawanie && (
        <DodajProdukt
          kodStart={cyfry && brak ? f : ""}
          nazwaStart={cyfry || !brak ? "" : f}
          zapisane={zapisane}
          onDodaj={dodaj}
          onAnuluj={() => setDodawanie(false)}
        />
      )}
    </>
  );
}
