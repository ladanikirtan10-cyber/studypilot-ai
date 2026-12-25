# StudyPilot AI

**Learn smarter. Understand deeper. Perform better.**

A 3D, light-themed learning workspace. Students upload course material, ask a tutor about it, generate notes and quizzes, plan revision and see what needs work.

This repository is the complete React frontend. It runs on its own with an in-browser demo engine, and every service has a FastAPI client ready to switch on.

![Landing page](docs/screenshots/01-landing.jpg)

## Run it

You need Node.js 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the address Vite prints, choose **Sign In**, then **Use the sample account**.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Type check and production build into `dist` |
| `npm run preview` | Serve the production build |
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests against the production build. Run `npx playwright install chromium` once first |
| `node scripts/screenshots.mjs` | Retake `docs/screenshots` from a running preview on port 4199 |

The app uses client-side routes, so a static host must serve `index.html` for unknown paths. `vercel.json` does this for Vercel and sets the security headers and caching. Vercel deploys each push to `main`.

## Demo mode

There is no language model in this build. Demo mode is on by default and says so in the interface.

- **Tutor, notes and quizzes** are rule-based. They search your documents with BM25, pick sentences and draw on a curated set of 19 concepts. Replies carry the label "Demo engine, not a language model".
- **Uploads are really read.** PDF, TXT and Markdown files are parsed in the browser, split into chapters and searched. Scanned PDFs are rejected with an explanation, because there is no text recognition.
- **Results are really calculated.** Quiz answers change topic mastery, which changes the analytics, recommendations and study plan. Flashcards use SM-2 spaced repetition.
- **Sample content is labeled**: the sample account, documents, testimonials and prices.
- **Data stays in the browser** (`localStorage`). Demo sign-in accepts any valid email and password and does not store or check the password. It is not real authentication.

## Connect a backend

Copy `.env.example` to `.env.local`:

```bash
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_USE_MOCKS=false
```

All services then call FastAPI. The endpoints, models and stream events are in [docs/API.md](docs/API.md). The live clients are covered by unit tests with stubbed responses, but have not been run against a real backend, because none exists yet.

Vite puts every `VITE_` variable in the public bundle. Keep model keys and other secrets on the server.

## Structure

```
src/
  pages/            One file per route. Workspace pages are in pages/app
  components/
    ui/             Button, Card, Modal, Dropdown, Field, Progress, States
    layout/         AppSidebar, TopNavbar, GlobalSearch, NotificationPanel
    three/          BrainVisualization, KnowledgeGraph, StudyBook, SceneFrame
    charts/         Recharts wrappers, Heatmap, ChartCard
    landing/ dashboard/ chat/ library/ notes/ quiz/ planner/ agent/ ...
  services/         One file per domain: interface, FastAPI client, demo version
    apiClient.ts    Tokens, refresh, error mapping, event streams
    mock/           Demo database, seed data and engine
  hooks/ context/ lib/ types/
e2e/                Browser tests
scripts/            Screenshots and the brain mesh builder
```

Each service exports `pick(live, mock)`, so pages never know which one they use.

## Design system

Tokens are in the `@theme` block of `src/index.css`. Tailwind's default palette is switched off, so only brand colors compile.

| Role | Color |
| --- | --- |
| Background, surface | `#FAFAF7`, `#FFFFFF` |
| Mint, teal, deep teal | `#DDF5EE`, `#32B6A5`, `#237F78` |
| Gold, peach, pale blue | `#E8C98B`, `#F5D9C2`, `#E5F1F5` |
| Text, secondary, borders | `#17212B`, `#71818A`, `#E8ECE9` |
| Success, warning, error | `#3BAA83`, `#E8AD55`, `#DF7777` |

Type is Instrument Sans for the interface and Literata for reading material.

Some palette colors are too light for small text, so darker steps of the same hues are used there to meet WCAG AA:

- Small secondary text is `#596871`. `#71818A` is kept for icons and placeholders.
- Filled buttons are deep teal, because white on `#32B6A5` is hard to read.
- Text in status and gold tones uses darker `-ink` versions.

## 3D

- The brain is real anatomy: a surface built from the MNI ICBM152 atlas, with a custom glass shader. Desktop uses 96,000 triangles and phones 32,000.
- Three.js loads after the page text, as a separate chunk of about 270 KB gzipped.
- Scenes stop rendering when they are off screen, and pixel density is capped.
- Reduced motion, from the system or from Settings, holds scenes still. Without WebGL, still images and a plain button list take over. Settings also has a "still" option.

## Known limits

- Response times and frame rates were not measured on physical phones or GPUs. Tests ran in Chromium with software rendering.
- Firefox and Safari have not been tested.
- Voice input uses the browser's speech recognition, which not all browsers have. The button explains this when it is missing.
- The interface is in English only.

Test coverage and results are in [docs/TESTING.md](docs/TESTING.md).

## Credits

The brain surface derives from the MNI ICBM152 atlas, © 1993-2004 Louis Collins, McConnell Brain Imaging Centre, Montreal Neurological Institute, McGill University. Keep `public/models/LICENSE.txt` with the files when you redistribute them.
