# 05 Architecture

## This version
Vite, React, TypeScript, Three.js. No server and no keys. The camera picture never leaves the device. Spoken questions use the browser's own speech service, which may process audio online.

```
src/
  App.tsx            routes (URL hash)
  content/           lessons, story film, search, tutor answers
  ar/tracker.ts      finds and follows a page in the camera picture
  ar/figures.ts      draws each moving figure in page coordinates
  ar/desk.ts         3D book and desk
  ar/models.ts       prism, pendulum, heart, paper theatre
  ar/camera.tsx      live camera: which figure is in view, following it, hands
  ar/hands.ts        hand tracking on the device (MediaPipe Hands, Apache-2.0)
  ar/popup.ts        stands the 3D lens and candle out of the printed figure
  ar/stages.tsx      3D and flat views, all using the same drawing
  screens/           Home, Library, Reader, Player, Teach
  support/           learning-support settings
tools/               development only: films, API files, tracking test, screenshots
```

**How tracking works.** Each page is kept as a 33 x 48 grey thumbnail. The app compares it with the area inside the guide, then nudges the four corners until the match is best, many times a second. In a simulated moving-camera test all five pages were found in about 0.3 s, and the figure stayed within 2 to 5 px of the print on a 390 px wide screen. It has **not** been tested on a range of real phones, lighting or worn books.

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

## Where the service plugs in
- `content/lessons.ts` -> lessons from the page store
- `ar/tracker.ts` (`recognise`) -> page search across many books; on-device following stays
- `findAnswer` -> grounded model call

## Open questions for production
- Copyright: rights to transform and store publishers' pages.
- Children's data: consent, retention, and photos that may contain faces or names.
- Who checks generated lessons before they reach students.
