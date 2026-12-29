import fs from 'node:fs'
import path from 'node:path'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Folder z plikami magazynów (obok folderu Wyszukiwarka)
const FOLDER = path.resolve(import.meta.dirname, '../magazine')

const pliki = () =>
  fs.existsSync(FOLDER)
    ? fs.readdirSync(FOLDER).filter((n) => n.toLowerCase().endsWith('.txt')).sort()
    : []

// Udostępnia aplikacji folder magazine: /magazine/lista.json (nazwy plików) i /magazine/<plik>.
// Przy budowaniu pliki są kopiowane do dist/magazine.
function magazyny() {
  return {
    name: 'magazyny',
    configureServer(server) {
      server.middlewares.use('/magazine', (req, res) => {
        res.setHeader('Cache-Control', 'no-store')
        let nazwa = ''
        try {
          nazwa = decodeURIComponent(req.url.split('?')[0].slice(1))
        } catch {
          /* niepoprawny adres – odpowiedź 404 poniżej */
        }
        if (nazwa === 'lista.json') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify(pliki()))
        } else if (pliki().includes(nazwa)) {
          res.setHeader('Content-Type', 'text/plain')
          res.end(fs.readFileSync(path.join(FOLDER, nazwa)))
        } else {
          res.statusCode = 404
          res.end()
        }
      })
    },
    generateBundle() {
      const nazwy = pliki()
      this.emitFile({ type: 'asset', fileName: 'magazine/lista.json', source: JSON.stringify(nazwy) })
      for (const n of nazwy) {
        this.emitFile({ type: 'asset', fileName: `magazine/${n}`, source: fs.readFileSync(path.join(FOLDER, n)) })
      }
    },
  }
}

// https://vite.dev/config/
// Tryb "telefon" (npm run telefon): HTTPS z certyfikatem lokalnym, bo bez HTTPS przeglądarka
// w telefonie nie udostępni aparatu. Narzędzia deweloperskie są wtedy wyłączone.
export default defineConfig(({ mode }) => {
  const telefon = mode === 'telefon'
  return {
    // apply: 'serve' – usuń, aby włączyć devtools także przy budowaniu
    devtools: telefon ? false : { apply: 'serve' },
    server: { allowedHosts: true },
    plugins: [react(), magazyny(), telefon && basicSsl()],
  }
})
