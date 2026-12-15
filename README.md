# YugVedz.ai

Point a camera at a textbook page and the printed figure starts to move, right there on the paper. Ask it questions, change something and see what happens, stand it on your desk, and check what you learned. Learning support for neurodivergent students and students with low vision is part of the core design.

**Early version.** Page recognition and tracking are real, for five old textbook pages and six convex lens diagrams. Hand tracking is real and runs on the device. Tutor answers, stories and quizzes are written in advance. There is no AI service, server or account yet. See [`temp/02-features.md`](temp/02-features.md) for exactly what is real.

## Run it

```
npm install
npm run dev
```

Open http://localhost:5173. Cameras work on `localhost`; on a phone the app must be served over HTTPS.

To try scanning without a printed copy, open a page from the library on one screen and point another device's camera at it.

`npm test` runs the checks. `npm run build` writes the lesson data, type-checks and builds.

## Read next

[`temp/`](temp): vision, features, neuroinclusion, experience, architecture, and content, sources and films.

## Deployment

Every push to `main` runs the tests and publishes to GitHub Pages: https://ygobburu-alt.github.io/YugVedz.ai/

In the repository settings, Pages > Source must be set to "GitHub Actions".

Hand tracking uses [MediaPipe Hands](https://github.com/google-ai-edge/mediapipe), Apache License 2.0.
