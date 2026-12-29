import { useEffect, useRef, useState, useMemo } from "react";
import { dekoduj, parsujPlik } from "./parsujPlik";
import { tenSamKod } from "./kody";

// Pliki z listami (*.txt) leżą w folderze magazine/ obok folderu Wyszukiwarka.
// Udostępnia je vite.config.js, razem ze spisem nazw w lista.json.
const adresPliku = (plik) => `/magazine/${encodeURIComponent(plik)}`;

// (opcjonalnie) przyjazne nazwy w menu – klucz to nazwa pliku bez rozszerzenia
const NAZWY_LIST = {
  // m00: "Sklep główny",
  // m01: "Piwa",
};
export const etykieta = (plik) => {
  const id = plik.replace(/\.txt$/i, "");
  return NAZWY_LIST[id] ?? (/^m\d+$/.test(id) ? `Lista ${id.slice(1)} (${plik})` : id);
};

const KLUCZ_ZAPISU = "zapisane-listy"; // w pamięci przeglądarki trzymamy tablicę nazw plików
const KLUCZ_DODANE = "dodane-produkty"; // produkty dopisane ręcznie: { "m00.txt": [produkty…] }

// Pobiera plik; zwraca tekst albo null, gdy pliku nie ma.
// Serwery deweloperskie często zamiast błędu 404 odsyłają stronę HTML – to też liczy się jako brak.
async function pobierz(plik) {
  try {
    const r = await fetch(adresPliku(plik));
    if (!r.ok) return null;
    const typ = r.headers.get("content-type") || "";
    if (typ.includes("text/html")) return null;
    return dekoduj(await r.arrayBuffer());
  } catch {
    return null;
  }
}

// Wspólny stan magazynów dla wszystkich widoków aplikacji
export function useMagazyny() {
  const [listy, setListy] = useState([]); // wszystkie znalezione pliki (m00.txt, m01.txt…)
  const [zapisane, setZapisane] = useState([]); // magazyny, z których korzystają widoki
  const [dane, setDane] = useState({}); // { "m00.txt": [produkty…] }
  const [dodane, setDodane] = useState({}); // produkty dopisane ręcznie, per magazyn
  const [blad, setBlad] = useState("");
  const pobierane = useRef(new Set());
  const przywrocono = useRef(false);

  // 1. Przy starcie znajdź wszystkie istniejące listy i przywróć zapisane
  useEffect(() => {
    let anulowano = false;
    (async () => {
      let znalezione = [];
      try {
        znalezione = JSON.parse((await pobierz("lista.json")) ?? "[]");
      } catch {
        /* uszkodzony spis – komunikat poniżej */
      }
      if (anulowano) return;
      if (znalezione.length === 0) {
        setBlad("Nie znaleziono żadnej listy produktów. Dodaj plik .txt do folderu magazine i odśwież stronę.");
        return;
      }
      setListy(znalezione);
      try {
        const zap = JSON.parse(localStorage.getItem(KLUCZ_ZAPISU) || "[]");
        setZapisane(zap.filter((p) => znalezione.includes(p))); // pomiń listy, które zniknęły
        setDodane(JSON.parse(localStorage.getItem(KLUCZ_DODANE) || "{}"));
      } catch {
        /* brak dostępu do pamięci przeglądarki albo uszkodzony zapis */
      }
      przywrocono.current = true;
    })();
    return () => {
      anulowano = true;
    };
  }, []);

  // 2. Zapamiętuj wybór po każdej zmianie
  useEffect(() => {
    if (!przywrocono.current) return; // nie nadpisuj zapisu pustą listą przed jego odczytaniem
    try {
      localStorage.setItem(KLUCZ_ZAPISU, JSON.stringify(zapisane));
    } catch {
      /* ignoruj */
    }
  }, [zapisane]);

  // 2b. Zapamiętuj produkty dopisane ręcznie
  useEffect(() => {
    if (!przywrocono.current) return;
    try {
      localStorage.setItem(KLUCZ_DODANE, JSON.stringify(dodane));
    } catch {
      /* ignoruj */
    }
  }, [dodane]);

  // 3. Wczytaj pliki zapisanych magazynów (każdy tylko raz)
  useEffect(() => {
    zapisane.forEach((plik) => {
      if (pobierane.current.has(plik)) return;
      pobierane.current.add(plik);
      pobierz(plik).then((tekst) => {
        if (tekst === null) {
          pobierane.current.delete(plik);
          setBlad(`Nie można wczytać pliku ${plik}.`);
        } else {
          setBlad("");
          setDane((d) => ({ ...d, [plik]: parsujPlik(tekst) }));
        }
      });
    });
  }, [zapisane]);

  // Włącza albo wyłącza korzystanie z magazynu
  const przelaczListe = (plik) =>
    setZapisane((z) => (z.includes(plik) ? z.filter((p) => p !== plik) : [...z, plik].sort()));

  // Produkty ze WSZYSTKICH zapisanych magazynów (plik + produkty dopisane ręcznie).
  // Produkty o tym samym kodzie kreskowym (Symbol) z różnych magazynów są łączone w jeden,
  // a ich stany sumowane, np. 8 l mleka w m00 + 10 l w m01 = 18 l.
  // Produkt dopisany ręcznie ma stan "brak" (nie ma go w pliku magazynu).
  const produkty = useMemo(() => {
    const mapa = new Map();
    for (const plik of zapisane) {
      const baza = dane[plik] || [];
      const symbole = new Set(baza.map((p) => p.symbol).filter(Boolean));
      // gdyby produkt pojawił się już w pliku magazynu, wpis ręczny jest pomijany
      const reczne = (dodane[plik] || []).filter((p) => !symbole.has(p.symbol));
      for (const p of [...baza, ...reczne]) {
        // pozycja bez kodu nie ma z czym się łączyć – zostaje osobno
        const klucz = p.symbol ? `ean-${p.symbol}` : `${plik}-${p.lp}`;
        const ilosc = Number(String(p.stan).replace(",", "."));
        const maLiczbe = String(p.stan).trim() !== "" && Number.isFinite(ilosc);
        const istniejacy = mapa.get(klucz);
        if (!istniejacy) {
          mapa.set(klucz, {
            ...p, // nazwa, ceny i j.m. z pierwszego magazynu, w którym jest produkt
            klucz,
            lista: plik,
            suma: maLiczbe ? ilosc : 0,
            maLiczbe,
            zrodla: [{ lista: plik, stan: p.stan }],
          });
        } else {
          if (maLiczbe) {
            istniejacy.suma += ilosc;
            istniejacy.maLiczbe = true;
          }
          istniejacy.zrodla.push({ lista: plik, stan: p.stan });
        }
      }
    }
    return [...mapa.values()].map((p) => ({
      ...p,
      // scalone: suma (albo "brak", gdy żaden magazyn nie ma liczby); reszta bez zmian
      stan: p.zrodla.length > 1 ? (p.maLiczbe ? p.suma.toFixed(3) : "brak") : p.stan,
    }));
  }, [zapisane, dane, dodane]);

  // Dopisuje produkt do wybranego magazynu; kod kreskowy jest opcjonalny. Zwraca klucz produktu (do zapisania wpisanego stanu).
  const dodajProdukt = (plik, nazwa, symbol) => {
    const n = nazwa.trim();
    const k = symbol.trim();
    if (!n) throw new Error("Podaj nazwę produktu.");
    if (k) {
      if (!/^\d{8,14}$/.test(k)) throw new Error("Kod kreskowy powinien mieć od 8 do 14 cyfr (cały kod, nie sama końcówka). Możesz też zostawić puste pole.");
      const istnieje = produkty.find((p) => tenSamKod(p.symbol, k));
      if (istnieje) throw new Error(`Ten kod jest już w magazynie: ${istnieje.nazwa}.`);
    } else if (produkty.some((p) => p.nazwa.toLowerCase() === n.toLowerCase())) {
      // bez kodu produkty można odróżnić tylko po nazwie
      throw new Error(`Produkt „${n}” jest już na liście. Wyszukaj go i wpisz ilość albo podaj inną nazwę.`);
    }
    const lp = `d${Date.now()}`;
    setDodane((d) => ({
      ...d,
      [plik]: [
        ...(d[plik] || []),
        { lp, nazwa: n, symbol: k, jm: "", stan: "brak", zakup: "", cena: "", cena2: "", dodany: true },
      ],
    }));
    return k ? `ean-${k}` : `${plik}-${lp}`;
  };

  // Usuwa produkt dopisany ręcznie (np. dodany przez pomyłkę)
  const usunDodany = (produkt) =>
    setDodane((d) =>
      Object.fromEntries(Object.entries(d).map(([plik, lista]) => [plik, lista.filter((p) => (produkt.symbol ? p.symbol !== produkt.symbol : p.lp !== produkt.lp))]))
    );

  return {
    listy, zapisane, dane, produkty, blad,
    przelaczListe, dodajProdukt, usunDodany,
  };
}

