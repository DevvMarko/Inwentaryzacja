import { useState } from "react";
import { etykieta } from "./Magazyny";
import { naLiczbe } from "./Stan";

// Formularz dopisania produktu, którego nie ma w żadnym zapisanym magazynie.
// Nazwa albo kod są podstawiane z wyszukiwania; kod jest opcjonalny. Stan przewidywany
// zostaje jako "brak", bo produktu nie ma w pliku magazynu.
// onDodaj(plik, nazwa, symbol, ilosc) może rzucić błąd z komunikatem dla użytkownika.
export default function DodajProdukt({ kodStart, nazwaStart, zapisane, onDodaj, onAnuluj }) {
  const [plik, setPlik] = useState(zapisane[0] ?? "");
  const [nazwa, setNazwa] = useState(nazwaStart);
  const [symbol, setSymbol] = useState(kodStart);
  const [ilosc, setIlosc] = useState("");
  const [blad, setBlad] = useState("");

  function zatwierdz() {
    const liczba = naLiczbe(ilosc);
    if (liczba === null || !Number.isFinite(liczba) || liczba < 0) {
      setBlad("Podaj aktualną ilość produktu w sklepie (liczba, np. 12 lub 2,5).");
      return;
    }
    try {
      onDodaj(plik, nazwa, symbol, ilosc.trim());
    } catch (e) {
      setBlad(e.message);
    }
  }

  return (
    <section className="karta formularz">
      <strong>Dopisz produkt do magazynu</strong>
      <p className="drobne">
        Stan przewidywany: <b>brak</b>. Produkt zostanie uwzględniony w inwentaryzacji i w eksportowanym pliku.
      </p>

      <label htmlFor="dp-magazyn">Magazyn</label>
      <select id="dp-magazyn" value={plik} onChange={(e) => setPlik(e.target.value)}>
        {zapisane.map((p) => (
          <option key={p} value={p}>
            {etykieta(p)}
          </option>
        ))}
      </select>

      <label htmlFor="dp-nazwa">Nazwa produktu</label>
      <input
        id="dp-nazwa"
        type="text"
        maxLength={100}
        autoComplete="off"
        value={nazwa}
        onChange={(e) => setNazwa(e.target.value)}
      />

      <label htmlFor="dp-kod">Kod kreskowy (opcjonalnie)</label>
      <input
        id="dp-kod"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={symbol}
        onChange={(e) => setSymbol(e.target.value)}
      />

      <label htmlFor="dp-ilosc">Aktualna ilość w sklepie</label>
      <input
        id="dp-ilosc"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={ilosc}
        onChange={(e) => setIlosc(e.target.value)}
      />

      {blad && <p className="blad">{blad}</p>}

      <div className="przyciski">
      <button type="button" className="glowny" onClick={zatwierdz}>
        Dopisz produkt
      </button>
      <button type="button" onClick={onAnuluj}>
        Anuluj
      </button>
      </div>
    </section>
  );
}