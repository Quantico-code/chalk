# Chalk

Chalk is an offline-first study app. Add your own notes or PDFs. The AI makes flashcards, marks your typed answers, and explains weak topics in simpler words.

Your sources, cards, answers, and settings stay in this browser. Only the notes used to make cards, or the card and answer used to mark a response, go to the AI endpoint you choose.

## Links

- Live demo: https://quantico-code.github.io/chalk/
- Launch page: https://quantico-code.github.io/chalk/launch/
- Repository: https://github.com/Quantico-code/chalk

## Run locally

```sh
npm install
npm run dev
```

Open the local URL shown by Vite. The app is served under `/chalk/`.

## Commands

- `npm run dev` — development server
- `npm run build` — production build
- `npm run preview` — preview the production build
- `npm test` — unit tests
- `npm run typecheck` — TypeScript check

## AI settings

Choose one provider in Settings:

- Ollama local: `http://localhost:11434/v1`
- LM Studio local: `http://localhost:1234/v1`
- OpenAI GPT-6.3 Astra: `https://api.openai.com/v1` with model `gpt-6.3-astra`
- BYOK: any other OpenAI-compatible endpoint, such as `https://openrouter.ai/api/v1`

For OpenAI and BYOK, enter your own API key. It stays in this browser's `localStorage`.

## Storage

Subjects, sources, cards, and attempts live in IndexedDB. Use Export and Import in Settings to back up or restore your study data. A service worker caches the app so it opens offline. Making cards and marking answers still need the AI.

## Deployment

Every push to `main` builds, tests, and deploys `dist/` to GitHub Pages with the workflow in `.github/workflows/deploy.yml`. The site is served from the `/chalk/` sub-path.

The launch page lives in `public/launch/index.html` and is available at `/chalk/launch/`. It counts down to December 18, 2026 at 12:00 AM Pacific and switches to the live state automatically. To show a Product Hunt listing button once the listing exists, set `PH_URL` near the top of `public/launch/launch.js`.

The Product Hunt launch kit is in `launch-kit/README.md`. Gallery images for the listing are in `launch-kit/gallery/`.