// Krótki opis pochodzenia produktu pod jego nazwą:
//  - produkt scalony z kilku magazynów: "suma z: m00 8.000 + m01 10.000"
//  - produkt z jednego magazynu (gdy zapisano ich kilka): nazwa tej listy
export function opisZrodel(p, ileZapisanych) {
  if (p.zrodla.length > 1) {
    const krotko = (plik) => plik.replace(/\.txt$/i, "");
    return `suma z: ${p.zrodla.map((z) => `${krotko(z.lista)} ${z.stan}`).join(" + ")}`;
  }
  return ileZapisanych > 1 ? etykieta(p.lista) : "";
}

// Wybór magazynów (wspólny dla obu widoków); po wybraniu można go zwinąć
export function WyborMagazynu({ magazyny }) {
  const { listy, zapisane, dane, produkty, przelaczListe } = magazyny;
  const [otwarty, setOtwarty] = useState(false);
  if (listy.length === 0) return null;
  const rozwiniety = otwarty || zapisane.length === 0;

  return (
    <section className="karta magazyny">
      <button type="button" className="magazyny-naglowek" aria-expanded={rozwiniety} onClick={() => setOtwarty(!rozwiniety)}>
        <span>
          <strong>Magazyny</strong>{" "}
          <span className="drobne">
            {zapisane.length === 0
              ? "zaznacz, z których chcesz korzystać"
              : `wybrane: ${zapisane.length} z ${listy.length} · produktów: ${produkty.length}`}
          </span>
        </span>
        <span aria-hidden="true">{rozwiniety ? "▴" : "▾"}</span>
      </button>
      {rozwiniety &&
        listy.map((plik) => (
          <label key={plik} className="wybor">
            <input
              type="checkbox"
              checked={zapisane.includes(plik)}
              onChange={() => {
                setOtwarty(true); // nie zwijaj po zaznaczeniu pierwszego – można wybrać kilka
                przelaczListe(plik);
              }}
            />
            <span>
              {etykieta(plik)}
              {zapisane.includes(plik) && (
                <span className="drobne">{dane[plik] ? ` · ${dane[plik].length} poz.` : " · wczytywanie…"}</span>
              )}
            </span>
          </label>
        ))}
    </section>
  );
}
