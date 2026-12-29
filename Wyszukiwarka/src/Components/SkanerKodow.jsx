import { useEffect, useRef, useState } from "react";
// Czytnik oparty o ZXing-C++ (WebAssembly). Instalacja: npm install barcode-detector
import { BarcodeDetector } from "barcode-detector/ponyfill";

// Wszystkie popularne formaty – nie tylko EAN.
const FORMATY = [
  "ean_13", "ean_8", "upc_a", "upc_e",
  "code_128", "code_39", "code_93", "itf", "codabar",
];

// Jak długo (w ms) ten sam kod musi być nieprzerwanie w oknie aparatu,
// zanim zostanie uznany za wykryty. 1000–1500 ms to dobry zakres.
const CZAS_UTRZYMANIA_MS = 1200;
// Krótkie zgubienie kodu (np. drgnięcie ręki) nie zeruje odliczania
const TOLERANCJA_BRAKU_MS = 400;
// Wysokość okna z podglądem (px) – skanowany jest tylko ten widoczny wycinek
const WYSOKOSC_OKNA = 240;

// Wycina z klatki wideo dokładnie ten fragment, który widać w oknie
// (video ma object-fit: cover, więc część obrazu jest przycięta i niewidoczna)
function wytnijWidoczny(video, plotno) {
  const cw = video.clientWidth;
  const ch = video.clientHeight;
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  const skala = Math.max(cw / vw, ch / vh);
  const sw = cw / skala;
  const sh = ch / skala;
  const sx = (vw - sw) / 2;
  const sy = (vh - sh) / 2;
  plotno.width = Math.round(sw);
  plotno.height = Math.round(sh);
  plotno
    .getContext("2d", { willReadFrequently: true })
    .drawImage(video, sx, sy, sw, sh, 0, 0, plotno.width, plotno.height);
  return plotno;
}

export default function SkanerKodow({ onWykryto, onZamknij, opisKodu }) {
  const videoRef = useRef(null);
  const pauzaRef = useRef(false); // true = czekamy na decyzję użytkownika
  const ostatniRef = useRef({ kod: null, od: 0, ostatnio: 0 });
  const [blad, setBlad] = useState("");
  const [status, setStatus] = useState("Uruchamianie aparatu…");
  const [wykryty, setWykryty] = useState(null); // { kod, format } albo null
  const [opoznienie, setOpoznienie] = useState(true); // przełącznik opóźnienia
  const opoznienieRef = useRef(true); // pętla skanowania czyta aktualną wartość stąd

  function przelaczOpoznienie(wlaczone) {
    opoznienieRef.current = wlaczone;
    setOpoznienie(wlaczone);
    ostatniRef.current = { kod: null, od: 0, ostatnio: 0 }; // zacznij odliczanie od nowa
  }

  useEffect(() => {
    const video = videoRef.current;
    let anulowano = false;
    let strumien = null;
    let timer = null;
    const plotno = document.createElement("canvas");

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setBlad("Przeglądarka udostępnia aparat tylko pod adresem HTTPS lub na localhost. Kod możesz wpisać ręcznie.");
        setStatus("");
        return;
      }
      try {
        const detektor = new BarcodeDetector({ formats: FORMATY });

        setStatus("Ładowanie czytnika kodów…");
        try {
          const probka = document.createElement("canvas");
          probka.width = probka.height = 32;
          await detektor.detect(probka);
        } catch (e) {
          setBlad(`Nie udało się wczytać czytnika kodów (sprawdź internet): ${e.message || e.name}`);
          return;
        }
        if (anulowano) return;

        const s = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (anulowano) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }

        strumien = s;
        video.srcObject = s;
        video.muted = true;
        video.setAttribute("playsinline", "true");
        await video.play();
        setStatus("Nakieruj aparat na kod w oknie…");

        const petla = async () => {
          if (anulowano) return;
          if (!pauzaRef.current) {
            try {
              if (video.readyState >= 2 && video.videoWidth) {
                const kody = await detektor.detect(wytnijWidoczny(video, plotno));
                if (anulowano) return;

                if (kody.length > 0) {
                  const { rawValue, format } = kody[0];
                  const o = ostatniRef.current;
                  const teraz = Date.now();
                  if (o.kod !== rawValue) {
                    o.kod = rawValue;
                    o.od = teraz;
                  }
                  o.ostatnio = teraz;

                  const wymagany = opoznienieRef.current ? CZAS_UTRZYMANIA_MS : 0;
                  if (teraz - o.od >= wymagany) {
                    // Zatrzymaj obraz i poproś o potwierdzenie
                    pauzaRef.current = true;
                    video.pause();
                    navigator.vibrate?.(100);
                    setWykryty({ kod: rawValue, format });
                  } else {
                    setStatus("Trzymaj kod nieruchomo…");
                  }
                } else {
                  const o = ostatniRef.current;
                  if (o.kod && Date.now() - o.ostatnio > TOLERANCJA_BRAKU_MS) {
                    ostatniRef.current = { kod: null, od: 0, ostatnio: 0 };
                    setStatus("Nakieruj aparat na kod w oknie…");
                  }
                }
              }
            } catch (e) {
              setBlad(`Błąd czytnika: ${e.message || e.name}`);
            }
          }
          timer = setTimeout(petla, 150);
        };
        petla();
      } catch (e) {
        if (anulowano) return;
        setBlad(
          e.name === "NotAllowedError"
            ? "Brak zgody na aparat. Zezwól na dostęp w ustawieniach przeglądarki."
            : `Nie udało się uruchomić aparatu: ${e.name || e.message}`
        );
      }
    }

    start();

    return () => {
      anulowano = true;
      clearTimeout(timer);
      strumien?.getTracks().forEach((t) => t.stop());
      if (video) video.srcObject = null;
    };
  }, []);

  function skanujPonownie() {
    ostatniRef.current = { kod: null, od: 0, ostatnio: 0 };
    setWykryty(null);
    pauzaRef.current = false;
    videoRef.current?.play();
  }

  const opis = wykryty && opisKodu ? opisKodu(wykryty.kod) : null;

  return (
    <section className="karta skaner">
      <video ref={videoRef} muted autoPlay playsInline style={{ height: WYSOKOSC_OKNA }} />

      {blad && <p className="blad">{blad}</p>}

      {wykryty ? (
        <div className="wykryty">
          <div className="wykryty-kod">{wykryty.kod}</div>
          <p>{opis ? opis : "Tego kodu nie ma w wybranych magazynach."}</p>
          <div className="przyciski">
            <button type="button" className="glowny" onClick={() => onWykryto(wykryty.kod)}>
              Użyj tego kodu
            </button>
            <button type="button" onClick={skanujPonownie}>
              Skanuj ponownie
            </button>
          </div>
        </div>
      ) : (
        !blad && <p className="drobne">{status}</p>
      )}

      <label className="wybor">
        <input type="checkbox" role="switch" checked={opoznienie} onChange={(e) => przelaczOpoznienie(e.target.checked)} />
        <span>
          Dokładniejszy odczyt <span className="drobne">(przytrzymaj kod {(CZAS_UTRZYMANIA_MS / 1000).toLocaleString("pl-PL")} s)</span>
        </span>
      </label>

      <button type="button" onClick={onZamknij}>
        Zamknij aparat
      </button>
    </section>
  );
}
