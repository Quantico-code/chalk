# Chalk

Chalk is an offline-first study app. Add your own notes or PDFs. The AI makes flashcards, marks your typed answers, and explains weak topics in simpler words.

Your sources, cards, answers, and settings stay in this browser. Only the notes used to make cards, or the card and answer used to mark a response, go to the AI endpoint you choose.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL shown by Vite.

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
- BYOK: any OpenAI-compatible endpoint, such as `https://openrouter.ai/api/v1`

For BYOK, enter your own API key. It stays in this browser's `localStorage`.

## Storage

Subjects, sources, cards, and attempts live in IndexedDB. Use Export and Import in Settings to back up or restore your study data. A service worker caches the app so it opens offline. Making cards and marking answers still need the AI.
