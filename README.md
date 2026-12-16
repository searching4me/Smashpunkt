# Smashpunkt AS

## 1–2. Krav
- Node.js 24 eller nyere (nodejs.org), inkludert npm. Windows 10 støttes.
- Ingen Visual Studio eller C++-verktøy. SQLite er innebygd i Node.

## 3–6. Installasjon og oppstart
1. Pakk ut zip-filen.
2. Åpne mappen `smashpunkt` i Filutforsker, skriv `cmd` i adressefeltet og trykk Enter.
3. `npm install`
4. `npm run opprett-bruker`
5. `npm start` (utvikling med Nodemon: `npm run dev`)

## 7. Adresse
http://localhost:3000

## 8. Database
`database/smashpunkt.db` og tabellene opprettes automatisk ved første kjøring.

## 9. Resepsjonsbruker
`npm run opprett-bruker` spør om brukernavn og passord (minst 10 tegn). Kun en hash lagres.
Samme brukernavn på nytt bytter passordet.

Valgfritt: kopier `.env.example` til `.env` for å endre port eller sette `SESSION_SECRET`.

## 10. Logg inn og ut
Velg «Resepsjon» i menyen og logg inn. Bruk «Logg ut» i panelet. Sessions varer i én time.

## 11. Logger
Tabellen `logs` i databasen. Vis dem med `npm run logger`.
Stopp serveren med Ctrl+C. Tvungen avslutning (og noen Nodemon-omstarter) logges ikke som stopp.

## 12. Vanlige problemer
| Problem | Løsning |
|---|---|
| `node` gjenkjennes ikke | Installer Node.js og åpne terminalen på nytt |
| PowerShell blokkerer `npm` | Bruk Ledetekst (cmd) |
| Porten er i bruk | Sett `PORT=3001` i `.env` |
| Feil passord | Kjør `npm run opprett-bruker` på nytt |
| For mange forsøk | Vent 15 minutter eller start serveren på nytt |

## Test
`npm test` bruker en midlertidig database.

## Før publisering på nett
Bruk HTTPS, `NODE_ENV=production` (krever `app.set('trust proxy', 1)` bak proxy) og et varig session-lager.
Bildene i `public/img` er illustrasjoner og kan byttes med egne foto.
