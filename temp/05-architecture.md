# 05 Architecture

## Prototype
Vite, React, TypeScript, Three.js. No server, no keys, no network calls for content.

```
src/
  App.tsx          routes (URL hash)
  content/pages.ts demo pages, tutor scripts, quizzes
  support/         learning-support settings and panel
  screens/         Welcome, Library, Scan, Lesson, Quiz, Recap
  experiences/     PrismLab, HeartModel, StoryPath
  components/      Tutor, ReadAloud, Measure, Sketch
  lib/             optics, speech, cache, camera
```

## Production direction (from the pitch)
```
photo -> page reading -> embedding -> match in page library?
            yes -> serve stored lesson
            no  -> generate lesson once -> check against page -> store -> serve
```

| Job | Named in the pitch |
|---|---|
| Page reading | Gemini 3.1 Lite |
| Generation, with fallback | Gemini 3.6 / 3.8 Flash |
| Page recognition and search | Gemini Embedding 2 |
| Voice tutor | Gemini Live and TTS |
| Page store | Firestore |
| Media | 3D generation, image-to-video |

Model names come from summaries of a spoken pitch and are **unverified**. Check current Google Cloud documentation before building.

## Where the mocks get replaced
- `lib/cache.ts` -> page store
- `screens/Scan.tsx` (preparing steps) -> recognition and generation
- `components/Tutor.tsx` (`findAnswer`) -> grounded model call

## Open questions for production
- Copyright: rights to transform and store publishers' pages.
- Children's data: consent, retention, and photos that may contain faces or names.
- Who checks generated lessons before they reach students.
