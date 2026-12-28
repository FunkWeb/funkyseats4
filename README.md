# FunkySeats v4

FunkySeats er et bestillingssystem som lar kandidater reservere seter på kontoret. V4 er skrevet i TypeScript med Node.js/Express i backend og React i frontend.

## Funksjoner

- **Innlogging med Google:** Kun kontoer fra organisasjonens domene slipper inn.
- **Romoversikt:** Velg rom og se rommets kart og seter for en valgt dato.
- **Reservasjon av sete:** Reserver før lunsj, etter lunsj eller hele dagen. Hvert rom har sin egen grense for hvor mange dager frem i tid man kan reservere.
- **Seteegenskaper:** Seter er merket med egenskaper (OS, programvare, maskinvare, annet) med ikoner, slik at det er lett å finne riktig plass.
- **Profilside:** Kommende og tidligere reservasjoner, avbestilling og statistikk (favorittrom, favorittsete, fordeling per tidsperiode og per måned).
- **Admin-panel:**
  - Rom: opprette og redigere rom, laste opp romkart og sette bookingvindu
  - Seter: administrere seter og egenskapene deres
  - Egenskaper: administrere egenskaper og ikoner
  - Brukere: se brukere og endre roller (Kandidat, Veileder, Admin)
  - Reservasjoner: oversikt over og filtrering av alle reservasjoner
- FAQ: hjelpeside med svar på vanlige spørsmål, tilgjengelig via «FAQ» i menyen etter innlogging.

## Planlagt etter v1.0

- Interaktivt setekart der brukere kan velge sete direkte i kartet
- Dra-og-slipp-redigering av setekartet for admin
- Mulighet for valg av flere språk

## Teknologi

| Lag      | Teknologi                                            |
| -------- | ---------------------------------------------------- |
| Frontend | React, TypeScript, React Router, TanStack Query, CSS Modules, Vite |
| Backend  | Node.js, Express, TypeScript                         |
| Database | MySQL 8.4                                            |
| Auth     | Google OAuth                                         |
| Drift    | Docker Compose (MySQL, backend, nginx-frontend)      |
| CI       | GitHub Actions (format, lint, typecheck, build, unit- og integrasjonstester) |

Typer som deles mellom frontend og backend ligger i `contracts/`.

## Start utvikling

Krav: Node.js 24 (se `.nvmrc`) og Docker.

```bash
git clone https://github.com/FunkWeb/funkyseats4.git
cd funkyseats4
npm install
cp .env.example .env
```

Fyll inn verdiene i `.env`. For å logge inn lokalt uten Google, sett `DEV_LOGIN=true` (fungerer bare utenfor produksjon).

Start databasene (utviklingsdatabasen på port 3306, testdatabasen på port 3307):

```bash
npm run dev:db-up
```

Kjør migreringer og legg inn standarddata:

```bash
npm run migrate
npm run seed
```

Testdata kan legges inn med `npm run seed:test` om ønskelig.

Start backend og frontend i hver sin terminal:

```bash
npm run dev:backend
```

```bash
npm run dev:frontend
```

Appen kjører på http://localhost:5173.

## Nyttige scripts

| Script                       | Beskrivelse                                  |
| ---------------------------- | -------------------------------------------- |
| `npm test`                   | Kjører enhetstester                          |
| `npm run test:integration`   | Kjører integrasjonstester mot testdatabasen  |
| `npm run lint` / `lint:fix`  | ESLint                                       |
| `npm run format`             | Prettier                                     |
| `npm run typecheck`          | Typesjekk av backend og frontend             |
| `npm run migrate:status`     | Viser status for migreringer                 |
| `npm run migrate:down`       | Ruller tilbake siste migrering               |
| `npm run dev:db-down`        | Stopper utviklingsdatabasene                 |

## Produksjon (Docker)

```bash
docker compose up --build -d
```

Migreringer og standarddata kjøres automatisk når backend-containeren starter. Appen kjører på http://localhost:8080.

## Lisens

Apache License 2.0. Se [LICENSE](LICENSE).
