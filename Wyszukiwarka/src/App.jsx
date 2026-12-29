import { useEffect, useState } from "react";
import { useMagazyny } from "./Components/Magazyny";
import WyszukiwarkaEAN from "./Components/WyszukiwarkaEAN";
import Inwentaryzacja from "./Components/Inwentaryzacja";

const KLUCZ_WPISANE = "wpisane-stany"; // stany rzeczywiste w pamięci przeglądarki

const WIDOKI = [
  { id: "inwentaryzacja", nazwa: "Inwentaryzacja" },
  { id: "wyszukiwarka", nazwa: "Ceny i stany" },
];

function wczytajWpisane() {
  try {
    return JSON.parse(localStorage.getItem(KLUCZ_WPISANE)) || {};
  } catch {
    return {}; // brak dostępu do pamięci przeglądarki albo uszkodzony zapis
  }
}

export default function App() {
  const magazyny = useMagazyny(); // wspólne dla obu widoków: te same zapisane magazyny
  const [widok, setWidok] = useState("inwentaryzacja"); // "inwentaryzacja" | "wyszukiwarka"
  const [wpisane, setWpisane] = useState(wczytajWpisane); // stany rzeczywiste – wspólne dla wyszukiwarki i inwentaryzacji

  // Zapisuj na bieżąco, żeby odświeżenie strony nie skasowało inwentaryzacji
  useEffect(() => {
    try {
      localStorage.setItem(KLUCZ_WPISANE, JSON.stringify(wpisane));
    } catch {
      /* ignoruj */
    }
  }, [wpisane]);

  const Widok = widok === "inwentaryzacja" ? Inwentaryzacja : WyszukiwarkaEAN;

  return (
    <main>
      <nav className="zakladki nie-drukuj" aria-label="Widok">
        {WIDOKI.map((w) => (
          <button key={w.id} type="button" aria-current={widok === w.id ? "page" : undefined} onClick={() => setWidok(w.id)}>
            {w.nazwa}
          </button>
        ))}
      </nav>
      <Widok magazyny={magazyny} wpisane={wpisane} setWpisane={setWpisane} />
    </main>
  );
}
