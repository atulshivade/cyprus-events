# Cyprus Events

> Aggregated daily, weekly and monthly events, festivals, kids days, parks, zoos, adventures and unique places to visit across Cyprus — Nicosia, Limassol, Paphos, Larnaca and Ayia Napa.
>
> Live at **[cyprus-events.logicboxlab.com](https://cyprus-events.logicboxlab.com)** · A [LogicBoxLab](https://logicboxlab.com) project.

A full-stack MERN-style application built with **React + Tailwind CSS** (client) and **Node.js + Express + MongoDB** (server). A built-in scraper engine (Cheerio + Puppeteer) refreshes the database every night at **02:00 Asia/Nicosia** via `node-cron`.

---

## Project structure

```
CyprusHappenings/
├── client/                    # React + Vite + Tailwind frontend
│   ├── public/
│   ├── src/
│   │   ├── components/        # Header, Hero, FeaturedEvents, EventCard, Filters, EventList, Footer
│   │   ├── hooks/useEvents.js
│   │   ├── services/api.js
│   │   ├── utils/format.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── vite.config.js
│   └── package.json
│
├── server/                    # Express API + scraper engine
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/eventController.js
│   │   ├── middleware/errorHandler.js
│   │   ├── models/Event.js
│   │   ├── routes/eventRoutes.js
│   │   ├── routes/scraperRoutes.js
│   │   ├── scrapers/
│   │   │   ├── normalizer.js          # cleans, dedupes, infers city/type/price
│   │   │   ├── httpClient.js
│   │   │   ├── scraperManager.js      # orchestrates all sources + persistence
│   │   │   └── sources/
│   │   │       ├── cyprusMailScraper.js   (Cheerio)
│   │   │       └── visitCyprusScraper.js  (Puppeteer)
│   │   ├── scheduler/cronJobs.js      # daily 02:00 scrape + 03:15 purge
│   │   ├── scripts/runScrapers.js     # one-off CLI scrape
│   │   ├── scripts/seedDatabase.js    # populate sample events
│   │   ├── utils/logger.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
└── README.md
```

---

## Getting started

### Prerequisites

- **Node.js** >= 18
- **MongoDB** running locally (or any MongoDB Atlas connection string)

### 1. Backend

```bash
cd server
cp .env.example .env       # edit MONGODB_URI if needed
npm install
npm run seed               # populate sample events (12 curated events)
npm run dev                # starts API on http://localhost:5000
```

Optional — run the live scrapers once:

```bash
npm run scrape
```

### 2. Frontend

```bash
cd client
npm install
npm run dev                # opens http://localhost:5173
```

The dev server proxies `/api/*` to `http://localhost:5000`, so no CORS configuration is required during development.

---

## API reference

| Method | Endpoint                | Description                                        |
| ------ | ----------------------- | -------------------------------------------------- |
| GET    | `/api/health`           | Service health check                               |
| GET    | `/api/events`           | List events (filters: `city`, `type`, `q`, `startFrom`, `startTo`, `isFree`, `page`, `limit`) |
| GET    | `/api/events/featured`  | Top 8 events in the next 7 days                    |
| GET    | `/api/events/meta`      | Allowed cities & types                             |
| GET    | `/api/events/stats`     | Counts grouped by city & type                      |
| GET    | `/api/events/:id`       | Single event by id                                 |
| POST   | `/api/scrapers/run`     | Trigger a scraper run on demand                    |

Example:

```bash
curl "http://localhost:5000/api/events?city=Limassol&type=Festival&startFrom=2026-05-01"
```

---

## Event data model

Every event stored in MongoDB has the following shape:

| Field          | Type    | Notes                                               |
| -------------- | ------- | --------------------------------------------------- |
| `title`        | String  | Event name                                          |
| `description`  | String  | Cleaned, max 2000 chars                             |
| `city`         | Enum    | Nicosia, Limassol, Paphos, Larnaca, Ayia Napa, Famagusta, Other |
| `venue`        | String  | Place / venue when available                        |
| `startDate`    | Date    | Surfaced as `dd/mm/yyyy` in the UI                  |
| `endDate`      | Date    | Optional                                            |
| `timeText`     | String  | Human-readable time (e.g. "20:30")                  |
| `type`         | Enum    | Festival, Music, Sport, Cultural, Food, …           |
| `isFree`       | Boolean | True when source advertises free entry              |
| `priceText`    | String  | Normalised — e.g. `Free`, `€25`                     |
| `imageUrl`     | String  | Hero image                                          |
| `sourceUrl`    | String  | Direct link back to original source                 |
| `sourceName`   | String  | e.g. `Cyprus Mail`, `Visit Cyprus`                  |
| `tags`         | [String]| Free-form tags                                      |
| `featured`     | Boolean | Auto-promoted to "Featured this week" carousel      |
| `contentHash`  | String  | SHA-1 of `title|date|source` — guarantees dedup    |

A unique index on `contentHash` plus an upsert-by-hash strategy in `scraperManager.js` makes scraping idempotent: re-running the scraper any number of times never produces duplicates.

---

## Scraper engine

### Sources implemented

1. **Cyprus Mail — `whats-on` section** (Cheerio over the public listing pages).
2. **Visit Cyprus — events & festivals** (Puppeteer, since the official tourism board renders cards client-side).

Each source module exports `{ name, scrape() }` and returns plain "raw" objects. The `scraperManager`:

1. Calls every source in parallel.
2. Pushes each raw record through `normalizer.js` — `parseDate`, `normalizeCity`, `inferType`, `normalizePrice`, `cleanText`.
3. Computes a deterministic `contentHash` and dedupes across sources.
4. Bulk-upserts into MongoDB.
5. Purges events whose `endDate` (or `startDate` if no end) is before yesterday.

### Adding a new source

Drop a new file in `server/src/scrapers/sources/` exporting:

```js
module.exports = {
  name: 'My New Source',
  async scrape() {
    return [{ title, description, startDate, venue, priceText, imageUrl, sourceUrl, tags }];
  },
};
```

Then register it in `server/src/scrapers/scraperManager.js` `SOURCES` array. No further wiring needed.

### Scheduling

`server/src/scheduler/cronJobs.js` registers two jobs in the `Asia/Nicosia` timezone:

- `0 2 * * *` — full scrape & upsert.
- `15 3 * * *` — purge expired events.

Disable in development by setting `ENABLE_SCHEDULER=false` in `.env`.

---

## Frontend highlights

- **Mobile-first** layout — Hero, Featured carousel and 1/2/3-column grid all collapse cleanly on phones.
- **Filters**: city, type, free-only checkbox, and a `From → To` date range that calls the API directly.
- **Search**: debounced via the `useEvents` hook to avoid query thrash.
- **Featured carousel**: horizontally snap-scrolling list of events in the next 7 days.
- **Resilient images**: any broken image falls back to a relevant Unsplash query.
- **Tailwind theme**: custom Cyprus palette (`cyprus.sea`, `cyprus.sand`, `cyprus.sun`, `cyprus.terracotta`).

---

## Tests

The repo ships with a comprehensive test suite — **95 tests total** across backend and frontend.

### Backend — Jest + Supertest + `mongodb-memory-server`

```bash
cd server
npm test
```

Covers:

- `normalizer.test.js` — date parsing (ISO, dd/mm/yyyy, "2 May 2026", garbage), city/type/age-group inference (English + Greek), price normalization, content-hash determinism, dedupe, `normalizeRaw` end-to-end.
- `eventApi.test.js` — `/api/events` listing with all filter combinations (city, type, ageGroup, isFree, search, ongoing-event inclusion, past-event exclusion); `/api/events/featured` 7-day window; `/api/events/meta`, `/api/events/stats`, 404 handling.
- `scraperManager.test.js` — orchestration of multiple sources, deduplication across sources, idempotency (running 3× produces no duplicates), survival of a failing source, `purgeExpired` cleanup.

### Frontend — Vitest + React Testing Library + jsdom

```bash
cd client
npm test
```

Covers:

- `format.test.js` — `formatDate`, `formatDayMonth`, `formatRange`, `googleSearchUrl`, `fallbackImage`.
- `EventCard.test.jsx` — title/venue/date rendering, Free vs price chip, age-group badge, Featured badge, `View source` link with `target="_blank"` + `rel="noopener noreferrer"`, always-on **Search** fallback link, hidden source-link when none provided.
- `Filters.test.jsx` — all dropdowns (incl. age group), city change patches state and resets page, Toddlers/Adventures quick-pick chips, Free-events checkbox, Reset button.
- `EventList.test.jsx` — loading skeletons, empty state, error state, card-per-event rendering, pagination disabled-state and click handler.

---

## Production notes

- `helmet`, `express-rate-limit`, and CORS lock-down via `CLIENT_ORIGIN` are wired in by default.
- Set `NODE_ENV=production` to switch logging to `combined` and hide stack traces from API responses.
- For a single-deploy setup, build the client (`npm run build` in `client/`) and serve `client/dist` from any static host (Vercel, Netlify, or behind Express with `express.static`).

---

## Deployment — `cyprus-events.logicboxlab.com` (GitHub Pages)

This repo ships a pre-wired static deployment to GitHub Pages under a custom subdomain.

### How it works

The frontend can run in two modes:

| Mode | Trigger | Data source |
| --- | --- | --- |
| **Live** (default in dev) | `VITE_USE_STATIC_DATA` unset | `/api/*` proxied to the Node.js backend |
| **Static** (used for Pages) | `VITE_USE_STATIC_DATA=true` | `public/events.json` baked at build time from `seedData.js` |

`client/src/services/staticAdapter.js` re-implements the same filtering, sorting, pagination and stats logic in the browser, so every UI feature works identically without a backend.

### One-time setup

1. Push this repo to GitHub (e.g. `https://github.com/atulshivade/cyprus-events`).
2. Repository → **Settings → Pages** → set **Source** to **GitHub Actions**.
3. DNS for `logicboxlab.com`: add a `CNAME` record `cyprus-events → atulshivade.github.io`.
4. Pages → **Custom domain**: confirm `cyprus-events.logicboxlab.com` and enable **Enforce HTTPS**.

The bundled `client/public/CNAME` already declares the subdomain, and the workflow at `.github/workflows/deploy-pages.yml` builds and publishes on every push to `main`.

### Local production build

```bash
cd client
npm run build:static       # produces client/dist with events.json + CNAME baked in
npx serve dist             # preview locally
```

---

Built by **[logicboxlab.com](https://logicboxlab.com)**.
